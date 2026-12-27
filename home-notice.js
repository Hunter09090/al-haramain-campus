/* Homepage important-notice alert. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig, "alHaramainHomeNotices");
const db = getFirestore(app);

async function showLatestImportantNotice() {
  const banner = document.getElementById("homeNoticeAlert");
  const message = document.getElementById("homeNoticeText");
  if (!banner || !message) return;

  try {
    const snapshot = await getDocs(query(collection(db, "notices"), orderBy("createdAt", "desc"), limit(12)));
    const notice = snapshot.docs.map((item) => item.data()).find((item) => item.important === true);
    if (!notice) return;

    const title = String(notice.title || "গুরুত্বপূর্ণ ঘোষণা").trim();
    const description = String(notice.description || "").trim();
    const dateValue = notice.date || notice.createdAt;
    const date = dateValue && typeof dateValue.toDate === "function" ? dateValue.toDate() : new Date(dateValue);
    const dateText = Number.isNaN(date.getTime()) ? "" : " • " + date.toLocaleDateString("bn-BD");
    message.textContent = title + (description ? " — " + description : "") + dateText;
    banner.hidden = false;
  } catch (error) {
    console.warn("Homepage notice alert unavailable:", error);
  }
}
showLatestImportantNotice();
