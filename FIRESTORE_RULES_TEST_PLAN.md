# Firestore Rules verification plan — free-tier deployment

Run these checks against the Firebase Emulator Suite or a dedicated staging project before production deployment. Use separate Auth users for Admin, Teacher A, Teacher B, Student A, Student B, Guardian A and an unrelated signed-in user. Never use real student personal data in staging.

## Setup
- Create the first Admin Email/Password user in Firebase Authentication and seed one `admins/{adminUid}` document in Firestore as described in `FIREBASE_AUTH_DEPLOYMENT_GUIDE.md`.
- Create other test Authentication users in Firebase Console, then assign Admin, Teacher and Student roles through the Admin workspace.
- Give Teacher A access to Class 5 and Teacher B access to Class 6.
- Create private student profiles for Student A (Class 5) and Student B (Class 6).
- Create a guardian link for Guardian A to Student A only.

## Expected allowed operations
- Admin reads and manages role documents and all campus modules.
- Teacher A reads their own teacher role and student records only in Class 5.
- Teacher A creates/updates attendance and results only for students whose student record belongs to Class 5.
- Teacher A cannot attach an attendance/result record to a Student B UID from Class 6, even if the browser request is modified.
- Teacher B reads and writes academic records only for Class 6.
- Student A reads only their own student profile, attendance and results.
- Guardian A reads only their own guardian link and linked Student A attendance.
- Public visitors read only explicitly public collections and the public director message setting.

## Expected denied operations
- A user without an active Admin role reads or writes Admin-only collections.
- A user creates their own Admin/Teacher/Student role record.
- Teacher A reads Class 6 student records or writes attendance/results for Class 6.
- Teacher A reads or modifies Teacher B's role record.
- Student A reads Student B's profile, attendance or results.
- Guardian A reads Guardian B's link or Student B attendance.
- Any user changes a guardian link's guardianUid/studentUid/status.
- Any user adds unexpected fields to guardian link, attendance, public teacher, or site settings documents.
- Unauthenticated users read private role, student, attendance, or result records.

## Existing-data regression checks
- Public notices, achievements, departments, gallery and published teacher profiles remain publicly readable.
- Full student records, admissions and private role details remain protected.
- Student result access remains limited to Admin, the owning student, or the teacher assigned to the result's class.
- Public student cards reject guardian phone numbers, addresses, birth dates and other private fields.
- Public aggregate statistics remain limited to the `current` document and safe aggregate fields.
- Attendance dates accept only the `YYYY-MM-DD` format.
- The director message can be read publicly but only an active Admin can change it.

## Release gate
Do not deploy until all expected allowed/denied cases pass in the Emulator Suite. Back up Firestore first. Publish the reviewed Firestore Rules separately with `firebase deploy --only firestore:rules`; no Cloud Functions or Blaze plan is required. Publish static pages by merging the website pull request into `main`.
