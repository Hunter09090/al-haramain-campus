import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, getDocs, addDoc, deleteDoc, updateDoc, doc, getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);
const collectionsForBackup = [
  "admins", "students", "teachers", "teacherAccounts", "guardianLinks",
  "exams", "fees", "attendance", "quarterlyAttendance", "results",
  "notices", "admissions"
];

let students = [];
let exams = [];
let fees = [];

function showMessage(id, message, error = false) {
  $(id).textContent = message;
  $(id).className = "status-line " + (error ? "error" : "success");
}

function makeRecord(title, detail, actionLabel, onAction) {
  const row = document.createElement("article");
  row.className = "record";
  const info = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = title || "—";
  const small = document.createElement("small");
  small.textContent = detail || "";
  info.append(strong, small);
  row.append(info);
  if (actionLabel) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = actionLabel;
    button.addEventListener("click", onAction);
    row.append(button);
  }
  return row;
}

async function loadStudents() {
  const snapshot = await getDocs(collection(db, "students"));
  students = snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))
    .filter((student) => String(student.status || "").toLowerCase() === "active")
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "bn"));
  const select = $("feeStudent");
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "শিক্ষার্থী নির্বাচন করুন";
  select.append(placeholder);
  students.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.uid;
    option.textContent = (student.name || "শিক্ষার্থী") + " · " + (student.className || "") + " · রোল " + (student.roll || "—");
    select.append(option);
  });
}

async function loadExams() {
  const snapshot = await getDocs(collection(db, "exams"));
  exams = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(b.startDate || "").localeCompare(String(a.startDate || "")));
  const host = $("examList");
  host.replaceChildren();
  if (!exams.length) {
    host.textContent = "এখনো কোনো পরীক্ষার সময়সূচি যোগ করা হয়নি।";
    return;
  }
  exams.forEach((exam) => {
    host.append(makeRecord(
      exam.title,
      [exam.className, exam.academicYear, exam.startDate + " – " + exam.endDate, exam.status === "published" ? "প্রকাশিত" : "খসড়া"].join(" · "),
      "মুছুন",
      async () => {
        if (!confirm("এই পরীক্ষার সময়সূচি মুছে ফেলতে চান?")) return;
        try {
          await deleteDoc(doc(db, "exams", exam.id));
          await loadExams();
        } catch (error) {
          console.error(error);
          showMessage("examMessage", "সময়সূচি মুছতে ব্যর্থ হয়েছে।", true);
        }
      }
    ));
  });
}

async function loadFees() {
  const snapshot = await getDocs(collection(db, "fees"));
  fees = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(b.academicYear + b.month).localeCompare(String(a.academicYear + a.month)));
  const host = $("feeList");
  host.replaceChildren();
  if (!fees.length) {
    host.textContent = "এখনো কোনো ফি রেকর্ড নেই।";
    return;
  }
  fees.slice(0, 100).forEach((fee) => {
    const detail = fee.month + " · মোট ৳" + Number(fee.totalAmount || 0).toLocaleString("en-US")
      + " · জমা ৳" + Number(fee.paidAmount || 0).toLocaleString("en-US")
      + " · বকেয়া ৳" + Number(fee.dueAmount || 0).toLocaleString("en-US")
      + " · " + fee.status;
    host.append(makeRecord(fee.studentName, detail, "জমা আপডেট", async () => {
      const input = prompt("এ পর্যন্ত মোট কত টাকা জমা হয়েছে?", String(fee.paidAmount || 0));
      if (input === null) return;
      const paidAmount = Number(input);
      if (!Number.isInteger(paidAmount) || paidAmount < 0 || paidAmount > Number(fee.totalAmount || 0)) {
        showMessage("feeMessage", "জমার পরিমাণ পূর্ণ টাকা হতে হবে এবং মোট ফি অতিক্রম করা যাবে না।", true);
        return;
      }
      const dueAmount = Number(fee.totalAmount || 0) - paidAmount;
      try {
        await updateDoc(doc(db, "fees", fee.id), {
          paidAmount,
          dueAmount,
          status: dueAmount === 0 ? "paid" : paidAmount > 0 ? "partial" : "due",
          updatedAt: serverTimestamp()
        });
        showMessage("feeMessage", "জমার তথ্য আপডেট হয়েছে।");
        await loadFees();
      } catch (error) {
        console.error("Fee payment update failed:", error);
        showMessage("feeMessage", "জমার তথ্য আপডেট করা যায়নি।", true);
      }
    }));
  });
}

async function loadReports() {
  const names = ["students", "teacherAccounts", "attendance", "fees", "exams", "results"];
  const snapshots = await Promise.all(names.map((name) => getDocs(collection(db, name))));
  const data = Object.fromEntries(names.map((name, index) => [name, snapshots[index].docs.map((item) => item.data())]));
  const dueTotal = data.fees.reduce((sum, fee) => sum + Number(fee.dueAmount || 0), 0);
  const absentCount = data.attendance.filter((record) => record.status === "absent").length;
  const presentCount = data.attendance.filter((record) => record.status === "present").length;
  const metrics = [
    ["শিক্ষার্থী", data.students.length],
    ["শিক্ষক অ্যাকাউন্ট", data.teacherAccounts.length],
    ["পরীক্ষা", data.exams.length],
    ["ফলাফল", data.results.length],
    ["উপস্থিতি রেকর্ড", data.attendance.length],
    ["অনুপস্থিতি", absentCount],
    ["উপস্থিত", presentCount],
    ["মোট বকেয়া", "৳" + dueTotal.toLocaleString("en-US")]
  ];
  const host = $("reportStats");
  host.replaceChildren();
  metrics.forEach(([label, value]) => {
    const card = document.createElement("div");
    card.className = "stat";
    const strong = document.createElement("strong");
    strong.textContent = typeof value === "number" ? value.toLocaleString("bn-BD") : value;
    const span = document.createElement("span");
    span.textContent = label;
    card.append(strong, span);
    host.append(card);
  });
}

async function downloadBackup() {
  const button = $("downloadBackup");
  button.disabled = true;
  showMessage("backupMessage", "ব্যাকআপ তৈরি হচ্ছে…");
  try {
    const entries = await Promise.all(collectionsForBackup.map(async (name) => {
      const snapshot = await getDocs(collection(db, name));
      return [name, snapshot.docs.map((item) => ({ id: item.id, data: item.data() }))];
    }));
    const [settings, stats] = await Promise.all([
      getDoc(doc(db, "siteSettings", "current")),
      getDoc(doc(db, "publicStats", "current"))
    ]);
    if (settings.exists()) entries.push(["siteSettings", [{ id: "current", data: settings.data() }]]);
    if (stats.exists()) entries.push(["publicStats", [{ id: "current", data: stats.data() }]]);
    const backup = {
      product: "Al-Haramain Digital Campus",
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      collections: Object.fromEntries(entries)
    };
    const json = JSON.stringify(backup, (key, value) => {
      if (value && typeof value.toDate === "function") return value.toDate().toISOString();
      return value;
    }, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "al-haramain-campus-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showMessage("backupMessage", "JSON Backup তৈরি হয়েছে। নিরাপদ স্থানে সংরক্ষণ করুন।");
  } catch (error) {
    console.error("Campus backup failed:", error);
    showMessage("backupMessage", "Backup তৈরি হয়নি। Admin অনুমতি ও Firestore Rules যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
}

$("examForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const startDate = $("examStart").value;
  const endDate = $("examEnd").value;
  const subjects = $("examSubjects").value.split(",").map((item) => item.trim()).filter(Boolean);
  if (endDate < startDate || !subjects.length || subjects.length > 30) {
    showMessage("examMessage", "তারিখের সীমা এবং ১–৩০টি বিষয় সঠিকভাবে দিন।", true);
    return;
  }
  const button = $("saveExam");
  button.disabled = true;
  try {
    await addDoc(collection(db, "exams"), {
      title: $("examTitle").value.trim(),
      className: $("examClass").value.trim(),
      academicYear: $("examYear").value.trim(),
      startDate,
      endDate,
      subjects,
      status: $("examStatus").value,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("examForm").reset();
    showMessage("examMessage", "পরীক্ষার সময়সূচি সংরক্ষণ হয়েছে।");
    await loadExams();
  } catch (error) {
    console.error("Exam schedule save failed:", error);
    showMessage("examMessage", "সময়সূচি সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});

$("feeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const student = students.find((item) => item.uid === $("feeStudent").value);
  const totalAmount = Number($("feeTotal").value);
  const paidAmount = Number($("feePaid").value);
  if (!student || !Number.isInteger(totalAmount) || !Number.isInteger(paidAmount) || totalAmount < 0 || paidAmount < 0 || paidAmount > totalAmount) {
    showMessage("feeMessage", "শিক্ষার্থী ও টাকার পরিমাণ সঠিকভাবে নির্বাচন করুন।", true);
    return;
  }
  const button = $("saveFee");
  button.disabled = true;
  try {
    const dueAmount = totalAmount - paidAmount;
    await addDoc(collection(db, "fees"), {
      studentUid: student.uid,
      studentName: student.name || "",
      className: student.className || "",
      roll: String(student.roll || ""),
      month: $("feeMonth").value.trim(),
      academicYear: $("feeYear").value.trim(),
      totalAmount,
      paidAmount,
      dueAmount,
      status: dueAmount === 0 ? "paid" : paidAmount > 0 ? "partial" : "due",
      note: $("feeNote").value.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("feeForm").reset();
    showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়েছে।");
    await loadFees();
  } catch (error) {
    console.error("Fee record save failed:", error);
    showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});

$("refreshReports").addEventListener("click", () => {
  loadReports().then(() => showMessage("reportMessage", "রিপোর্ট আপডেট হয়েছে."))
    .catch((error) => {
      console.error(error);
      showMessage("reportMessage", "রিপোর্ট লোড করা যায়নি।", true);
    });
});

$("downloadBackup").addEventListener("click", downloadBackup);
$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("portal-login.html");
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("portal-login.html");
    return;
  }
  try {
    if (!user.emailVerified || !user.providerData.some((item) => item.providerId === "password")) {
      throw new Error("Verified Email/Password sign-in required");
    }
    const admin = await getDoc(doc(db, "admins", user.uid));
    if (!admin.exists() || admin.data().role !== "admin" || String(admin.data().status).toLowerCase() !== "active") {
      throw new Error("Active Admin role required");
    }
    $("adminMeta").textContent = (admin.data().name || user.email) + " · Admin access verified";
    await Promise.all([loadStudents(), loadExams(), loadFees(), loadReports()]);
  } catch (error) {
    console.error("Campus management access failed:", error);
    await signOut(auth);
    location.replace("portal-login.html?access=admin");
  }
});
