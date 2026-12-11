import { TRPCError } from "@trpc/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { employeeAccounts, employeeSessions, employees } from "../../drizzle/schema";
import { getDb } from "../db";
import { adminProcedure, router } from "../_core/trpc";
import { generateTemporaryPassword, hashPassword } from "./employeeAuthCore";

/**
 * Owner/admin management of employee login accounts. Accounts are created by
 * the owner only — there is no self-registration. Temporary passwords are
 * returned exactly once (create/reset) and never stored in plain text.
 */
const usernameInput = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(64)
  .regex(/^[a-z0-9._-]+$/, "Username may only contain letters, numbers, dot, underscore, hyphen");
const temporaryPasswordInput = z.string().min(8).max(128).optional();

async function revokeAllSessions(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  accountId: number,
) {
  await db
    .update(employeeSessions)
    .set({ revokedAt: new Date() })
    .where(eq(employeeSessions.accountId, accountId));
}

export const accountsRouter = router({
  list: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const rows = await db
      .select({
        employeeId: employees.id,
        employeeCode: employees.employeeCode,
        employeeName: employees.name,
        department: employees.department,
        position: employees.position,
        employeeIsActive: employees.isActive,
        accountId: employeeAccounts.id,
        username: employeeAccounts.username,
        mustChangePassword: employeeAccounts.mustChangePassword,
        accountIsActive: employeeAccounts.isActive,
        lastLoginAt: employeeAccounts.lastLoginAt,
      })
      .from(employees)
      .leftJoin(employeeAccounts, eq(employeeAccounts.employeeId, employees.id))
      .orderBy(asc(employees.name));
    return rows.map(row => ({
      ...row,
      accountStatus:
        row.accountId === null
          ? ("none" as const)
          : row.accountIsActive === 1
            ? ("active" as const)
            : ("disabled" as const),
    }));
  }),
  create: adminProcedure
    .input(
      z.object({
        employeeId: z.number().int().positive(),
        username: usernameInput.optional(),
        temporaryPassword: temporaryPasswordInput,
      }),
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [employee] = await db
        .select()
        .from(employees)
        .where(eq(employees.id, input.employeeId))
        .limit(1);
      if (!employee) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Employee not found" });
      }
      const [existing] = await db
        .select({ id: employeeAccounts.id })
        .from(employeeAccounts)
        .where(eq(employeeAccounts.employeeId, input.employeeId))
        .limit(1);
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This employee already has a login account",
        });
      }
      const username = input.username ?? employee.employeeCode.trim().toLowerCase();
      if (!input.username && !usernameInput.safeParse(username).success) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Employee code cannot be used as a username; please provide a username explicitly",
        });
      }
      const [usernameTaken] = await db
        .select({ id: employeeAccounts.id })
        .from(employeeAccounts)
        .where(eq(employeeAccounts.username, username))
        .limit(1);
      if (usernameTaken) {
        throw new TRPCError({ code: "CONFLICT", message: "Username is already taken" });
      }
      const temporaryPassword = input.temporaryPassword ?? generateTemporaryPassword();
      const [result] = await db.insert(employeeAccounts).values({
        employeeId: input.employeeId,
        username,
        passwordHash: hashPassword(temporaryPassword),
        mustChangePassword: 1,
        isActive: 1,
      });
      return {
        accountId: Number(result.insertId),
        username,
        // Shown to the owner once so it can be handed to the employee.
        temporaryPassword,
      };
    }),
  resetPassword: adminProcedure
    .input(
      z.object({
        accountId: z.number().int().positive(),
        temporaryPassword: temporaryPasswordInput,
      }),
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [account] = await db
        .select()
        .from(employeeAccounts)
        .where(eq(employeeAccounts.id, input.accountId))
        .limit(1);
      if (!account) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
      }
      const temporaryPassword = input.temporaryPassword ?? generateTemporaryPassword();
      await db
        .update(employeeAccounts)
        .set({ passwordHash: hashPassword(temporaryPassword), mustChangePassword: 1 })
        .where(eq(employeeAccounts.id, input.accountId));
      await revokeAllSessions(db, input.accountId);
      return { username: account.username, temporaryPassword };
    }),
  setActive: adminProcedure
    .input(z.object({ accountId: z.number().int().positive(), active: z.boolean() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [account] = await db
        .select({ id: employeeAccounts.id })
        .from(employeeAccounts)
        .where(eq(employeeAccounts.id, input.accountId))
        .limit(1);
      if (!account) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
      }
      await db
        .update(employeeAccounts)
        .set({ isActive: input.active ? 1 : 0 })
        .where(eq(employeeAccounts.id, input.accountId));
      if (!input.active) await revokeAllSessions(db, input.accountId);
      return { success: true };
    }),
});

