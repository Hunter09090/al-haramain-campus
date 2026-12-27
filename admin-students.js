/* =========================================================
   ADMIN PUBLIC STUDENT CARD DIRECTORY
   Stores only the limited fields used by public ID lookup.
========================================================= */
import { setDriveImage } from "./drive-image.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc, doc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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

const form = document.getElementById("studentForm");
const list = document.getElementById("studentList");
const search = document.getElementById("studentSearch");
const message = document.getElementById("formMessage");
const preview = document.getElementById("photoPreview");
const placeholder = document.getElementById("photoPlaceholder");
const saveButton = document.getElementById("saveBtn");
const cancelButton = document.getElementById("cancelBtn");
const total = document.getElementById("studentTotal");

let students = [];
let editingId = null;

function getValue(id) { return document.getElementById(id).value.trim(); }
function validPhotoUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch { return ""; }
}
function showMessage(text, error = false) {
  message.textContent = text;
  message.className = "form-message " + (error ? "error" : "success");
}
function resetForm() {
  editingId = null;
  form.reset();
  preview.hidden = true;
  preview.removeAttribute("src");
  placeholder.hidden = false;
  document.getElementById("formTitle").textContent = "নতুন শিক্ষার্থী যোগ করুন";
  saveButton.textContent = "শিক্ষার্থী সংরক্ষণ";
  cancelButton.hidden = true;
}
document.getElementById("studentPhoto").addEventListener("input", () => {
  const url = validPhotoUrl(getValue("studentPhoto"));
  if (!url) {
    preview.hidden = true;
    preview.removeAttribute("src");
    placeholder.hidden = false;
    return;
  }
  setDriveImage(preview, url, "w500");
  preview.hidden = false;
  placeholder.hidden = true;
});
preview.addEventListener("error", () => {
  preview.hidden = true;
  placeholder.hidden = false;
  placeholder.textContent = "ছবিটি লোড করা যায়নি।";
});

function renderStudents() {
  const keyword = search.value.trim().toLocaleLowerCase("bn");
  const visible = students.filter((student) => [
    student.name, student.roll, student.className, student.academicYear, student.studentId
  ].join(" ").toLocaleLowerCase("bn").includes(keyword));

  list.replaceChildren();
  total.textContent = students.length.toLocaleString("bn-BD");
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = students.length ? "কোনো শিক্ষার্থী পাওয়া যায়নি।" : "এখনো কোনো শিক্ষার্থীর ID Card তথ্য যোগ করা হয়নি।";
    list.appendChild(empty);
    return;
  }

  visible.forEach((student) => {
    const row = document.createElement("article");
    row.className = "student-row";
    const photoUrl = validPhotoUrl(student.photoUrl);
    if (photoUrl) {
      const image = document.createElement("img");
      setDriveImage(image, photoUrl, "w500");
      image.alt = "";
      image.loading = "lazy";
      row.appendChild(image);
    } else {
      const avatar = document.createElement("div");
      avatar.className = "student-avatar";
      avatar.textContent = "🎓";
      row.appendChild(avatar);
    }

    const main = document.createElement("div");
    main.className = "student-row-main";
    const name = document.createElement("h3");
    name.textContent = student.name || "শিক্ষার্থী";
    const details = document.createElement("p");
    details.textContent = `রোল: ${student.roll} • ${student.className} • ${student.academicYear}`;
    main.append(name, details);

    const actions = document.createElement("div");
    actions.className = "student-row-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit-btn";
    edit.textContent = "সম্পাদনা";
    edit.addEventListener("click", () => {
      editingId = student.id;
      document.getElementById("studentName").value = student.name || "";
      document.getElementById("studentRoll").value = student.roll || "";
      document.getElementById("studentClass").value = student.className || "";
      document.getElementById("academicYear").value = student.academicYear || "";
      document.getElementById("studentId").value = student.studentId || "";
      document.getElementById("studentPhoto").value = student.photoUrl || "";
      const url = validPhotoUrl(student.photoUrl);
      if (url) setDriveImage(preview, url, "w500");
      preview.hidden = !url;
      placeholder.hidden = Boolean(url);
      document.getElementById("formTitle").textContent = "শিক্ষার্থীর তথ্য সম্পাদনা";
      saveButton.textContent = "পরিবর্তন সংরক্ষণ";
      cancelButton.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-btn";
    remove.textContent = "মুছুন";
    remove.addEventListener("click", async () => {
      if (!window.confirm("এই শিক্ষার্থীর ID Card তথ্য মুছে ফেলবেন?")) return;
      try {
        await deleteDoc(doc(db, "publicStudentCards", student.id));
        await loadStudents();
      } catch (error) {
        console.error("Student card delete failed:", error);
        window.alert("তথ্য মুছে ফেলা যায়নি। Firestore Rules পরীক্ষা করুন।");
      }
    });

    actions.append(edit, remove);
    row.append(main, actions);
    list.appendChild(row);
  });
}

async function loadStudents() {
  list.innerHTML = '<div class="loading-state">তথ্য লোড হচ্ছে...</div>';
  try {
    const snapshot = await getDocs(collection(db, "publicStudentCards"));
    students = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    renderStudents();
  } catch (error) {
    console.error("Student card list failed:", error);
    list.innerHTML = '<div class="empty-state">তথ্য লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = {
    name: getValue("studentName"),
    roll: getValue("studentRoll"),
    className: getValue("studentClass"),
    academicYear: getValue("academicYear"),
    studentId: getValue("studentId"),
    photoUrl: validPhotoUrl(getValue("studentPhoto"))
  };

  if (!data.name || !data.roll || !data.className || !data.academicYear) {
    showMessage("নাম, রোল, শ্রেণি ও শিক্ষাবর্ষ পূরণ করুন।", true);
    return;
  }
  if (getValue("studentPhoto") && !data.photoUrl) {
    showMessage("ছবির URL অবশ্যই HTTPS হতে হবে।", true);
    return;
  }

  const duplicate = students.some((item) =>
    item.id !== editingId &&
    item.roll === data.roll &&
    item.className === data.className &&
    item.academicYear === data.academicYear
  );
  if (duplicate) {
    showMessage("এই রোল, শ্রেণি ও শিক্ষাবর্ষের তথ্য আগে থেকেই আছে।", true);
    return;
  }

  saveButton.disabled = true;
  try {
    if (editingId) {
      await updateDoc(doc(db, "publicStudentCards", editingId), {
        ...data,
        updatedAt: serverTimestamp()
      });
      showMessage("শিক্ষার্থীর ID Card তথ্য আপডেট হয়েছে।");
    } else {
      await addDoc(collection(db, "publicStudentCards"), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      showMessage("শিক্ষার্থীর ID Card তথ্য সংরক্ষণ হয়েছে।");
    }
    resetForm();
    await loadStudents();
  } catch (error) {
    console.error("Student card save failed:", error);
    showMessage("তথ্য সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।", true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingId ? "পরিবর্তন সংরক্ষণ" : "শিক্ষার্থী সংরক্ষণ";
  }
});

search.addEventListener("input", renderStudents);
cancelButton.addEventListener("click", resetForm);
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
    loadStudents();
  } catch (error) {
    console.error("Admin permission check failed:", error);
    window.location.replace("admin.html?access=check-failed");
  }
});
