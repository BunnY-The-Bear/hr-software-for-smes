import { and, asc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import { employees, payroll } from "../../drizzle/schema";
import { getDb } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const monthInput = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be YYYY-MM");
const amountInput = z.number().int().min(0).max(2_000_000_000);

export const payrollRouter = router({
  list: protectedProcedure.input(z.object({ month: monthInput, search: z.string().trim().max(100).optional(), status: z.enum(["draft", "paid", "void"]).optional() })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const filters = [eq(payroll.payMonth, input.month)];
    if (input.status) filters.push(eq(payroll.status, input.status));
    if (input.search) {
      const term = `%${input.search}%`;
      filters.push(or(like(employees.name, term), like(employees.employeeCode, term), like(employees.department, term))!);
    }
    return db.select({ id: payroll.id, employeeId: payroll.employeeId, payMonth: payroll.payMonth, baseSalary: payroll.baseSalary, allowance: payroll.allowance, deduction: payroll.deduction, status: payroll.status, note: payroll.note, paidAt: payroll.paidAt, employeeCode: employees.employeeCode, employeeName: employees.name, department: employees.department, isActive: employees.isActive })
      .from(payroll).innerJoin(employees, eq(payroll.employeeId, employees.id)).where(and(...filters)).orderBy(asc(employees.name));
  }),
  save: protectedProcedure.input(z.object({
    id: z.number().int().positive().optional(), employeeId: z.number().int().positive(), payMonth: monthInput,
    baseSalary: amountInput, allowance: amountInput.default(0), deduction: amountInput.default(0), note: z.string().trim().max(240).optional(),
  })).mutation(async ({ input }) => {
    if (input.deduction > input.baseSalary + input.allowance) throw new Error("Deduction cannot exceed gross pay");
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const values = { employeeId: input.employeeId, payMonth: input.payMonth, baseSalary: input.baseSalary, allowance: input.allowance, deduction: input.deduction, note: input.note || null };
    if (input.id) {
      const current = await db.select({ status: payroll.status }).from(payroll).where(eq(payroll.id, input.id)).limit(1);
      if (!current.length) throw new Error("Payroll record was not found");
      if (current[0].status !== "draft") throw new Error("Only draft payroll records can be edited");
      await db.update(payroll).set(values).where(eq(payroll.id, input.id));
      return { id: input.id };
    }
    const [result] = await db.insert(payroll).values({ ...values, status: "draft" });
    return { id: Number(result.insertId) };
  }),
  markPaid: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const rows = await db.select({ status: payroll.status }).from(payroll).where(eq(payroll.id, input.id)).limit(1);
    if (!rows.length) throw new Error("Payroll record was not found");
    if (rows[0].status !== "draft") throw new Error("Only draft payroll records can be marked paid");
    await db.update(payroll).set({ status: "paid", paidAt: new Date() }).where(eq(payroll.id, input.id));
    return { success: true };
  }),
  voidDraft: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    await db.update(payroll).set({ status: "void" }).where(and(eq(payroll.id, input.id), eq(payroll.status, "draft")));
    return { success: true };
  }),
});
