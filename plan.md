# HR Lite — Implementation & Design Plan

## Scope and architecture

Deliver the first usable release of an HR management app focused on two independently organized modules: **Employee directory** and **Attendance**. Employee data and daily attendance must persist in the managed MySQL database. Use the existing React + TypeScript + Tailwind client, Express/tRPC backend and Drizzle schema. Keep all HR procedures protected by the starter's authenticated-user middleware, and rely on the starter's real Manus OAuth session rather than a demo user or bypass. Extend the existing database connection pool in `server/db.ts`; do not replace its idle-connection handling. Add employee and attendance tables additively, with attendance unique by employee/date, then expose validated CRUD/list procedures in focused backend modules. Keep UI modules/routes separable so later Leave, Payroll, Approval and Reports modules can be added without coupling their data or controls to the current two modules.

The core screens are an overview dashboard, searchable/filterable Employee directory, employee create/edit/detail states, and an Attendance register filtered by date/name/status with a per-day status control. The overview summarizes the selected day's headcount and attendance statuses. Support mobile-width use with responsive layout and clear empty/loading/error states. Use Burmese UI labels and Myanmar-friendly font rendering; format work dates consistently. Initial release does not include payroll calculations, leave approvals, biometric clocks, or employee self-service.

## Project structure

- `client/src/pages/Home.tsx`: HR shell and overview/module composition.
- `client/src/components/hr/`: reusable HR navigation, stats, filters, tables and dialogs.
- `client/src/pages/` (or focused module components): Employee and Attendance views, kept distinct.
- `drizzle/schema.ts`, `drizzle/*.sql`: additive employee and attendance schema.
- `server/db.ts`: typed database operations for employees and attendance.
- `server/routers.ts` and focused `server/hr/` modules: protected, input-validated API procedures.
- `public/manus-routes.json`: source-of-truth route manifest for app pages.

## Design direction — Lotus Afterhours

### Design movement
A contemporary editorial operations console: structured like a trusted HR ledger, with warm Burmese character and a restrained craft aesthetic.

### Core principles
- Make daily HR tasks immediately scannable; prioritize the employee and date/status facts people act on.
- Use strong hierarchy and calm whitespace rather than crowded admin grids.
- Distinguish states by both color and text so attendance is readable at a glance.
- Keep navigation and data models modular to welcome future HR functions.

### Color philosophy
Use deep lotus plum (`#5A4268`) for the brand anchor and warm ivory (`#F5EFE4`) to make the ledger-like interface feel composed rather than sterile. Pair these with soft lilac, muted green and amber state accents; reserve red for exceptions. Maintain readable contrast.

### Layout paradigm
A slim fixed-feeling left navigation rail on desktop, with an editorial page header and content flowing into a wide primary work area; collapse navigation to a compact mobile menu. Overview uses a small row of KPI cards followed by a wide attendance focus rather than a centered generic dashboard grid.

### Signature elements
- A discreet lotus-ring logomark paired with the HR Lite wordmark.
- Fine ledger rules and compact section labels to reinforce orderly records.
- Rounded status chips with explicit Burmese labels, not color-only dots.

### Interaction philosophy
Actions are contextual and low-friction: search and filters remain near the list they control; add/edit forms appear in clear dialogs; attendance changes provide immediate visual feedback and a toast. Ask for confirmation before destructive employee removal and prefer deactivation to preserve historical attendance.

### Animation
Use brief 140–200ms opacity/translate transitions for menus, dialogs and row feedback. Avoid motion on data updates that obscures table scanning. Honor reduced-motion preferences.

### Typography system
Use Noto Sans Myanmar for Burmese text with a system sans fallback for Latin/numbers. Use a clear hierarchy: bold 24–30px page titles, 14–16px body labels, and compact but legible 12–13px metadata. Keep tabular figures aligned for times and counts.

### Brand essence
A lightweight, dependable HR desk for small teams that keeps people records and attendance together without turning into a bulky HR suite. Personality: calm, precise, approachable.

### Brand voice
Headlines and actions are concise and task-oriented, with a warm but professional Burmese tone. Examples: “ဒီနေ့ တက်ရောက်မှု” and “ဝန်ထမ်းအသစ် ထည့်ရန်”.

### Wordmark & logo
A custom lotus-inspired ring motif formed from three fine overlapping petal strokes, beside “HR Lite” in a confident, clean wordmark.

### Signature brand color
Lotus plum `#5A4268`.
