const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Initial bootstrap administrator: this exact existing Firebase Auth UID only.
// Add future administrators here after verifying their identity out of band.
const ALLOWED_ADMIN_UIDS = new Set(["xvTlGfmI22Zn4V3P7pxXEln4hFl1"]);

function requirePasswordSignIn(request) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  if (request.auth.token.firebase?.sign_in_provider !== "password") {
    throw new HttpsError("permission-denied", "Email/password sign-in is required.");
  }
  if (!request.auth.token.email || request.auth.token.email_verified !== true) {
    throw new HttpsError("failed-precondition", "An email account is required.");
  }
}

exports.ensureAdminProfile = onCall(async (request) => {
  requirePasswordSignIn(request);
  const uid = request.auth.uid;
  if (!ALLOWED_ADMIN_UIDS.has(uid)) {
    throw new HttpsError("permission-denied", "This account is not on the Admin allowlist.");
  }
  const user = await getAuth().getUser(uid);
  await db.collection("admins").doc(uid).set({
    uid,
    email: user.email || request.auth.token.email,
    role: "admin",
    provisionedBy: "trusted-callable",
    updatedAt: FieldValue.serverTimestamp()
  }, { merge: true });
  return { ok: true, role: "admin" };
});

exports.ensureTeacherProfile = onCall(async (request) => {
  requirePasswordSignIn(request);
  const email = String(request.auth.token.email || "").trim().toLowerCase();
  const teacherSnapshot = await db.collection("teachers").get();
  const matches = teacherSnapshot.docs.filter((item) => {
    const data = item.data();
    return String(data.email || "").trim().toLowerCase() === email
      && String(data.status || "").trim().toLowerCase() === "active";
  });
  if (matches.length !== 1) {
    throw new HttpsError("permission-denied", "No unique active teacher record matches this email.");
  }
  const teacherDoc = matches[0];
  const teacher = teacherDoc.data();
  const uid = request.auth.uid;
  await db.collection("teacherAccounts").doc(uid).set({
    uid,
    teacherId: teacherDoc.id,
    email,
    name: String(teacher.name || ""),
    designation: String(teacher.designation || ""),
    department: String(teacher.department || ""),
    status: "Active",
    provisionedBy: "trusted-callable",
    updatedAt: FieldValue.serverTimestamp()
  }, { merge: true });
  return { ok: true, role: "teacher" };
});
