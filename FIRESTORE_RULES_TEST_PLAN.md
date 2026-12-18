# Firestore Rules verification plan

Run these checks against the Firebase Emulator Suite or a dedicated staging project before deploying the rules. Use separate Auth users for Admin, Teacher A, Teacher B, Student A, Student B, Guardian A and an unrelated signed-in user. Never use real student personal data in staging.

## Setup
- Manually create `admins/{adminUid}` with `role: "admin"` and `status: "active"` for the Admin Auth user.
- Manually create `teacherAccounts/{teacherAUid}` and `teacherAccounts/{teacherBUid}` with each teacher's matching Auth email and `status: "Active"`.
- Create an active `guardianLinks/{guardianUid}_{studentUid}` document through the Admin workflow.
- Create attendance records for Student A and Student B.
- Ensure Guardian B has no link to either student.
- Do not use Cloud Functions for role provisioning; Admin and Teacher role documents are created manually in Firebase Console.

## Expected allowed operations
- Admin reads only their own `admins/{adminUid}` role document.
- Teacher A reads only their own `teacherAccounts/{teacherAUid}` role document.
- Admin reads/writes/deletes guardian links.
- Admin creates, updates and deletes attendance.
- Guardian A reads only their own guardian link documents.
- Guardian A reads attendance only for the linked Student A.
- Student A reads attendance where `studentUid == studentAUid`.
- Student B reads only their own attendance.
- Public visitors can read only explicitly public collections.

## Expected denied operations
- Admin reads another Admin's role document.
- Teacher A reads Teacher B's role document.
- A teacher creates, updates or deletes any `teacherAccounts` role document.
- Any non-Admin creates, updates or deletes an `admins` role document.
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
- Attendance dates accept only the `YYYY-MM-DD` format.

## Release gate
Do not deploy until all expected allowed/denied cases pass in the Emulator Suite. Back up Firestore first. Deploy the reviewed `firestore.rules` separately from GitHub Pages, then test with real role-specific accounts using non-sensitive test records.
