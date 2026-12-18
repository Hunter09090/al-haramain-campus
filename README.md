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

## Firebase security

Read [FIREBASE_SECURITY_SETUP.md](FIREBASE_SECURITY_SETUP.md) before using the new Admin modules.

- Admin access requires a manually provisioned `admins/{uid}` document.
- Public content collections are readable by visitors and writable only by admins.
- Admission forms can submit applications; only admins can read or manage them.
- Public student ID cards use `publicStudentCards` and contain only limited display fields.
- The private `students` collection is admin-only.

GitHub Pages does **not** publish Firestore security rules. Publish `firestore.rules` separately in Firebase Console or with the Firebase CLI.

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
- Admin: `admin.html` — email/password only. The trusted callable provisions the one allowlisted Admin UID after successful password sign-in.
- Teacher: `teacher-login.html` — email/password; the trusted callable matches the email to one active `teachers` record and creates a minimal `teacherAccounts/{uid}` mapping.
- Student and guardian: `student-login.html` — one shared login; linked guardians see the guardian portal from the same dashboard.
- Firebase Functions source lives in `functions/`. Deploy it separately with Firebase CLI after reviewing the allowlisted UID and target project. Firestore Rules are a separate deployment and must pass emulator tests first.


## Authentication and role-based access
- Admin login is email/password only. A trusted callable provisions the explicitly allowlisted bootstrap Admin UID; the client cannot write to `admins`.
- Teacher login checks the signed-in email against exactly one active record in `teachers` and provisions a minimal `teacherAccounts/{uid}` profile through Firebase Admin SDK.
- Student and guardian users share `student-login.html`. A linked guardian sees the Guardian Portal from the same account; there is no separate Guardian Login.
- Firebase Functions and Firestore Rules are source files. Deploy them to `al-haramain-digital-campus` only after reviewing the allowlist and passing the Firestore Emulator test plan. GitHub Pages publication alone does not deploy Firebase services.


See [Firebase role authentication deployment guide](FIREBASE_AUTH_DEPLOYMENT_GUIDE.md) before publishing the new login pages. Firebase Functions and Firestore Rules require separate, authorized deployment.
