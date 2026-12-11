import { date, double, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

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
  // Server timestamps for app check-in/out; HH:MM fields above stay the display values.
  checkInAt: timestamp("checkInAt"),
  checkOutAt: timestamp("checkOutAt"),
  // GPS is not used in v1; these stay null until geofencing is switched on.
  checkInLat: double("checkInLat"),
  checkInLng: double("checkInLng"),
  checkOutLat: double("checkOutLat"),
  checkOutLng: double("checkOutLng"),
  accuracyM: double("accuracyM"),
  source: mysqlEnum("source", ["manual", "android"]).default("manual").notNull(),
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

/**
 * Employee login accounts for the Android app. Created by the owner/admin only;
 * there is no self-registration. Passwords are scrypt hashes, never plain text.
 */
export const employeeAccounts = mysqlTable("employee_accounts", {
  id: int("id").autoincrement().primaryKey(),
  employeeId: int("employeeId").notNull().unique().references(() => employees.id),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  mustChangePassword: int("mustChangePassword").default(1).notNull(),
  isActive: int("isActive").default(1).notNull(),
  lastLoginAt: timestamp("lastLoginAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Opaque Android session tokens; only the SHA-256 hash is stored. */
export const employeeSessions = mysqlTable("employee_sessions", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull().references(() => employeeAccounts.id),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  revokedAt: timestamp("revokedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

/** Single-row HR settings (id = 1), editable by the owner/admin. */
export const hrSettings = mysqlTable("hr_settings", {
  id: int("id").primaryKey(),
  workStartTime: varchar("workStartTime", { length: 5 }).default("09:00").notNull(),
  lateGraceMinutes: int("lateGraceMinutes").default(15).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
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
export type EmployeeAccount = typeof employeeAccounts.$inferSelect;
export type InsertEmployeeAccount = typeof employeeAccounts.$inferInsert;
export type EmployeeSession = typeof employeeSessions.$inferSelect;
export type InsertEmployeeSession = typeof employeeSessions.$inferInsert;
export type HrSettings = typeof hrSettings.$inferSelect;
export type InsertHrSettings = typeof hrSettings.$inferInsert;
