import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, doc, getDoc, collection, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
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

function printGuardianFeeReceipt(fee, payment) {
  const sheet = $("guardianFeeReceipt");
  sheet.replaceChildren();
  const heading = document.createElement("h1");
  heading.textContent = "Al-Haramain Model Madrasa — পেমেন্ট রসিদ";
  sheet.append(heading);
  const money = value => "৳" + Number(value || 0).toLocaleString("bn-BD");
  const fields = [
    ["শিক্ষার্থী", fee.studentName || "শিক্ষার্থী"],
    ["শ্রেণি ও রোল", (fee.className || "—") + " · " + (fee.roll || "—")],
    ["মাস / খাত", fee.month || "—"], ["শিক্ষাবর্ষ", fee.academicYear || "—"],
    ["জমার তারিখ", payment.date ? new Date(payment.date).toLocaleString("bn-BD") : "—"],
    ["এইবার জমা", money(payment.amount)],
    ["মোট জমা", money(payment.paidTotalAfter ?? fee.paidAmount)],
    ["বর্তমান বকেয়া", money(payment.dueAfter ?? fee.dueAmount)],
    ["মাধ্যম / রেফারেন্স", payment.method || "—"]
  ];
  for (const [label, value] of fields) {
    const line = document.createElement("p");
    line.textContent = label + ": " + value;
    sheet.append(line);
  }
  const footer = document.createElement("p");
  footer.textContent = "ডিজিটাল পেমেন্ট রেকর্ড · Al-Haramain Model Madrasa";
  sheet.append(footer);
  window.print();
}

async function loadGuardianChildren(user, adminMode = false) {
  const host = $("children");
  host.replaceChildren();

  const links = adminMode
    ? await getDocs(collection(db, "guardianLinks"))
    : await getDocs(query(
      collection(db, "guardianLinks"),
      where("guardianUid", "==", user.uid),
      where("status", "==", "active")
    ));
  const activeLinks = links.docs.filter((item) => String(item.data().status || "").toLowerCase() === "active");

  if (!activeLinks.length) {
    $("familyStatus").textContent = "এই অ্যাকাউন্টের সঙ্গে কোনো শিক্ষার্থী এখনো সংযুক্ত করা হয়নি। মাদ্রাসা অফিসের সঙ্গে যোগাযোগ করুন।";
    return;
  }

  $("familyStatus").textContent = activeLinks.length + " জন শিক্ষার্থীর তথ্য পাওয়া গেছে।";

  for (const link of activeLinks) {
    const child = link.data();
    const card = document.createElement("section");
    card.className = "child-card";
    addText(card, "h2", child.studentName);
    addText(card, "p", "শ্রেণি: " + child.className);

    const [quarterly, daily, fees, exams] = await Promise.all([
      getDocs(query(
        collection(db, "quarterlyAttendance"),
        where("kind", "==", "student"),
        where("personId", "==", child.studentUid)
      )),
      getDocs(query(
        collection(db, "attendance"),
        where("studentUid", "==", child.studentUid)
      )),
      getDocs(query(collection(db, "fees"), where("studentUid", "==", child.studentUid))),
      getDocs(query(collection(db, "exams"), where("status", "==", "published")))
    ]);

    addText(card, "h3", "দৈনিক উপস্থিতি ও শিক্ষকের মন্তব্য");
    const dailyRows = daily.docs.map((item) => item.data())
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    if (!dailyRows.length) {
      addText(card, "p", "এখনো দৈনিক উপস্থিতি প্রকাশ করা হয়নি।");
    } else {
      const dailyList = document.createElement("div");
      dailyList.className = "attendance-list";
      dailyRows.forEach((record) => {
        const row = document.createElement("article");
        row.className = "attendance-row";
        addText(row, "strong", record.date + " · " + (statusLabels[record.status] || record.status));
        if (record.note) addText(row, "p", "শিক্ষকের মন্তব্য: " + record.note);
        dailyList.append(row);
      });
      card.append(dailyList);
    }


    addText(card, "h3", "পরীক্ষার সময়সূচি");
    const examRows = exams.docs.map((item) => item.data())
      .filter((exam) => exam.className === child.className)
      .sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || "")));
    if (!examRows.length) {
      addText(card, "p", "এই শ্রেণির কোনো প্রকাশিত পরীক্ষার সময়সূচি নেই।");
    } else {
      examRows.forEach((exam) => addText(card, "p", exam.title + " · " + exam.startDate + " – " + exam.endDate));
    }
    addText(card, "h3", "ফি ও বকেয়া");
    const feeRows = fees.docs.map((item) => item.data())
      .sort((a, b) => String(b.academicYear + b.month).localeCompare(String(a.academicYear + a.month)));
    if (!feeRows.length) {
      addText(card, "p", "এখনো কোনো ফি রেকর্ড প্রকাশ করা হয়নি।");
    } else {
      feeRows.forEach((fee) => {
        const feeCard = document.createElement("div");
        feeCard.className = "fee-ledger";
        addText(feeCard, "p",
          fee.month + " · মোট ৳" + Number(fee.totalAmount || 0).toLocaleString("bn-BD")
            + " · জমা ৳" + Number(fee.paidAmount || 0).toLocaleString("bn-BD")
            + " · বকেয়া ৳" + Number(fee.dueAmount ?? (Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0))).toLocaleString("bn-BD"));
        const history = Array.isArray(fee.paymentHistory) ? fee.paymentHistory : [];
        const ledger = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = "পেমেন্ট হিস্ট্রি (" + history.length.toLocaleString("bn-BD") + "টি)";
        ledger.append(summary);
        if (!history.length) {
          addText(ledger, "p", "এই রেকর্ডে পৃথক লেনদেনের হিস্ট্রি নেই।");
        } else {
          history.slice().reverse().forEach((payment) => {
            const entry = document.createElement("div");
            entry.className = "fee-payment";
            const info = document.createElement("span");
            info.textContent = "৳" + Number(payment.amount || 0).toLocaleString("bn-BD")
              + " · " + (payment.date ? new Date(payment.date).toLocaleString("bn-BD") : "তারিখ নেই")
              + (payment.method ? " · " + payment.method : "");
            const receipt = document.createElement("button");
            receipt.type = "button";
            receipt.textContent = "রসিদ প্রিন্ট";
            receipt.addEventListener("click", () => printGuardianFeeReceipt(fee, payment));
            entry.append(info, receipt);
            ledger.append(entry);
          });
        }
        feeCard.append(ledger);
        card.append(feeCard);
      });
    }

    addText(card, "h3", "ত্রৈমাসিক উপস্থিতি");
    const quarterRows = quarterly.docs.map((item) => item.data())
      .sort((a, b) => b.year - a.year || b.quarter - a.quarter);

    if (!quarterRows.length) {
      addText(card, "p", "এখনো ত্রৈমাসিক উপস্থিতির তথ্য প্রকাশ করা হয়নি।");
    } else {
      const quarterList = document.createElement("div");
      quarterList.className = "attendance-list";
      quarterRows.forEach((record) => {
        const row = document.createElement("div");
        row.className = "attendance-row";
        row.textContent = record.year + " · " + (quarters[record.quarter - 1] || "") + " · মোট উপস্থিত " + record.days + " দিন";
        quarterList.append(row);
      });
      card.append(quarterList);
    }

    host.append(card);
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("portal-login.html?portal=parent");
    return;
  }

  if (!user.emailVerified || !user.providerData.some((item) => ["password", "google.com"].includes(item.providerId))) {
    await signOut(auth);
    location.replace("portal-login.html?portal=parent&access=verification");
    return;
  }

  if (new URLSearchParams(location.search).get("adminPreview") === "1") {
    try {
      const admin = await getDoc(doc(db, "admins", user.uid));
      if (!admin.exists() || admin.data().role !== "admin" || String(admin.data().status).toLowerCase() !== "active") {
        throw new Error("Admin preview not permitted");
      }
      $("familyStatus").textContent = "Admin Workspace · সব সক্রিয় Guardian Link ও সংশ্লিষ্ট শিক্ষার্থীর তথ্য।";
      $("adminPortalSwitcher").hidden = false;
      $("adminControlPanel").hidden = false;
      await loadGuardianChildren(user, true);
      return;
    } catch (error) {
      console.error(error);
      location.replace("admin.html");
      return;
    }
  }

  try {
    await loadGuardianChildren(user);
  } catch (error) {
    console.error("Guardian portal load failed:", error);
    $("familyStatus").textContent = "তথ্য লোড করা যায়নি। Firestore Rules Deploy হয়েছে কি না এবং UID সংযোগ যাচাই করুন।";
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("portal-login.html");
});
