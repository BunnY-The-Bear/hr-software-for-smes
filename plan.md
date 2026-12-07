# HR Lite — Implementation & Design Plan

## Scope and architecture

Extend the existing database-backed HR app with two independent modules: **Monthly Reports** and **Payroll**. Keep the existing employee directory and attendance workflows intact. Use React/TypeScript, Express/tRPC and additive Drizzle migrations. Restrict report/payroll data procedures to authenticated users using the existing Manus OAuth session. Preserve the database connection pool's idle handling.

The Monthly Reports page accepts a month and summarizes attendance counts by status, active headcount, per-employee attendance and payroll totals for the selected period. Attendance metrics come from saved daily attendance records. Payroll is a monthly register with employee, base salary, allowance, manual deduction, gross pay, net pay and a draft/paid state. Gross = base salary + allowance; net = gross - manually entered deduction. Do not infer overtime, absent-day penalties, income tax, social security, exchange rates, or labor-law rules; show a clear note that deductions are manually entered and legal/statutory calculations are not included. Default display currency is MMK, with no currency conversion. One employee has one payroll record per month. Preserve past payroll by using a soft void/status rather than delete. Reports should be read-only aggregations, not generated payroll calculations beyond the explicit arithmetic above. No payment transfer integration is in scope.

Keep Payroll and Reports separate from Employee and Attendance modules. Make payroll records reference employees, with a unique employee/month key. A payroll procedure provides filtered list, create/update and mark-paid actions. Monthly report procedures return one aggregate and per-employee summaries from the selected YYYY-MM month. Validate dates, nonnegative monetary inputs and bounded strings server-side. UI should show clear no-data states and totals, allow searching/filtering, and prevent accidental duplicate monthly entries.

## Project structure

- `client/src/pages/Home.tsx`: overview dashboard.
- `client/src/pages/Employees.tsx`, `Attendance.tsx`: existing independent workflows.
- `client/src/pages/Payroll.tsx`: monthly payroll register and editor.
- `client/src/pages/Reports.tsx`: monthly report filters and summaries.
- `client/src/components/hr/HRShell.tsx`: modular navigation.
- `drizzle/schema.ts`, `drizzle/*.sql`: additive payroll schema.
- `server/hr/payroll.ts`, `server/hr/reports.ts`: protected module APIs.
- `server/routers.ts`: register module routers.
- `client/public/manus-routes.json`: source-of-truth browser routes.

## Design direction — Lotus Afterhours

Use the approved deep lotus plum (`#5A4268`) and warm ivory (`#F5EFE4`) palette, with clean ledger tables, labeled status chips, clear Burmese labels and Myanmar-friendly typography. Keep the desktop navigation rail and responsive mobile menu. Money totals should use tabular figures, distinguish net and gross, and render MMK clearly. Add brief motion only for dialogs and feedback; honor reduced-motion preferences.
