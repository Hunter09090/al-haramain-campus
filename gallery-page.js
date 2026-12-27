/* =========================================================
   PUBLIC GALLERY PAGE
========================================================= */
import { setDriveImage } from "./drive-image.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const gallery = document.getElementById("publicGallery");
const count = document.getElementById("galleryPageCount");
const lightbox = document.getElementById("galleryLightbox");
const lightboxImage = document.getElementById("galleryLightboxImage");
const lightboxCaption = document.getElementById("galleryLightboxCaption");

function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function openLightbox(url, caption) {
  lightboxImage.src = url;
  lightboxImage.alt = caption || "মাদ্রাসার গ্যালারির ছবি";
  lightboxCaption.textContent = caption || "";
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("closeGalleryLightbox").focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  lightboxImage.removeAttribute("src");
  document.body.style.overflow = "";
}

function createGalleryCard(data) {
  const url = safeImageUrl(data.imageUrl || data.image || data.photo || data.url);
  if (!url) return null;

  const card = document.createElement("article");
  card.className = "public-gallery-card";
  card.tabIndex = 0;

  const image = document.createElement("img");
  setDriveImage(image, url);
  image.alt = data.title || "আল-হারামাইন মডেল মাদ্রাসার ছবি";
  image.loading = "lazy";

  const caption = document.createElement("div");
  caption.className = "public-gallery-caption";
  const title = document.createElement("h3");
  title.textContent = data.title || "মাদ্রাসার কার্যক্রম";
  caption.appendChild(title);

  if (data.description) {
    const description = document.createElement("p");
    description.textContent = data.description;
    caption.appendChild(description);
  }

  const label = data.title || data.description || "মাদ্রাসার গ্যালারির ছবি";
  card.append(image, caption);
  card.addEventListener("click", () => openLightbox(image.currentSrc || image.src || url, label));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLightbox(image.currentSrc || image.src || url, label);
    }
  });
  return card;
}

async function loadPublicGallery() {
  gallery.innerHTML = '<div class="gallery-state">গ্যালারির ছবি লোড হচ্ছে...</div>';

  try {
    const snapshot = await getDocs(query(collection(db, "gallery"), orderBy("createdAt", "desc")));
    const cards = snapshot.docs
      .map((document) => createGalleryCard(document.data()))
      .filter(Boolean);

    gallery.replaceChildren();
    count.textContent = cards.length.toLocaleString("bn-BD") + "টি ছবি";

    if (!cards.length) {
      const empty = document.createElement("div");
      empty.className = "gallery-state";
      empty.textContent = "এখনো কোনো ছবি প্রকাশ করা হয়নি।";
      gallery.appendChild(empty);
      return;
    }

    cards.forEach((card) => gallery.appendChild(card));
  } catch (error) {
    console.error("Public gallery load failed:", error);
    gallery.innerHTML = '<div class="gallery-state">গ্যালারির ছবি লোড করা যায়নি। পরে আবার চেষ্টা করুন।</div>';
    count.textContent = "তথ্য পাওয়া যায়নি";
  }
}

document.getElementById("closeGalleryLightbox").addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
});

loadPublicGallery();
