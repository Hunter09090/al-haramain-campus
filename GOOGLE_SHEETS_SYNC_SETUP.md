# Google Sheets → Firestore sync

The spreadsheet is the data-entry source. Google Apps Script syncs it to Firestore, and the website reads the Firestore collections. Keep the spreadsheet private; do not publish it to the web.

## 1. Create the spreadsheet

Create one private Google Spreadsheet with exactly two tabs named `Students` and `Teachers`. Put the column headers in row 1. Keep the ID column unique and stable; do not change an ID after the record has been created.

### Students tab

Required columns:

`StudentID | Name | Class | Roll | AcademicYear`

Optional columns:

`Section | PhotoURL | FatherName | MotherName | GuardianPhone | DateOfBirth | Address | Gender | AdmissionDate | Status | PublishPublicCard`

- Use unique IDs such as `S-2026-0001`.
- Set `PublishPublicCard` to `TRUE` only when the school has permission to publish that student's limited ID-card information and photo. It defaults to private. The private student roster and `student-profile.html` lookup remain admin-only.
- Guardian contact details, date of birth and address are synced only to the admin-only `students` collection.

### Teachers tab

Required columns:

`TeacherID | Name | Designation | Department`

Optional columns:

`Subject | Phone | Email | PhotoURL | JoinDate | Status | Publish`

- Use unique IDs such as `T-0001`.
- Set `Status` to `Active` or `Inactive`.
- Set `Publish` to `TRUE` to show an active teacher in the public directory. Phone and email remain in the private `teachers` collection.
- A Drive photo used on the public teacher page must be individually shared as Viewer with anyone who has the link, or replaced with another HTTPS image URL. Do not make the whole spreadsheet or Drive folder public.

Header spelling is case-insensitive; spaces, hyphens and underscores in header names are ignored. Keep the documented English header names for the simplest setup. Empty optional cells are allowed.

## 2. Add the Apps Script

1. Open the spreadsheet.
2. Select **Extensions → Apps Script**.
3. Replace the starter code in `Code.gs` with the contents of the repository file `google-sheets-sync.gs`.
4. In Apps Script project settings, enable **Show "appsscript.json" manifest file**.
5. Replace the manifest contents with the repository file `appsscript.json`.
6. Save the project.

## 3. Grant the sync account Firestore access

The Google account that owns the Apps Script triggers must be granted the **Cloud Datastore User** role (`roles/datastore.user`) on the Google Cloud project connected to Firebase. This is required because the script uses the Firestore REST API with the script owner's OAuth token. Enable the Cloud Firestore API for that project.

Do not put a service-account private key, Firebase Admin SDK credential, or shared secret in the spreadsheet or website code.

## 4. Install and authorize triggers

1. In Apps Script, choose `setupSync` from the function selector and click **Run**.
2. Review and approve the Google authorization prompts.
3. The setup creates an edit trigger, a sheet-structure change trigger and a 15-minute backup trigger.
4. Check **Executions** in Apps Script. A successful first run logs counts for the four synced collections and updates `publicStats/current` with numeric totals only. The website reads this aggregate document; it never reads private student/teacher records to show public statistics.

Manual sync: select `syncAll` and click **Run**.

Edits to the Students or Teachers tabs trigger a sync. A 15-minute backup catches changes made by scripts or API tools that do not fire edit triggers. Large rosters may take longer; Apps Script and Google APIs have quotas.

## 5. Firestore collections and privacy

| Collection | Data | Access |
|---|---|---|
| `students` | Full student record, including optional guardian/private fields | Admin only |
| `publicStudentCards` | Name, roll, class, year, optional student ID/photo, only when PublishPublicCard is TRUE | Public read; admin write |
| `teachers` | Full teacher record, including phone/email | Admin only |
| `publicTeachers` | Name, designation, department, image and active status, only when Publish is TRUE | Public read; admin write |
| `publicStats/current` | Numeric student, teacher and department totals only | Public read; sync account writes through Firestore REST API |

The sync marks its own documents with `source: "google-sheets"`. It updates those documents and removes stale sync-owned documents when a row is removed or public publishing is switched off. It does not delete records created by other workflows.

## 6. Photo notes

For a Google Drive image, put its share URL or file ID in `PhotoURL`. The script converts Drive file links to thumbnail URLs. Public teacher photos and public student-card photos must be individually viewable by the website visitor. Keep private student photos unshared; they remain stored as a URL in the admin-only record. For private photo viewing without public Drive links, a later migration to Firebase Storage is required.

## Troubleshooting

- **403 / PERMISSION_DENIED:** verify the script owner's `roles/datastore.user` project role, Firestore API enablement and that the correct Firebase project ID is used.
- **Missing tab/column:** check the exact tab names and required header names.
- **Duplicate ID:** each StudentID and TeacherID must be unique.
- **Image does not load:** verify the individual image's Drive sharing permission and use its file URL or ID.
- **No automatic update:** confirm the three triggers exist in Apps Script → Triggers and inspect Apps Script → Executions.

GitHub Pages cannot authorize Google or deploy Firestore rules. The spreadsheet owner must complete the one-time authorization and IAM steps above.
