# HR Lite — Production SaaS လုံခြုံရေးအဆင်သင့်ဖြစ်မှု

**လက်ရှိအခြေအနေ: Production SaaS အဖြစ် မဖြန့်ချိသင့်သေးပါ။** HR table များတွင် organization/tenant ခွဲခြားမှုမရှိပါ။ ဝင်ရောက်ခွင့်ရသူတစ်ဦးက organization တစ်ခုတည်း၏ employee, attendance, payroll data ကို အခြား customer နှင့်ခွဲမထားဘဲ မြင်နိုင်၊ ပြင်ဆင်နိုင်သည့် အန္တရာယ်ရှိသည်။ အောက်ပါ blocker များကို ဖြေရှင်းပြီး cross-tenant tests အောင်မြင်မှသာ အများသုံး SaaS အဖြစ် စတင်သင့်သည်။

## Code review တွင် တွေ့ရှိသော အဓိကအန္တရာယ်များ

- **Critical — tenant/data isolation မရှိခြင်း။** `employees`, `attendance`, `payroll`, `hr_settings` နှင့် AI daily usage တို့တွင် organization ID သို့မဟုတ် membership relation မရှိပါ။ HR router များ၏ query များသည် global records ကို ဖတ်/ပြင်ဆင်သည်။ Tenant ID-г client input-аас шууд авах нь аюулгүй биш; authenticated membership-ээс tenant context тогтоох ёстой.
- **Critical — role authorization дутуу.** `protectedProcedure` нь зөвхөн нэвтэрсэн эсэхийг шалгадаг. HR mutation болон payroll үйлдлүүд адилхан өргөн эрхтэй. Frontend-ийн route нуух нь server authorization-ийг орлохгүй.
- **High — customer access/provisioning model тодорхойгүй.** OAuth identity үүссэн нь тодорхой customer organization-д гишүүнээр эрх авсан гэсэн үг биш. Owner bootstrap, invitation, membership, suspension, recovery горим байхгүй.
- **High — payroll хамгаалалт ба audit trail байхгүй.** Payroll унших, хадгалах, paid болгох, void хийхэд байгууллагын роль/policy, өөрчлөлтийн audit record тус тус хэрэгтэй. Payroll арифметик зөвхөн base + allowance, gross − manual deduction хэвээр байна. Tax, social security болон хөдөлмөрийн хуулийн томьёо нэмж болохгүй.
- **High — application settings болон AI quota global байна.** `hr_settings` нь `id=1` singleton; AI quota нь апп даяар өдөрт нэг мөрөөр тоолдог. SaaS-д organization тус бүрийн config болон quota/billing policy шаардлагатай.
- **Moderate — request body хэмжээ хэт том.** Express JSON болон URL-encoded parser 50 MB зөвшөөрч байна; HR API-д ийм хэмжээний payload шаардлага тогтоогоогүй.
- **Moderate — deactivation/session lifecycle.** Website employee deactivation нь HR record-д active flag солихоос цаашгүй. Ирээдүйд employee account auth идэвхжүүлэхээс өмнө deactivation, reactivation, offboarding болон session revoke бодлогыг тодорхойлох шаардлагатай. Android employee login/check-in endpoints одоогоор app router-д бүртгэлгүй бөгөөд дахин нээхгүй.

## SaaS launch-аас өмнөх шаардлагууд

### 1. Tenant загвар ба customer lifecycle — BLOCKED

- Organization/workspace schema, ownership, membership, organization status болон tenant бүрийн admin/member role-уудыг тодорхойлох.
- Workspace үүсгэх, анхны owner баталгаажуулах, invitation илгээх/хүлээн авах, role солих/хасах, customer suspend хийх процессыг тодорхойлох.
- Owner account алдагдсан үед сэргээх болон owner солих үйл явцыг тодорхойлох.
- Request-ийн tenant context-ийг verified login session ба membership-ээс гаргах; body/query/path дахь tenantId-г дангаар нь authorization гэж үзэхгүй байх.
- Зөвшөөрөгдсөн retention, export, tenant closure ба data deletion-ийн бодлогыг тогтоох.

### 2. Бүх өгөгдлийг tenant хүрээнд тусгаарлах — BLOCKED

- Employee, attendance, payroll, settings, AI quota болон ирээдүйн account/session бүртгэлд tenant foreign key, индекс, шаардлагатай composite unique key нэмэх.
- Бүх list/get/update/delete/aggregate/report/AI context query-г tenant context-аар шүүх.
- Client-аас ирсэн employee ID болон бусад record ID tenant-д харьяалагдаж буйг query/update бүрт шалгах.
- Өмнөх HR records-ийг аль workspace-д оноохыг customer owner баталж гарын үсэг зурсан migration/backfill төлөвлөгөөгөөр шийдэх.
- Shared dev/production database дээр migration ажиллуулахаас өмнө backup, rehearsal, expected row counts, rollback/forward-recovery болон downtime төлөвлөгөөг батлах.

### 3. Server-side эрх ба payroll control — BLOCKED

- Role/permission matrix: employee directory, attendance, reports, payroll view/edit/mark-paid/void, workspace settings болон invitations-д тус тус хэн эрхтэйг батлах.
- HR API бүрт tenant membership болон operation-ийн permission шалгах. UI gating-ийг дангаар нь ашиглахгүй.
- Payroll өөрчлөлтийн өмнөх/дараах утга, actor, tenant, timestamp, action-ийг audit log-д хадгалах.
- Payroll manual MMK entry, nonnegative validation, explicit arithmetic-ийн хил хязгаарыг хадгалах; statutory calculations эсвэл transfer integration нэмэхгүй.

### 4. Authentication/session/user lifecycle — BLOCKED

- OAuth identity-д workspace membership байхгүй үед default-deny хийх.
- Session expiry/revocation, user suspension, member removal, role change-ийн дараа session invalidation хийх.
- MFA/SSO шаардлага, account recovery, suspicious login alert болон support access-ийн бодлогыг тодорхойлох.
- CSRF, cookie secure/SameSite, callback state, logout, brute-force/rate limits-ийг deployment environment дээр шалгах.
- Android app-ийн employee login မလုပ်မယ့် чиглэлийг хадгалах; user အတည်ပြုချက်မရှိဘဲ employee token endpoint ပြန်မထည့်ရန်.

### 5. API abuse, input validation, transport

- JSON/form body ကို HR workload အတွက် သင့်တော်သည့် အရွယ်သို့ လျှော့ချပြီး upload လိုအပ်ချက်ကို သီးခြား route/storage မှတစ်ဆင့်သာ လုပ်ရန်.
- Login, AI, invitation, search နှင့် expensive aggregation routes အတွက် bounded shared rate limit ထားရန်; multi-instance deployment တွင် memory-only limiter မသုံးရန်.
- Zod/server schemas ဖြင့် dates, IDs, strings, monetary values, pagination နှင့် request size ကို validate လုပ်ရန်.
- HTTPS only, secure cookie, CORS allowlist, security headers, dependency patching နှင့် error response-ээс internal details ဖယ်ရှားရန်.

### 6. Data protection, secrets, operational controls

- TLS in transit, database encryption at rest, backup encryption, key access controls ба key rotation баталгаажуулах.
- Production/development secrets тусгаарлах; key/token/password-ийг Git, build output, logs болон client bundle-д оруулахгүй байх.
- Central audit/security logs-д personal/payroll data хадгалахгүй; access/retention болон incident-response runbook тодорхойлох.
- Database backup/restore-ийг production-like environment дээр турших; RPO/RTO батлах.
- Dependency vulnerability scanning, secret scanning, static analysis, DAST болон release review-ийг CI-д нэвтрүүлэх.

### 7. SaaS isolation/security verification — BLOCKED

- Tenant A-аас Tenant B-ийн employee, attendance, payroll, report, settings, AI quota болон direct-ID endpoint рүү хандах оролдлогыг denial болгох integration tests нэмэх.
- Read/write/mark-paid/void/invite/remove/role-change эрхийн тестүүдийг role matrix-ийн бүх мөрөөр ажиллуулах.
- Migration-ийг production data-ийн хуулбар дээр туршиж, row counts, uniqueness, foreign keys, rollback/forward-recovery-г шалгах.
- Independent security review, deployment health, backup/restore, rate-limit behavior болон incident response-ийг launch checklist-д батлах.

## Одоо хийсэн аюулгүй өөрчлөлт

- Express JSON болон URL-encoded request body limit-ийг 50 MB-аас 1 MB болгон бууруулав. Одоогийн HR API-д file upload route байхгүй.

## Одоогоор хийгдээгүй

Tenant schema/backfill migration, role/permission policy, organization onboarding, payroll audit log, distributed rate limit, production backup/restore verification болон SaaS deployment хийгдээгүй. Эдгээр нь data ownership, roles болон database conversion шийдвэр шаарддаг. HR Lite-г олон customer-ийн бодит өгөгдөлд нээхийн өмнө blocker-уудыг шийдэх хэрэгтэй.
