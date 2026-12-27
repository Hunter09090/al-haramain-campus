# Firebase setup — free-tier Admin, Teacher and Student portals

This project intentionally uses **no Cloud Functions, no paid backend, and no Blaze billing plan**. It uses GitHub Pages, Firebase Authentication (Email/Password), and Cloud Firestore.

## One-time Firebase setup

1. In Firebase Console, enable **Authentication → Sign-in method → Email/Password**.
2. Ensure the designated first Admin Email/Password user already exists under Authentication → Users and verify that email.
3. From the repository root, publish the rules to the named Firebase project:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules --project al-haramain-digital-campus
   ```
   Firestore Rules deployment does not require Cloud Functions or Blaze billing.
4. Sign in at `portal-login.html` (or `admin.html`) with the designated first Admin account. The page will show **প্রথম Admin অনুমোদন চালু করুন** only for that fixed, verified UID. Press it once to create the first `admins/{UID}` role document.

The first Admin bootstrap is restricted to one preselected Auth UID in Firestore Rules. No public user can self-promote or bootstrap another UID.

## Create and manage other accounts from Admin

1. Sign in through `portal-login.html` as an active Admin and open **অ্যাকাউন্ট ও ভূমিকা**.
2. Leave the UID field blank to create a new Email/Password Authentication account automatically, or enter an existing Firebase Auth UID to assign/update its role.
3. Enter the person's email and profile information. For Teachers, also enter the allowed classes and subjects.
4. The Admin page creates the Authentication account using a separate Firebase Auth instance, generates a temporary random password, writes the role document through Admin-protected Firestore Rules, and requests a password-setup email.
5. The person sets their own password using the email link. On first sign-in, the portal sends an email-verification link if needed.
6. Admin can activate/deactivate roles and update teacher assignments or student profile details from the same page.

The secondary Auth instance keeps the current Admin session signed in while a new account is created. A user cannot grant themselves a role: Firestore Rules require an already active, verified Admin for all role writes. Creating an unprivileged Auth account alone does not grant portal access.

If an email already has an Auth account, enter that account's UID rather than creating a duplicate.

## Role and data security

- `portal-login.html` uses one Email/Password form and routes the signed-in user according to their active Firestore role. Admin bootstrap remains restricted to the designated first Auth UID and is completed in `admin.html`.
- Only an already active, email-verified Admin can create or change other Admin, Teacher and Student role records.
- Users cannot grant themselves Admin or Teacher permissions from their browser.
- Teachers can read students in assigned classes and submit attendance/results only for those students.
- Students can read only their own student profile, attendance and results; inactive roles lose private-record access.
- Guardians can read only the children linked to their verified guardian UID.
- Public teacher cards contain only name, designation, department and status; private account details remain protected.
- Do not store passwords, service-account JSON, private keys or tokens in the repository.

## Publishing

- Merge the website pull request into `main` to publish static files through GitHub Pages.
- Publish Firestore Rules separately with `firebase deploy --only firestore:rules --project al-haramain-digital-campus`.
- GitHub Pages does not deploy Firestore Rules automatically.
- No Firebase Functions deployment is required or configured.

## Production test checklist

- First Admin can sign in; an unapproved Auth user cannot enter Admin.
- Admin can create and manage Admin/Teacher/Student Auth accounts and role records.
- Teacher can access only assigned classes and save attendance/results only for students in those classes.
- Student can see only their own profile, attendance and results.
- Guardian can see only explicitly linked children.
- Public pages remain readable without authentication.


## Student Google Sign-In and one Auth account for multiple portals

- Enable **Authentication → Sign-in method → Google** in Firebase Console and set the project support email.
- Student/Guardian entry uses `portal-login.html?portal=student` (or `?portal=parent`). Both Email/Password and Google sign-in are available on these entries.
- Google access is granted only when the Google Auth UID has an active `students/{UID}` record or an active `guardianLinks` record whose `guardianUid` is that UID. Matching an email address alone never grants Student/Guardian access.
- Teacher entry uses `portal-login.html?portal=teacher` and accepts Email/Password only. Admin entry uses `portal-login.html?portal=admin` and accepts only the designated, active Admin UID with Email/Password.
- The role requested by the portal link is respected. An active Admin can open Admin, Teacher, Student and Guardian workspaces; the Teacher academic desk exposes all active classes to Admin. Admin-only access is verified by the Firestore `admins/{UID}` role document, not by a Gmail domain or an email string.
- If a student first signs in with Google, the page displays the Firebase Auth UID when no active student role is linked. Admin can add that existing UID to the student's record in **অ্যাকাউন্ট ও ভূমিকা**.
- To use one Email/Password Auth account for Admin, Teacher and Student, assign the same Firebase Auth UID to each required role document: `admins/{UID}`, `teacherAccounts/{UID}`, and/or `students/{UID}`. Use the portal-specific entry links so the requested role is selected after login. Do not create duplicate Auth accounts for the same email.
- Role assignment remains Admin-only. A shared password does not grant access to another role unless the corresponding active role document exists.
