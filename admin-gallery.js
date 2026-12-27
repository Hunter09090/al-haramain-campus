/* =========================================================
   ADMIN GALLERY MANAGEMENT
========================================================= */
import { normalizeDriveImageUrl, setDriveImage } from "./drive-image.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc,
  doc, getDoc, query, orderBy, serverTimestamp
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

const form = document.getElementById("galleryForm");
const titleInput = document.getElementById("imageTitle");
const urlInput = document.getElementById("imageUrl");
const descriptionInput = document.getElementById("imageDescription");
const preview = document.getElementById("imagePreview");
const previewPlaceholder = document.getElementById("previewPlaceholder");
const list = document.getElementById("galleryList");
const message = document.getElementById("formMessage");
const saveButton = document.getElementById("saveBtn");
const cancelButton = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const total = document.getElementById("galleryTotal");

let editingId = null;

function validImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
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
  previewPlaceholder.hidden = false;
  formTitle.textContent = "নতুন ছবি যোগ করুন";
  saveButton.textContent = "ছবি প্রকাশ করুন";
  cancelButton.hidden = true;
}

urlInput.addEventListener("input", () => {
  const url = validImageUrl(urlInput.value.trim());
  if (!url) {
    preview.hidden = true;
    preview.removeAttribute("src");
    previewPlaceholder.hidden = false;
    return;
  }
  setDriveImage(preview, url);
  preview.hidden = false;
  previewPlaceholder.hidden = true;
});

preview.addEventListener("error", () => {
  preview.hidden = true;
  previewPlaceholder.hidden = false;
  previewPlaceholder.textContent = "এই URL থেকে ছবিটি লোড করা যায়নি।";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const imageUrl = validImageUrl(urlInput.value.trim());
  const description = descriptionInput.value.trim();

  if (!title || !imageUrl) {
    showMessage("শিরোনাম ও সঠিক ছবির URL দিন।", true);
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "সংরক্ষণ হচ্ছে...";

  try {
    const payload = {
      title,
      imageUrl,
      description,
      updatedAt: serverTimestamp()
    };

    if (editingId) {
      await updateDoc(doc(db, "gallery", editingId), payload);
      showMessage("ছবির তথ্য আপডেট হয়েছে।");
    } else {
      await addDoc(collection(db, "gallery"), {
        ...payload,
        createdAt: serverTimestamp()
      });
      showMessage("ছবি গ্যালারিতে প্রকাশ হয়েছে।");
    }

    resetForm();
    await loadGallery();
  } catch (error) {
    console.error("Gallery save failed:", error);
    showMessage("ছবি সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।", true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingId ? "পরিবর্তন সংরক্ষণ" : "ছবি প্রকাশ করুন";
  }
});

function createGalleryCard(item) {
  const card = document.createElement("article");
  card.className = "gallery-card";

  const image = document.createElement("img");
  const imageUrl = validImageUrl(item.imageUrl || item.image || item.photo || item.url || "");
  if (imageUrl) setDriveImage(image, imageUrl);
  else image.hidden = true;
  image.alt = item.title || "মাদ্রাসার ছবি";
  image.loading = "lazy";
  image.addEventListener("error", () => {
    image.alt = "ছবিটি লোড করা যায়নি";
    image.removeAttribute("src");
  }, { once: true });

  const body = document.createElement("div");
  body.className = "gallery-card-body";
  const title = document.createElement("h3");
  title.textContent = item.title || "শিরোনাম নেই";
  const description = document.createElement("p");
  description.textContent = item.description || "";

  const actions = document.createElement("div");
  actions.className = "gallery-card-actions";

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "edit-btn";
  edit.textContent = "সম্পাদনা";
  edit.addEventListener("click", () => {
    editingId = item.id;
    titleInput.value = item.title || "";
    urlInput.value = item.imageUrl || item.image || item.photo || item.url || "";
    descriptionInput.value = item.description || "";
    const safePreviewUrl = validImageUrl(urlInput.value);
    if (safePreviewUrl) setDriveImage(preview, safePreviewUrl);
    preview.hidden = !safePreviewUrl;
    previewPlaceholder.hidden = Boolean(safePreviewUrl);
    formTitle.textContent = "ছবির তথ্য সম্পাদনা";
    saveButton.textContent = "পরিবর্তন সংরক্ষণ";
    cancelButton.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete-btn";
  remove.textContent = "মুছে ফেলুন";
  remove.addEventListener("click", async () => {
    if (!window.confirm("এই ছবিটি গ্যালারি থেকে মুছে ফেলবেন?")) return;
    try {
      await deleteDoc(doc(db, "gallery", item.id));
      await loadGallery();
    } catch (error) {
      console.error("Gallery delete failed:", error);
      window.alert("ছবি মুছে ফেলা যায়নি। Firestore Rules পরীক্ষা করুন।");
    }
  });

  actions.append(edit, remove);
  body.append(title, description, actions);
  card.append(image, body);
  return card;
}

async function loadGallery() {
  list.innerHTML = '<div class="loading-state">গ্যালারি লোড হচ্ছে...</div>';
  try {
    const snapshot = await getDocs(query(collection(db, "gallery"), orderBy("createdAt", "desc")));
    const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    total.textContent = items.length.toLocaleString("bn-BD");
    list.replaceChildren();

    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "এখনো কোনো ছবি যোগ করা হয়নি।";
      list.appendChild(empty);
      return;
    }

    items.forEach((item) => list.appendChild(createGalleryCard(item)));
  } catch (error) {
    console.error("Gallery load failed:", error);
    list.innerHTML = '<div class="empty-state">গ্যালারি লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';
  }
}

cancelButton.addEventListener("click", resetForm);
document.getElementById("refreshBtn").addEventListener("click", loadGallery);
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
    loadGallery();
  } catch (error) {
    console.error("Admin permission check failed:", error);
    window.location.replace("admin.html?access=check-failed");
  }
});
