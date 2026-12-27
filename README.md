# Al-Haramain Model Madrasa — Digital Campus

Official website and campus portal for Al-Haramain Model Madrasa.

**Live site:** https://hunter09090.github.io/al-haramain-campus/  
**Repository:** https://github.com/Hunter09090/al-haramain-campus

## Main areas

- Public homepage with institutional information, departments, achievements, notices, admission and contact links.
- Shared public header and footer.
- Teacher directory backed by a separate public profile collection; private teacher contact data remains admin-only.
- Public photo gallery backed by Firestore, with an accessible image lightbox.
- Online admission form and an authenticated application-review panel.
- Student-owned result portal and Admin result management linked by Firebase Auth UID.
- Authenticated class routine viewer and Admin timetable manager.
- Public academic calendar and co-curricular event feeds managed from Admin.
- Admin tools for notices, achievements, departments, teachers, gallery and limited public student ID cards.
- Authenticated Campus Portal for students and teachers.
- Responsive design foundation, custom 404 page, SEO sitemap, manifest and service worker.

## Professional website architecture

The professional information architecture and shared visual foundation are documented in [WEBSITE_ARCHITECTURE.md](WEBSITE_ARCHITECTURE.md).

- Public website navigation is organized around institutional information, academics, notices, admission, gallery and contact.
- The [Campus Portal](campus-portal.html) provides a clear entry gateway for Admin, teachers, students and guardians.
- Admin modules are grouped into website/content and academic/campus operations.
- A shared design system is applied across the public pages and portal entry points using `professional-design-system.css`.
- `campus-navigation.json` is the central route and role map for future role-based dashboard work.

## Technology

- GitHub Pages (root-level static hosting)
- HTML, CSS and JavaScript
- Firebase Authentication
- Cloud Firestore
- Firebase modular SDK 10.12.5 for newer modules; Firebase compat SDK 8.10.1 remains for legacy pages

## Production deployment

- The professional Digital Campus foundation was merged into `main` through Pull Request #4 on 18 December 2026.
- GitHub Pages publishes the root of the `main` branch: https://hunter09090.github.io/al-haramain-campus/
- This release includes the shared professional design system, Campus Portal gateway, responsive Admin workspace shell, public-page breadcrumbs and PWA cache v7.
- The merge does **not** deploy Firestore Rules or change Firebase data. Teacher-specific role mapping, complete bilingual content, live Firebase end-to-end tests and full visual/device regression testing remain outstanding.
- Do not treat the remaining items as completed merely because the website structure is now published.

## Firestore Security Rules

The complete role-based ruleset is maintained in [`firestore.rules`](./firestore.rules). See [`FIRESTORE_RULES_DEPLOYMENT.md`](./FIRESTORE_RULES_DEPLOYMENT.md) for the role matrix, Emulator test commands, safe deployment procedure and rules-maintenance policy. Firestore Rules must be deployed separately to Firebase; GitHub Pages deployment does not publish them.

## Firebase security — free tier

This project intentionally uses Firebase Authentication and Cloud Firestore only. No Cloud Functions, paid backend, or Blaze billing plan is required.

- The first Admin role is bootstrapped once by a fixed, verified Auth UID through Firestore Rules.
- An active Admin can create Firebase Authentication accounts and assign Admin, Teacher and Student roles from the Admin workspace using a secondary Auth instance; existing UIDs can also be assigned.
- Teacher permissions are limited to assigned classes; students and guardians can access only their own linked records.
- Publish Firestore Rules separately with `firebase deploy --only firestore:rules`. GitHub Pages publishes static files only.

Read [FIREBASE_AUTH_DEPLOYMENT_GUIDE.md](FIREBASE_AUTH_DEPLOYMENT_GUIDE.md) for the free-tier setup steps.

## Root-level key files

| File | Purpose |
|---|---|
| `index.html` | Main homepage |
| `style.css` | Existing site stylesheet |
| `design-refresh.css` | Existing additive homepage visual refresh |
| `professional-design-system.css` | Shared professional visual foundation |
| `WEBSITE_ARCHITECTURE.md` | Professional site and role architecture |
| `campus-navigation.json` | Central route and role map |
| `campus-portal.html` | Role-based campus portal entry gateway |
| `variables.css` | Shared design tokens |
| `responsive.css` | Shared responsive and accessibility layer |
| `header.html`, `footer.html`, `app.js` | Reusable public layout and page utilities |
| `admin.html`, `admin.js` | Admin login and overview |
| `admin-*.html/js/css` | Admin management modules |
| `teacher-management.html/js/css` | Teacher profile management |
| `teachers.html`, `teachers.js`, `teachers.css` | Public teacher directory |
| `gallery.html`, `gallery-page.js`, `gallery-page.css` | Public photo gallery |
| `firestore.rules` | Firestore security policy |
| `firebase.json`, `.firebaserc` | Firebase CLI configuration |
| `manifest.json`, `sw.js` | PWA metadata and offline shell |

## Before production launch

- Publish the Firestore rules and provision the first admin UID.
- Test every form and Admin workflow with the real Firebase project.
- Test mobile navigation, gallery image URLs, admission review and public student ID lookup.
- Confirm that the live domain and Firebase authorized domains are configured correctly.


## Google Sheets data synchronization

- Keep the private master spreadsheet in Google Drive with `Students` and `Teachers` tabs.
- Follow [GOOGLE_SHEETS_SYNC_SETUP.md](GOOGLE_SHEETS_SYNC_SETUP.md) to install the Apps Script sync and authorize its owner account.
- Student records (including optional guardian information) sync to the admin-only `students` collection.
- Public student cards are opt-in only (`PublishPublicCard=TRUE)); public teacher profiles require `Publish=TRUE` and an active status.
- The spreadsheet is not published publicly. The Apps Script sync uses Firestore REST API and the trigger owner's Google Cloud IAM permission.


## Role-based authentication

- Unified entry: `portal-login.html` — one role-aware login flow; Admin and Teacher use Email/Password, while Student and Guardian can use Email/Password or Google; the active UID-linked role selects the destination.
- Admin: the designated active `admins/{uid}` account uses Email/Password and can open all role workspaces; Admin academic and attendance/result views include all classes and students.
- Teacher: active `teacherAccounts/{uid}` document with matching email and assigned classes.
- Student: active `students/{uid}` document. Parent: one or more active `guardianLinks` records linked to the verified guardian UID.
- Legacy `teacher-login.html` and `student-login.html` URLs redirect to the unified login page. Admin bootstrap remains available in `admin.html` for the fixed first Admin UID.
- Google Login is enabled only for approved Student and Guardian roles. Teacher and Admin remain Email/Password only. No Cloud Functions are required for role provisioning.
- Follow [Firebase role access setup](FIREBASE_AUTH_DEPLOYMENT_GUIDE.md) to create the role documents and publish the reviewed Firestore Rules. GitHub Pages does not deploy Firebase Rules or create Firebase Authentication accounts.

## Full Digital Campus Management scope

The draft portal-unification branch is being expanded into a complete campus management workflow:

- **Examinations:** Admin exam schedule creation, draft/published state, student and guardian schedule visibility, and the existing result-entry workflow.
- **Attendance:** Teacher daily attendance and short comments; Admin overview; student and linked-guardian access.
- **Fees:** Admin fee ledger, paid/due balance updates, and private fee visibility for the relevant student and linked guardian.
- **Notices:** Existing Admin notice publishing and public notice page.
- **Reports:** Initial Admin summary for students, teachers, exams, results, attendance and outstanding fees.
- **Backup:** Admin-only JSON export of campus records, including the single-document site settings and public statistics records.

The following work remains before production use: live Firebase account/permission tests, detailed subject-wise exam marks and grade calculations, date/class-filtered reports, a verified restore workflow, and Android/mobile regression. The new Firestore Rules are only in the draft branch and must be reviewed and deployed separately; GitHub Pages does not publish Firestore Rules or modify live Firebase data.
