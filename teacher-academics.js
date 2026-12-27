import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, doc, getDoc, collection, query, where, getDocs,
  setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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
const $ = (id) => document.getElementById(id);

let teacher = null;
let attendanceStudents = [];
let resultStudents = [];

function showMessage(id, text, error = false) {
  $(id).textContent = text;
  $(id).classList.toggle("error", error);
}

function localDateValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function fillClasses() {
  ["attendanceClass", "resultClass"].forEach((id) => {
    $(id).replaceChildren(...teacher.allowedClasses.map((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      return option;
    }));
  });
}

async function loadStudents(className, updateAttendance = true, updateResults = true) {
  const snapshot = await getDocs(query(
    collection(db, "students"),
    where("className", "==", className),
    where("status", "==", "active")
  ));

  const loaded = snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }));
  if (updateAttendance) {
    attendanceStudents = loaded;
    const host = $("attendanceStudents");
    host.replaceChildren();

    loaded.forEach((student) => {
      const row = document.createElement("div");
      row.className = "student";
      row.dataset.uid = student.uid;

      const info = document.createElement("span");
      info.textContent = student.name || "শিক্ষার্থী";
      const roll = document.createElement("small");
      roll.textContent = "রোল: " + (student.roll || "—");
      info.append(roll);

      const status = document.createElement("select");
      status.dataset.status = "true";
      status.setAttribute("aria-label", (student.name || "শিক্ষার্থী") + " উপস্থিতি");
      [["present", "উপস্থিত"], ["absent", "অনুপস্থিত"], ["late", "বিলম্ব"], ["leave", "ছুটি"]]
        .forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          status.append(option);
        });

      const note = document.createElement("textarea");
      note.dataset.note = "true";
      note.maxLength = 300;
      note.placeholder = "শিক্ষকের মন্তব্য (ঐচ্ছিক, সর্বোচ্চ ৩০০ অক্ষর)";
      note.setAttribute("aria-label", (student.name || "শিক্ষার্থী") + " সম্পর্কে শিক্ষকের মন্তব্য");
      row.append(info, status, note);
      host.append(row);
    });

    if (!loaded.length) host.textContent = "এই শ্রেণিতে কোনো সক্রিয় শিক্ষার্থী পাওয়া যায়নি।";
  }

  if (updateResults) {
    resultStudents = loaded;
    const studentSelect = $("resultStudent");
    studentSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "শিক্ষার্থী নির্বাচন করুন";
    studentSelect.append(placeholder);

    loaded.forEach((student) => {
      const option = document.createElement("option");
      option.value = student.uid;
      option.textContent = (student.name || "শিক্ষার্থী") + " — " + (student.roll || "");
      studentSelect.append(option);
    });

    const subjects = teacher.subjects || [];
    $("resultSubject").replaceChildren();
    (subjects.length ? subjects : ["সাধারণ"]).forEach((subject) => {
      const option = document.createElement("option");
      option.value = subject;
      option.textContent = subject;
      $("resultSubject").append(option);
    });
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("portal-login.html?portal=teacher");
    return;
  }

  try {
    if (!user.emailVerified || !user.providerData.some((item) => item.providerId === "password")) {
      throw new Error("EMAIL_PASSWORD_ONLY");
    }

    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    const isAdmin = adminSnap.exists()
      && adminSnap.data().role === "admin"
      && String(adminSnap.data().status || "").toLowerCase() === "active";

    if (isAdmin) {
      // Admin has full academic-desk access across every active class.
      const students = await getDocs(collection(db, "students"));
      const classes = [...new Set(students.docs
        .map((item) => String(item.data().className || "").trim())
        .filter(Boolean))].sort((a, b) => a.localeCompare(b, "bn"));
      teacher = { name: "Admin", allowedClasses: classes, subjects: [] };
      $("teacherMeta").textContent = "Admin Workspace · সব শ্রেণির উপস্থিতি ও ফলাফল পরিচালনার অনুমতি সক্রিয়।";
    } else {
      const snapshot = await getDoc(doc(db, "teacherAccounts", user.uid));
      if (!snapshot.exists()) throw new Error("NO_ROLE");
      teacher = snapshot.data();
      if (
        String(teacher.status || "").toLowerCase() !== "active" ||
        String(teacher.email || "").trim().toLowerCase() !== String(user.email || "").trim().toLowerCase() ||
        !Array.isArray(teacher.allowedClasses) ||
        !teacher.allowedClasses.length
      ) {
        throw new Error("NO_CLASSES");
      }
      $("teacherMeta").textContent =
        (teacher.name || user.email) + " · অনুমোদিত শ্রেণি: " + teacher.allowedClasses.join(", ");
    }

    if (!teacher.allowedClasses.length) throw new Error("NO_CLASSES");
    fillClasses();
    $("attendanceDate").value = localDateValue();
    await loadStudents(teacher.allowedClasses[0], true, true);
    showMessage("attendanceMessage", "শ্রেণি ও শিক্ষার্থী তালিকা প্রস্তুত।");
    showMessage("resultMessage", "ফলাফল এন্ট্রির জন্য শ্রেণি ও শিক্ষার্থী নির্বাচন করুন।");
  } catch (error) {
    console.error("Academic desk access failed:", error);
    $("teacherMeta").textContent = error.message === "NO_ROLE"
      ? "এই অ্যাকাউন্টে Teacher অনুমতি পাওয়া যায়নি। Admin-এর সঙ্গে যোগাযোগ করুন।"
      : error.message === "NO_CLASSES"
        ? "এই অ্যাকাউন্টে এখনো কোনো শ্রেণি বরাদ্দ বা সক্রিয় শিক্ষার্থী পাওয়া যায়নি।"
        : error.message === "EMAIL_PASSWORD_ONLY"
          ? "Teacher ও Admin একাডেমিক ডেস্কে শুধু Email/Password ব্যবহার করতে পারবেন।"
          : "তথ্য যাচাই বা লোড করা যায়নি। Firebase Rules ও সংযোগ পরীক্ষা করুন।";
    ["attendanceClass", "resultClass", "attendanceDate", "attendanceStudents", "resultStudent", "examType", "resultSubject", "resultValue", "saveAttendance", "saveResult"]
      .forEach((id) => {
        const element = $(id);
        if (element) element.disabled = true;
      });
  }
});

$("attendanceClass").addEventListener("change", (event) => {
  loadStudents(event.target.value, true, false)
    .catch((error) => {
      console.error(error);
      showMessage("attendanceMessage", "শিক্ষার্থী তালিকা লোড করা যায়নি।", true);
    });
});

$("resultClass").addEventListener("change", (event) => {
  loadStudents(event.target.value, false, true)
    .catch((error) => {
      console.error(error);
      showMessage("resultMessage", "শিক্ষার্থী তালিকা লোড করা যায়নি।", true);
    });
});

// Save one daily attendance record per student and date.
$("saveAttendance").addEventListener("click", async () => {
  const date = $("attendanceDate").value;
  const className = $("attendanceClass").value;
  const rows = [...$("attendanceStudents").querySelectorAll(".student")];

  if (!date || !className || !rows.length) {
    showMessage("attendanceMessage", "শ্রেণি, তারিখ ও শিক্ষার্থী তালিকা প্রয়োজন।", true);
    return;
  }

  const button = $("saveAttendance");
  button.disabled = true;

  try {
    for (const row of rows) {
      const student = attendanceStudents.find((item) => item.uid === row.dataset.uid);
      if (!student) continue;

      const status = row.querySelector("[data-status]").value;
      const note = row.querySelector("[data-note]").value.trim();
      const recordId = student.uid + "_" + date;

      await setDoc(doc(db, "attendance", recordId), {
        studentUid: student.uid,
        studentName: student.name || "শিক্ষার্থী",
        className,
        date,
        status,
        note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }

    showMessage("attendanceMessage", "উপস্থিতি ও শিক্ষকের মন্তব্য সংরক্ষণ হয়েছে।");
  } catch (error) {
    console.error("Attendance save failed:", error);
    showMessage(
      "attendanceMessage",
      "উপস্থিতি সংরক্ষণ হয়নি। আপনার শ্রেণির অনুমতি ও Firestore Rules যাচাই করুন।",
      true
    );
  } finally {
    button.disabled = false;
  }
});

// Save a result for a student in the teacher's assigned class.
$("saveResult").addEventListener("click", async () => {
  const student = resultStudents.find((item) => item.uid === $("resultStudent").value);
  const examType = $("examType").value.trim();
  const resultValue = $("resultValue").value.trim();

  if (!student || !examType || !resultValue) {
    showMessage("resultMessage", "শ্রেণি, শিক্ষার্থী, পরীক্ষার নাম ও ফলাফল পূরণ করুন।", true);
    return;
  }

  const button = $("saveResult");
  button.disabled = true;

  try {
    await setDoc(doc(collection(db, "results")), {
      studentUid: student.uid,
      studentName: student.name || "",
      roll: student.roll || "",
      className: student.className,
      academicYear: student.academicYear || "",
      examType,
      subject: $("resultSubject").value,
      resultValue,
      createdAt: serverTimestamp()
    });

    showMessage("resultMessage", "ফলাফল সংরক্ষণ হয়েছে।");
    $("examType").value = "";
    $("resultValue").value = "";
  } catch (error) {
    console.error("Result save failed:", error);
    showMessage("resultMessage", "ফলাফল সংরক্ষণ হয়নি। শ্রেণির অনুমতি ও Firestore Rules পরীক্ষা করুন।", true);
  } finally {
    button.disabled = false;
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("portal-login.html");
});
