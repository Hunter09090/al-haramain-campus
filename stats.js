/* Public homepage statistics — always render the confirmed institutional figures. */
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

const CONFIRMED_MINIMUMS = {
  departmentCount: 5,
  teacherCount: 13,
  studentCount: 400
};

function renderFallbackStats() {
  Object.entries(CONFIRMED_MINIMUMS).forEach(([field, minimum]) => {
    const target = document.querySelector('[data-stat="' + field + '"]');
    if (target) target.textContent = minimum.toLocaleString("bn-BD");
  });
}

function renderPublicStats(snapshot) {
  const updatedLabel = document.getElementById("statsUpdatedAt");
  // Never leave the public homepage blank if the optional live aggregate is absent.
  renderFallbackStats();

  if (!snapshot.exists()) {
    if (updatedLabel) updatedLabel.textContent = "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান";
    return;
  }

  const data = snapshot.data();
  Object.entries(CONFIRMED_MINIMUMS).forEach(([field, minimum]) => {
    const target = document.querySelector('[data-stat="' + field + '"]');
    const value = Number(data[field]);
    const displayValue = Number.isFinite(value) && value >= 0
      ? Math.max(value, minimum)
      : minimum;
    if (target) target.textContent = displayValue.toLocaleString("bn-BD");
  });

  if (updatedLabel && data.updatedAt) {
    const date = typeof data.updatedAt.toDate === "function"
      ? data.updatedAt.toDate()
      : new Date(data.updatedAt);
    updatedLabel.textContent = Number.isNaN(date.getTime())
      ? "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান"
      : "সর্বশেষ হালনাগাদ: " + date.toLocaleString("bn-BD");
  } else if (updatedLabel) {
    updatedLabel.textContent = "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান";
  }
}

// Paint confirmed values immediately, before Firebase responds.
renderFallbackStats();
const initialLabel = document.getElementById("statsUpdatedAt");
if (initialLabel) initialLabel.textContent = "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান";

try {
  const app = initializeApp(firebaseConfig, "alHaramainPublicStats");
  const db = getFirestore(app);
  onSnapshot(
    doc(db, "publicStats", "current"),
    renderPublicStats,
    (error) => {
      console.error("Public statistics unavailable:", error);
      renderFallbackStats();
      const updatedLabel = document.getElementById("statsUpdatedAt");
      if (updatedLabel) updatedLabel.textContent = "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান";
    }
  );
} catch (error) {
  console.error("Public statistics initialization failed:", error);
  renderFallbackStats();
  if (initialLabel) initialLabel.textContent = "প্রতিষ্ঠানের প্রকাশিত পরিসংখ্যান";
}
