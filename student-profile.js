/* Public lookup reads only records explicitly approved for public display. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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
const form = document.getElementById("lookupForm");
const button = document.getElementById("lookupButton");
const message = document.getElementById("lookupMessage");
const card = document.getElementById("profileCard");

function setMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#b42318" : "#68786f";
}
function safePhotoUrl(value) {
  const input = String(value || "").trim();
  const driveId = input.match(/(?:\/file\/d\/|[?&]id=)([A-Za-z0-9_-]+)/);
  if (driveId) return "https://drive.google.com/thumbnail?id=" + driveId[1] + "&sz=w500";
  try { const url = new URL(input); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}
function showCard(student) {
  document.getElementById("displayName").textContent = student.name || "শিক্ষার্থী";
  document.getElementById("displayClass").textContent = "শ্রেণি: " + (student.className || "—");
  document.getElementById("displayRoll").textContent = "রোল: " + (student.roll || "—");
  document.getElementById("displayYear").textContent = student.academicYear ? "শিক্ষাবর্ষ: " + student.academicYear : "";
  document.getElementById("displayId").textContent = student.studentId ? "আইডি: " + student.studentId : "";

  const photoWrap = document.getElementById("photoWrap");
  photoWrap.replaceChildren();
  const imageUrl = safePhotoUrl(student.photoUrl);
  if (imageUrl) {
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = "শিক্ষার্থীর ছবি";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => { photoWrap.textContent = "🎓"; }, { once: true });
    photoWrap.appendChild(image);
  } else {
    photoWrap.textContent = "🎓";
  }
  card.hidden = false;
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  card.hidden = true;
  const className = document.getElementById("classSelect").value;
  const rawRoll = document.getElementById("rollInput").value.trim();
  const roll = rawRoll.length === 1 ? "0" + rawRoll : rawRoll;
  if (!roll) { setMessage("রোল নম্বর লিখুন।", true); return; }

  button.disabled = true;
  button.textContent = "তথ্য খোঁজা হচ্ছে...";
  setMessage("অনুমোদিত পরিচয়পত্র খোঁজা হচ্ছে...");
  try {
    const snapshot = await getDocs(query(collection(db, "publicStudentCards"), where("roll", "==", roll)));
    const match = snapshot.docs
      .map((item) => item.data())
      .find((student) => student.className === className);
    if (!match) {
      setMessage("এই শ্রেণি ও রোলের কোনো প্রকাশিত পরিচয়পত্র পাওয়া যায়নি।", true);
      return;
    }
    showCard(match);
    setMessage("পরিচয়পত্র পাওয়া গেছে।");
  } catch (error) {
    console.error("Public student card lookup failed:", error);
    setMessage("তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।", true);
  } finally {
    button.disabled = false;
    button.textContent = "পরিচয়পত্র দেখুন";
  }
});
