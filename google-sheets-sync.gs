/**
 * Al-Haramain Digital Campus — Google Sheets → Firestore sync.
 *
 * Install this script from Extensions → Apps Script in the private
 * Google Spreadsheet. Run setupSync() once and authorize the requested
 * Google permissions. The trigger owner must have roles/datastore.user
 * on the Firebase project.
 */

const FIREBASE_PROJECT_ID = "al-haramain-digital-campus";
const SYNC_SOURCE = "google-sheets";
const REQUIRED_SHEETS = ["Students", "Teachers"];
const FIRESTORE_API = "https://firestore.googleapis.com/v1";

function setupSync() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error("Open this script from the target Google Spreadsheet.");

  REQUIRED_SHEETS.forEach((name) => {
    if (!spreadsheet.getSheetByName(name)) {
      throw new Error('Missing sheet "' + name + '". Create both required tabs first.');
    }
  });

  PropertiesService.getScriptProperties()
    .setProperty("SYNC_SPREADSHEET_ID", spreadsheet.getId());

  // Replace old triggers so setupSync() can safely be run again.
  const handlers = ["syncOnEdit", "syncOnChange", "syncEvery15Minutes"];
  ScriptApp.getProjectTriggers().forEach((trigger) => {
    if (handlers.includes(trigger.getHandlerFunction())) {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger("syncOnEdit").forSpreadsheet(spreadsheet).onEdit().create();
  ScriptApp.newTrigger("syncOnChange").forSpreadsheet(spreadsheet).onChange().create();
  ScriptApp.newTrigger("syncEvery15Minutes").timeBased().everyMinutes(15).create();

  syncAll();
  console.log("Google Sheets sync is installed and the first sync completed.");
}

/** Installed edit trigger: sync only edits made in the two data tabs. */
function syncOnEdit(event) {
  if (!event || !event.range) return;
  const sheetName = event.range.getSheet().getName();
  if (REQUIRED_SHEETS.includes(sheetName)) syncAll();
}

/** Installed change trigger: catches structural sheet changes. */
function syncOnChange() {
  syncAll();
}

/** Backup trigger: catches changes made by scripts or API integrations. */
function syncEvery15Minutes() {
  syncAll();
}

/** Manual function for testing or running a sync from the Apps Script editor. */
function syncAll() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) {
    console.log("A sync is already running; this trigger will be skipped.");
    return;
  }

  try {
    const spreadsheetId = PropertiesService.getScriptProperties()
      .getProperty("SYNC_SPREADSHEET_ID");
    if (!spreadsheetId) {
      throw new Error("Run setupSync() once from the linked spreadsheet.");
    }

    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const students = readSheetRows(spreadsheet.getSheetByName("Students"), "StudentID");
    const teachers = readSheetRows(spreadsheet.getSheetByName("Teachers"), "TeacherID");

    const privateStudents = [];
    const publicStudentCards = [];

    students.forEach((row) => {
      const data = {
        studentId: row.id,
        name: value(row, "Name"),
        className: value(row, "Class"),
        roll: value(row, "Roll"),
        academicYear: value(row, "AcademicYear"),
        section: value(row, "Section"),
        photoUrl: driveImageUrl(value(row, "PhotoURL")),
        fatherName: value(row, "FatherName"),
        motherName: value(row, "MotherName"),
        guardianPhone: value(row, "GuardianPhone"),
        dateOfBirth: value(row, "DateOfBirth"),
        address: value(row, "Address"),
        gender: value(row, "Gender"),
        admissionDate: value(row, "AdmissionDate"),
        status: value(row, "Status") || "Active",
        source: SYNC_SOURCE
      };
      requireFields(data, ["name", "className", "roll"], "Students row " + row.rowNumber);
      privateStudents.push({ id: row.id, data: removeEmpty(data) });

      if (isTrue(value(row, "PublishPublicCard"))) {
        requireFields(data, ["name", "className", "roll", "academicYear"],
          "Students public card row " + row.rowNumber);
        publicStudentCards.push({
          id: row.id,
          data: {
            studentId: data.studentId,
            name: data.name,
            roll: data.roll,
            className: data.className,
            academicYear: data.academicYear,
            photoUrl: data.photoUrl || "",
            source: SYNC_SOURCE
          }
        });
      }
    });

    const privateTeachers = [];
    const publicTeachers = [];

    teachers.forEach((row) => {
      const data = {
        teacherId: row.id,
        name: value(row, "Name"),
        designation: value(row, "Designation"),
        department: value(row, "Department"),
        subject: value(row, "Subject"),
        phone: value(row, "Phone"),
        email: value(row, "Email"),
        image: driveImageUrl(value(row, "PhotoURL")),
        joinDate: value(row, "JoinDate"),
        status: value(row, "Status") || "Active",
        source: SYNC_SOURCE
      };
      requireFields(data, ["name", "designation", "department"], "Teachers row " + row.rowNumber);
      privateTeachers.push({ id: row.id, data: removeEmpty(data) });

      if (isTrue(value(row, "Publish")) && isActive(data.status)) {
        publicTeachers.push({
          id: row.id,
          data: {
            name: data.name,
            designation: data.designation,
            department: data.department,
            image: data.image || "",
            status: "Active",
            source: SYNC_SOURCE
          }
        });
      }
    });

    syncCollection("students", privateStudents);
    syncCollection("publicStudentCards", publicStudentCards);
    syncCollection("teachers", privateTeachers);
    syncCollection("publicTeachers", publicTeachers);

    // Publish totals only; never expose names or other personal data.
    const departmentCount = Object.keys(listCollectionDocuments("departments")).length;
    syncPublicStats(\n      privateStudents.filter((record) => isActive(record.data.status)).length,\n      privateTeachers.filter((record) => isActive(record.data.status)).length,\n      departmentCount\n    );

    const summary = {
      students: privateStudents.length,
      publicStudentCards: publicStudentCards.length,
      teachers: privateTeachers.length,
      publicTeachers: publicTeachers.length,
      syncedAt: new Date().toISOString()
    };
    PropertiesService.getScriptProperties().setProperty("LAST_SYNC_SUMMARY", JSON.stringify(summary));
    console.log("Sync complete: " + JSON.stringify(summary));
  } finally {
    lock.releaseLock();
  }
}

/** Write a public document containing numeric aggregate counts only. */
function syncPublicStats(studentCount, teacherCount, departmentCount) {
  const data = {
    studentCount: studentCount,
    teacherCount: teacherCount,
    departmentCount: departmentCount,
    updatedAt: new Date().toISOString(),
    source: SYNC_SOURCE
  };

  firestoreRequest(
    "/projects/" + FIREBASE_PROJECT_ID + "/databases/(default)/documents:commit",
    "post",
    {
      writes: [{
        update: {
          name: documentName("publicStats", "current"),
          fields: encodeFields(data)
        }
      }]
    }
  );
}

/** Read a sheet using its header row and a required stable ID column. */
function readSheetRows(sheet, idHeader) {
  if (!sheet) throw new Error('Required sheet "' + idHeader + '" was not found.');
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return [];

  const headers = values[0].map(normalizeHeader);
  const idIndex = headers.indexOf(normalizeHeader(idHeader));
  if (idIndex < 0) throw new Error('Missing required column "' + idHeader + '" in ' + sheet.getName());

  const seen = new Set();
  const rows = [];

  values.slice(1).forEach((cells, index) => {
    if (cells.every((cell) => String(cell).trim() === "")) return;

    const id = safeDocumentId(cells[idIndex]);
    if (!id) throw new Error(sheet.getName() + " row " + (index + 2) + " has no " + idHeader + ".");
    if (seen.has(id)) throw new Error("Duplicate ID " + id + " in " + sheet.getName() + ".");
    seen.add(id);

    const record = { id: id, rowNumber: index + 2 };
    headers.forEach((header, column) => {
      if (header) record[header] = String(cells[column] ?? "").trim();
    });
    rows.push(record);
  });

  return rows;
}

function normalizeHeader(header) {
  return String(header || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function value(row, header) {
  return String(row[normalizeHeader(header)] || "").trim();
}

function safeDocumentId(raw) {
  const id = String(raw || "").trim();
  if (!id || id.length > 100 || !/^[A-Za-z0-9_-]+$/.test(id)) return "";
  return id;
}

function requireFields(data, fields, label) {
  const missing = fields.filter((field) => !String(data[field] || "").trim());
  if (missing.length) throw new Error(label + " is missing: " + missing.join(", "));
}

function removeEmpty(object) {
  const result = {};
  Object.keys(object).forEach((key) => {
    const value = object[key];
    if (value !== "" && value !== null && value !== undefined) result[key] = value;
  });
  return result;
}

function isTrue(raw) {
  return ["true", "yes", "1", "y", "হ্যাঁ", "প্রকাশ"].includes(
    String(raw || "").trim().toLowerCase()
  );
}

function isActive(status) {
  return ["active", "সক্রিয়", "সক্রিয়", "অ্যাক্টিভ"].includes(
    String(status || "").trim().toLowerCase()
  );
}

/** Convert a Drive file URL/ID into an embeddable thumbnail URL. */
function driveImageUrl(raw) {
  const input = String(raw || "").trim();
  if (!input) return "";
  const match = input.match(/(?:\/file\/d\/|[?&]id=)([A-Za-z0-9_-]+)/);
  if (match) return "https://drive.google.com/thumbnail?id=" + match[1] + "&sz=w1000";

  // Also accept a raw Google Drive file ID from the PhotoURL column.
  if (/^[A-Za-z0-9_-]{20,}$/.test(input)) {
    return "https://drive.google.com/thumbnail?id=" + input + "&sz=w1000";
  }

  return /^https:\/\//i.test(input) ? input : "";
}

/** Upsert this sync's documents and remove only stale documents owned by this sync. */
function syncCollection(collectionName, records) {
  const existing = listCollectionDocuments(collectionName);
  const now = new Date().toISOString();
  const currentIds = new Set(records.map((record) => record.id));
  const writes = [];

  records.forEach((record) => {
    const old = existing[record.id];
    const oldCreatedAt = old && old.fields && old.fields.createdAt
      ? old.fields.createdAt.timestampValue
      : null;

    const data = Object.assign({}, record.data, {
      createdAt: oldCreatedAt || now,
      updatedAt: now
    });

    writes.push({
      update: {
        name: documentName(collectionName, record.id),
        fields: encodeFields(data)
      }
    });
  });

  Object.keys(existing).forEach((id) => {
    const fields = existing[id].fields || {};
    const source = fields.source && fields.source.stringValue;
    if (source === SYNC_SOURCE && !currentIds.has(id)) {
      writes.push({ delete: documentName(collectionName, id) });
    }
  });

  for (let offset = 0; offset < writes.length; offset += 400) {
    firestoreRequest(
      "/projects/" + FIREBASE_PROJECT_ID + "/databases/(default)/documents:commit",
      "post",
      { writes: writes.slice(offset, offset + 400) }
    );
  }
}

function listCollectionDocuments(collectionName) {
  const result = {};
  let pageToken = "";

  do {
    const suffix = pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : "";
    const response = firestoreRequest(
      "/projects/" + FIREBASE_PROJECT_ID + "/databases/(default)/documents/" +
        collectionName + "?pageSize=1000" + suffix,
      "get"
    );
    (response.documents || []).forEach((document) => {
      const id = document.name.split("/").pop();
      result[id] = document;
    });
    pageToken = response.nextPageToken || "";
  } while (pageToken);

  return result;
}

function documentName(collectionName, id) {
  return "projects/" + FIREBASE_PROJECT_ID + "/databases/(default)/documents/" +
    collectionName + "/" + encodeURIComponent(id);
}

function encodeFields(data) {
  const fields = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (typeof value === "boolean") fields[key] = { booleanValue: value };
    else if (typeof value === "number") fields[key] = { doubleValue: value };
    else if (["createdAt", "updatedAt"].includes(key)) fields[key] = { timestampValue: value };
    else fields[key] = { stringValue: String(value) };
  });
  return fields;
}

function firestoreRequest(path, method, payload) {
  const options = {
    method: method,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  };
  if (payload) {
    options.contentType = "application/json";
    options.payload = JSON.stringify(payload);
  }

  const response = UrlFetchApp.fetch(FIRESTORE_API + path, options);
  const status = response.getResponseCode();
  const body = response.getContentText();
  if (status < 200 || status >= 300) {
    throw new Error("Firestore API " + status + ": " + body.slice(0, 1200));
  }
  return body ? JSON.parse(body) : {};
}
