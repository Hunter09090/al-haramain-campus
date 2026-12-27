# Firestore Security Rules — deployment and maintenance

The complete, version-controlled ruleset for this project is `firestore.rules`. Deploy this file as a whole; do not paste fragments from older Console rules.

## Access model

| Role | Authentication | Firestore access |
|---|---|---|
| Admin | Verified Email/Password account; active `admins/{uid}`; stored email must match Auth email | Full management access to explicitly listed campus collections |
| Teacher | Verified Email/Password account; active `teacherAccounts/{uid}`; email match; class must be in `allowedClasses` | Assigned-class student roster, attendance and results |
| Student | Verified Email/Password or Google account; active `students/{uid}` | Own profile, attendance, fees, results and quarterly attendance |
| Guardian | Verified Email/Password or Google account; active `guardianLinks/{guardianUid}_{studentUid}` | Only linked child's attendance, fee and quarterly attendance; published exam schedules |
| Public visitor | No sign-in | Explicitly public website content and public aggregate counts |

A Firebase Authentication sign-in is not a portal role grant. Student and Guardian role documents/links must reference the exact Firebase Auth UID. Linking Google to an existing password account must happen in Firebase Authentication first; the role record remains attached to the resulting UID.

## Collections covered

- Public website data: `notices`, `achievements`, `departments`, `publicTeachers`, `gallery`, `publicStudentCards`, `academicEvents`, `emergencyNotices`, `publicStats/current`, `siteSettings/current`.
- Admin-only or admin-managed: `admins`, `teachers`, `admissions`, `teacherAccounts`, `students`, `guardianLinks`, `exams`, `fees`, `quarterlyAttendance`.
- Scoped academic data: `routines`, `attendance`, `results`.
- Any collection not explicitly matched is denied by the final catch-all rule.

Fee documents support incremental `paymentHistory` entries (up to 250 entries per document), in addition to the original balance fields. Only Admin can create or update fee records.

## First Admin bootstrap

The first Admin bootstrap remains restricted to the existing designated owner UID already used by `admin.js`. It requires a verified Email/Password session and succeeds only while that UID has no `admins/{uid}` document. Once an active Admin exists, new Admin roles can be granted only by an active Admin.

Before deployment, confirm that the designated owner UID is still the intended account and that its Firebase Auth provider is Email/Password. Do not change the bootstrap UID casually.

## Test before deployment

Run:

```bash
npm install
npm run validate
npm test
```

The Firestore Emulator suite covers Admin provider restrictions and role CRUD, Teacher class scoping, Student/Guardian UID isolation, Google sign-in role behavior, incremental fee history, first-Admin bootstrap and default-deny behavior.

## Publish safely

1. In Firebase Console, export/copy the currently published Rules to a local backup file.
2. Review the complete `firestore.rules` file from this repository.
3. Confirm the designated Admin UID and the Admin/Teacher email values in Firestore match the corresponding Firebase Auth emails.
4. Deploy the complete file with the Firebase CLI:

   ```bash
   firebase deploy --only firestore:rules --project al-haramain-digital-campus
   ```

5. Re-test Admin, Teacher, Student and Guardian accounts in the live site. If any role cannot access its expected records, roll back using the saved Console Rules backup.

GitHub Pages deployment does not publish Firestore Rules. The Emulator tests validate the repository file, not the live Firebase Console state.

## Future change policy

For every new Firestore collection or new document field:
1. Add the narrowest possible rule to `firestore.rules`.
2. Add positive and negative Emulator tests in `tests/firestore.rules.test.mjs`.
3. Run `npm run validate` and `npm test`.
4. Merge the code and rules together; deploy the Rules separately to Firebase.
5. Never add a global wildcard allow rule. The final catch-all must remain deny-by-default.
