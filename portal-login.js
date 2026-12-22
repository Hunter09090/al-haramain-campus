import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail, sendEmailVerification, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const FIRST_ADMIN_UID = "3ZlMh6d0ImRhKyZ7tQeZXo6h2jj1";
const form = document.getElementById("portalLoginForm");
const emailInput = document.getElementById("portalEmail");
const passwordInput = document.getElementById("portalPassword");
const button = document.getElementById("portalLoginButton");
const message = document.getElementById("portalLoginMessage");
const googleButton = document.getElementById("studentGoogleLoginButton");
const requestedPortal = new URLSearchParams(location.search).get("portal");
const allowedPortals = ["admin", "teacher", "student", "parent"];
const portalIntent = allowedPortals.includes(requestedPortal) ? requestedPortal : "";
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

if (portalIntent === "student") {
  document.getElementById("portalLoginTitle").textContent = "শিক্ষার্থী লগইন";
  document.getElementById("portalLoginDescription").textContent = "Google Account দিয়ে সহজে প্রবেশ করুন।";
  googleButton.hidden = false;
} else if (portalIntent === "teacher") {
  document.getElementById("portalLoginTitle").textContent = "শিক্ষক লগইন";
} else if (portalIntent === "admin") {
  document.getElementById("portalLoginTitle").textContent = "Admin লগইন";
}

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = "unified-message " + type;
}

function getAuthErrorMessage(error) {
  const messages = {
    "auth/invalid-email": "ইমেইল ঠিকানার ফরম্যাট সঠিক নয়।",
    "auth/user-not-found": "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।",
    "auth/wrong-password": "পাসওয়ার্ড সঠিক নয়।",
    "auth/invalid-credential": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
    "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    "auth/network-request-failed": "ইন্টারনেট সংযোগে সমস্যা হয়েছে।",
    "auth/operation-not-allowed": "Firebase-এ Email/Password লগইন চালু নেই।",
    "auth/user-disabled": "এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।"
  };
  return messages[error.code] || "লগইন সম্পন্ন হয়নি। ইমেইল, পাসওয়ার্ড ও Firebase সংযোগ পরীক্ষা করুন।";
}

async function resolveRole(user) {
  const roleChecks = {
    admin: async () => {
      const snap = await getDoc(doc(db, "admins", user.uid));
      const data = snap.exists() ? snap.data() : null;
      return data?.role === "admin" && String(data.status).toLowerCase() === "active";
    },
    teacher: async () => {
      const snap = await getDoc(doc(db, "teacherAccounts", user.uid));
      if (!snap.exists()) return false;
      const data = snap.data();
      return String(data.status || "").toLowerCase() === "active"
        && String(data.email || "").trim().toLowerCase() === String(user.email || "").trim().toLowerCase();
    },
    student: async () => {
      const snap = await getDoc(doc(db, "students", user.uid));
      return snap.exists() && String(snap.data().status || "").toLowerCase() === "active";
    },
    parent: async () => {
      const links = await getDocs(query(collection(db, "guardianLinks"),
        where("guardianUid", "==", user.uid), where("status", "==", "active")));
      return !links.empty;
    }
  };
  // Active Admins can open every portal in preview mode without gaining role-specific edit rights.
  const adminSnap = await getDoc(doc(db, "admins", user.uid));
  const adminData = adminSnap.exists() ? adminSnap.data() : null;
  const isActiveAdmin = adminData?.role === "admin"
    && String(adminData.status || "").toLowerCase() === "active";
  if (isActiveAdmin) {
    const adminDestinations = {
      admin: "admin.html",
      teacher: "teacher-dashboard.html?adminPreview=1",
      student: "dashboard.html?adminPreview=1",
      parent: "guardian-portal.html?adminPreview=1"
    };
    const selected = portalIntent || "admin";
    return { role: "admin", url: adminDestinations[selected] || "admin.html" };
  }

  const destinations = { admin: "admin.html", teacher: "teacher-dashboard.html", student: "dashboard.html", parent: "dashboard.html" };
  const priority = portalIntent ? [portalIntent] : ["admin", "teacher", "student", "parent"];
  for (const role of priority) {
    try {
      if (await roleChecks[role]()) return { role, url: destinations[role] };
    } catch (error) {
      if (error.code !== "permission-denied") throw error;
    }
  }
  return null;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  button.textContent = "অনুমতি যাচাই হচ্ছে…";
  showMessage("আপনার অ্যাকাউন্ট ও Role যাচাই করা হচ্ছে…", "success");

  try {
    const credential = await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    const user = credential.user;

    if (!user.providerData.some((provider) => provider.providerId === "password")) {
      await signOut(auth);
      throw new Error("EMAIL_PASSWORD_ONLY");
    }

    if (!user.emailVerified) {
      await sendEmailVerification(user);
      await signOut(auth);
      showMessage("আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। যাচাই করে আবার প্রবেশ করুন।");
      return;
    }

    // The designated first Admin must complete the one-time secure bootstrap in Admin.
    if (user.uid === FIRST_ADMIN_UID) {
      const firstAdmin = await getDoc(doc(db, "admins", user.uid));
      if (!firstAdmin.exists() && (!portalIntent || portalIntent === "admin")) {
        location.replace("admin.html");
        return;
      }
    }

    const access = await resolveRole(user);
    if (!access) {
      showMessage(portalIntent
        ? "লগইন সফল, কিন্তু এই অ্যাকাউন্টে নির্বাচিত পোর্টালের সক্রিয় অনুমতি পাওয়া যায়নি। লগইন সেশন রাখা হয়েছে। Admin-কে Auth UID ও Role যাচাই করতে বলুন।"
        : "লগইন সফল, কিন্তু এই অ্যাকাউন্টে কোনো সক্রিয় Portal Role পাওয়া যায়নি। লগইন সেশন রাখা হয়েছে। মাদ্রাসার Admin-এর সঙ্গে যোগাযোগ করুন।");
      return;
    }

    location.replace(access.url);
  } catch (error) {
    console.error("Unified portal login failed:", error);
    if (error.message === "EMAIL_PASSWORD_ONLY") showMessage("শুধু Email ও Password দিয়ে প্রবেশ করা যাবে।");
    else showMessage(getAuthErrorMessage(error));
  } finally {
    button.disabled = false;
    button.textContent = "নিরাপদে প্রবেশ করুন";
  }
});

if (googleButton) {
  googleButton.addEventListener("click", async () => {
    googleButton.disabled = true;
    googleButton.textContent = "Google Account যাচাই হচ্ছে…";
    showMessage("Google Account দিয়ে প্রবেশ করা হচ্ছে…", "success");
    try {
      if (portalIntent !== "student") throw new Error("STUDENT_GOOGLE_ONLY");
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;
      if (!user.emailVerified) {
        await signOut(auth);
        throw new Error("GOOGLE_EMAIL_UNVERIFIED");
      }
      // Google accounts can enter the public student workspace without manual UID approval.
      // Private student records still require an active student profile.
      const access = await resolveRole(user);
      if (access?.role === "student") location.replace(access.url);
      else location.replace("dashboard.html?googleStudent=1");
    } catch (error) {
      console.error("Student Google login failed:", error);
      const errors = {
        "auth/popup-closed-by-user": "Google Login বাতিল করা হয়েছে।",
        "auth/popup-blocked": "Browser popup বন্ধ করেছে। আবার চেষ্টা করুন।",
        "auth/operation-not-allowed": "Firebase Console-এ Google Sign-In চালু করতে হবে।",
        "auth/account-exists-with-different-credential": "এই ইমেইলে অন্য Login পদ্ধতি আছে। Admin-এর সাহায্য নিন।",
        GOOGLE_EMAIL_UNVERIFIED: "Google ইমেইল যাচাই করা যায়নি।",
        STUDENT_GOOGLE_ONLY: "Google Login শুধু Student Portal-এর জন্য।"
      };
      showMessage(errors[error.code || error.message] || "Google দিয়ে প্রবেশ করা যায়নি। Firebase Google provider ও অনুমতি পরীক্ষা করুন।");
    } finally {
      googleButton.disabled = false;
      googleButton.textContent = "Google দিয়ে Student Login";
    }
  });
}

document.getElementById("resetPortalPassword").addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage("Password Reset করতে প্রথমে আপনার নিবন্ধিত Email লিখুন।");
    emailInput.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("Password Reset নির্দেশনা আপনার Email-এ পাঠানো হয়েছে।", "success");
  } catch (error) {
    console.error("Password reset failed:", error);
    showMessage(getAuthErrorMessage(error));
  }
});
