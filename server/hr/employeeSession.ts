import { TRPCError } from "@trpc/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { employeeAccounts, employeeSessions, employees } from "../../drizzle/schema";
import { getDb } from "../db";
import { publicProcedure } from "../_core/trpc";
import { hashSessionToken } from "./employeeAuthCore";

/**
 * Employee (Android app) authentication, separate from the Manus OAuth flow
 * used by the owner/HR web UI. The app sends `Authorization: Bearer <token>`;
 * only the token's SHA-256 hash exists in the database.
 */
async function resolveEmployeeSession(headers: Record<string, string | string[] | undefined>) {
  const header = headers.authorization;
  const token =
    typeof header === "string" && header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Employee login required" });
  }
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const [row] = await db
    .select({
      sessionId: employeeSessions.id,
      accountId: employeeAccounts.id,
      employeeId: employeeAccounts.employeeId,
      username: employeeAccounts.username,
      mustChangePassword: employeeAccounts.mustChangePassword,
      accountIsActive: employeeAccounts.isActive,
      employeeCode: employees.employeeCode,
      employeeName: employees.name,
      department: employees.department,
      position: employees.position,
      employeeIsActive: employees.isActive,
    })
    .from(employeeSessions)
    .innerJoin(employeeAccounts, eq(employeeSessions.accountId, employeeAccounts.id))
    .innerJoin(employees, eq(employeeAccounts.employeeId, employees.id))
    .where(
      and(
        eq(employeeSessions.tokenHash, hashSessionToken(token)),
        isNull(employeeSessions.revokedAt),
        gt(employeeSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row || row.accountIsActive !== 1 || row.employeeIsActive !== 1) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Employee login required" });
  }
  return row;
}

export type EmployeeSessionContext = Awaited<ReturnType<typeof resolveEmployeeSession>>;

/**
 * Procedure for a signed-in employee. The resolved employeeId is the only
 * record the handler may touch. While mustChangePassword is set, only
 * procedures built with `employeePasswordChangeProcedure` are reachable.
 */
export const employeeProcedure = publicProcedure.use(async opts => {
  const employee = await resolveEmployeeSession(opts.ctx.req.headers);
  if (employee.mustChangePassword === 1) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Password change required before using the app",
    });
  }
  return opts.next({ ctx: { ...opts.ctx, employee } });
});

/** Like employeeProcedure, but allowed during the forced password change. */
export const employeePasswordChangeProcedure = publicProcedure.use(async opts => {
  const employee = await resolveEmployeeSession(opts.ctx.req.headers);
  return opts.next({ ctx: { ...opts.ctx, employee } });
});
