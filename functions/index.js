"use strict";

const crypto = require("node:crypto");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 10 });

const db = getFirestore();
const auth = getAuth();

// The one-time bootstrap is restricted to this already-existing, verified Auth UID.
const FIRST_ADMIN_UID = "xvTlGfmI22Zn4V3P7pxXEln4hFl1";

function requireVerifiedUser(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "অনুগ্রহ করে Admin হিসেবে লগইন করুন।");
  }
  if (request.auth.token.email_verified !== true) {
    throw new HttpsError("failed-precondition", "Admin ইমেইল যাচাই করা আবশ্যক।");
  }
  return request.auth;
}

async function requireActiveAdmin(request) {
  const user = requireVerifiedUser(request);
  const snapshot = await db.collection("admins").doc(user.uid).get();
  if (!snapshot.exists) {
    throw new HttpsError("permission-denied", "এই অ্যাকাউন্টের Admin অনুমোদন নেই।");
  }
  const admin = snapshot.data();
  if (admin.role !== "admin" || String(admin.status || "").toLowerCase() !== "active") {
    throw new HttpsError("permission-denied", "Admin অনুমোদন সক্রিয় নয়।");
  }
  return user;
}

function cleanString(value, label, maxLength) {
  if (typeof value !== "string") {
    throw new HttpsError("invalid-argument", label + " সঠিকভাবে দিন।");
  }
  const clean = value.trim();
  if (!clean || clean.length > maxLength) {
    throw new HttpsError("invalid-argument", label + " " + maxLength + " অক্ষরের মধ্যে দিন।");
  }
  return clean;
}

exports.bootstrapFirstAdmin = onCall(async (request) => {
  const user = requireVerifiedUser(request);
  if (user.uid !== FIRST_ADMIN_UID) {
    throw new HttpsError("permission-denied", "এই অ্যাকাউন্ট প্রথম Admin bootstrap করার জন্য অনুমোদিত নয়।");
  }

  const ref = db.collection("admins").doc(user.uid);
  const current = await ref.get();
  if (current.exists) {
    const data = current.data();
    if (data.role !== "admin" || String(data.status || "").toLowerCase() !== "active") {
      throw new HttpsError("failed-precondition", "প্রথম Admin রেকর্ডটি আগে থেকেই আছে কিন্তু সক্রিয় নয়; মালিকের সহায়তা প্রয়োজন।");
    }
  } else {
    const existingAdmins = await db.collection("admins").limit(1).get();
    if (!existingAdmins.empty) {
      throw new HttpsError("failed-precondition", "অন্য Admin রেকর্ড পাওয়া গেছে; স্বয়ংক্রিয় bootstrap বন্ধ রাখা হয়েছে।");
    }
    await ref.create({
      uid: user.uid,
      email: String(user.token.email || "").toLowerCase(),
      role: "admin",
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
      source: "secure-first-admin-bootstrap"
    });
  }

  const adminUser = await auth.getUser(user.uid);
  await auth.setCustomUserClaims(user.uid, { ...(adminUser.customClaims || {}), admin: true });
  return { success: true, role: "admin" };
});

exports.createAdminAccount = onCall(async (request) => {
  const creator = await requireActiveAdmin(request);
  const name = cleanString(request.data?.name, "Admin-এর নাম", 100);
  const email = cleanString(request.data?.email, "ইমেইল", 254).toLowerCase();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    throw new HttpsError("invalid-argument", "সঠিক ইমেইল ঠিকানা দিন।");
  }

  let createdUser;
  try {
    createdUser = await auth.createUser({
      email,
      emailVerified: false,
      displayName: name,
      password: crypto.randomBytes(32).toString("base64url")
    });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "এই ইমেইলে Firebase অ্যাকাউন্ট আগে থেকেই আছে।");
    }
    console.error("Admin Auth account creation failed:", error);
    throw new HttpsError("internal", "নতুন Admin অ্যাকাউন্ট তৈরি করা যায়নি।");
  }

  const adminRef = db.collection("admins").doc(createdUser.uid);
  try {
    await adminRef.create({
      uid: createdUser.uid,
      name,
      email,
      role: "admin",
      status: "active",
      createdAt: FieldValue.serverTimestamp(),
      createdBy: creator.uid,
      source: "admin-workspace"
    });
    const adminUser = await auth.getUser(createdUser.uid);
    await auth.setCustomUserClaims(createdUser.uid, { ...(adminUser.customClaims || {}), admin: true });
  } catch (error) {
    await adminRef.delete().catch((cleanupError) => {
      console.error("Admin role rollback failed:", cleanupError);
    });
    await auth.deleteUser(createdUser.uid).catch((cleanupError) => {
      console.error("Admin account rollback failed:", cleanupError);
    });
    console.error("Admin role provisioning failed:", error);
    throw new HttpsError("internal", "Admin role তৈরি করা যায়নি; অ্যাকাউন্ট তৈরির চেষ্টা বাতিল করা হয়েছে।");
  }

  return { uid: createdUser.uid, email, role: "admin" };
});

exports.createTeacherAccount = onCall(async (request) => {
  const admin = await requireActiveAdmin(request);
  const name = cleanString(request.data?.name, "শিক্ষকের নাম", 100);
  const designation = cleanString(request.data?.designation, "পদবি", 80);
  const department = cleanString(request.data?.department, "বিভাগ", 80);
  const email = cleanString(request.data?.email, "ইমেইল", 254).toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError("invalid-argument", "সঠিক ইমেইল ঠিকানা দিন।");
  }

  let createdUser;
  try {
    createdUser = await auth.createUser({
      email,
      emailVerified: false,
      displayName: name,
      password: crypto.randomBytes(32).toString("base64url")
    });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "এই ইমেইলে Firebase অ্যাকাউন্ট আগে থেকেই আছে।");
    }
    console.error("Teacher Auth account creation failed:", error);
    throw new HttpsError("internal", "শিক্ষক অ্যাকাউন্ট তৈরি করা যায়নি।");
  }

  const now = FieldValue.serverTimestamp();
  const accountRef = db.collection("teacherAccounts").doc(createdUser.uid);
  const publicRef = db.collection("publicTeachers").doc(createdUser.uid);

  try {
    await db.runTransaction(async (transaction) => {
      transaction.create(accountRef, {
        uid: createdUser.uid,
        name,
        email,
        designation,
        department,
        status: "Active",
        createdAt: now,
        createdBy: admin.uid,
        updatedAt: now
      });
      transaction.set(publicRef, {
        name,
        designation,
        department,
        status: "Active",
        source: "teacher-account-provisioning",
        createdAt: now,
        updatedAt: now
      });
    });
  } catch (error) {
    await auth.deleteUser(createdUser.uid).catch((cleanupError) => {
      console.error("Teacher account rollback failed:", cleanupError);
    });
    console.error("Teacher profile provisioning failed:", error);
    throw new HttpsError("internal", "শিক্ষকের প্রোফাইল সংরক্ষণ করা যায়নি; অ্যাকাউন্ট তৈরির চেষ্টা বাতিল করা হয়েছে।");
  }

  return { uid: createdUser.uid, email, status: "Active" };
});

exports.setTeacherAccountStatus = onCall(async (request) => {
  const admin = await requireActiveAdmin(request);
  const uid = cleanString(request.data?.uid, "Teacher UID", 128);
  const status = request.data?.status;
  if (!["Active", "Inactive"].includes(status)) {
    throw new HttpsError("invalid-argument", "অ্যাকাউন্টের অবস্থা Active অথবা Inactive হতে হবে।");
  }

  const accountRef = db.collection("teacherAccounts").doc(uid);
  const account = await accountRef.get();
  if (!account.exists) {
    throw new HttpsError("not-found", "শিক্ষক অ্যাকাউন্ট পাওয়া যায়নি।");
  }

  try {
    await auth.updateUser(uid, { disabled: status !== "Active" });
    const now = FieldValue.serverTimestamp();
    const batch = db.batch();
    batch.update(accountRef, { status, updatedAt: now, updatedBy: admin.uid });
    batch.set(db.collection("publicTeachers").doc(uid), { status, updatedAt: now }, { merge: true });
    await batch.commit();
  } catch (error) {
    console.error("Teacher status update failed:", error);
    throw new HttpsError("internal", "শিক্ষক অ্যাকাউন্টের অবস্থা পরিবর্তন করা যায়নি।");
  }

  return { uid, status };
});
