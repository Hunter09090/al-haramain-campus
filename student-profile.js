/* Private student lookup — only explicitly authorized admins may search. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, query, where, limit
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
  try {
    const url = new URL(input);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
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

/* Do not enable search until Firebase confirms the signed-in UID is an admin. */
onAuthStateChanged(auth, async (user) => {
  form.hidden = true;
  card.hidden = true;

  if (!user) {
    setMessage("এই পেজটি শুধু অ্যাডমিনদের জন্য। প্রথমে অ্যাডমিন হিসেবে লগইন করুন।", true);
    return;
  }

  try {
    const adminRecord = await getDoc(doc(db, "admins", user.uid));
    if (!adminRecord.exists()) {
      setMessage("আপনার অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।", true);
      return;
    }
    form.hidden = false;
    setMessage("অ্যাডমিন অনুমতি নিশ্চিত হয়েছে।");
  } catch (error) {
    console.error("Admin verification failed:", error);
    setMessage("অনুমতি যাচাই করা যায়নি। Firestore Rules পরীক্ষা করুন।", true);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  card.hidden = true;

  const className = document.getElementById("classSelect").value;
  const rawRoll = document.getElementById("rollInput").value.trim();
  const roll = rawRoll.length === 1 ? "0" + rawRoll : rawRoll;
  if (!roll) {
    setMessage("রোল নম্বর লিখুন।", true);
    return;
  }

  button.disabled = true;
  button.textContent = "তথ্য খোঁজা হচ্ছে...";
  setMessage("শিক্ষার্থীর রেকর্ড খোঁজা হচ্ছে...");

  try {
    const studentQuery = query(
      collection(db, "students"),
      where("className", "==", className),
      where("roll", "==", roll),
      limit(1)
    );
    const snapshot = await getDocs(studentQuery);

    if (snapshot.empty) {
      setMessage("এই শ্রেণি ও রোলের কোনো শিক্ষার্থী পাওয়া যায়নি।", true);
      return;
    }

    showCard(snapshot.docs[0].data());
    setMessage("শিক্ষার্থীর রেকর্ড পাওয়া গেছে।");
  } catch (error) {
    console.error("Private student lookup failed:", error);
    setMessage("তথ্য লোড করা যায়নি। Firestore Rules এবং অ্যাডমিন অনুমতি পরীক্ষা করুন।", true);
  } finally {
    button.disabled = false;
    button.textContent = "পরিচয়পত্র দেখুন";
  }
});
