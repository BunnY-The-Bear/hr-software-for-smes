import { and, asc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import { employees } from "../../drizzle/schema";
import { getDb } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

const optionalText = (max: number) => z.string().trim().max(max).optional();
const employeeFields = {
  employeeCode: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(160),
  email: optionalText(254),
  phone: optionalText(40),
  department: optionalText(100),
  position: optionalText(120),
  hireDate: z.string().date().optional(),
};

export const employeesRouter = router({
  list: protectedProcedure.input(z.object({
    search: z.string().trim().max(100).optional(),
    activeOnly: z.boolean().optional(),
  }).optional()).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const conditions = [];
    if (input?.activeOnly) conditions.push(eq(employees.isActive, 1));
    if (input?.search) {
      const term = `%${input.search}%`;
      conditions.push(or(
        like(employees.name, term),
        like(employees.employeeCode, term),
        like(employees.department, term),
        like(employees.position, term),
      )!);
    }
    return db.select().from(employees)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(employees.name));
  }),
  create: protectedProcedure.input(z.object(employeeFields)).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const [result] = await db.insert(employees).values({
      ...input,
      email: input.email || null,
      phone: input.phone || null,
      department: input.department || null,
      position: input.position || null,
      hireDate: input.hireDate || null,
    });
    return { id: Number(result.insertId) };
  }),
  update: protectedProcedure.input(z.object({
    id: z.number().int().positive(),
    ...employeeFields,
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    const { id, ...fields } = input;
    await db.update(employees).set({
      ...fields,
      email: fields.email || null,
      phone: fields.phone || null,
      department: fields.department || null,
      position: fields.position || null,
      hireDate: fields.hireDate || null,
    }).where(eq(employees.id, id));
    return { success: true };
  }),
  setActive: protectedProcedure.input(z.object({ id: z.number().int().positive(), active: z.boolean() })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database is not available");
    await db.update(employees).set({ isActive: input.active ? 1 : 0 }).where(eq(employees.id, input.id));
    return { success: true };
  }),
});
