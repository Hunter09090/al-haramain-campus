# Firestore Rules verification plan

Run these checks against the Firebase Emulator Suite or a dedicated staging project before deploying the new rules. Use separate Auth users for Admin, Student A, Student B, Guardian A and an unrelated signed-in user. Never use real student personal data in staging.

## Setup
- Sign in using the allowlisted Admin email/password account; the trusted `ensureAdminProfile` callable must provision `admins/{adminUid}` automatically.
- Create one active `teachers` record with an email matching a Firebase Auth teacher account; `ensureTeacherProfile` must provision only that user's minimal `teacherAccounts/{uid}` profile.
- Create an active `guardianLinks/{guardianUid}_{studentUid}` document through the Admin workflow.
- Create attendance records for Student A and Student B.
- Ensure Guardian B has no link to either student.

## Expected allowed operations
- Admin reads/writes/deletes guardian links.
- Admin creates, updates and deletes attendance.
- Guardian A reads only their own guardian link documents.
- Guardian A reads attendance only for the linked Student A.
- Student A reads attendance where `studentUid == studentAUid`.
- Student B reads only their own attendance.
- Public visitors cannot read guardian links or attendance.

## Expected denied operations
- Guardian A reads Guardian B's link.
- Guardian A reads Student B attendance.
- Student A reads Student B attendance.
- Any non-Admin creates, updates or deletes guardian links.
- Any non-Admin creates, updates or deletes attendance.
- Any user changes a guardian link's guardianUid/studentUid/status.
- Any user adds unexpected fields to guardian link or attendance documents.
- Unauthenticated users read either private collection.

## Existing-data regression checks
- Public notices, achievements, departments, gallery and published teacher profiles remain publicly readable.
- Full teacher records, full student records and admissions remain Admin-only.
- Student result access remains limited to Admin or the result's own `studentUid`.
- Public student cards continue to reject guardian phone numbers, addresses, birth dates and other private fields.
- Public aggregate statistics remain limited to the `current` document and safe aggregate fields.

## Release gate
Do not deploy until all expected allowed/denied cases pass. Back up Firestore first. Deploy the reviewed `firestore.rules` separately from GitHub Pages, then test with real role-specific accounts using non-sensitive test records.
