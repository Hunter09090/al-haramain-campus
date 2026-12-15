/* Private student roster — administrators only. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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
const list = document.getElementById("studentList");
const message = document.getElementById("rosterMessage");
const search = document.getElementById("studentSearch");
const classFilter = document.getElementById("classFilter");
const count = document.getElementById("studentCount");
let students = [];

function photoUrl(value) {
  const input = String(value || "").trim();
  if (!input) return "";
  const driveId = input.match(/(?:\/file\/d\/|[?&]id=)([A-Za-z0-9_-]+)/);
  if (driveId) return "https://drive.google.com/thumbnail?id=" + driveId[1] + "&sz=w400";
  try { const url = new URL(input); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}
function addText(parent, tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value || "";
  parent.appendChild(element);
  return element;
}
function createStudentCard(student) {
  const card = document.createElement("article");
  card.className = "student-card";
  const image = photoUrl(student.photoUrl);
  if (image) {
    const photo = document.createElement("img");
    photo.className = "student-photo"; photo.src = image; photo.alt = "";
    photo.loading = "lazy"; photo.referrerPolicy = "no-referrer";
    photo.addEventListener("error", () => {
      const avatar = document.createElement("div");
      avatar.className = "student-avatar"; avatar.textContent = "শি"; photo.replaceWith(avatar);
    }, { once: true });
    card.appendChild(photo);
  } else {
    const avatar = document.createElement("div");
    avatar.className = "student-avatar"; avatar.textContent = "শি"; card.appendChild(avatar);
  }
  const main = document.createElement("div"); main.className = "student-main";
  addText(main, "h2", "", student.name || "নাম নেই");
  addText(main, "p", "student-meta", "শ্রেণি: " + (student.className || "—") +
    " · রোল: " + (student.roll || "—") + " · শিক্ষাবর্ষ: " + (student.academicYear || "—"));
  if (student.studentId) addText(main, "p", "student-meta", "আইডি: " + student.studentId);
  addText(main, "span", "student-status", student.status || "Active");
  const privateFields = [
    ["পিতা", student.fatherName], ["মাতা", student.motherName],
    ["অভিভাবকের ফোন", student.guardianPhone], ["জন্মতারিখ", student.dateOfBirth],
    ["ঠিকানা", student.address], ["লিঙ্গ", student.gender],
    ["ভর্তির তারিখ", student.admissionDate], ["সেকশন", student.section]
  ].filter((item) => item[1]);
  if (privateFields.length) {
    const details = document.createElement("details"); details.className = "student-details";
    addText(details, "summary", "", "ব্যক্তিগত তথ্য দেখুন");
    privateFields.forEach(([label, value]) => addText(details, "p", "", label + ": " + value));
    main.appendChild(details);
  }
  card.appendChild(main); return card;
}
function renderStudents() {
  const keyword = search.value.trim().toLocaleLowerCase("bn");
  const selectedClass = classFilter.value;
  const visible = students.filter((student) => {
    const text = [student.name, student.studentId, student.className, student.roll,
      student.academicYear, student.guardianPhone].join(" ").toLocaleLowerCase("bn");
    return text.includes(keyword) && (selectedClass === "all" || student.className === selectedClass);
  });
  list.replaceChildren(); visible.forEach((student) => list.appendChild(createStudentCard(student)));
  count.textContent = visible.length.toLocaleString("bn-BD") + " / " + students.length.toLocaleString("bn-BD") + " জন";
  message.hidden = visible.length > 0;
  if (!visible.length) message.textContent = students.length
    ? "আপনার অনুসন্ধানের সঙ্গে কোনো শিক্ষার্থী মেলেনি।"
    : "Google Sheets থেকে এখনো কোনো শিক্ষার্থীর তথ্য সিঙ্ক হয়নি।";
}
function populateClassFilter() {
  const classes = [...new Set(students.map((student) => student.className).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "bn"));
  classFilter.replaceChildren(new Option("সকল শ্রেণি", "all"));
  classes.forEach((name) => classFilter.add(new Option(name, name)));
}
async function loadStudents() {
  message.hidden = false; message.textContent = "শিক্ষার্থীদের তথ্য লোড হচ্ছে...";
  try {
    const snapshot = await getDocs(collection(db, "students"));
    students = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    students.sort((a, b) =>
      String(a.className || "").localeCompare(String(b.className || ""), "bn") ||
      String(a.roll || "").localeCompare(String(b.roll || ""), "bn", { numeric: true }));
    populateClassFilter(); renderStudents();
  } catch (error) {
    console.error("Private student roster could not load:", error);
    message.hidden = false;
    message.textContent = "তথ্য লোড করা যায়নি। Firestore Rules ও Admin অনুমতি পরীক্ষা করুন।";
  }
}
search.addEventListener("input", renderStudents);
classFilter.addEventListener("change", renderStudents);
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth); window.location.replace("admin.html");
});
onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.replace("admin.html"); return; }
  try {
    const adminSnapshot = await getDoc(doc(db, "admins", user.uid));
    if (!adminSnapshot.exists()) { window.location.replace("admin.html?unauthorized=1"); return; }
    await loadStudents();
  } catch (error) {
    console.error("Admin authorization check failed:", error);
    window.location.replace("admin.html?access=1");
  }
});
