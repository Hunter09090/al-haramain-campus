# Digital Campus Management — Implementation Status

This document tracks the full requested scope. All work in this branch is a draft and is not live on the production `main` branch.

## Modules

| Module | Current branch implementation | Remaining work |
|---|---|---|
| Unified access | One verified Email/Password login; role-based routing; Admin-only portal previews | Real account tests for all four roles; inactive-role and permission-denied tests |
| Student and teacher records | Existing Admin role provisioning and Sheets-ready records | Verify actual Sheets sync schema and roster data |
| Attendance | Teacher daily attendance and comments; student/guardian visibility; Admin latest-record view | Monthly/class/date filters, attendance percentage, printable report |
| Examination | Admin schedule creation, draft/published status; student and guardian visibility; existing result entry | Subject-wise marks, total, grade/GPA calculation, mark sheet and result publication flow |
| Fees | Admin fee ledger, payment balance update, due calculation; student/guardian private view | Payment receipt, monthly dues report, fee history and reconciliation |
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

## Follow-up draft changes
- Daily attendance overview: date, class and status filters over the latest 100 records.
- Report summary: class and attendance-month filters, CSV download and print layout. Month applies only to attendance; class filters require matching className fields.
- Backup: local format validation and record-count preview only. Restore writes remain disabled pending test-dataset validation and explicit approval.
- Offline shell: cache version 27; tolerate unavailable assets and limit cache cleanup to campus caches.
- JavaScript syntax checks passed for admin-campus-management.js, admin-campus-operations.js, notice.js and sw.js. These are not browser or Firebase integration tests.

## Additional reporting and finance work
- Filtered attendance reports include attendance percentage: (present + late) / (present + late + absent); leave excluded. A zero denominator displays 0%.
- Fee records offer a printable current balance statement. This is not a transaction receipt or payment history.
- JavaScript syntax check passed for admin-campus-management.js; browser printing and live data integration remain untested.
