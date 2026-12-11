# HR Lite delivery outcomes

- [x] **Employee directory and employee records** — Provide an employee list that can be searched, viewed, added, edited, and managed for active/inactive status. Provide a view of each employee's basic personal and employment information. Persist these records in the project database and restrict data procedures to authenticated users.

- [x] **Daily attendance register** — Record daily attendance and allow records to be viewed by day and by employee. Attendance records must be searchable/filterable by date, employee, and attendance status, with persisted changes and clear status labels.

- [x] **Monthly attendance report** — Let the user select a month and show attendance counts by status, active headcount, and attendance summaries per employee using saved daily attendance records. Include clear no-data states and totals.

- [x] **Monthly payroll register** — Maintain one payroll entry per employee per month with base salary, allowance, manually entered deduction, gross pay, net pay, and draft/paid state. Calculate gross as base salary plus allowance and net as gross minus the manual deduction; validate nonnegative monetary values and prevent duplicate employee/month entries. Display MMK by default, retain prior periods, and avoid deleting payroll history.

- [x] **Payroll calculation boundaries** — Clearly state that deductions are manual and that tax, social-security, overtime, attendance-based salary penalties, labor-law formulas, currency conversion, and payment transfers are not automatically calculated or performed.

- [x] **Extensible HR module structure** — Organize employee and attendance capabilities as separate modules so future leave, payroll, approvals, and reporting functionality can be added independently without entangling current screens or data.

- [x] **Usable responsive HR workspace** — Provide an overview of attendance and employee activity, clear loading/empty/error feedback, and a responsive interface with Burmese labels and the approved Lotus Afterhours styling.

- [x] **Operational checks and saved delivery** — Configure the managed development process and route manifest; run type/build checks and verify migrations, runtime, and health endpoint without writing or deleting managed HR data; save the finished change as a project checkpoint.

- [x] **Embedded HR AI Assistant and shared daily cap** — Provide an in-app assistant for signed-in HR users; answer in Burmese (or English when asked in English) using only the selected month's aggregate attendance context, without sending employee names, email addresses, phone numbers, payroll values, or records to the model. Add optional AI suggestions for employee department and position from a short description, and only apply those two fields when the user explicitly requests the suggestion; never save the form automatically. Limit both assistant and form-draft calls together to five per Asia/Yangon calendar day across the app, reject requests after the cap, show remaining usage, limit user input to 500 characters and model output to 400 tokens. Keep Manus credentials server-side. Disclose that the project's monthly AI allowance is used and that paid WebDev balance could be charged after it is exhausted; do not guarantee free usage. Do not enable AI tax, social-security, labor-law, payroll, salary, payment or deduction formulas, or automatically set/mark payroll data.

## Android check-in/out

- [x] **Phase 1 backend** — Owner-created employee login accounts (temporary
  password, forced change, reset/disable, admin-only), Bearer session tokens
  stored hashed, employee login with rate limiting, server-timestamp
  check-in/out with present/late from owner settings (09:00 + 15 min grace
  defaults), duplicate/absent/leave conflict handling, own history, and the
  `attendance.todayBoard` live-status query. GPS is not collected in v1;
  nullable location fields are in place for later geofencing.
- [ ] **Phase 2 web UI** — Account management on the Employees page, live
  today board on the Attendance page, settings UI.
- [ ] **Phase 3 Android app** — Login, forced password change, check in/out,
  my history; confirm the public HTTPS server address before building.

## Production SaaS readiness

- [ ] **Tenant-isolated SaaS security** — Before onboarding multiple organizations, define workspace ownership, membership and role permissions; derive tenant context from authenticated membership; tenant-scope employee, attendance, payroll, reports, settings and AI quota queries; define invitation, suspension, session revocation, audit and retention policies; backfill existing data only under an approved migration/backup plan; add cross-tenant and role authorization tests; verify backup/restore and production operations. See `docs/SAAS_SECURITY_READINESS.md`. Do not publish as a multi-tenant HR SaaS or apply tenant migrations until these blockers are resolved.
- [x] **Basic request-size hardening** — Limit global JSON and URL-encoded request bodies to 1 MB because current HR APIs do not accept file uploads.
