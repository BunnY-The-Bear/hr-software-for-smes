# HR Lite delivery outcomes

- [x] **Employee directory and employee records** — Provide an employee list that can be searched, viewed, added, edited, and managed for active/inactive status. Provide a view of each employee's basic personal and employment information. Persist these records in the project database and restrict data procedures to authenticated users.

- [x] **Daily attendance register** — Record daily attendance and allow records to be viewed by day and by employee. Attendance records must be searchable/filterable by date, employee, and attendance status, with persisted changes and clear status labels.

- [x] **Monthly attendance report** — Let the user select a month and show attendance counts by status, active headcount, and attendance summaries per employee using saved daily attendance records. Include clear no-data states and totals.

- [x] **Monthly payroll register** — Maintain one payroll entry per employee per month with base salary, allowance, manually entered deduction, gross pay, net pay, and draft/paid state. Calculate gross as base salary plus allowance and net as gross minus the manual deduction; validate nonnegative monetary values and prevent duplicate employee/month entries. Display MMK by default, retain prior periods, and avoid deleting payroll history.

- [x] **Payroll calculation boundaries** — Clearly state that deductions are manual and that tax, social-security, overtime, attendance-based salary penalties, labor-law formulas, currency conversion, and payment transfers are not automatically calculated or performed.

- [x] **Extensible HR module structure** — Organize employee and attendance capabilities as separate modules so future leave, payroll, approvals, and reporting functionality can be added independently without entangling current screens or data.

- [x] **Usable responsive HR workspace** — Provide an overview of attendance and employee activity, clear loading/empty/error feedback, and a responsive interface with Burmese labels and the approved Lotus Afterhours styling.

- [x] **Operational checks and saved delivery** — Configure the managed development process and route manifest; run type/build checks and verify migrations, runtime, and health endpoint without writing or deleting managed HR data; save the finished change as a project checkpoint.
