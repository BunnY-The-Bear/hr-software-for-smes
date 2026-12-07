# HR Lite — Implementation & Design Plan

## Scope and architecture

Maintain the database-backed HR app with independent employee directory, attendance, monthly reports and payroll modules. Use React/TypeScript, Express/tRPC and additive Drizzle migrations. Restrict HR procedures to authenticated users using the existing Manus OAuth session. Preserve the database connection pool's idle handling.

The Monthly Reports page accepts a month and summarizes attendance counts by status, active headcount, per-employee attendance and payroll totals for the selected period. Attendance metrics come from saved daily attendance records. Payroll is a monthly register with employee, base salary, allowance, manual deduction, gross pay, net pay and a draft/paid state. Gross = base salary + allowance; net = gross - manually entered deduction. Do not infer overtime, absent-day penalties, income tax, social security, exchange rates, or labor-law rules; show a clear note that deductions are manually entered and legal/statutory calculations are not included. Default display currency is MMK, with no currency conversion. One employee has one payroll record per month. Preserve past payroll by using a soft void/status rather than delete. Reports should be read-only aggregations, not generated payroll calculations beyond the explicit arithmetic above. No payment transfer integration is in scope.

Keep Payroll and Reports separate from Employee and Attendance modules. Payroll records reference employees with a unique employee/month key. Payroll procedures provide filtered list, create/update and mark-paid actions. Monthly report procedures return aggregate and per-employee summaries from the selected YYYY-MM month. Validate dates, nonnegative monetary inputs and bounded strings server-side. UI shows clear no-data states and totals, allows searching/filtering, and prevents accidental duplicate monthly entries.

## Embedded HR Assistant

Add an **in-app assistant** inside the authenticated HR workspace (not a separate AI app). It answers brief HR Lite usage questions and questions about the selected month's attendance aggregates. It can suggest only employee department and position from a short user description. The user must explicitly apply those two suggestions to the form and still review/save the record; AI never saves a form automatically.

Use the enabled Manus AI project service from the server only (`MANUS_API_URL` and `MANUS_API_KEY`); never expose the key in frontend code. Require the existing authenticated user for every procedure. Do not send database employee names, email addresses, phone numbers, individual payroll amounts or other employee records to the model. For Q&A send only aggregate attendance counts, selected month and the current question. For form drafting send only the text entered into the AI helper—not the employee form's name, employee code, phone, email, date or payroll information. Show an explicit warning not to include personal information. Keep completions concise plain text and avoid a large parser dependency in the main application bundle.

Enforce a database-backed, atomic **five-request total application cap per Asia/Yangon calendar day**, shared across all signed-in users and both the Q&A/draft modes. Reserve a slot before calling Manus AI; failures/timeouts consume a slot rather than permitting unbounded retries. Limit each user prompt to 500 characters and each completion to 400 tokens. Show remaining requests and a clear limit/service error; do not automatically retry. Use only aggregate attendance context; the assistant must not provide legal, labor-law, tax, social-security, payroll deduction, medical, hiring or disciplinary decisions. Do not allow AI to set salary, compute statutory formulas, change payroll entries or mark payroll paid.

Manus AI requests use the project's monthly AI allowance and can draw from its paid WebDev balance once the allowance is exhausted. The app's daily request limit bounds call count but does **not** guarantee zero cost. Disclose this beside the AI input; do not describe it as permanently free. No background/batch AI calls, external model key, public AI endpoint, or AI payroll processing.

## Project structure

- `client/src/pages/Home.tsx`: overview dashboard.
- `client/src/pages/Employees.tsx`, `Attendance.tsx`: existing independent workflows; employee creation has the reviewed AI suggestion affordance.
- `client/src/pages/Payroll.tsx`: monthly manual-MMK payroll register/editor.
- `client/src/pages/Reports.tsx`: monthly report filters and summaries.
- `client/src/components/hr/HRShell.tsx`: modular navigation and workspace shell.
- `client/src/components/hr/HRAssistant.tsx`: global embedded assistant drawer and shared daily usage display.
- `drizzle/schema.ts`, `drizzle/*.sql`: additive HR schemas and application/day AI quota counter.
- `server/hr/`: protected APIs for each separate HR module and AI service.
- `server/routers.ts`: register module routers.
- `client/public/manus-routes.json`: source-of-truth browser routes.

## Design direction — Lotus Afterhours

Use the approved deep lotus plum (`#5A4268`) and warm ivory (`#F5EFE4`) palette, with clean ledger tables, labeled status chips, clear Burmese labels and Myanmar-friendly typography. Keep the desktop navigation rail and responsive mobile menu. Money totals use tabular figures, distinguish net and gross, and render MMK clearly. The Assistant uses a compact floating launcher opening an in-app side panel, short suggested prompts, a shared daily counter and cost/privacy disclosure; it must not obscure mobile form actions. AI suggestions are clearly labeled and reviewed before applying. Add brief motion only for dialogs and feedback; honor reduced-motion preferences.
