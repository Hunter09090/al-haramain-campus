/* Public homepage statistics — reads numeric aggregates only. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig, "alHaramainPublicStats");
const db = getFirestore(app);

async function loadPublicStats() {
  const updatedLabel = document.getElementById("statsUpdatedAt");
  try {
    const snapshot = await getDoc(doc(db, "publicStats", "current"));
    if (!snapshot.exists()) {
      if (updatedLabel) updatedLabel.textContent = "পরিসংখ্যান হালনাগাদের জন্য Google Sheets Sync চালু করতে হবে।";
      return;
    }

    const data = snapshot.data();
    ["studentCount", "teacherCount", "departmentCount"].forEach((field) => {
      const target = document.querySelector('[data-stat="' + field + '"]');
      const value = Number(data[field]);
      if (target && Number.isFinite(value) && value >= 0) {
        target.textContent = value.toLocaleString("bn-BD");
      }
    });

    if (updatedLabel && data.updatedAt) {
      const date = new Date(data.updatedAt);
      updatedLabel.textContent = Number.isNaN(date.getTime())
        ? "পরিসংখ্যান সর্বশেষ সিঙ্ক করা হয়েছে।"
        : "সর্বশেষ হালনাগাদ: " + date.toLocaleString("bn-BD");
    }
  } catch (error) {
    console.error("Public statistics unavailable:", error);
    if (updatedLabel) updatedLabel.textContent = "পরিসংখ্যান এখন লোড করা যাচ্ছে না।";
  }
}
loadPublicStats();
