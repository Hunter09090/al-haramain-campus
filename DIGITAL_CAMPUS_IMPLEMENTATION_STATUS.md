# Digital Campus Management — Implementation Status

This document tracks the full requested scope. All work in this branch is a draft and is not live on the production `main` branch.

## Modules

| Module | Current branch implementation | Remaining work |
|---|---|---|
| Unified access | One verified Email/Password login; role-based routing; Admin-only portal previews | Real account tests for all four roles; inactive-role and permission-denied tests |
| Student and teacher records | Existing Admin role provisioning and Sheets-ready records | Verify actual Sheets sync schema and roster data |
| Attendance | Teacher daily attendance and comments; student/guardian visibility; Admin latest-record view | Monthly/class/date filters, attendance percentage, printable report |
| Examination | Admin schedule creation, draft/published status; student and guardian visibility; existing result entry | Subject-wise marks, total, grade/GPA calculation, mark sheet and result publication flow |
| Fees | Admin fee ledger with incremental payments, per-payment history, printable transaction receipts, current balance statements; student and linked guardian views show their own fee ledger and can print receipts | Monthly dues report and reconciliation; historical transactions entered before paymentHistory was introduced cannot be reconstructed automatically |
| Notices | Existing Admin notice CRUD and public notice page | Portal-targeted notices and in-app unread state |
| Reports | Initial Admin summary for students, teachers, exams, results, attendance and due fees | Class/date/month filters, CSV/PDF export and richer trend reporting |
| Backup | Admin-only JSON export of campus collections plus single-document settings/stats | Restore import with validation, preview, duplicate handling and explicit confirmation |

## Data and security boundaries

- `exams`: published schedules are readable publicly; draft schedules are limited to Admins and teachers assigned to the class; only Admins write.
- `fees`: Admins manage records; only the matching active student and their explicitly linked guardian can read a fee record.
- `attendance`: existing rules restrict reads to Admins, the student, linked guardian, and assigned teacher; assigned teachers record attendance for their classes.
- The draft Firestore Rules are not deployed by GitHub Pages. Review and deploy them separately only after emulator or equivalent permission tests.

## Release gates

1. Source, architecture, and site validation must pass on the final PR head.
2. Test Admin, Teacher, Student, and Parent accounts against the real Firebase project.
3. Verify positive and negative Firestore permission cases, including inactive roles, unassigned classes, unrelated guardians and multiple linked children.
4. Test Android/mobile layouts and PWA cache refresh.
5. Review the backup contents and test restore against a non-production test dataset before enabling restore.
6. Merge only after review and explicit approval. Production `main` remains unchanged until then.

## Free-tier operating policy

- Keep the public site on GitHub Pages free hosting.
- Keep Firebase on the no-cost Spark plan; use only features and quotas available without billing.
- Do not add paid plugins, premium themes, paid APIs, paid hosting, or services that require a subscription.
- If a feature cannot operate within free-tier limits, document the limitation and propose a no-cost alternative before implementation.

## Follow-up draft changes
- Daily attendance overview: date, class and status filters over the latest 100 records.
- Report summary: class and attendance-month filters, CSV download and print layout. Month applies only to attendance; class filters require matching className fields.
- Backup: local format validation and record-count preview only. Restore writes remain disabled pending test-dataset validation and explicit approval.
- Offline shell: cache version 28; tolerate unavailable assets and limit cache cleanup to campus caches.
- JavaScript syntax checks passed for admin-campus-management.js, admin-campus-operations.js, notice.js and sw.js. These are not browser or Firebase integration tests.

## Additional reporting and finance work
- Filtered attendance reports include attendance percentage: (present + late) / (present + late + absent); leave excluded. A zero denominator displays 0%.
- Fee records offer a printable current balance statement and, for newly recorded payments, an individual transaction receipt and payment history.
- JavaScript syntax check passed for admin-campus-management.js; browser printing and live data integration remain untested.


## Latest finance and student portal work
- Admin fee payments are now incremental: each new collection appends a dated payment entry with amount, reference/method, recorder, cumulative paid amount and remaining balance.
- Admin can expand each fee record to review payment history and print a receipt for an individual transaction.
- Student dashboard and linked guardian portal show fee balances, payment history and individual printable receipts.
- Existing fee records without a paymentHistory array remain readable; old aggregate paid balances are not converted into invented historical transactions.
- Receipt layouts use browser print/PDF only; no paid PDF service is required.
- Changes are committed to `campus-roster-search`; production `main` has not been changed. Student/guardian receipt rendering and real Firebase reads/writes still require account-based browser testing.

## Google Drive image-link compatibility
- Added a shared Drive image URL resolver for `/file/d/FILE_ID/view`, `open?id=FILE_ID`, `uc?id=FILE_ID`, thumbnail links and bare file IDs.
- Admin gallery, student photo, teacher photo, student profile, dashboard, public gallery and public roster image rendering now try Drive thumbnail, view and Googleusercontent delivery endpoints in sequence when an image fails to load.
- Admin image-link fields now explain that Google Drive sharing must be set to Anyone with the link / Viewer. The original share URL is retained in the record; the display URL is normalized at render time.
- Homepage image handling also retries alternate Drive endpoints. Service-worker cache is bumped to v29 and includes the shared resolver.
- Drive files still must be image files and individually shared as Viewer. A public sharing setting cannot make a deleted, restricted, non-image, or quota-blocked file display; such files need a direct image host or re-upload.
- Browser tests against representative real Drive files and mobile devices remain required before treating the change as fully verified.


## Professional visual and motion refinement (27 December 2026)
- Restored the complete public teacher-directory workflow after the previous Drive-image change accidentally truncated the script. The verified JSON register, search, category filters, optional Google Sheets source, and optional Firestore live sync are retained.
- Public teacher photos now accept Google Drive share links and bare Drive file IDs, with thumbnail, view, and Googleusercontent fallback endpoints.
- Added a shared, lightweight motion layer to the professional design system used across the standalone pages: subtle page entrance, hero image drift, hover lift, image zoom, and progressive scroll-linked reveals.
- Scroll-linked animation is progressive enhancement; browsers without support keep content visible. Reduced-motion preferences disable nonessential motion.
- Remaining release gates: real Drive-file image tests, authenticated Admin/Teacher/Student/Guardian workflow tests, Firestore Rules emulator/permission tests, and responsive/PWA checks on physical devices. These require browser/device and Firebase project access and are not represented as completed here.


## Role-based login and Admin workspace correction (27 December 2026)

- Unified login now respects the requested portal instead of allowing an unrelated role to redirect the user to Admin.
- The designated active Admin UID uses Email/Password and can open Admin, Teacher, Student and Guardian workspaces. Admin access is verified from the active `admins/{uid}` document, never by Gmail domain or email text alone.
- Teacher access is Email/Password only and requires an active `teacherAccounts/{uid}` record whose email matches the signed-in account.
- Student and Guardian access supports Email/Password and Google. Google access requires an active student record or an active guardian link for the authenticated UID; unapproved Google accounts are signed out instead of receiving a public student workspace.
- Legacy Teacher and Student login URLs continue to route to the unified role-aware login.
- Restored the Teacher academic desk: active teachers load their assigned classes; Admin loads all active classes and can save attendance/comments and results using existing Admin-authorized Firestore Rules.
- Admin can review all guardian-linked children, all attendance records and all student results from the corresponding workspaces.
- Service worker cache advanced to v31.

### External Firebase release checks still required

- Enable Google as an Authentication provider in Firebase Console and add the GitHub Pages domain to Authorized domains.
- Confirm the designated Admin Auth UID is the intended account and has an active `admins/{uid}` role.
- Ensure every Teacher has an active `teacherAccounts/{uid}` document with the same email as Firebase Authentication and assigned classes.
- Link each Student UID in `students/{uid}`; link each Guardian's Google/Email Auth UID through an active `guardianLinks` record.
- Test real Admin, Teacher, Student and Guardian accounts. GitHub Actions can validate source and architecture, but cannot sign into the private Firebase project or deploy Firebase Console settings.
