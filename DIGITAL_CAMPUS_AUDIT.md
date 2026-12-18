# Al-Haramain Model Madrasa — Digital Campus Audit

Audit date: 18 December 2026  
Audited repository: https://github.com/Hunter09090/al-haramain-campus  
Production branch: `main`  
Working branch: `digital-campus-upgrade`

## Scope and preservation rules

The approved target is a full bilingual (Bangla + English) Digital Campus for administrators, teachers, students and guardians.

Non-negotiable constraints:
- Preserve all existing institutional information, photos, contact numbers, Firebase data collections, URLs and working features.
- Do not delete existing files. Prefer additive changes and backward-compatible updates.
- All currently published contact numbers are intentional and must remain unchanged.
- Keep production `main` untouched until the upgrade has been reviewed and tested.
- Do not claim a feature is working merely because its source file exists. Verify it against the live Firebase project and real user roles.

## Changes already made on this branch

1. Moved the homepage important-notice alert from directly below the header into the mid-page updates section, immediately before the existing WhatsApp notice-group card (between Achievements and Gallery).
2. Added responsive styling for the notice panel in `theme.css`.
3. Bumped the service-worker cache version to v4 and added `home-notice.js` and `stats.js` to the app shell.
4. No phone number, existing notice data, image, section content or existing file was deleted or changed.

## Existing capabilities found in source

| Area | Source evidence | Audit status |
|---|---|---|
| Public homepage, institutional information, departments, achievements, gallery and contact | `index.html`, `script.js` | Implemented in source; visual regression test pending |
| Public notices and important notice preview | `notice.html/js`, `home-notice.js`, `admin-notices.html/js` | Implemented in source; Firebase end-to-end test pending |
| Admin authentication and dashboard counters | `admin.html/js` | Implemented in source; role and live account test pending |
| Online admission form | `admission.html/js` | Implemented in source; submission and admin review test pending |
| Admission review/status management | `admin-admissions.html/js` | Implemented in source; live test pending |
| Student/teacher shared sign-in and campus landing page | `login.html`, `dashboard.html/js` | Implemented in source; no self-registration flow found |
| Student-owned result lookup | `result.html/js`, `admin-results.html/js` | UID-scoped design present; live Rules/index test pending |
| Class timetable viewing and Admin management | `routine.html/js`, `admin-routine.html/js` | Implemented in source; live test pending |
| Teacher directory and private/public profile separation | `teachers.html/js`, `teacher-management.html/js` | Implemented in source; publication and privacy test pending |
| Limited public student ID cards | `admin-students.html/js`, Firestore Rules | Implemented in source; public disclosure test pending |
| Aggregate public statistics | `stats.js`, Firestore Rules | Implemented in source; Firestore Timestamp rendering corrected on this branch; live data validation pending |
| PWA metadata and offline shell | `manifest.json`, `sw.js` | Present; install/update/offline tests pending |
| Firestore access controls | `firestore.rules` | Rules source present; deployment status must be verified separately |

## Findings and risks

### P0 — Production and data safety
- GitHub Pages deployment does not deploy Firestore Rules. The repository documentation explicitly requires publishing `firestore.rules` separately in Firebase. Verify the deployed rules before enabling broader access.
- Admin authorization depends on manually provisioned `admins/{uid}` documents. Confirm that only approved staff UIDs have such records.
- The public `publicStudentCards` collection must remain limited to approved ID-card fields. Never expose guardian phone numbers, home addresses, birth dates, private student records or result data there.
- Admission documents contain personal information. Keep reads and updates restricted to admins.
- Before schema or Rules changes, export/backup Firestore data and retain a rollback point.

### P1 — User access and academic workflows
- The current portal login is a shared email/password sign-in for approved students and teachers. No public self-registration or account recovery flow was found in `login.html`.
- The portal landing page identifies an Admin shortcut by checking the Admin document, but no distinct Guardian portal or verified guardian-to-student relationship was found.
- Result lookup is scoped by the signed-in Firebase UID. Admin entry requires the UID copied from Firebase Authentication, which is operationally fragile and should be replaced with a safer student-account linking workflow.
- Routine viewing requires authentication. Verify whether guardians should see a child's timetable and define explicit guardian permissions before adding that feature.
- Attendance, fee ledger/receipts, guardian messaging and a full student profile are not established as complete features in the audited source. Treat them as new modules, not already-delivered functionality.

### P1 — Bilingual experience
- The audited public pages predominantly contain fixed Bangla content. A complete, site-wide Bangla/English language switch with translated navigation, forms, notices, validation messages, dates and portal labels was not found.
- Do not auto-translate user-submitted notices or institutional names. Provide separate Bangla and English fields for content that must be bilingual.
- Preserve Bangla as the default language and remember the visitor's explicit language choice only after the language switch is implemented and tested.

### P2 — Maintainability and quality
- Firebase project configuration is repeated across multiple modular JavaScript files, while legacy pages also use Firebase Compat SDK. This is maintainable only with strict version/configuration discipline; consolidate gradually without breaking legacy pages.
- Homepage statistics read Firestore aggregate values. The timestamp renderer now supports Firestore Timestamp objects as well as legacy date strings/numbers; verify this against live records and retain the missing-document fallback.
- The homepage has a separate inline Service Worker registration while shared page utilities also register the worker. Consolidate only after confirming every page's offline behavior.
- Google Drive-hosted image thumbnails depend on sharing and delivery behavior. Audit every image URL and add safe fallbacks; do not replace or remove institutional photos without approval.
- Check page titles, headings, canonical URLs, keyboard focus, contrast, mobile overflow, loading states and broken links across every public and Admin page.

## Recommended implementation order

### Phase 1 — Baseline and safety
- Capture a production snapshot and verify the working branch is isolated.
- Inventory every HTML page, script, stylesheet, asset, Firebase collection and Rules match.
- Verify the live project ID, authorized domains, Admin UID provisioning and deployed Firestore Rules.
- Run a read-only backup/export before any database migration.

### Phase 2 — Stabilize existing modules
- Test Admin login, each management screen, public notices, admission submission/review, teacher publication, student ID lookup, results and routines.
- Fix only reproducible defects, retaining existing data shapes and routes.
- Add validation, loading/empty/error states and mobile usability improvements.
- Verify PWA install, update and offline behavior on Android and desktop.

### Phase 3 — Bilingual public website
- Implement a consistent Bangla/English language selector.
- Translate all public navigation, sections, labels, forms, notices UI, accessibility text and metadata.
- Add bilingual content fields to Admin forms without overwriting existing Bangla records.
- Test language persistence and direct links in both languages.

### Phase 4 — Roles and family access
- Define Admin, Teacher, Student and Guardian roles with least-privilege access.
- Build an invitation/approval-based account provisioning workflow; do not allow arbitrary users to self-assign roles.
- Link guardian accounts to verified student records with explicit consent and Admin approval.
- Add guardian dashboard views for only their linked children.

### Phase 5 — Academic operations
- Complete student master records and enrollment workflow.
- Improve result entry, bulk import, report cards and controlled publication.
- Complete timetable creation and publishing.
- Add attendance register and monthly summaries.
- Add fee ledger, payment recording and printable receipts only after the institution approves the accounting workflow.

### Phase 6 — Launch readiness
- Test each role with separate test accounts.
- Run Firestore Rules tests for allowed and denied reads/writes.
- Check all pages at common Android, tablet and desktop widths.
- Validate accessibility, SEO, page performance, image loading, PWA and offline fallback.
- Review the full diff, merge only after approval, then deploy and verify production.

## Acceptance criteria

The upgrade is complete only when:
- Existing content, images, contact numbers, links and records are preserved.
- No existing file has been deleted.
- All four roles work with correctly scoped access.
- Both languages are complete across public and authenticated experiences.
- Admin can safely manage approved academic data.
- Guardians can see only their linked children's permitted information.
- Result and admission personal data are not publicly readable.
- Every major workflow passes a real-device end-to-end test.
- PWA update and offline behavior are verified.
- Production deployment has been reviewed and approved.

## Current completion statement

The notice relocation and supporting cache/style changes are committed to the isolated working branch. This is not a claim that the full Digital Campus upgrade is complete. The remaining phases require a complete file inventory, live Firebase verification, role/account decisions and end-to-end testing.


## Additional implementation on the working branch (18 December 2026)

### Guardian access and attendance — source implementation added
- Added `guardianLinks/{guardianUid}_{studentUid}` as an Admin-managed relationship record. Guardian reads are scoped to records whose `guardianUid` matches the signed-in UID.
- Added `attendance/{studentUid}_{YYYY-MM-DD}` with Admin-only writes and reads limited to Admin, the matching student UID, or a guardian with an active explicit link.
- Added `admin-campus-operations.html/js/css` and an Admin Dashboard entry for creating/revoking guardian links and recording/deleting attendance.
- Added `guardian-portal.html/js` to show only linked children and their attendance.
- Added `student-attendance.html/js` for a student to view their own attendance.
- Added the new pages and assets to the service-worker app shell; cache version is now v5.
- No old file was deleted and no contact number was changed.

### Important operational limits
- Guardian and student Firebase Authentication accounts must already exist. This branch does not create accounts, verify identity documents, or send invitations.
- Admin must obtain and verify the guardian UID and student's Firebase Auth UID before creating a link. A wrong UID can disclose attendance to the wrong account; the UI warns about this.
- Teacher attendance marking is not enabled. Existing teacher records do not establish a verified Firebase UID-to-teacher relationship, so granting write access to all signed-in users would be unsafe.
- New Firestore Rules are only source code in this repository. They must be reviewed, tested and deployed separately in Firebase Console/CLI. GitHub Pages does not deploy Firestore Rules.
- The full bilingual experience, verified teacher role, self-service account recovery/provisioning, fees, complete student master records and production end-to-end tests remain outstanding.

### Verification status
- Source changes are committed to the isolated branch.
- No live Firebase write/read test, emulator Rules test, browser visual test, Android install/offline test or production deployment has been performed in this session.

- GitHub Actions source-validation workflow completed successfully on commit `b412525b70effcbef9b27d5719bf92951e67e09b`: all repository JavaScript files passed `node --check`, and all JSON files parsed successfully. This does not validate Firestore Rules semantics or live Firebase behavior.

- Treat these new modules as implementation-ready source pending Rules deployment and role-account verification, not as a confirmed live service.


## Professional website structure — current work (18 December 2026)

The priority has been explicitly shifted to establishing the professional website structure before completing every workflow integration.

### Architecture and visual foundation added
- Added `WEBSITE_ARCHITECTURE.md` defining the public site, Admin workspace, Teacher workspace, Student workspace and Guardian workspace, including route/access expectations and implementation order.
- Added `campus-navigation.json` as a central route and role map.
- Added `professional-design-system.css` with shared institutional colors, typography, layout widths, cards, buttons, forms, focus states, responsive behavior and reduced-motion support.
- Applied the shared stylesheet to all 37 standalone HTML routes, including the new campus gateway; shared HTML partials are excluded because they are not standalone pages.
- Updated the homepage navigation to include key institutional routes and route the portal link to the new Campus Portal gateway.
- Added `campus-portal.html`, a professional entry page with separate Admin, Teacher, Student and Guardian entry cards. It transparently states that Teacher/Student/Guardian currently share the approved login entry and that separate role dashboards remain future work.
- Grouped Admin dashboard modules into Website/Communications and Student/Academic management areas.
- Updated the PWA cache to v6 and included the shared design system and central navigation map.
- Updated README documentation to reflect the active development branch and architecture.

### What this establishes — and what it does not
- The site now has a documented information architecture, shared visual tokens and a clear portal gateway structure on the development branch.
- This is a first structural layer, not a completed page-by-page UX redesign. Existing legacy layouts remain and need gradual migration into common page templates.
- Role-specific Teacher/Student/Guardian dashboard authorization, full bilingual content, Firebase integration tests, accessibility review and production deployment are still pending.
- The production `main` branch remains unchanged. No existing file was deleted and no contact number was changed.


## Production publication record — 18 December 2026

The professional Digital Campus foundation was merged from `digital-campus-upgrade` to `main` using Pull Request #4. Merge commit: `b7869b11d96dfb9e1cca8190d0433e8ec2417505`.

### Published in this release
- Shared professional design system across the standalone pages.
- Campus Portal gateway for the four user groups.
- Responsive Admin workspace sidebar and grouped navigation.
- Shared breadcrumbs on public pages that do not already provide their own.
- PWA app-shell cache v7 and updated architecture validation.
- Existing homepage navigation/notice improvements and previously added guardian/attendance source modules.

### Validation
- GitHub Actions Source validation passed on the pre-merge head: JavaScript syntax, JSON parsing and website architecture checks.
- The change set contained 58 files: 17 added and 41 modified; no files removed.
- No phone numbers were intentionally changed.
- The production GitHub Pages URL is the repository's configured Pages site. Browser/device visual regression and Android offline behavior still require separate testing.

### Remaining work — not included in the completion claim
- Complete Bangla/English translations for all pages, forms, validation messages and authenticated views.
- Verified teacher-to-Auth identity mapping and a distinct Teacher workspace.
- Role-specific account provisioning and guardian/student identity verification.
- Firebase Rules emulator/staging tests and separate Rules deployment.
- Real-account end-to-end tests for admissions, notices, results, attendance, guardian links and Admin modules.
- Full accessibility, responsive browser and Android/PWA offline regression testing.

This publication is a professional structural foundation, not the finished full Digital Campus.