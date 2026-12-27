import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, linkWithCredential, sendPasswordResetEmail, sendEmailVerification, signOut, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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
const allowedPortals = ["admin", "teacher", "student", "parent", "guardian"];
const portalIntent = allowedPortals.includes(requestedPortal) ? requestedPortal : "";
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const portalLabels = {
  admin: "Admin লগইন",
  teacher: "শিক্ষক লগইন",
  student: "শিক্ষার্থী / অভিভাবক লগইন",
  parent: "অভিভাবক লগইন",
  guardian: "অভিভাবক লগইন"
};

if (portalIntent) {
  document.getElementById("portalLoginTitle").textContent = portalLabels[portalIntent];
}
if (portalIntent === "student" || portalIntent === "parent" || portalIntent === "guardian") {
  document.getElementById("portalLoginDescription").textContent = "শিক্ষার্থী ও অভিভাবক Email/Password অথবা Google Account দিয়ে প্রবেশ করতে পারবেন। অনুমোদিত UID ও সক্রিয় Role যাচাই করা হবে।";
  googleButton.hidden = false;
}
if (portalIntent === "teacher") {
  document.getElementById("portalLoginDescription").textContent = "শিক্ষকগণ শুধু মাদ্রাসা কর্তৃক নির্ধারিত Email ও Password দিয়ে প্রবেশ করবেন।";
}
if (portalIntent === "admin") {
  document.getElementById("portalLoginDescription").textContent = "শুধু নির্ধারিত Admin Email ও Password দিয়ে Admin Workspace-এ প্রবেশ করা যাবে।";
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
    "auth/operation-not-allowed": "Firebase-এ প্রয়োজনীয় Sign-in provider চালু নেই।",
    "auth/user-disabled": "এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।"
  };
  return messages[error.code] || "লগইন সম্পন্ন হয়নি। ইমেইল, পাসওয়ার্ড ও Firebase সংযোগ পরীক্ষা করুন।";
}

async function readActiveAdmin(user) {
  if (!user.emailVerified || !user.providerData.some((provider) => provider.providerId === "password")) return false;
  const adminRef = doc(db, "admins", user.uid);
  const snap = await getDoc(adminRef);
  if (!snap.exists()) return false;

  let data = snap.data();
  const status = String(data.status || "").toLowerCase();
  if (data.role !== "admin" || (status && status !== "active")) return false;

  // Apply the same narrowly scoped legacy profile repair as admin.js.
  if (!data.status || data.email !== user.email) {
    await updateDoc(adminRef, { status: "active", email: user.email });
    const repaired = await getDoc(adminRef);
    if (!repaired.exists()) return false;
    data = repaired.data();
  }
  return data.role === "admin"
    && String(data.status || "").toLowerCase() === "active"
    && data.email === user.email;
}

async function isActiveTeacher(user) {
  const snap = await getDoc(doc(db, "teacherAccounts", user.uid));
  if (!snap.exists()) return false;
  const data = snap.data();
  return String(data.status || "").toLowerCase() === "active"
    && String(data.email || "").trim().toLowerCase() === String(user.email || "").trim().toLowerCase();
}

async function isActiveStudent(user) {
  const snap = await getDoc(doc(db, "students", user.uid));
  return snap.exists() && String(snap.data().status || "").toLowerCase() === "active";
}

async function isActiveGuardian(user) {
  const links = await getDocs(query(
    collection(db, "guardianLinks"),
    where("guardianUid", "==", user.uid),
    where("status", "==", "active")
  ));
  return !links.empty;
}

async function resolveRole(user) {
  const destinations = {
    admin: "admin.html",
    teacher: "teacher-dashboard.html",
    student: "dashboard.html",
    parent: "guardian-portal.html",
    guardian: "guardian-portal.html"
  };

  // An active Admin can open any workspace, but must use the one designated
  // Admin Email/Password account. The requested portal is respected.
  if (await readActiveAdmin(user)) {
    const selected = portalIntent || "admin";
    const adminDestinations = {
      admin: "admin.html",
      teacher: "teacher-dashboard.html?adminPreview=1",
      student: "dashboard.html?adminPreview=1",
      parent: "guardian-portal.html?adminPreview=1",
      guardian: "guardian-portal.html?adminPreview=1"
    };
    return { role: "admin", url: adminDestinations[selected] || "admin.html" };
  }

  // A missing Admin role on the fixed bootstrap UID is never silently treated
  // as a normal role. The first-time setup must be completed in admin.html.
  if (user.uid === FIRST_ADMIN_UID && (!portalIntent || portalIntent === "admin")) {
    const snap = await getDoc(doc(db, "admins", user.uid));
    if (!snap.exists()) return { role: "admin-bootstrap", url: "admin.html" };
  }

  const candidates = portalIntent === "teacher" ? ["teacher"]
    : portalIntent === "student" ? ["student", "parent"]
    : portalIntent === "parent" || portalIntent === "guardian" ? ["parent"]
    : portalIntent === "admin" ? []
    : ["teacher", "student", "parent"];

  for (const role of candidates) {
    try {
      const allowed = role === "teacher" ? await isActiveTeacher(user)
        : role === "student" ? await isActiveStudent(user)
        : await isActiveGuardian(user);
      if (allowed) return { role, url: destinations[role] };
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
    await setPersistence(auth, browserLocalPersistence);
    const credential = await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    const user = credential.user;
    const isPasswordUser = user.providerData.some((provider) => provider.providerId === "password");
    if (!isPasswordUser) {
      await signOut(auth);
      throw new Error("EMAIL_PASSWORD_ONLY");
    }
    if (!user.emailVerified) {
      await sendEmailVerification(user);
      await signOut(auth);
      showMessage("আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। যাচাই করে আবার প্রবেশ করুন।");
      return;
    }

    const access = await resolveRole(user);
    if (!access) {
      showMessage(portalIntent === "admin"
        ? "এই অ্যাকাউন্টটি নির্ধারিত Admin হিসেবে অনুমোদিত নয়।"
        : "লগইন সফল, কিন্তু নির্বাচিত পোর্টালের জন্য সক্রিয় অনুমতি পাওয়া যায়নি। Admin-কে আপনার Auth UID ও Role যাচাই করতে বলুন।");
      await signOut(auth);
      return;
    }
    location.replace(access.url);
  } catch (error) {
    console.error("Unified portal login failed:", error);
    if (error.message === "EMAIL_PASSWORD_ONLY") showMessage("শুধু Email ও Password দিয়ে এই পোর্টালে প্রবেশ করা যাবে।");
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
      if (!["student", "parent", "guardian"].includes(portalIntent)) {
        throw new Error("GOOGLE_ROLE_NOT_ALLOWED");
      }
      let user;
      try {
        user = (await signInWithPopup(auth, googleProvider)).user;
      } catch (popupError) {
        // Firebase may reject Google sign-in when the same email already owns
        // an Email/Password account. Link the pending Google credential to
        // that existing UID only after the user proves the password.
        if (popupError.code !== "auth/account-exists-with-different-credential") throw popupError;
        const pendingGoogleCredential = GoogleAuthProvider.credentialFromError(popupError);
        const collisionEmail = popupError.customData?.email || emailInput.value.trim();
        const existingPassword = passwordInput.value;
        if (!pendingGoogleCredential || !collisionEmail || !existingPassword) {
          emailInput.value = collisionEmail;
          throw new Error("GOOGLE_LINK_PASSWORD_REQUIRED");
        }
        const existingAccount = await signInWithEmailAndPassword(auth, collisionEmail, existingPassword);
        try {
          user = (await linkWithCredential(existingAccount.user, pendingGoogleCredential)).user;
        } catch (linkError) {
          await signOut(auth);
          if (linkError.code === "auth/credential-already-in-use") {
            throw new Error("GOOGLE_UID_ALREADY_LINKED");
          }
          throw linkError;
        }
      }
      if (!user.emailVerified) {
        await signOut(auth);
        throw new Error("GOOGLE_EMAIL_UNVERIFIED");
      }
      const access = await resolveRole(user);
      if (!access || !["student", "parent", "guardian"].includes(access.role)) {
        await signOut(auth);
        throw new Error("GOOGLE_ROLE_NOT_APPROVED");
      }
      location.replace(access.url);
    } catch (error) {
      console.error("Student/Guardian Google login failed:", error);
      const errors = {
        "auth/popup-closed-by-user": "Google Login বাতিল করা হয়েছে।",
        "auth/popup-blocked": "Browser popup বন্ধ করেছে। আবার চেষ্টা করুন।",
        "auth/operation-not-allowed": "Firebase Console-এ Google Sign-In চালু করতে হবে।",
        "auth/account-exists-with-different-credential": "এই ইমেইলে অন্য Login পদ্ধতি আছে। বিদ্যমান Email/Password দিয়ে যাচাই করে Google যুক্ত করুন।",
        "auth/wrong-password": "বিদ্যমান Email/Password অ্যাকাউন্টের পাসওয়ার্ড সঠিক নয়।",
        "auth/invalid-credential": "বিদ্যমান Email/Password অ্যাকাউন্টের ইমেইল বা পাসওয়ার্ড সঠিক নয়।",
        GOOGLE_LINK_PASSWORD_REQUIRED: "এই ইমেইলে আগে থেকেই Email/Password অ্যাকাউন্ট আছে। ইমেইল ও সেই অ্যাকাউন্টের পাসওয়ার্ড লিখে আবার Google দিয়ে প্রবেশ করুন; তখন একই Firebase UID-তে Google যুক্ত হবে।",
        GOOGLE_UID_ALREADY_LINKED: "এই Google UID অন্য Firebase অ্যাকাউন্টে যুক্ত আছে। নিরাপত্তার জন্য স্বয়ংক্রিয়ভাবে দুই UID এক করা হয়নি; Admin-কে UID যাচাই করে role record ঠিক করতে বলুন।",
        GOOGLE_EMAIL_UNVERIFIED: "Google ইমেইল যাচাই করা যায়নি।",
        GOOGLE_ROLE_NOT_ALLOWED: "Google Login শুধু Student ও Guardian Portal-এ চালু।",
        GOOGLE_ROLE_NOT_APPROVED: "এই Google UID-তে সক্রিয় Student বা Guardian অনুমতি নেই। Admin-কে Google UID দিন, Admin সেটি অনুমোদন করলে আবার চেষ্টা করুন।"
      };
      showMessage(errors[error.code || error.message] || "Google দিয়ে প্রবেশ করা যায়নি। Firebase Google provider ও অনুমতি পরীক্ষা করুন।");
    } finally {
      googleButton.disabled = false;
      googleButton.textContent = "Google দিয়ে প্রবেশ করুন";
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
