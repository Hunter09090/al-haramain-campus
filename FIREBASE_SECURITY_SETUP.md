# Firebase security setup — Al-Haramain Model Madrasa

This repository now contains a restrictive Firestore ruleset in `firestore.rules`.
It separates public website content from administrative and student data.

## One-time administrator setup

1. Open Firebase Console for project `al-haramain-digital-campus`.
2. Open **Authentication → Users** and sign in to the website once using the account that should administer the site.
3. Copy that account's **UID** from the Authentication users table.
4. Open **Firestore Database → Data**.
5. Create a collection named `admins`.
6. Create a document whose **document ID is exactly the Authentication UID**.
7. Add a field `role` with string value `admin`. The rules use the document's existence as the authorization check.
8. Open **Firestore Database → Rules**, replace the current rules with the contents of `firestore.rules`, and publish.
9. Sign in again at `admin.html`. Admin pages will now be available to that UID.

Do not let the website create administrator documents itself. Provision administrators only from the Firebase Console or a trusted server environment.

## Data collections

| Collection | Public access | Admin access |
|---|---|---|
| `notices`, `achievements`, `departments`, `publicTeachers`, `gallery`, `emergencyNotices`, `academicEvents` | Read | Create / update / delete |
| `teachers` | None | Read / write |
| `publicStudentCards` | Read limited ID-card fields | Create / update / delete |
| `admissions` | Submit only | Read / update / delete |
| `results` | Signed-in student reads only records matching their UID | Create / update / delete |
| `routines` | Signed-in students and teachers | Create / update / delete |
| `academicEvents` | Read | Create / update / delete |
| `students` | None | Read / write |
| `admins` | No listing; each user may read their own document | Provisioned outside the website |

## Student privacy

The student lookup page (`student-profile.html`) now requires an authenticated administrator and reads from the private `students` collection. The complete roster page (`students.html`) is also admin-only. The separate `publicStudentCards` collection is still publicly readable only for records that the school has explicitly approved for publication; keep it limited to name, roll, class, academic year, optional student ID, and an approved photo. Never put guardian phone numbers, home addresses, dates of birth, or private notes in that public collection. The result portal requires student login and reads only result documents whose `studentUid` matches the signed-in account. Public teacher details are copied to `publicTeachers`; phone and email fields remain in the admin-only `teachers` collection.

## Important deployment note

GitHub Pages does not deploy Firestore rules. The rules must be published in Firebase Console (or deployed with the Firebase CLI) before the security protections take effect. Until then, Firebase's currently published rules remain in force.

## Firebase CLI deployment option

The repository includes `firebase.json` and `.firebaserc`. If Firebase CLI is installed and authenticated, run this from the repository root:

```bash
firebase deploy --only firestore:rules
```

Review the rules before deployment. Publishing restrictive rules can intentionally block older pages or data workflows that have not yet been migrated.


## Google Sheets sync permissions

The optional Google Apps Script integration is documented in [GOOGLE_SHEETS_SYNC_SETUP.md](GOOGLE_SHEETS_SYNC_SETUP.md). Keep the spreadsheet private. The Google account that owns the Apps Script triggers must have the Google Cloud **Cloud Datastore User** role (`roles/datastore.user`) on the Firebase project and the Cloud Firestore API must be enabled. The sync writes private student/teacher records to admin-only collections; it writes public student cards only when the sheet explicitly opts a record in, and public teacher profiles only when `Publish=TRUE` and `Status=Active`.

The Apps Script uses Google OAuth and Firestore REST; do not add service-account private keys or Admin SDK credentials to this public GitHub repository.
