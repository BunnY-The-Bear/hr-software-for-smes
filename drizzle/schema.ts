import { date, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/** Core user table backing the Manus OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/** Employee records are kept separate from attendance so new HR modules can reference them. */
export const employees = mysqlTable("employees", {
  id: int("id").autoincrement().primaryKey(),
  employeeCode: varchar("employeeCode", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 254 }),
  phone: varchar("phone", { length: 40 }),
  department: varchar("department", { length: 100 }),
  position: varchar("position", { length: 120 }),
  hireDate: date("hireDate", { mode: "string" }),
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const attendance = mysqlTable("attendance", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull().references(() => employees.id),
  workDate: date("workDate", { mode: "string" }).notNull(),
  status: mysqlEnum("status", ["present", "late", "absent", "leave"]).default("present").notNull(),
  checkIn: varchar("checkIn", { length: 5 }),
  checkOut: varchar("checkOut", { length: 5 }),
  note: varchar("note", { length: 240 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ employeeDayUnique: uniqueIndex("attendance_employee_day_unique").on(table.employeeId, table.workDate) }));

/** Payroll is a monthly ledger; monetary fields use whole MMK units and are manually entered. */
export const payroll = mysqlTable("payroll", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull().references(() => employees.id),
  payMonth: varchar("payMonth", { length: 7 }).notNull(),
  baseSalary: int("baseSalary").notNull(),
  allowance: int("allowance").default(0).notNull(),
  deduction: int("deduction").default(0).notNull(),
  status: mysqlEnum("status", ["draft", "paid", "void"]).default("draft").notNull(),
  note: varchar("note", { length: 240 }),
  paidAt: timestamp("paidAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ employeeMonthUnique: uniqueIndex("payroll_employee_month_unique").on(table.employeeId, table.payMonth) }));

/** App-wide daily cap shared across authenticated HR users and assistant features. */
export const aiDailyUsage = mysqlTable("ai_daily_usage", {
  usageDay: varchar("usageDay", { length: 10 }).primaryKey(),
  requestCount: int("requestCount").default(0).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = typeof employees.$inferInsert;
export type AttendanceRecord = typeof attendance.$inferSelect;
export type InsertAttendance = typeof attendance.$inferInsert;
export type PayrollRecord = typeof payroll.$inferSelect;
export type InsertPayroll = typeof payroll.$inferInsert;
