# Firebase role access setup (manual provisioning)

This website uses Firebase Authentication email/password and Firestore role documents. It does **not** require Firebase Cloud Functions.

## 1. Authentication providers
In Firebase Console → Authentication → Sign-in method:
- Enable Email/Password.
- Google is not used by the Admin or Teacher login pages. You may disable Google provider if no other site feature needs it.
- Admin and Teacher users must sign in with an email/password account and verify their email.

## 2. Add the first Admin
In Firebase Console → Firestore Database → Data:
1. Create collection `admins` if it does not exist.
2. Create a document whose document ID is exactly `xvTlGfmI22Zn4V3P7pxXEln4hFl1`.
3. Add fields:
   - `uid` — string — `xvTlGfmI22Zn4V3P7pxXEln4hFl1`
   - `email` — string — the Admin Firebase Authentication email
   - `role` — string — `admin`
   - `status` — string — `active`

Only create Admin role documents manually in the Firebase Console after confirming the person's identity. Do not create a public Admin registration form.

## 3. Add each Teacher manually
First create that teacher's Firebase Authentication account using Email/Password and ask them to verify the email. Then in Firestore create:
- Collection: `teacherAccounts`
- Document ID: that teacher's exact Firebase Authentication UID
- Fields:
  - `uid` — string — same UID
  - `name` — string — teacher's display name
  - `email` — string — exact verified Auth email
  - `designation` — string — e.g. Assistant Teacher
  - `department` — string — e.g. General
  - `status` — string — `Active`

The email must match the signed-in Firebase Auth email. Set status to `Inactive` to suspend access. There is no separate Guardian Login.

## 4. Firestore Rules
The repository's `firestore.rules` includes:
- Admin can read only their own `admins/{uid}` role document; clients cannot create or change Admin roles.
- Teacher can read only their own `teacherAccounts/{uid}` role document; clients cannot create or change teacher roles.
- Only an Admin can manage private website and campus records.

Before the role logins are used, publish the reviewed rules from this repository in Firebase Console → Firestore Database → Rules. The source rules repair the attendance date validator and add the teacher role read rule. Review/test them against your existing data before publishing; do not overwrite unrelated production rules with an older copy.

## 5. Login routes
- Admin: `admin.html` — Email/Password only.
- Teacher: `teacher-login.html` — Email/Password only; requires an active `teacherAccounts/{uid}` document.
- Student and guardian: `student-login.html` — one shared login. Guardian portal appears only when an active guardian link exists.

GitHub Pages publishes website files only. It does not publish Firestore Rules or create Auth accounts/role documents.
