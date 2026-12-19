import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendEmailVerification, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, getCountFromServer, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-functions.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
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
const functions = getFunctions(app, "us-central1");
const BOOTSTRAP_ADMIN_UID = "xvTlGfmI22Zn4V3P7pxXEln4hFl1";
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

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "যাচাই করা হচ্ছে…";
  showMessage("ইমেইল ও পাসওয়ার্ড যাচাই করা হচ্ছে…");
  try {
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
    showMessage(
      error.code === "auth/too-many-requests"
        ? "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।"
        : "লগইন করা যায়নি। অনুমোদিত ইমেইল ও পাসওয়ার্ড যাচাই করুন।",
      true
    );
  } finally {
    button.disabled = false;
    button.textContent = "নিরাপদে প্রবেশ করুন";
  }
});

bootstrapAdminButton.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user || user.uid !== BOOTSTRAP_ADMIN_UID || !user.emailVerified) {
    showMessage("প্রথম Admin অনুমোদনের জন্য নির্ধারিত যাচাইকৃত অ্যাকাউন্ট প্রয়োজন।", true);
    return;
  }
  bootstrapAdminButton.disabled = true;
  bootstrapAdminButton.textContent = "নিরাপদ অনুমোদন তৈরি হচ্ছে…";
  try {
    const bootstrap = httpsCallable(functions, "bootstrapFirstAdmin");
    await bootstrap({});
    await user.getIdToken(true);
    const access = await getDoc(doc(db, "admins", user.uid));
    if (!access.exists() || access.data().role !== "admin" || access.data().status !== "active") {
      throw new Error("Admin role confirmation failed");
    }
    bootstrapAdminButton.hidden = true;
    adminUid.hidden = true;
    showMessage("প্রথম Admin অ্যাকাউন্ট নিরাপদভাবে সক্রিয় হয়েছে।", false);
    showDashboard(true);
    adminName.textContent = user.displayName || user.email || "Administrator";
    await loadStats();
  } catch (error) {
    console.error("Admin bootstrap failed:", error);
    showMessage("প্রথম Admin স্বয়ংক্রিয়ভাবে সক্রিয় করা যায়নি। Firebase Functions স্থাপন ও প্রকল্পের বিলিং/অনুমতি যাচাই করুন।", true);
  } finally {
    bootstrapAdminButton.disabled = false;
    bootstrapAdminButton.textContent = "প্রথম Admin অনুমোদন চালু করুন";
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (confirm("আপনি কি Admin Dashboard থেকে লগআউট করতে চান?")) await signOut(auth);
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    checking = false;
    showDashboard(false);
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
      if (user.uid === BOOTSTRAP_ADMIN_UID) {
        adminUid.hidden = false;
        adminUid.textContent = "নির্ধারিত প্রথম Admin অ্যাকাউন্ট শনাক্ত হয়েছে। নিচের বোতামে চাপ দিলে সার্ভার নিরাপদভাবে Admin অনুমোদন তৈরি করবে।";
        bootstrapAdminButton.hidden = false;
        showMessage("প্রথম Admin সেটআপ একবার সম্পন্ন করতে হবে।", false);
        return;
      }
      adminUid.hidden = false;
      adminUid.textContent = "আপনার Firebase UID: " + user.uid;
      throw new Error("ADMIN_NOT_APPROVED");
    }
    const data = adminAccess.data();
    if (data.role !== "admin" || String(data.status || "active").toLowerCase() !== "active") {
      throw new Error("ADMIN_NOT_APPROVED");
    }
    adminUid.hidden = true;
    showDashboard(true);
    adminName.textContent = user.displayName || user.email || "Administrator";
    await loadStats();
  } catch (error) {
    console.error("Admin authorization failed:", error);
    const text = error.message === "ADMIN_NOT_APPROVED"
      ? "এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়। নির্ধারিত প্রথম Admin ছাড়া নতুন Admin কেবল অনুমোদিত সার্ভার-প্রক্রিয়ায় যোগ করা যাবে।"
      : error.message === "EMAIL_PASSWORD_ONLY"
        ? "Admin পোর্টালে Google Login অনুমোদিত নয়। ইমেইল ও পাসওয়ার্ড ব্যবহার করুন।"
        : "Admin অনুমোদন যাচাই করা যায়নি। Firebase Firestore Rules ও সংযোগ পরীক্ষা করুন।";
    showMessage(text, true);
    await signOut(auth);
  } finally {
    checking = false;
  }
});
