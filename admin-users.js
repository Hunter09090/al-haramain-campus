import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-functions.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, "us-central1");
const form = document.getElementById("teacherAccountForm");
const createButton = document.getElementById("createButton");
const formMessage = document.getElementById("formMessage");
const listMessage = document.getElementById("listMessage");
const list = document.getElementById("teacherList");
const count = document.getElementById("teacherCount");

function message(target, value, isError = false) {
  target.textContent = value;
  target.className = "message" + (isError ? " error" : " success");
}

function makeTeacherRow(teacher) {
  const row = document.createElement("article");
  row.className = "teacher";
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = "👩‍🏫";
  const details = document.createElement("div");
  details.className = "details";
  const name = document.createElement("strong");
  name.textContent = teacher.name || "শিক্ষক";
  const meta = document.createElement("small");
  meta.textContent = [teacher.email, teacher.designation, teacher.department].filter(Boolean).join(" · ");
  const status = document.createElement("span");
  const active = String(teacher.status || "").toLowerCase() === "active";
  status.className = "status " + (active ? "active" : "inactive");
  status.textContent = active ? "সক্রিয়" : "নিষ্ক্রিয়";
  details.append(name, meta, status);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "secondary";
  toggle.textContent = active ? "অ্যাকাউন্ট বন্ধ" : "আবার চালু";
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      const next = active ? "Inactive" : "Active";
      await httpsCallable(functions, "setTeacherAccountStatus")({ uid: teacher.uid, status: next });
      message(listMessage, "অ্যাকাউন্টের অবস্থা হালনাগাদ হয়েছে।");
      await loadTeachers();
    } catch (error) {
      console.error("Teacher status update failed:", error);
      message(listMessage, "অ্যাকাউন্টের অবস্থা পরিবর্তন করা যায়নি। অনুমতি ও Functions deployment পরীক্ষা করুন।", true);
      toggle.disabled = false;
    }
  });
  row.append(avatar, details, toggle);
  return row;
}

async function loadTeachers() {
  list.replaceChildren();
  const loading = document.createElement("div");
  loading.className = "empty";
  loading.textContent = "শিক্ষকের তথ্য লোড হচ্ছে…";
  list.appendChild(loading);
  try {
    const snapshot = await getDocs(query(collection(db, "teacherAccounts"), orderBy("name")));
    list.replaceChildren();
    count.textContent = snapshot.size.toLocaleString("bn-BD") + " জন";
    if (snapshot.empty) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "এখনো কোনো শিক্ষক অ্যাকাউন্ট তৈরি করা হয়নি।";
      list.appendChild(empty);
      return;
    }
    snapshot.forEach((item) => list.appendChild(makeTeacherRow({ uid: item.id, ...item.data() })));
  } catch (error) {
    console.error("Teacher accounts load failed:", error);
    list.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "তালিকা লোড করা যায়নি। Firestore Rules প্রকাশ এবং Admin অনুমতি যাচাই করুন।";
    list.appendChild(empty);
    count.textContent = "—";
  }
}

document.getElementById("adminAccountForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.getElementById("adminNameInput").value.trim();
  const email = document.getElementById("adminEmailInput").value.trim();
  const button = document.getElementById("createAdminButton");
  button.disabled = true;
  try {
    await httpsCallable(functions, "createAdminAccount")({ name, email });
    try {
      await sendPasswordResetEmail(auth, email);
      message(document.getElementById("adminFormMessage"), "নতুন Admin অ্যাকাউন্ট তৈরি হয়েছে এবং পাসওয়ার্ড সেট করার ইমেইল পাঠানো হয়েছে।");
    } catch (emailError) {
      console.error("Admin setup email failed:", emailError);
      message(document.getElementById("adminFormMessage"), "Admin অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু ইমেইল পাঠানো যায়নি। Firebase Authentication ইমেইল সেটিং পরীক্ষা করুন।", true);
    }
    event.target.reset();
  } catch (error) {
    console.error("Admin account creation failed:", error);
    const text = error.code === "functions/already-exists"
      ? "এই ইমেইলে আগে থেকেই Firebase অ্যাকাউন্ট রয়েছে।"
      : error.code === "functions/permission-denied"
        ? "শুধু সক্রিয় Admin নতুন Admin তৈরি করতে পারবেন।"
        : "Admin অ্যাকাউন্ট তৈরি করা যায়নি। Firebase Functions deployment ও billing যাচাই করুন।";
    message(document.getElementById("adminFormMessage"), text, true);
  } finally {
    button.disabled = false;
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    name: document.getElementById("teacherName").value.trim(),
    email: document.getElementById("teacherEmail").value.trim(),
    designation: document.getElementById("teacherDesignation").value.trim(),
    department: document.getElementById("teacherDepartment").value.trim()
  };
  createButton.disabled = true;
  createButton.textContent = "অ্যাকাউন্ট তৈরি হচ্ছে…";
  try {
    const result = await httpsCallable(functions, "createTeacherAccount")(payload);
    try {
      await sendPasswordResetEmail(auth, payload.email);
      message(formMessage, "শিক্ষক অ্যাকাউন্ট তৈরি হয়েছে এবং পাসওয়ার্ড সেট করার ইমেইল পাঠানো হয়েছে।");
    } catch (emailError) {
      console.error("Teacher setup email failed:", emailError);
      message(formMessage, "অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু ইমেইল পাঠানো যায়নি। Firebase Authentication-এর Email/Password ও ইমেইল টেমপ্লেট পরীক্ষা করুন।", true);
    }
    form.reset();
    await loadTeachers();
  } catch (error) {
    console.error("Teacher account creation failed:", error);
    const text = error.code === "functions/already-exists"
      ? "এই ইমেইলে আগে থেকেই Firebase অ্যাকাউন্ট রয়েছে।"
      : error.code === "functions/permission-denied"
        ? "শুধু সক্রিয় Admin শিক্ষক অ্যাকাউন্ট তৈরি করতে পারবেন।"
        : "শিক্ষক অ্যাকাউন্ট তৈরি করা যায়নি। Firebase Functions deploy ও বিলিং সেটআপ পরীক্ষা করুন।";
    message(formMessage, text, true);
  } finally {
    createButton.disabled = false;
    createButton.textContent = "অ্যাকাউন্ট তৈরি ও ইমেইল পাঠান";
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("admin.html");
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("admin.html");
    return;
  }
  try {
    const role = await getDoc(doc(db, "admins", user.uid));
    if (!user.emailVerified || !role.exists() || role.data().role !== "admin" || role.data().status !== "active") {
      await signOut(auth);
      location.replace("admin.html?unauthorized=1");
      return;
    }
    await loadTeachers();
  } catch (error) {
    console.error("Admin role check failed:", error);
    await signOut(auth);
    location.replace("admin.html?access=check-failed");
  }
});
