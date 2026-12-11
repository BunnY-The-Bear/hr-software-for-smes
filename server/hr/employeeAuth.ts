import { TRPCError } from "@trpc/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { attendance, employeeAccounts, employeeSessions, employees } from "../../drizzle/schema";
import { getDb } from "../db";
import { publicProcedure, router } from "../_core/trpc";
import {
  LoginRateLimiter,
  SESSION_TTL_MS,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
  yangonNow,
} from "./employeeAuthCore";
import { employeePasswordChangeProcedure } from "./employeeSession";

const loginLimiter = new LoginRateLimiter(10, 15 * 60 * 1000);
// Verified against when the username does not exist, so response timing does
// not reveal whether an account exists.
const DUMMY_PASSWORD_HASH = hashPassword("not-a-real-password");

export const employeeAuthRouter = router({
  login: publicProcedure
    .input(
      z.object({
        username: z.string().trim().toLowerCase().min(1).max(64),
        password: z.string().min(1).max(128),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const rateKey = `${input.username}|${ctx.req.ip ?? "unknown"}`;
      if (!loginLimiter.allow(rateKey)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many login attempts. Please try again later.",
        });
      }
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [row] = await db
        .select({
          accountId: employeeAccounts.id,
          employeeId: employeeAccounts.employeeId,
          username: employeeAccounts.username,
          passwordHash: employeeAccounts.passwordHash,
          mustChangePassword: employeeAccounts.mustChangePassword,
          accountIsActive: employeeAccounts.isActive,
          employeeCode: employees.employeeCode,
          employeeName: employees.name,
          employeeIsActive: employees.isActive,
        })
        .from(employeeAccounts)
        .innerJoin(employees, eq(employeeAccounts.employeeId, employees.id))
        .where(eq(employeeAccounts.username, input.username))
        .limit(1);
      const passwordOk = verifyPassword(input.password, row?.passwordHash ?? DUMMY_PASSWORD_HASH);
      if (!row || !passwordOk || row.accountIsActive !== 1 || row.employeeIsActive !== 1) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid username or password",
        });
      }
      loginLimiter.reset(rateKey);
      const token = generateSessionToken();
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
      await db.insert(employeeSessions).values({
        accountId: row.accountId,
        tokenHash: hashSessionToken(token),
        expiresAt,
      });
      await db
        .update(employeeAccounts)
        .set({ lastLoginAt: new Date() })
        .where(eq(employeeAccounts.id, row.accountId));
      return {
        token,
        expiresAt: expiresAt.toISOString(),
        mustChangePassword: row.mustChangePassword === 1,
        employee: {
          id: row.employeeId,
          employeeCode: row.employeeCode,
          name: row.employeeName,
          username: row.username,
        },
      };
    }),
  changePassword: employeePasswordChangeProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1).max(128),
        newPassword: z.string().min(8).max(128),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [account] = await db
        .select()
        .from(employeeAccounts)
        .where(eq(employeeAccounts.id, ctx.employee.accountId))
        .limit(1);
      if (!account || !verifyPassword(input.currentPassword, account.passwordHash)) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Current password is incorrect",
        });
      }
      if (input.newPassword === input.currentPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "New password must be different from the current password",
        });
      }
      await db
        .update(employeeAccounts)
        .set({ passwordHash: hashPassword(input.newPassword), mustChangePassword: 0 })
        .where(eq(employeeAccounts.id, account.id));
      // Keep this device signed in; revoke every other session.
      await db
        .update(employeeSessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(employeeSessions.accountId, account.id),
            ne(employeeSessions.id, ctx.employee.sessionId),
          ),
        );
      return { success: true };
    }),
  me: employeePasswordChangeProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const { workDate } = yangonNow(new Date());
    const [today] = await db
      .select()
      .from(attendance)
      .where(
        and(
          eq(attendance.employeeId, ctx.employee.employeeId),
          eq(attendance.workDate, workDate),
        ),
      )
      .limit(1);
    return {
      employee: {
        id: ctx.employee.employeeId,
        employeeCode: ctx.employee.employeeCode,
        name: ctx.employee.employeeName,
        department: ctx.employee.department,
        position: ctx.employee.position,
        username: ctx.employee.username,
      },
      mustChangePassword: ctx.employee.mustChangePassword === 1,
      today: today
        ? {
            workDate: today.workDate,
            status: today.status,
            checkIn: today.checkIn,
            checkOut: today.checkOut,
            source: today.source,
          }
        : null,
    };
  }),
  logout: employeePasswordChangeProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    await db
      .update(employeeSessions)
      .set({ revokedAt: new Date() })
      .where(eq(employeeSessions.id, ctx.employee.sessionId));
    return { success: true };
  }),
});
