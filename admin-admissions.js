/* =========================================================
   ADMIN ADMISSION APPLICATIONS
========================================================= */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, getDocs, query, orderBy,
  doc, getDoc, updateDoc, serverTimestamp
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

const list = document.getElementById("applicationList");
const search = document.getElementById("applicationSearch");
const filter = document.getElementById("statusFilter");
const refreshButton = document.getElementById("refreshBtn");
const resultSummary = document.getElementById("resultSummary");

let applications = [];

const statusLabels = {
  pending: "অপেক্ষমাণ",
  reviewing: "পর্যালোচনাধীন",
  approved: "অনুমোদিত",
  rejected: "অননুমোদিত"
};

function formatDate(value) {
  if (!value) return "—";
  if (typeof value.toDate === "function") {
    return value.toDate().toLocaleDateString("bn-BD");
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("bn-BD");
}

function addDetail(parent, label, value) {
  const item = document.createElement("div");
  item.className = "detail-item";
  const caption = document.createElement("span");
  caption.textContent = label;
  const content = document.createElement("strong");
  content.textContent = value || "—";
  item.append(caption, content);
  parent.appendChild(item);
}

function createApplicationCard(application) {
  const card = document.createElement("article");
  card.className = "application-card";

  const header = document.createElement("div");
  header.className = "application-card-head";

  const identity = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = application.studentName || "নাম উল্লেখ নেই";
  const meta = document.createElement("div");
  meta.className = "application-meta";
  const phone = document.createElement("span");
  phone.textContent = "ফোন: " + (application.phone || "—");
  const date = document.createElement("span");
  date.textContent = "আবেদনের তারিখ: " + formatDate(application.createdAt);
  meta.append(phone, date);
  identity.append(name, meta);

  const badge = document.createElement("span");
  badge.className = "status-badge status-" + (application.status || "pending");
  badge.textContent = statusLabels[application.status] || statusLabels.pending;
  header.append(identity, badge);

  const details = document.createElement("div");
  details.className = "application-details";
  addDetail(details, "পিতার নাম", application.fatherName);
  addDetail(details, "মাতার নাম", application.motherName);
  addDetail(details, "জন্মতারিখ", formatDate(application.birthDate));
  addDetail(details, "বিভাগ", application.department);
  addDetail(details, "মোবাইল", application.phone);
  addDetail(details, "ঠিকানা", application.address);

  card.append(header, details);

  if (application.message) {
    const message = document.createElement("p");
    message.className = "application-message";
    message.textContent = "অতিরিক্ত তথ্য: " + application.message;
    card.appendChild(message);
  }

  const actions = document.createElement("div");
  actions.className = "application-actions";
  const label = document.createElement("label");
  label.textContent = "আবেদনের অবস্থা";
  const select = document.createElement("select");
  select.setAttribute("aria-label", (application.studentName || "শিক্ষার্থী") + " - আবেদনের অবস্থা");

  Object.entries(statusLabels).forEach(([value, text]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = text;
    select.appendChild(option);
  });

  select.value = statusLabels[application.status] ? application.status : "pending";
  select.addEventListener("change", async () => {
    select.disabled = true;
    try {
      await updateDoc(doc(db, "admissions", application.id), {
        status: select.value,
        updatedAt: serverTimestamp()
      });
      application.status = select.value;
      renderApplications();
    } catch (error) {
      console.error("Could not update application status:", error);
      window.alert("আবেদনের অবস্থা পরিবর্তন করা যায়নি। Firestore Rules পরীক্ষা করুন।");
      select.disabled = false;
    }
  });

  actions.append(label, select);
  card.appendChild(actions);
  return card;
}

function updateSummary() {
  const total = applications.length;
  const countStatus = (status) => applications.filter((item) => (item.status || "pending") === status).length;
  document.getElementById("totalCount").textContent = total.toLocaleString("bn-BD");
  document.getElementById("pendingCount").textContent = countStatus("pending").toLocaleString("bn-BD");
  document.getElementById("reviewCount").textContent = countStatus("reviewing").toLocaleString("bn-BD");
  document.getElementById("approvedCount").textContent = countStatus("approved").toLocaleString("bn-BD");
}

function renderApplications() {
  const keyword = search.value.trim().toLocaleLowerCase("bn");
  const selectedStatus = filter.value;
  const visible = applications.filter((item) => {
    const text = [item.studentName, item.fatherName, item.motherName, item.phone, item.department, item.address]
      .join(" ").toLocaleLowerCase("bn");
    const statusMatches = selectedStatus === "all" || (item.status || "pending") === selectedStatus;
    return statusMatches && text.includes(keyword);
  });

  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = applications.length
      ? "আপনার অনুসন্ধানের সঙ্গে মেলে এমন কোনো আবেদন নেই।"
      : "এখনো কোনো ভর্তি আবেদন জমা পড়েনি।";
    list.appendChild(empty);
  } else {
    visible.forEach((application) => list.appendChild(createApplicationCard(application)));
  }
  resultSummary.textContent = visible.length.toLocaleString("bn-BD") + "টি আবেদন দেখানো হচ্ছে";
  updateSummary();
}

async function loadApplications() {
  list.innerHTML = '<div class="loading-state">আবেদন লোড হচ্ছে...</div>';
  refreshButton.disabled = true;
  try {
    const result = await getDocs(query(collection(db, "admissions"), orderBy("createdAt", "desc")));
    applications = result.docs.map((item) => ({ id: item.id, ...item.data() }));
    renderApplications();
  } catch (error) {
    console.error("Could not load admission applications:", error);
    list.innerHTML = '<div class="error-state">আবেদন লোড করা যায়নি। Firestore Rules বা নেটওয়ার্ক সংযোগ পরীক্ষা করুন।</div>';
    resultSummary.textContent = "তথ্য লোড করা যায়নি";
  } finally {
    refreshButton.disabled = false;
  }
}

search.addEventListener("input", renderApplications);
filter.addEventListener("change", renderApplications);
refreshButton.addEventListener("click", loadApplications);
document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (!window.confirm("আপনি কি লগআউট করতে চান?")) return;
  await signOut(auth);
  window.location.replace("admin.html");
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.replace("admin.html");
    return;
  }
  try {
    const adminAccess = await getDoc(doc(db, "admins", user.uid));
    if (!adminAccess.exists()) {
      window.location.replace("admin.html?unauthorized=1");
      return;
    }
    loadApplications();
  } catch (error) {
    console.error("Admin permission check failed:", error);
    window.location.replace("admin.html?access=check-failed");
  }
});
