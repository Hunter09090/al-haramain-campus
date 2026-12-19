# Firebase setup — free-tier Admin, Teacher and Student roles

This project intentionally uses **no Cloud Functions, no paid backend, and no Blaze billing plan**. It uses GitHub Pages, Firebase Authentication (Email/Password), and Cloud Firestore.

## One-time Firebase setup

1. In Firebase Console, enable **Authentication → Sign-in method → Email/Password**.
2. Create the first Admin user under Authentication → Users. Verify that email.
3. Copy that user's UID and create a Firestore document at `admins/{UID}` with:
   - `uid`: the exact Auth UID
   - `email`: the verified email address
   - `role`: `admin`
   - `status`: `active`
   - `name`: optional display name
4. Publish the rules from this repository:
   ```bash
   firebase deploy --only firestore:rules
   ```
   Firestore Rules deployment does not require Cloud Functions or Blaze billing.

The first Admin role must be seeded once by the project owner. A browser-only website cannot safely create its own first administrator role.

## Add other Admins, Teachers and Students

1. Create each person's Email/Password Authentication user in Firebase Console. Do not share passwords or enter them in the website.
2. Copy the new user's Firebase Auth UID.
3. Sign in to the website as an active Admin and open **অ্যাকাউন্ট ও ভূমিকা**.
4. Add the UID and required profile information to the matching Admin, Teacher or Student form.
5. Teachers must also receive their assigned classes and subjects. Teacher academic permissions are limited to those classes.
6. The user signs in with their own email and password. Inactive role records are denied portal access.

Admin role creation from the Admin workspace grants an existing Auth UID the Admin role. It does not create an Authentication account or send a password.

## Role and data security

- The first Admin document is created manually by the project owner.
- Only an already active Admin can create or change other Admin, Teacher and Student role records.
- Users cannot grant themselves Admin or Teacher permissions from their browser.
- Teachers can read students in assigned classes and submit attendance/results only for those classes.
- Students can read only their own student profile, attendance and results.
- Guardians can read only the children linked to their verified guardian UID.
- Public teacher cards contain only name, designation, department and status; private account details remain protected.
- Do not store passwords, service-account JSON, private keys or tokens in the repository.

## Publishing

- Merge the website pull request into `main` to publish static files through GitHub Pages.
- Publish Firestore Rules separately with `firebase deploy --only firestore:rules`.
- GitHub Pages does not deploy Firebase Rules automatically.
- No Firebase Functions deployment is required or configured.

## Production test checklist

- First Admin can sign in; an unapproved Auth user cannot enter Admin.
- Admin can assign and deactivate Admin/Teacher/Student roles.
- Teacher can access only assigned classes and save attendance/results for them.
- Student can see only their own profile, attendance and results.
- Guardian can see only explicitly linked children.
- Public pages remain readable without authentication.
