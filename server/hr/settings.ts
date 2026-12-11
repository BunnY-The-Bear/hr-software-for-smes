import { eq } from "drizzle-orm";
import { z } from "zod";
import { hrSettings } from "../../drizzle/schema";
import { getDb } from "../db";
import { adminProcedure, router } from "../_core/trpc";

export const DEFAULT_WORK_START_TIME = "09:00";
export const DEFAULT_LATE_GRACE_MINUTES = 15;

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

/** Reads the single settings row, creating it with defaults on first use. */
export async function getHrSettings(db: Db) {
  const [existing] = await db.select().from(hrSettings).where(eq(hrSettings.id, 1)).limit(1);
  if (existing) return existing;
  await db
    .insert(hrSettings)
    .values({
      id: 1,
      workStartTime: DEFAULT_WORK_START_TIME,
      lateGraceMinutes: DEFAULT_LATE_GRACE_MINUTES,
    })
    .onDuplicateKeyUpdate({ set: { id: 1 } });
  const [created] = await db.select().from(hrSettings).where(eq(hrSettings.id, 1)).limit(1);
  return (
    created ?? {
      id: 1,
      workStartTime: DEFAULT_WORK_START_TIME,
      lateGraceMinutes: DEFAULT_LATE_GRACE_MINUTES,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
  );
}

export const settingsRouter = router({
  get: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const settings = await getHrSettings(db);
    return {
      workStartTime: settings.workStartTime,
      lateGraceMinutes: settings.lateGraceMinutes,
    };
  }),
  update: adminProcedure
    .input(
      z.object({
        workStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        lateGraceMinutes: z.number().int().min(0).max(120),
      }),
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      await getHrSettings(db);
      await db
        .update(hrSettings)
        .set({
          workStartTime: input.workStartTime,
          lateGraceMinutes: input.lateGraceMinutes,
        })
        .where(eq(hrSettings.id, 1));
      return { success: true };
    }),
});
