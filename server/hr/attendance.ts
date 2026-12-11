import { and, asc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import { attendance, employees } from "../../drizzle/schema";
import { getDb } from "../db";
import { protectedProcedure, router } from "../_core/trpc";
import { workedMinutesBetween, yangonNow } from "./employeeAuthCore";

const dateInput = z.string().date();
const timeInput = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional();

export const attendanceRouter = router({
  list: protectedProcedure.input(z.object({
    workDate: dateInput.optional(),
    employeeId: z.number().int().positive().optional(),
    status: z.enum(["present", "late", "absent", "leave"]).optional(),
    search: z.string().trim().max(100).optional(),
  }).optional()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const conditions = [];
    if (input?.workDate) conditions.push(eq(attendance.workDate, input.workDate));
    if (input?.employeeId) conditions.push(eq(attendance.employeeId, input.employeeId));
    if (input?.status) conditions.push(eq(attendance.status, input.status));
    if (input?.search) {
      const term = `%${input.search}%`;
      conditions.push(or(like(employees.name, term), like(employees.employeeCode, term))!);
    }
    return db.select({
      id: attendance.id,
      employeeId: attendance.employeeId,
      workDate: attendance.workDate,
      status: attendance.status,
      checkIn: attendance.checkIn,
      checkOut: attendance.checkOut,
      note: attendance.note,
      employeeCode: employees.employeeCode,
      employeeName: employees.name,
      department: employees.department,
      isActive: employees.isActive,
    }).from(attendance)
      .innerJoin(employees, eq(attendance.employeeId, employees.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(employees.name));
  }),
  mark: protectedProcedure.input(z.object({
    employeeId: z.number().int().positive(),
    workDate: dateInput,
    status: z.enum(["present", "late", "absent", "leave"]),
    checkIn: timeInput,
    checkOut: timeInput,
    note: z.string().trim().max(240).optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    await db.insert(attendance).values({
      employeeId: input.employeeId,
      workDate: input.workDate,
      status: input.status,
      checkIn: input.checkIn || null,
      checkOut: input.checkOut || null,
      checkInAt: null,
      checkOutAt: null,
      source: "manual",
      note: input.note || null,
    }).onDuplicateKeyUpdate({ set: {
      status: input.status,
      checkIn: input.checkIn || null,
      checkOut: input.checkOut || null,
      checkInAt: null,
      checkOutAt: null,
      source: "manual",
      note: input.note || null,
    } });
    return { success: true };
  }),
  todayBoard: protectedProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const { workDate } = yangonNow(new Date());
    const [activeEmployees, records] = await Promise.all([
      db.select().from(employees).where(eq(employees.isActive, 1)).orderBy(asc(employees.name)),
      db.select().from(attendance).where(eq(attendance.workDate, workDate)),
    ]);
    const recordByEmployee = new Map(records.map(record => [record.employeeId, record]));
    return {
      workDate,
      employees: activeEmployees.map(employee => {
        const record = recordByEmployee.get(employee.id);
        const state = !record
          ? ("not_arrived" as const)
          : record.status === "absent" || record.status === "leave"
            ? record.status
            : record.checkOut
              ? ("checked_out" as const)
              : // HR-marked present/late counts even without a typed time.
                record.status;
        return {
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
          employeeName: employee.name,
          department: employee.department,
          position: employee.position,
          state,
          checkIn: record?.checkIn ?? null,
          checkOut: record?.checkOut ?? null,
          source: record?.source ?? null,
          workedMinutes: record
            ? workedMinutesBetween(
                record.checkInAt,
                record.checkOutAt,
                record.checkIn,
                record.checkOut,
              )
            : null,
        };
      }),
    };
  }),
});
