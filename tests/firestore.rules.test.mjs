import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  Timestamp
} from "firebase/firestore";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rules = fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8");
const projectId = "demo-al-haramain-campus";
let env;

const now = Timestamp.fromDate(new Date("2026-01-01T00:00:00.000Z"));
const activeStudent = (uid, className = "Class 5") => ({
  uid, name: uid, className, roll: "01", academicYear: "2026",
  status: "active", createdAt: now
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    firestore: { rules }
  });
});

after(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, "admins", "admin-1"), {
      uid: "admin-1", email: "admin-1@example.test", role: "admin", status: "active"
    });
    await setDoc(doc(db, "students", "student-1"), activeStudent("student-1"));
    await setDoc(doc(db, "students", "student-2"), activeStudent("student-2", "Class 6"));
    await setDoc(doc(db, "teacherAccounts", "teacher-1"), {
      uid: "teacher-1", name: "Teacher", email: "teacher-1@example.test",
      designation: "Teacher", department: "General", status: "active",
      allowedClasses: ["Class 5"], subjects: ["Math"]
    });
    await setDoc(doc(db, "guardianLinks", "guardian-1_student-1"), {
      guardianUid: "guardian-1", studentUid: "student-1",
      studentName: "Student One", className: "Class 5",
      status: "active", createdAt: now
    });
    await setDoc(doc(db, "attendance", "student-1_2026-01-01"), {
      studentUid: "student-1", studentName: "Student One", className: "Class 5",
      date: "2026-01-01", status: "present", createdAt: now
    });
    await setDoc(doc(db, "fees", "fee-student-1"), {
      studentUid: "student-1", studentName: "Student One", className: "Class 5",
      roll: "01", month: "January", academicYear: "2026",
      totalAmount: 1000, paidAmount: 500, dueAmount: 500,
      status: "partial", createdAt: now, updatedAt: now
    });
    await setDoc(doc(db, "results", "result-student-1"), {
      studentUid: "student-1", studentName: "Student One", className: "Class 5",
      examType: "Annual", resultValue: "A", createdAt: now
    });
  });
});

const signed = (uid, extra = {}) => env.authenticatedContext(uid, {
  email: uid + "@example.test",
  email_verified: true,
  firebase: { sign_in_provider: "password" },
  ...extra
}).firestore();

test("active Admin can create, read, update and delete managed role records", async () => {
  const db = signed("admin-1");
  const studentRef = doc(db, "students", "student-3");
  await assertSucceeds(setDoc(studentRef, activeStudent("student-3")));
  await assertSucceeds(getDoc(studentRef));
  await assertSucceeds(updateDoc(studentRef, { status: "inactive" }));
  await assertSucceeds(deleteDoc(studentRef));

  const guardianRef = doc(db, "guardianLinks", "guardian-2_student-2");
  await assertSucceeds(setDoc(guardianRef, {
    guardianUid: "guardian-2", studentUid: "student-2",
    studentName: "Student Two", className: "Class 6",
    status: "active", createdAt: now
  }));
  await assertSucceeds(updateDoc(guardianRef, { status: "active", updatedAt: now }));
  await assertSucceeds(deleteDoc(guardianRef));
});

test("Student can read only own profile, attendance, fee and result", async () => {
  const db = signed("student-1");
  await assertSucceeds(getDoc(doc(db, "students", "student-1")));
  await assertFails(getDoc(doc(db, "students", "student-2")));
  await assertSucceeds(getDoc(doc(db, "attendance", "student-1_2026-01-01")));
  await assertSucceeds(getDoc(doc(db, "fees", "fee-student-1")));
  await assertSucceeds(getDoc(doc(db, "results", "result-student-1")));
});

test("Guardian can read linked child records but not another child's private data", async () => {
  const db = signed("guardian-1");
  await assertSucceeds(getDoc(doc(db, "guardianLinks", "guardian-1_student-1")));
  await assertSucceeds(getDoc(doc(db, "attendance", "student-1_2026-01-01")));
  await assertSucceeds(getDoc(doc(db, "fees", "fee-student-1")));
  await assertFails(getDoc(doc(db, "fees", "fee-student-2")));
  await assertFails(getDoc(doc(db, "attendance", "student-2_2026-01-01")));
});

test("Teacher can record attendance only for a student in an assigned class", async () => {
  const db = signed("teacher-1");
  await assertSucceeds(setDoc(doc(db, "attendance", "student-1_2026-01-02"), {
    studentUid: "student-1", studentName: "Student One", className: "Class 5",
    date: "2026-01-02", status: "late", note: "Late arrival",
    createdAt: now, updatedAt: now
  }));
  await assertFails(setDoc(doc(db, "attendance", "student-2_2026-01-02"), {
    studentUid: "student-2", studentName: "Student Two", className: "Class 6",
    date: "2026-01-02", status: "present", createdAt: now
  }));
});

test("Unapproved Google UID cannot read private student records", async () => {
  const db = signed("unapproved-google-user", { firebase: { sign_in_provider: "google.com" } });
  await assertFails(getDoc(doc(db, "students", "student-1")));
  await assertFails(getDocs(collection(db, "fees")));
});

test("Inactive Admin loses administrative write access", async () => {
  await env.withSecurityRulesDisabled(async context => {
    await updateDoc(doc(context.firestore(), "admins", "admin-1"), { status: "inactive" });
  });
  const db = signed("admin-1");
  await assertFails(setDoc(doc(db, "students", "student-4"), activeStudent("student-4")));
});


test("Admin privileges require verified Email/Password and matching Admin email", async () => {
  const googleAdmin = signed("admin-1", { firebase: { sign_in_provider: "google.com" } });
  await assertFails(setDoc(doc(googleAdmin, "students", "blocked-google-admin"), activeStudent("blocked-google-admin")));

  const wrongEmailAdmin = env.authenticatedContext("admin-1", {
    email: "different@example.test", email_verified: true,
    firebase: { sign_in_provider: "password" }
  }).firestore();
  await assertFails(setDoc(doc(wrongEmailAdmin, "students", "blocked-email-admin"), activeStudent("blocked-email-admin")));
});

test("Teacher privileges require verified Email/Password", async () => {
  const googleTeacher = signed("teacher-1", { firebase: { sign_in_provider: "google.com" } });
  await assertFails(setDoc(doc(googleTeacher, "attendance", "student-1_2026-01-03"), {
    studentUid: "student-1", studentName: "Student One", className: "Class 5",
    date: "2026-01-03", status: "present", createdAt: now
  }));
});

test("Guardian Google UID can read only explicitly linked child records", async () => {
  const db = signed("guardian-1", { firebase: { sign_in_provider: "google.com" } });
  await assertSucceeds(getDoc(doc(db, "guardianLinks", "guardian-1_student-1")));
  await assertSucceeds(getDoc(doc(db, "fees", "fee-student-1")));
  await assertFails(getDoc(doc(db, "students", "student-1")));
});

test("Student Google UID can read only its own active student profile", async () => {
  const db = signed("student-1", { firebase: { sign_in_provider: "google.com" } });
  await assertSucceeds(getDoc(doc(db, "students", "student-1")));
  await assertFails(getDoc(doc(db, "students", "student-2")));
});

test("Admin can append incremental fee payment history", async () => {
  const db = signed("admin-1");
  await assertSucceeds(updateDoc(doc(db, "fees", "fee-student-1"), {
    paidAmount: 700,
    dueAmount: 300,
    status: "partial",
    paymentHistory: [{
      amount: 200,
      date: "2026-01-02T10:00:00.000Z",
      method: "Cash",
      recordedBy: "admin@example.test",
      paidTotalAfter: 700,
      dueAfter: 300
    }],
    updatedAt: now
  }));
});

test("Unknown collections remain denied and public content remains readable", async () => {
  const anonymous = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonymous, "futurePrivateCollection", "record-1")));
  await assertSucceeds(getDoc(doc(anonymous, "notices", "notice-1")));
});

test("Existing Admin can repair only their own legacy email and missing active status", async () => {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "admins", "legacy-admin"), {
      uid: "legacy-admin", email: "old-address@example.test", role: "admin"
    });
    await setDoc(doc(context.firestore(), "admins", "inactive-admin"), {
      uid: "inactive-admin", email: "inactive-admin@example.test", role: "admin", status: "inactive"
    });
  });

  const legacy = env.authenticatedContext("legacy-admin", {
    email: "verified-admin@example.test",
    email_verified: true,
    firebase: { sign_in_provider: "password" }
  }).firestore();

  await assertSucceeds(updateDoc(doc(legacy, "admins", "legacy-admin"), {
    email: "verified-admin@example.test",
    status: "active"
  }));
  await assertSucceeds(getDoc(doc(legacy, "admins", "legacy-admin")));

  await assertFails(updateDoc(doc(legacy, "admins", "admin-1"), {
    email: "verified-admin@example.test",
    status: "active"
  }));
  await assertFails(updateDoc(doc(legacy, "admins", "legacy-admin"), {
    email: "attacker@example.test",
    status: "active"
  }));

  const inactive = env.authenticatedContext("inactive-admin", {
    email: "inactive-admin@example.test",
    email_verified: true,
    firebase: { sign_in_provider: "password" }
  }).firestore();
  await assertFails(updateDoc(doc(inactive, "admins", "inactive-admin"), {
    email: "inactive-admin@example.test",
    status: "active"
  }));
});

test("Existing Admin without a legacy uid field can repair only email and active status", async () => {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), "admins", "legacy-no-uid"), {
      email: "old-address@example.test", role: "admin"
    });
  });

  const legacy = env.authenticatedContext("legacy-no-uid", {
    email: "verified-admin@example.test",
    email_verified: true,
    firebase: { sign_in_provider: "password" }
  }).firestore();

  await assertSucceeds(updateDoc(doc(legacy, "admins", "legacy-no-uid"), {
    email: "verified-admin@example.test",
    status: "active"
  }));
  await assertSucceeds(getDoc(doc(legacy, "admins", "legacy-no-uid")));
  await assertFails(updateDoc(doc(legacy, "admins", "legacy-no-uid"), {
    uid: "attacker-controlled-uid"
  }));
});

test("Only the designated verified password UID can bootstrap the first Admin role", async () => {
  const ownerUid = "3ZlMh6d0ImRhKyZ7tQeZXo6h2jj1";
  const owner = env.authenticatedContext(ownerUid, {
    email: "owner@example.test", email_verified: true,
    firebase: { sign_in_provider: "password" }
  }).firestore();
  await assertSucceeds(setDoc(doc(owner, "admins", ownerUid), {
    uid: ownerUid, name: "Owner", email: "owner@example.test",
    role: "admin", status: "active", createdAt: now
  }));
  await env.withSecurityRulesDisabled(async context => {
    await deleteDoc(doc(context.firestore(), "admins", ownerUid));
  });
  const googleOwner = env.authenticatedContext(ownerUid, {
    email: "owner@example.test", email_verified: true,
    firebase: { sign_in_provider: "google.com" }
  }).firestore();
  await assertFails(setDoc(doc(googleOwner, "admins", ownerUid), {
    uid: ownerUid, name: "Owner", email: "owner@example.test",
    role: "admin", status: "active", createdAt: now
  }));
});


test("Departments are publicly readable, while only an active Admin can manage them", async () => {
  const anonymous = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDocs(collection(anonymous, "departments")));

  const adminDb = signed("admin-1");
  const departmentRef = doc(adminDb, "departments", "nurani");
  await assertSucceeds(setDoc(departmentRef, {
    name: "নূরানী বিভাগ",
    description: "শুদ্ধ কুরআন শিক্ষা",
    icon: "📖",
    active: true,
    order: 1,
    createdAt: now,
    updatedAt: now
  }));
  await assertSucceeds(updateDoc(departmentRef, { active: false, updatedAt: now }));
  await assertSucceeds(deleteDoc(departmentRef));

  const unapproved = signed("unapproved-user");
  await assertFails(setDoc(doc(unapproved, "departments", "blocked"), {
    name: "Blocked", description: "No admin", active: true
  }));
});


test("Admin can edit and delete exam schedules and fee records without bypassing validation", async () => {
  const db = signed("admin-1");
  const examRef = doc(db, "exams", "exam-1");
  await assertSucceeds(setDoc(examRef, {
    title: "অর্ধবার্ষিক পরীক্ষা",
    className: "Class 5",
    academicYear: "2026",
    startDate: "2026-06-01",
    endDate: "2026-06-10",
    subjects: ["বাংলা", "গণিত"],
    status: "draft",
    createdAt: now,
    updatedAt: now
  }));
  await assertSucceeds(updateDoc(examRef, {
    title: "বার্ষিক পরীক্ষা",
    status: "published",
    updatedAt: now
  }));
  await assertSucceeds(deleteDoc(examRef));

  const feeRef = doc(db, "fees", "fee-student-1");
  await assertSucceeds(updateDoc(feeRef, {
    totalAmount: 1200,
    dueAmount: 700,
    paidAmount: 500,
    status: "partial",
    updatedAt: now
  }));
  await assertSucceeds(deleteDoc(feeRef));

  const studentDb = signed("student-1");
  await assertFails(updateDoc(doc(studentDb, "fees", "fee-student-1"), {
    totalAmount: 1500,
    dueAmount: 1000,
    updatedAt: now
  }));
});
