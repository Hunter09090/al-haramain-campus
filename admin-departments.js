import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc,
  doc, getDoc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
  getAuth, onAuthStateChanged, signOut, signInWithEmailAndPassword,
  setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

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

const defaultDepartments = [
  { id: "nurani", icon: "📖", name: "নূরানী বিভাগ", description: "শুদ্ধভাবে কুরআন শিক্ষা ও প্রাথমিক দ্বীনি শিক্ষার ব্যবস্থা।", className: "", order: 1 },
  { id: "nazera", icon: "📗", name: "নাজেরা বিভাগ", description: "শুদ্ধ তিলাওয়াত ও নিয়মিত কুরআন পাঠের জন্য বিশেষ শিক্ষা কার্যক্রম।", className: "", order: 2 },
  { id: "hifz", icon: "📕", name: "হিফজ বিভাগ", description: "পবিত্র কুরআন হিফজ করার জন্য পরিকল্পিত ও নিয়মিত শিক্ষা ব্যবস্থা।", className: "", order: 3 },
  { id: "kitab", icon: "📚", name: "কিতাব বিভাগ", description: "ইসলামী জ্ঞান ও প্রয়োজনীয় কিতাবি শিক্ষার সমন্বিত কার্যক্রম।", className: "", order: 4 }
];

const $ = (id) => document.getElementById(id);
const form = $("departmentForm");
const nameInput = $("departmentName");
const descriptionInput = $("departmentDescription");
const classInput = $("departmentClass");
const iconInput = $("departmentIcon");
const activeInput = $("departmentActive");
const saveBtn = $("saveBtn");
const cancelBtn = $("cancelBtn");
const formTitle = $("formTitle");
const formMessage = $("formMessage");
const departmentList = $("departmentList");
const departmentTotal = $("departmentTotal");
const authPanel = $("departmentAuthPanel");
const loginForm = $("departmentLoginForm");
const loginMessage = $("departmentLoginMessage");

let editingId = null;
let editingData = null;
let departments = [];

// Explicitly use the same origin-wide local persistence as the Admin dashboard.
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.warn("Could not set local Admin auth persistence:", error);
  return error;
});

function showMessage(message, error = false) {
  formMessage.textContent = message;
  formMessage.className = error ? "message error" : "message success";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function setControlsEnabled(enabled) {
  form.querySelectorAll("input, textarea, button").forEach((element) => {
    if (element.id !== "cancelBtn") element.disabled = !enabled;
  });
}

async function seedCurrentWebsiteDepartments() {
  const snapshot = await getDocs(collection(db, "departments"));
  if (!snapshot.empty) return false;

  const batch = writeBatch(db);
  for (const item of defaultDepartments) {
    const { id, ...data } = item;
    batch.set(doc(db, "departments", id), {
      ...data,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      source: "current-website-defaults"
    });
  }
  await batch.commit();
  return true;
}

async function loadDepartments() {
  departmentList.textContent = "বিভাগ লোড হচ্ছে…";
  try {
    const snapshot = await getDocs(collection(db, "departments"));
    departments = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    departments.sort((a, b) => {
      const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
      const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
      return orderA - orderB || String(a.name || "").localeCompare(String(b.name || ""), "bn");
    });
    renderDepartments();
  } catch (error) {
    console.error("Load departments failed:", error);
    departmentList.textContent = "বিভাগ লোড করা যায়নি। Firestore Rules ও সংযোগ পরীক্ষা করুন।";
    showMessage("বিভাগের তালিকা পড়া যায়নি।", true);
  }
}

function renderDepartments() {
  departmentTotal.textContent = departments.length.toLocaleString("bn-BD");
  departmentList.replaceChildren();

  if (!departments.length) {
    departmentList.textContent = "এখনো কোনো বিভাগ যোগ করা হয়নি।";
    return;
  }

  for (const item of departments) {
    const card = document.createElement("article");
    card.className = "department-card" + (item.active === false ? " inactive" : "");
    const top = document.createElement("div");
    top.className = "department-top";
    const icon = document.createElement("div");
    icon.className = "department-icon";
    icon.textContent = item.icon || "📚";
    const info = document.createElement("div");
    info.className = "department-info";
    const heading = document.createElement("h3");
    heading.textContent = item.name || "বিভাগ";
    info.append(heading);
    if (item.className) {
      const classLabel = document.createElement("span");
      classLabel.className = "department-class";
      classLabel.textContent = item.className;
      info.append(classLabel);
    }
    top.append(icon, info);

    const description = document.createElement("p");
    description.className = "department-description";
    description.textContent = item.description || "";

    const status = document.createElement("span");
    status.className = "status " + (item.active === false ? "inactive" : "active");
    status.textContent = item.active === false ? "অপ্রকাশিত" : "প্রকাশিত";

    const actions = document.createElement("div");
    actions.className = "department-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit-btn";
    edit.textContent = "✏️ Edit";
    edit.addEventListener("click", () => editDepartment(item));

    const publish = document.createElement("button");
    publish.type = "button";
    publish.className = "edit-btn";
    publish.textContent = item.active === false ? "🌐 Publish" : "⏸ Unpublish";
    publish.addEventListener("click", () => togglePublish(item));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-btn";
    remove.textContent = "🗑️ Delete";
    remove.addEventListener("click", () => deleteDepartment(item));

    actions.append(edit, publish, remove);
    card.append(top, description, status, actions);
    departmentList.append(card);
  }
}

function editDepartment(item) {
  editingId = item.id;
  editingData = item;
  nameInput.value = item.name || "";
  descriptionInput.value = item.description || "";
  classInput.value = item.className || "";
  iconInput.value = item.icon || "📚";
  activeInput.checked = item.active !== false;
  formTitle.textContent = "✏️ বিভাগ সম্পাদনা";
  saveBtn.textContent = "💾 পরিবর্তন সংরক্ষণ";
  cancelBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editingId = null;
  editingData = null;
  form.reset();
  activeInput.checked = true;
  formTitle.textContent = "➕ নতুন বিভাগ";
  saveBtn.textContent = "💾 বিভাগ সংরক্ষণ";
  cancelBtn.classList.add("hidden");
}

async function togglePublish(item) {
  const nextActive = item.active === false;
  const action = nextActive ? "প্রকাশ" : "অপ্রকাশ";
  if (!window.confirm("“" + item.name + "” বিভাগটি " + action + " করবেন?")) return;
  try {
    await updateDoc(doc(db, "departments", item.id), {
      active: nextActive,
      updatedAt: serverTimestamp()
    });
    showMessage(nextActive ? "বিভাগটি ওয়েবসাইটে প্রকাশিত হয়েছে।" : "বিভাগটি ওয়েবসাইট থেকে অপ্রকাশিত হয়েছে।");
    await loadDepartments();
  } catch (error) {
    console.error("Publish status update failed:", error);
    showMessage("প্রকাশের অবস্থা পরিবর্তন করা যায়নি।", true);
  }
}

async function deleteDepartment(item) {
  if (!window.confirm("“" + item.name + "” বিভাগটি স্থায়ীভাবে মুছে ফেলবেন?")) return;
  try {
    await deleteDoc(doc(db, "departments", item.id));
    if (editingId === item.id) resetForm();
    showMessage("বিভাগটি মুছে ফেলা হয়েছে।");
    await loadDepartments();
  } catch (error) {
    console.error("Delete department failed:", error);
    showMessage("বিভাগ মুছে ফেলা যায়নি।", true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const description = descriptionInput.value.trim();
  if (!name || !description) {
    showMessage("বিভাগের নাম ও বিবরণ পূরণ করুন।", true);
    return;
  }

  saveBtn.disabled = true;
  const data = {
    name,
    description,
    className: classInput.value.trim(),
    icon: iconInput.value.trim() || "📚",
    active: activeInput.checked,
    order: editingData?.order ?? (departments.length + 1),
    updatedAt: serverTimestamp()
  };

  try {
    if (editingId) {
      await updateDoc(doc(db, "departments", editingId), data);
      showMessage("বিভাগের তথ্য আপডেট হয়েছে।");
    } else {
      await addDoc(collection(db, "departments"), {
        ...data,
        createdAt: serverTimestamp()
      });
      showMessage("নতুন বিভাগ যোগ হয়েছে।");
    }
    resetForm();
    await loadDepartments();
  } catch (error) {
    console.error("Save department failed:", error);
    showMessage("বিভাগ সংরক্ষণ করা যায়নি। Admin অনুমতি ও Firestore Rules পরীক্ষা করুন।", true);
  } finally {
    saveBtn.disabled = false;
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  loginMessage.textContent = "Admin অ্যাকাউন্ট যাচাই হচ্ছে…";
  loginMessage.className = "message success";
  try {
    await setPersistence(auth, browserLocalPersistence);
    const credential = await signInWithEmailAndPassword(
      auth,
      $("departmentLoginEmail").value.trim(),
      $("departmentLoginPassword").value
    );
    if (!credential.user.emailVerified ||
        !credential.user.providerData.some((provider) => provider.providerId === "password")) {
      await signOut(auth);
      throw new Error("যাচাইকৃত Email/Password Admin অ্যাকাউন্ট ব্যবহার করুন।");
    }
    loginMessage.textContent = "Login সফল। Admin অনুমতি যাচাই করে সম্পাদনা চালু করা হচ্ছে…";
    loginMessage.className = "message success";
  } catch (error) {
    console.error("Department-page Admin login failed:", error);
    loginMessage.textContent = error.message || "Login সম্পন্ন হয়নি। ইমেইল ও পাসওয়ার্ড পরীক্ষা করুন।";
    loginMessage.className = "message error";
  } finally {
    button.disabled = false;
  }
});

cancelBtn.addEventListener("click", resetForm);
$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.replace("admin.html");
});

onAuthStateChanged(auth, async (user) => {
  await persistenceReady;
  if (!user) {
    // Keep the page usable: authenticate here if the browser did not restore the dashboard session.
    setControlsEnabled(false);
    authPanel.hidden = false;
    showMessage("Admin সেশন পাওয়া যায়নি। নিচে একই অনুমোদিত Admin Email ও Password দিয়ে প্রবেশ করুন।", true);
    departmentList.replaceChildren();
    const loginLink = document.createElement("a");
    loginLink.href = "admin.html";
    loginLink.textContent = "Admin Login-এ যান";
    loginLink.className = "back-btn";
    departmentList.append(loginLink);
    return;
  }

  authPanel.hidden = true;
  setControlsEnabled(false);
  try {
    const hasPasswordProvider = user.providerData.some((provider) => provider.providerId === "password");
    if (!user.emailVerified || !hasPasswordProvider) {
      throw new Error("Admin access requires a verified Email/Password account.");
    }

    const adminSnapshot = await getDoc(doc(db, "admins", user.uid));
    if (!adminSnapshot.exists()) throw new Error("এই অ্যাকাউন্টটি Admin হিসেবে অনুমোদিত নয়।");

    let admin = adminSnapshot.data();
    const status = String(admin.status || "").toLowerCase();
    if (admin.role !== "admin" || (status && status !== "active")) {
      throw new Error("এই অ্যাকাউন্টের Admin অনুমোদন সক্রিয় নেই।");
    }

    // Match the dashboard's legacy-account repair so both Admin entry points behave identically.
    if (!admin.status || admin.email !== user.email) {
      await updateDoc(doc(db, "admins", user.uid), {
        status: "active",
        email: user.email
      });
      const repaired = await getDoc(doc(db, "admins", user.uid));
      if (!repaired.exists()) throw new Error("Admin প্রোফাইল যাচাই করা যায়নি।");
      admin = repaired.data();
    }
    if (admin.role !== "admin" || String(admin.status || "").toLowerCase() !== "active" || admin.email !== user.email) {
      throw new Error("Admin পরিচয় যাচাই সম্পন্ন হয়নি।");
    }

    setControlsEnabled(true);
    authPanel.hidden = true;
    const seeded = await seedCurrentWebsiteDepartments();
    if (seeded) showMessage("বর্তমান ওয়েবসাইটের ৪টি বিভাগ Firestore-এ যোগ করা হয়েছে। এখন এগুলো সম্পাদনা ও প্রকাশ নিয়ন্ত্রণ করতে পারবেন।");
    await loadDepartments();
  } catch (error) {
    console.error("Admin department access check failed:", error);
    setControlsEnabled(false);
    authPanel.hidden = false;
    showMessage(error.message || "Admin অনুমতি যাচাই করা যায়নি।", true);
    departmentList.textContent = "এই পৃষ্ঠায় প্রবেশের জন্য সক্রিয়, যাচাইকৃত Admin Email/Password অ্যাকাউন্ট প্রয়োজন।";
  }
});
