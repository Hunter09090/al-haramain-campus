import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);
const quarters = ["জানুয়ারি–মার্চ", "এপ্রিল–জুন", "জুলাই–সেপ্টেম্বর", "অক্টোবর–ডিসেম্বর"];
const statusLabels = { present: "উপস্থিত", absent: "অনুপস্থিত", late: "বিলম্বে উপস্থিত", leave: "ছুটি" };

function addText(parent, tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text || "—";
  if (className) element.className = className;
  parent.append(element);
  return element;
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("portal-login.html");
    return;
  }

  try {
    if (!user.emailVerified || !user.providerData.some((item) => ["password", "google.com"].includes(item.providerId))) {
      throw new Error("UNVERIFIED");
    }

    const host = $("attendanceRecords");
    host.replaceChildren();

    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    const adminMode = adminSnap.exists()
      && adminSnap.data().role === "admin"
      && String(adminSnap.data().status || "").toLowerCase() === "active";
    const [quarterly, daily] = await Promise.all([
      adminMode
        ? getDocs(collection(db, "quarterlyAttendance"))
        : getDocs(query(collection(db, "quarterlyAttendance"), where("kind", "==", "student"), where("personId", "==", user.uid))),
      adminMode
        ? getDocs(collection(db, "attendance"))
        : getDocs(query(collection(db, "attendance"), where("studentUid", "==", user.uid)))
    ]);
    if (adminMode) $("attendanceStatus").textContent = "Admin Workspace · সব শিক্ষার্থীর উপস্থিতি রেকর্ড";

    const quarterRows = quarterly.docs.map((item) => item.data())
      .sort((a, b) => b.year - a.year || b.quarter - a.quarter);
    const dailyRows = daily.docs.map((item) => item.data())
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    if (!quarterRows.length && !dailyRows.length) {
      $("attendanceStatus").textContent = "এখনো কোনো উপস্থিতির তথ্য প্রকাশ করা হয়নি।";
      return;
    }

    $("attendanceStatus").textContent = "আপনার উপস্থিতির তথ্য পাওয়া গেছে।";

    if (dailyRows.length) {
      const section = document.createElement("section");
      section.className = "child-card";
      addText(section, "h2", "দৈনিক উপস্থিতি ও শিক্ষকের মন্তব্য");
      dailyRows.forEach((record) => {
        const row = document.createElement("article");
        row.className = "attendance-row";
        addText(row, "strong", record.date + " · " + (statusLabels[record.status] || record.status));
        if (record.note) addText(row, "p", "শিক্ষকের মন্তব্য: " + record.note);
        section.append(row);
      });
      host.append(section);
    }

    if (quarterRows.length) {
      const section = document.createElement("section");
      section.className = "child-card";
      addText(section, "h2", "ত্রৈমাসিক উপস্থিতি");
      quarterRows.forEach((record) => {
        const row = document.createElement("div");
        row.className = "attendance-row";
        row.textContent = record.year + " · " + (quarters[record.quarter - 1] || "") + " · মোট উপস্থিত " + record.days + " দিন";
        section.append(row);
      });
      host.append(section);
    }
  } catch (error) {
    console.error("Student attendance load failed:", error);
    $("attendanceStatus").textContent = "উপস্থিতি লোড করা যায়নি। আপনার অ্যাকাউন্ট ও Firestore Rules পরীক্ষা করুন।";
  }
});

$("logoutBtn")?.addEventListener("click", async () => {
  await signOut(auth);
  location.replace("portal-login.html");
});
