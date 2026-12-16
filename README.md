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

## Technology

- GitHub Pages (root-level static hosting)
- HTML, CSS and JavaScript
- Firebase Authentication
- Cloud Firestore
- Firebase modular SDK 10.12.5 for newer modules; Firebase compat SDK 8.10.1 remains for legacy pages

## Deploy website changes

1. Review the `design-refresh` branch and its pull request.
2. Merge the pull request into `main` only after visual testing on desktop and mobile.
3. GitHub Pages publishes the root of the `main` branch.

The current design work is kept on `design-refresh`; the live site is not changed until the pull request is merged.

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
| `design-refresh.css` | Additive homepage visual refresh |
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
