# Firebase authentication and role provisioning (automated)

The website uses Firebase Authentication, Firestore, and Firebase Cloud Functions v2. Admin and Teacher role documents are created by trusted server code; browser code cannot grant itself a role.

## Prerequisites

- Firebase project: `al-haramain-digital-campus`
- Enable Email/Password in Firebase Authentication.
- Install Firebase CLI and sign in with a project owner account.
- Cloud Functions deployment requires the Firebase project to be on the **Blaze (pay-as-you-go) plan**. Function usage may fall within no-cost quotas, but a billing account must be linked. Review the Firebase pricing page and billing budget before enabling it.
- The existing first Admin Firebase Authentication user must already exist, use the approved UID below, and have a verified email.

## First Admin (one-time secure bootstrap)

1. The approved first Admin UID is allowlisted in `functions/index.js`: `xvTlGfmI22Zn4V3P7pxXEln4hFl1`.
2. Deploy Functions and Firestore Rules:
   ```bash
   firebase deploy --only functions,firestore:rules
   ```
3. Sign in at `admin.html` using that existing email/password account and verify the email.
4. The page will show **প্রথম Admin অনুমোদন চালু করুন** only for the allowlisted UID. Press it once.
5. The callable function verifies the UID and verified email, refuses to overwrite another Admin, and creates `admins/{uid}` on the server. No manual Firestore document creation is required.

If that Auth user does not exist yet, create that one initial Authentication user through Firebase Authentication first. The bootstrap does not create a password or guess an email address.

## Add Admin accounts

1. Sign in as an active Admin and open **শিক্ষক অ্যাকাউন্ট**.
2. Use **নতুন Admin অ্যাকাউন্ট** to enter the new Admin name and email.
3. The server creates the Firebase Authentication user and `admins/{uid}` role document. A password setup email is requested by the page.
4. The new Admin must set a password and verify the email before signing in.

Only an already active Admin can create another Admin. There is no public Admin registration route.

## Add and manage teachers

1. Sign in as Admin and open **শিক্ষক অ্যাকাউন্ট** from the Admin workspace.
2. Enter the teacher's name, email, designation and department.
3. The callable function creates the Firebase Authentication account and matching `teacherAccounts/{uid}` record. It also creates a safe public teacher profile containing only name, designation, department and publication status.
4. The page requests Firebase Authentication to send a password-reset/setup email. The teacher sets a password, signs in, and verifies their email before accessing the Teacher Portal.
5. Admin can deactivate/reactivate an account from the same screen. Deactivation also disables the Firebase Auth account. Records are retained; accounts are not silently deleted.

## Security model

- Only an authenticated, email-verified active Admin can call teacher provisioning or status-management functions.
- The first Admin bootstrap is restricted to the single allowlisted UID and only works while no other Admin role exists (or idempotently for that same Admin).
- Role documents are written by Cloud Functions using the Firebase Admin SDK, never by browser code.
- Firestore Rules restrict Admin role reads to the user's own document, Teacher role reads to the user's own document, and Admin listing to active Admins.
- Teacher private contact details are not copied into public teacher profiles.
- Do not add service-account JSON, private keys, passwords or deployment tokens to the Git repository.

## Deploy separately from GitHub Pages

GitHub Pages publishes static website files only. Firebase Functions and Firestore Rules must be deployed separately using the Firebase CLI. After deploying, test:
- first Admin bootstrap with the allowlisted UID;
- teacher creation with a new test email;
- password setup and email verification;
- teacher login;
- deactivate/reactivate;
- rejection of unauthenticated and non-Admin callable requests.

See `FIRESTORE_RULES_TEST_PLAN.md` for Firestore access tests.
