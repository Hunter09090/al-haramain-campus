import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, getCountFromServer, doc, getDoc, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f",
  measurementId: "G-LSMDHF5TDY"
};
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const FIRST_ADMIN_UID = "3ZlMh6d0ImRhKyZ7tQeZXo6h2jj1";
const bootstrapAdminButton = document.getElementById("bootstrapAdminBtn");
const loginPage = document.getElementById("loginPage");
const dashboard = document.getElementById("dashboard");
const form = document.getElementById("emailLogin");
const message = document.getElementById("loginMessage");
const adminName = document.getElementById("adminName");
const adminUid = document.getElementById("adminUid");
let checking = false;

function showMessage(value, error = false) {
  message.textContent = value;
  message.classList.toggle("error", error);
  message.classList.toggle("success", !error);
}
function showDashboard(value) {
  loginPage.classList.toggle("hidden", value);
  dashboard.classList.toggle("hidden", !value);
}
async function loadStats() {
  for (const [id, name] of [
    ["noticeCount", "notices"],
    ["achievementCount", "achievements"],
    ["departmentCount", "departments"],
    ["applicationCount", "admissions"]
  ]) {
    try {
      const snapshot = await getCountFromServer(collection(db, name));
      document.getElementById(id).textContent = snapshot.data().count.toLocaleString("bn-BD");
    } catch (error) {
      console.warn("Could not load count:", name, error);
      document.getElementById(id).textContent = "—";
    }
  }
}

bootstrapAdminButton.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user || user.uid !== FIRST_ADMIN_UID || !user.emailVerified) {
    showMessage("প্রথম Admin অনুমোদনের জন্য নির্ধারিত যাচাইকৃত অ্যাকাউন্ট প্রয়োজন।", true);
    return;
  }
  bootstrapAdminButton.disabled = true;
  bootstrapAdminButton.textContent = "প্রথম Admin অনুমোদন তৈরি হচ্ছে…";
  try {
    await setDoc(doc(db, "admins", user.uid), {
      uid: user.uid,
      name: user.displayName || "প্রথম Admin",
      email: user.email || "",
      role: "admin",
      status: "active",
      createdAt: serverTimestamp()
    });
    const role = await getDoc(doc(db, "admins", user.uid));
    if (!role.exists() || role.data().role !== "admin" || role.data().status !== "active") {
      throw new Error("ROLE_CONFIRMATION_FAILED");
    }
    bootstrapAdminButton.hidden = true;
    adminUid.hidden = true;
    showMessage("প্রথম Admin অনুমোদন সফলভাবে চালু হয়েছে।", false);
    showDashboard(true);
    adminName.textContent = user.displayName || user.email || "Administrator";
    await loadStats();
  } catch (error) {
    console.error("First Admin bootstrap failed:", error);
    showMessage("প্রথম Admin অনুমোদন তৈরি হয়নি। Firestore Rules প্রকাশ হয়েছে কি না পরীক্ষা করুন।", true);
  } finally {
    bootstrapAdminButton.disabled = false;
    bootstrapAdminButton.textContent = "প্রথম Admin অনুমোদন চালু করুন";
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "যাচাই করা হচ্ছে…";
  showMessage("ইমেইল ও পাসওয়ার্ড যাচাই করা হচ্ছে…");
  try {
    // Keep the Admin session available when navigating to the separate departments page.
    await setPersistence(auth, browserLocalPersistence);
    const credential = await signInWithEmailAndPassword(
      auth,
      document.getElementById("adminEmail").value.trim(),
      document.getElementById("adminPassword").value
    );
    if (!credential.user.providerData.some((item) => item.providerId === "password")) {
      await signOut(auth);
      showMessage("Admin পোর্টালে শুধু ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করা যাবে।", true);
      return;
    }
    if (!credential.user.emailVerified) {
      await sendEmailVerification(credential.user);
      await signOut(auth);
      showMessage("আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। ইমেইল যাচাই করে আবার প্রবেশ করুন।", true);
    }
  } catch (error) {
    console.error("Admin sign-in failed:", error);
    const authMessages = {
      "auth/invalid-email": "ইমেইল ঠিকানার ফরম্যাট সঠিক নয়।",
      "auth/user-not-found": "এই ইমেইল দিয়ে Firebase Authentication-এ কোনো User পাওয়া যায়নি।",
      "auth/wrong-password": "পাসওয়ার্ড সঠিক নয়। Password Reset করে আবার চেষ্টা করুন।",
      "auth/invalid-credential": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। Firebase Users তালিকায় Email ও Password provider আছে কি না যাচাই করুন।",
      "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      "auth/network-request-failed": "ইন্টারনেট সংযোগ বা Firebase নেটওয়ার্কে সমস্যা হয়েছে।",
      "auth/operation-not-allowed": "Firebase Authentication-এ Email/Password sign-in চালু নেই।",
      "auth/user-disabled": "এই Firebase User অ্যাকাউন্টটি নিষ্ক্রিয় করা আছে।"
    };
    showMessage(
      authMessages[error.code] || `লগইন ব্যর্থ: ${error.code || error.message || "অজানা সমস্যা"}। Firebase Console-এর Authentication সেটিংস পরীক্ষা করুন।`,
      true
    );
  } finally {
    button.disabled = false;
    button.textContent = "নিরাপদে প্রবেশ করুন";
  }
});

document.getElementById("adminResetPassword").addEventListener("click", async () => {
  const email = document.getElementById("adminEmail").value.trim();
  if (!email) { showMessage("Password Reset করতে প্রথমে আপনার নিবন্ধিত Admin Email লিখুন।", true); return; }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("Password Reset নির্দেশনা আপনার Email-এ পাঠানো হয়েছে।", false);
  } catch (error) {
    console.error("Admin password reset failed:", error);
    const text = error.code === "auth/user-not-found" ? "এই Email-এ কোনো Firebase অ্যাকাউন্ট পাওয়া যায়নি।" : error.code === "auth/invalid-email" ? "ইমেইল ঠিকানার ফরম্যাট সঠিক নয়।" : "Password Reset ইমেইল পাঠানো যায়নি। Firebase Authentication সেটিংস পরীক্ষা করুন।";
    showMessage(text, true);
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (confirm("আপনি কি Admin Dashboard থেকে লগআউট করতে চান?")) await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    checking = false;
    showDashboard(false);
    bootstrapAdminButton.hidden = true;
    adminName.textContent = "Admin";
    return;
  }
  if (checking) return;
  checking = true;
  showDashboard(false);
  try {
    if (!user.providerData.some((item) => item.providerId === "password")) {
      throw new Error("EMAIL_PASSWORD_ONLY");
    }
    if (!user.emailVerified) {
      showMessage("Admin ইমেইল যাচাই সম্পন্ন করে আবার প্রবেশ করুন।", true);
      await signOut(auth);
      return;
    }
    showMessage("আপনার Admin অনুমোদন যাচাই করা হচ্ছে…");
    const adminAccess = await getDoc(doc(db, "admins", user.uid));
    if (!adminAccess.exists()) {
      if (user.uid === FIRST_ADMIN_UID) {
        adminUid.hidden = false;
        adminUid.textContent = "নির্ধারিত প্রথম Admin অ্যাকাউন্ট শনাক্ত হয়েছে। একবার অনুমোদন চালু করতে নিচের বোতামে চাপ দিন।";
        bootstrapAdminButton.hidden = false;
        showMessage("প্রথম Admin সেটআপ একবার সম্পন্ন করতে হবে।", false);
        return;
      }
      adminUid.hidden = true;
      throw new Error("ADMIN_NOT_APPROVED");
    }
    let data = adminAccess.data();
    const status = String(data.status || "").toLowerCase();
    if (data.role !== "admin" || (status && status !== "active")) {
      throw new Error("ADMIN_NOT_APPROVED");
    }

    // Repair legacy Admin documents created before status/email binding was enforced.
    if (!data.status || data.email !== user.email) {
      await updateDoc(doc(db, "admins", user.uid), {
        status: "active",
        email: user.email
      });
      const repaired = await getDoc(doc(db, "admins", user.uid));
      if (!repaired.exists()) throw new Error("ADMIN_PROFILE_REPAIR_FAILED");
      data = repaired.data();
    }
    if (data.role !== "admin" || String(data.status || "").toLowerCase() !== "active" || data.email !== user.email) {
      throw new Error("ADMIN_PROFILE_REPAIR_FAILED");
    }
    adminUid.hidden = true;
    showDashboard(true);
    adminName.textContent = user.displayName || user.email || "Administrator";
    await loadStats();
  } catch (error) {
    console.error("Admin authorization failed:", error);
    const text = error.message === "ADMIN_NOT_APPROVED"
      ? "এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়। শুধু নির্ধারিত প্রথম Admin অ্যাকাউন্টটি একবার নিজে অনুমোদন চালু করতে পারবে; অন্য Admin কেবল সক্রিয় Admin অনুমোদন দিতে পারবেন।"
      : error.message === "EMAIL_PASSWORD_ONLY"
        ? "Admin পোর্টালে Google Login অনুমোদিত নয়। ইমেইল ও পাসওয়ার্ড ব্যবহার করুন।"
        : error.message === "ADMIN_PROFILE_REPAIR_FAILED"
          ? "Admin প্রোফাইল স্বয়ংক্রিয়ভাবে ঠিক করা যায়নি। Admin UID, যাচাইকৃত Email এবং Firestore Rules পরীক্ষা করুন।"
          : "Admin অনুমোদন যাচাই করা যায়নি। Firebase Firestore Rules ও সংযোগ পরীক্ষা করুন।";
    showMessage(text, true);
    await signOut(auth);
  } finally {
    checking = false;
  }
});
