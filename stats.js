/* Public homepage statistics — reads numeric aggregates only. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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

function renderPublicStats(snapshot) {
  const updatedLabel = document.getElementById("statsUpdatedAt");
  if (!snapshot.exists()) {
    if (updatedLabel) updatedLabel.textContent = "পরিসংখ্যান হালনাগাদের জন্য Google Sheets Sync চালু করতে হবে।";
    return;
  }

  const data = snapshot.data();
  // Public-facing figures use the institution's confirmed minimums.
  // If the synced total is higher, show the higher live total.
  const minimums = {
    studentCount: 400,
    teacherCount: 13,
    departmentCount: 5
  };

  Object.entries(minimums).forEach(([field, minimum]) => {
    const target = document.querySelector('[data-stat="' + field + '"]');
    const value = Number(data[field]);
    const displayValue = Number.isFinite(value) && value >= 0
      ? Math.max(value, minimum)
      : minimum;
    if (target) target.textContent = displayValue.toLocaleString("bn-BD");
  });

  if (updatedLabel && data.updatedAt) {
    // Firestore Timestamp values expose toDate(); ISO strings and numbers
    // are also accepted for backward compatibility with older sync records.
    const date = typeof data.updatedAt.toDate === "function"
      ? data.updatedAt.toDate()
      : new Date(data.updatedAt);
    updatedLabel.textContent = Number.isNaN(date.getTime())
      ? "পরিসংখ্যান সর্বশেষ সিঙ্ক করা হয়েছে।"
      : "সর্বশেষ হালনাগাদ: " + date.toLocaleString("bn-BD");
  }
}

onSnapshot(
  doc(db, "publicStats", "current"),
  renderPublicStats,
  (error) => {
    console.error("Public statistics unavailable:", error);
    const updatedLabel = document.getElementById("statsUpdatedAt");
    if (updatedLabel) updatedLabel.textContent = "পরিসংখ্যান এখন লোড করা যাচ্ছে না।";
  }
);
