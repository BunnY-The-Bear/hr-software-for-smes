import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { attendance } from "../../drizzle/schema";
import { getDb } from "../db";
import { router } from "../_core/trpc";
import {
  attendanceStatusForCheckIn,
  workedMinutesBetween,
  yangonNow,
} from "./employeeAuthCore";
import { employeeProcedure } from "./employeeSession";
import { getHrSettings } from "./settings";

/**
 * Employee self check-in/out from the Android app. The server clock
 * (Asia/Yangon) is the source of truth; phone time is never accepted.
 * GPS fields exist in the schema but are not collected in v1.
 */
type AttendanceRow = typeof attendance.$inferSelect;

function todayState(record: AttendanceRow | undefined, workDate: string) {
  if (!record) {
    return {
      workDate,
      state: "not_checked_in" as const,
      status: null,
      checkIn: null,
      checkOut: null,
      workedMinutes: null,
    };
  }
  const state =
    record.status === "absent" || record.status === "leave"
      ? record.status
      : record.checkOut
        ? ("checked_out" as const)
        : record.checkIn
          ? ("checked_in" as const)
          : ("not_checked_in" as const);
  return {
    workDate,
    state,
    status: record.status,
    checkIn: record.checkIn,
    checkOut: record.checkOut,
    workedMinutes: workedMinutesBetween(
      record.checkInAt,
      record.checkOutAt,
      record.checkIn,
      record.checkOut,
    ),
  };
}

async function getTodayRecord(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  employeeId: number,
  workDate: string,
) {
  const [record] = await db
    .select()
    .from(attendance)
    .where(and(eq(attendance.employeeId, employeeId), eq(attendance.workDate, workDate)))
    .limit(1);
  return record;
}

export const checkinRouter = router({
  today: employeeProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const { workDate } = yangonNow(new Date());
    const record = await getTodayRecord(db, ctx.employee.employeeId, workDate);
    return todayState(record, workDate);
  }),
  in: employeeProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const now = new Date();
    const { workDate, time } = yangonNow(now);
    const existing = await getTodayRecord(db, ctx.employee.employeeId, workDate);
    if (existing?.status === "absent" || existing?.status === "leave") {
      throw new TRPCError({
        code: "CONFLICT",
        message: `HR has marked today as ${existing.status}. Please contact HR to check in.`,
      });
    }
    if (existing?.checkIn) {
      throw new TRPCError({
        code: "CONFLICT",
        message: `Already checked in today at ${existing.checkIn}.`,
      });
    }
    const settings = await getHrSettings(db);
    const status = attendanceStatusForCheckIn(
      time,
      settings.workStartTime,
      settings.lateGraceMinutes,
    );
    if (existing) {
      // HR pre-marked present/late without a time; fill in the real check-in.
      await db
        .update(attendance)
        .set({ status, checkIn: time, checkInAt: now, source: "android" })
        .where(eq(attendance.id, existing.id));
    } else {
      await db.insert(attendance).values({
        employeeId: ctx.employee.employeeId,
        workDate,
        status,
        checkIn: time,
        checkInAt: now,
        source: "android",
      });
    }
    const record = await getTodayRecord(db, ctx.employee.employeeId, workDate);
    return todayState(record, workDate);
  }),
  out: employeeProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const now = new Date();
    const { workDate, time } = yangonNow(now);
    const existing = await getTodayRecord(db, ctx.employee.employeeId, workDate);
    if (!existing?.checkIn) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "You have not checked in today.",
      });
    }
    if (existing.checkOut) {
      throw new TRPCError({
        code: "CONFLICT",
        message: `Already checked out today at ${existing.checkOut}.`,
      });
    }
    await db
      .update(attendance)
      .set({ checkOut: time, checkOutAt: now, source: "android" })
      .where(eq(attendance.id, existing.id));
    const record = await getTodayRecord(db, ctx.employee.employeeId, workDate);
    return todayState(record, workDate);
  }),
  myHistory: employeeProcedure
    .input(z.object({ limit: z.number().int().min(1).max(90).default(30) }).optional())
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const rows = await db
        .select()
        .from(attendance)
        .where(eq(attendance.employeeId, ctx.employee.employeeId))
        .orderBy(desc(attendance.workDate))
        .limit(input?.limit ?? 30);
      return rows.map(record => ({
        workDate: record.workDate,
        status: record.status,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        source: record.source,
        workedMinutes: workedMinutesBetween(
          record.checkInAt,
          record.checkOutAt,
          record.checkIn,
          record.checkOut,
        ),
      }));
    }),
});
