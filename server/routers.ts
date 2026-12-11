import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { employeesRouter } from "./hr/employees";
import { attendanceRouter } from "./hr/attendance";
import { payrollRouter } from "./hr/payroll";
import { reportsRouter } from "./hr/reports";
import { aiRouter } from "./hr/ai";
import { accountsRouter } from "./hr/accounts";
import { employeeAuthRouter } from "./hr/employeeAuth";
import { checkinRouter } from "./hr/checkin";
import { settingsRouter } from "./hr/settings";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  employees: employeesRouter,
  attendance: attendanceRouter,
  payroll: payrollRouter,
  reports: reportsRouter,
  ai: aiRouter,
  accounts: accountsRouter,
  employeeAuth: employeeAuthRouter,
  checkin: checkinRouter,
  settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
