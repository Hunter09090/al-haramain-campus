# Firebase Authentication deployment guide

This repository's GitHub Pages deployment does not deploy Firebase Cloud Functions or Firestore Rules. The role-based login pages depend on the callable functions below.

## 1. Before deployment
- Confirm the Firebase project is `al-haramain-digital-campus`.
- Confirm the existing Admin Firebase Auth account has UID `xvTlGfmI22Zn4V3P7pxXEln4hFl1`.
- Ensure Email/Password is enabled in Firebase Authentication.
- The Admin and Teacher accounts must have verified email addresses.
- The Admin callable allowlists only the UID above. It rejects Google sign-in and any other UID.
- Each Teacher must already have a Firebase Authentication email/password account whose verified email matches exactly one active document in the Firestore `teachers` collection.

## 2. Deploy trusted provisioning functions
From the repository root on a computer with Firebase CLI installed and authorized access to this project:

```bash
firebase login
firebase use --add
npm install --prefix functions
firebase deploy --only functions --project al-haramain-digital-campus
```

Choose the `al-haramain-digital-campus` project when prompted by `firebase use --add`.

After successful deployment:
- Admin signs in with the allowlisted UID's email/password. The callable creates `admins/{uid}` using the Admin SDK. No manual Firestore document creation is needed.
- A teacher signs in with an email matching one active `teachers` record. The callable creates `teacherAccounts/{uid}` containing only the teacher's name, designation, department and email.
- Neither callable permits the browser to write role documents directly.

## 3. Firestore Rules release gate
The updated `firestore.rules` repairs the attendance date validator and permits a teacher to read only their own server-created `teacherAccounts/{uid}` document. It still denies direct client writes to role collections.

Do not deploy Rules until the allowed/denied cases in `FIRESTORE_RULES_TEST_PLAN.md` have been run in the Firebase Emulator Suite against non-production test users and data. Then deploy separately:

```bash
firebase deploy --only firestore:rules --project al-haramain-digital-campus
```

## 4. Verification
- Admin: sign in with the existing approved account; confirm the Admin dashboard opens and `admins/{uid}` appears automatically.
- Unapproved account: confirm the callable returns permission-denied and no Admin document is created.
- Teacher: sign in with an active teacher email; confirm `teacherAccounts/{uid}` appears and the Teacher dashboard opens.
- Non-teacher email: confirm access is denied.
- Student/guardian: use the same Student Login; confirm the Guardian Portal card appears only for an account with an active `guardianLinks` record.
- Check desktop and mobile layouts and reinstall/refresh the PWA to pick up cache v8.

## 5. Adding another administrator later
Do not allow public self-registration as Admin. Verify the new administrator out of band, add their exact Firebase Auth UID to `ALLOWED_ADMIN_UIDS` in `functions/index.js`, then redeploy Functions. This is a controlled allowlist, not an open registration endpoint.
