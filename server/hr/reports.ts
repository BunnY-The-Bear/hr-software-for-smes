import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { attendance, employees, payroll } from "../../drizzle/schema";
import { getDb } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const monthInput = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be YYYY-MM");
export const reportsRouter = router({
  monthly: protectedProcedure.input(z.object({ month: monthInput })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const start = `${input.month}-01`;
    const [year, month] = input.month.split("-").map(Number);
    const endDate = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
    const [employeeRows, attendanceRows, payrollRows] = await Promise.all([
      db.select({ id: employees.id, employeeCode: employees.employeeCode, name: employees.name, department: employees.department, isActive: employees.isActive }).from(employees).orderBy(asc(employees.name)),
      db.select({ employeeId: attendance.employeeId, status: attendance.status, days: sql<number>`count(*)` }).from(attendance).where(and(gte(attendance.workDate, start), lt(attendance.workDate, endDate))).groupBy(attendance.employeeId, attendance.status),
      db.select({ employeeId: payroll.employeeId, baseSalary: payroll.baseSalary, allowance: payroll.allowance, deduction: payroll.deduction, status: payroll.status }).from(payroll).where(and(eq(payroll.payMonth, input.month), sql`${payroll.status} <> 'void'`)),
    ]);
    const perEmployee = employeeRows.map(employee => {
      const stats = attendanceRows.filter(row => row.employeeId === employee.id);
      const pay = payrollRows.find(row => row.employeeId === employee.id);
      const count = (status: string) => Number(stats.find(row => row.status === status)?.days ?? 0);
      const gross = pay ? pay.baseSalary + pay.allowance : 0;
      return { ...employee, present: count("present"), late: count("late"), absent: count("absent"), leave: count("leave"), payrollStatus: pay?.status ?? null, grossPay: gross, deduction: pay?.deduction ?? 0, netPay: gross - (pay?.deduction ?? 0) };
    });
    return {
      month: input.month,
      activeHeadcount: employeeRows.filter(employee => employee.isActive === 1).length,
      attendance: { present: attendanceRows.filter(row => row.status === "present").reduce((sum, row) => sum + Number(row.days), 0), late: attendanceRows.filter(row => row.status === "late").reduce((sum, row) => sum + Number(row.days), 0), absent: attendanceRows.filter(row => row.status === "absent").reduce((sum, row) => sum + Number(row.days), 0), leave: attendanceRows.filter(row => row.status === "leave").reduce((sum, row) => sum + Number(row.days), 0) },
      payroll: { records: payrollRows.length, paid: payrollRows.filter(row => row.status === "paid").length, draft: payrollRows.filter(row => row.status === "draft").length, grossTotal: perEmployee.reduce((sum, row) => sum + row.grossPay, 0), deductionTotal: perEmployee.reduce((sum, row) => sum + row.deduction, 0), netTotal: perEmployee.reduce((sum, row) => sum + row.netPay, 0) },
      employees: perEmployee,
    };
  }),
});
