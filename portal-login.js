import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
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
  const adminRef = await getDoc(doc(db, "admins", user.uid));
  if (adminRef.exists()) {
    const role = adminRef.data();
    if (role.role === "admin" && String(role.status).toLowerCase() === "active") {
      return { role: "admin", url: "admin.html" };
    }
  }

  // Non-teacher accounts may be denied this document by Firestore Rules.
  // Treat that expected denial as "no Teacher role" and continue role detection.
  let teacherRef = null;
  try {
    teacherRef = await getDoc(doc(db, "teacherAccounts", user.uid));
  } catch (error) {
    if (error.code !== "permission-denied") throw error;
  }
  if (teacherRef?.exists()) {
    const teacher = teacherRef.data();
    const sameEmail = String(teacher.email || "").trim().toLowerCase() === String(user.email || "").trim().toLowerCase();
    if (sameEmail && String(teacher.status || "").toLowerCase() === "active") {
      return { role: "teacher", url: "teacher-dashboard.html" };
    }
  }

  const studentRef = await getDoc(doc(db, "students", user.uid));
  if (studentRef.exists() && String(studentRef.data().status || "").toLowerCase() === "active") {
    return { role: "student", url: "dashboard.html" };
  }

  const guardianLinks = await getDocs(query(
    collection(db, "guardianLinks"),
    where("guardianUid", "==", user.uid),
    where("status", "==", "active")
  ));
  if (!guardianLinks.empty) return { role: "parent", url: "dashboard.html" };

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
      if (!firstAdmin.exists()) {
        location.replace("admin.html");
        return;
      }
    }

    const access = await resolveRole(user);
    if (!access) {
      await signOut(auth);
      showMessage("এই অ্যাকাউন্টে কোনো সক্রিয় Portal Role পাওয়া যায়নি। মাদ্রাসার Admin-এর সঙ্গে যোগাযোগ করুন।");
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
