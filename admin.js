/* =========================================================
   AL-HARAMAIN ADMIN DASHBOARD
   Firebase Authentication + live overview counters
========================================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore,
  collection,
  getCountFromServer,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

/* Keep this config aligned with firebase-config.js. */
const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f",
  measurementId: "G-LSMDHF5TDY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

/* Cache the dashboard elements once. */
const loginPage = document.getElementById("loginPage");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("emailLogin");
const loginMessage = document.getElementById("loginMessage");
const googleLoginButton = document.getElementById("googleLogin");
const logoutButton = document.getElementById("logoutBtn");
const adminName = document.getElementById("adminName");
const adminUid = document.getElementById("adminUid");

/* Show a clear message without exposing sensitive auth details. */
if (new URLSearchParams(window.location.search).has("unauthorized")) {
  showLoginMessage("এই অ্যাকাউন্টটি এখনো Admin হিসেবে অনুমোদিত নয়। নিচের UID-টি admins collection-এ যোগ করুন।", true);
}
if (new URLSearchParams(window.location.search).has("access")) {
  showLoginMessage("Admin access যাচাই করা যায়নি। Firestore Rules প্রকাশ হয়েছে কি না পরীক্ষা করুন।", true);
}
function showLoginMessage(message, isError = false) {
  loginMessage.textContent = message;
  loginMessage.classList.toggle("error", isError);
  loginMessage.classList.toggle("success", !isError);
}

/* Toggle between login and dashboard after Firebase confirms auth. */
function setDashboardVisible(isVisible) {
  loginPage.classList.toggle("hidden", isVisible);
  dashboard.classList.toggle("hidden", !isVisible);
}

/* Email/password sign-in. */
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const submitButton = loginForm.querySelector('button[type="submit"]');

  if (!email || !password) {
    showLoginMessage("ইমেইল ও পাসওয়ার্ড লিখুন।", true);
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "প্রবেশ করা হচ্ছে...";
  showLoginMessage("নিরাপদে লগইন করা হচ্ছে...");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    showLoginMessage("লগইন সফল হয়েছে।");
  } catch (error) {
    console.error("Admin email login failed:", error);
    showLoginMessage(
      error.code === "auth/too-many-requests"
        ? "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।"
        : "লগইন করা যায়নি। ইমেইল ও পাসওয়ার্ড যাচাই করুন।",
      true
    );
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Login";
  }
});

/* Google sign-in. */
googleLoginButton.addEventListener("click", async () => {
  googleLoginButton.disabled = true;
  googleLoginButton.textContent = "Google দিয়ে প্রবেশ করা হচ্ছে...";

  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    console.error("Admin Google login failed:", error);
    showLoginMessage(
      error.code === "auth/popup-closed-by-user"
        ? "লগইন উইন্ডো বন্ধ করা হয়েছে।"
        : "Google দিয়ে লগইন করা যায়নি। Firebase Authentication সেটিংস পরীক্ষা করুন।",
      true
    );
  } finally {
    googleLoginButton.disabled = false;
    googleLoginButton.textContent = "🔵 Login with Google";
  }
});

/* Logout current administrator. */
logoutButton.addEventListener("click", async () => {
  if (!window.confirm("আপনি কি লগআউট করতে চান?")) return;

  try {
    await signOut(auth);
  } catch (error) {
    console.error("Admin logout failed:", error);
    window.alert("লগআউট করা যায়নি। আবার চেষ্টা করুন।");
  }
});

/* Load dashboard counts from the existing Firestore collections. */
async function loadDashboardStats() {
  const counters = [
    ["noticeCount", "notices"],
    ["achievementCount", "achievements"],
    ["departmentCount", "departments"],
    ["applicationCount", "admissions"]
  ];

  await Promise.all(counters.map(async ([elementId, collectionName]) => {
    const element = document.getElementById(elementId);

    try {
      const snapshot = await getCountFromServer(collection(db, collectionName));
      element.textContent = snapshot.data().count.toLocaleString("bn-BD");
    } catch (error) {
      console.warn(`Could not load ${collectionName} count:`, error);
      element.textContent = "—";
    }
  }));
}

/* Keep the page state synchronized with Firebase Authentication. */
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    setDashboardVisible(false);
    adminName.textContent = "Admin";
    return;
  }

  try {
    const adminAccess = await getDoc(doc(db, "admins", user.uid));
    if (!adminAccess.exists()) {
      setDashboardVisible(false);
      if (adminUid) {
        adminUid.hidden = false;
        adminUid.textContent = "আপনার Firebase UID: " + user.uid;
      }
      showLoginMessage("এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়। Firestore Console-এ admins collection তৈরি করে document ID হিসেবে এই UID যোগ করুন।", true);
      await signOut(auth);
      return;
    }

    if (adminUid) adminUid.hidden = true;
    setDashboardVisible(true);
    adminName.textContent = user.displayName || user.email || "Administrator";
    await loadDashboardStats();
  } catch (error) {
    console.error("Admin access check failed:", error);
    setDashboardVisible(false);
    if (adminUid) {
      adminUid.hidden = false;
      adminUid.textContent = "আপনার Firebase UID: " + user.uid;
    }
    showLoginMessage("Admin access যাচাই করা যায়নি। Firestore Rules প্রকাশ হয়েছে কি না পরীক্ষা করুন।", true);
  }
});
