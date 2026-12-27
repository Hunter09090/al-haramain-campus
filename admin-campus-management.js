import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore, collection, getDocs, addDoc, deleteDoc, updateDoc, doc, getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = (id) => document.getElementById(id);
const collectionsForBackup = [
  "admins", "students", "teachers", "teacherAccounts", "guardianLinks",
  "exams", "fees", "attendance", "quarterlyAttendance", "results",
  "notices", "admissions"
];

let students = [];
let exams = [];
let fees = [];
let editingFeeId = null;
let editingFeeOriginal = null;

function showMessage(id, message, error = false) {
  $(id).textContent = message;
  $(id).className = "status-line " + (error ? "error" : "success");
}

function makeRecord(title, detail, actionLabel, onAction) {
  const row = document.createElement("article");
  row.className = "record";
  const info = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = title || "—";
  const small = document.createElement("small");
  small.textContent = detail || "";
  info.append(strong, small);
  row.append(info);
  if (actionLabel) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = actionLabel;
    button.addEventListener("click", onAction);
    row.append(button);
  }
  return row;
}

async function loadStudents() {
  const snapshot = await getDocs(collection(db, "students"));
  students = snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))
    .filter((student) => String(student.status || "").toLowerCase() === "active")
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "bn"));
  const select = $("feeStudent");
  select.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "শিক্ষার্থী নির্বাচন করুন";
  select.append(placeholder);
  students.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.uid;
    option.textContent = (student.name || "শিক্ষার্থী") + " · " + (student.className || "") + " · রোল " + (student.roll || "—");
    select.append(option);
  });
}

async function loadExams() {
  const snapshot = await getDocs(collection(db, "exams"));
  exams = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(b.startDate || "").localeCompare(String(a.startDate || "")));
  const host = $("examList");
  host.replaceChildren();
  if (!exams.length) {
    host.textContent = "এখনো কোনো পরীক্ষার সময়সূচি যোগ করা হয়নি।";
    return;
  }
  exams.forEach((exam) => {
    const row = makeRecord(
      exam.title,
      [exam.className, exam.academicYear, exam.startDate + " – " + exam.endDate, exam.status === "published" ? "প্রকাশিত" : "খসড়া"].join(" · "),
      "সম্পাদনা",
      () => editExam(exam)
    );
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "মুছুন";
    remove.addEventListener("click", async () => {
      if (!confirm("এই পরীক্ষার সময়সূচি স্থায়ীভাবে মুছে ফেলতে চান?")) return;
      try {
        await deleteDoc(doc(db, "exams", exam.id));
        if (editingExamId === exam.id) resetExamForm();
        await loadExams();
      } catch (error) {
        console.error(error);
        showMessage("examMessage", "সময়সূচি মুছতে ব্যর্থ হয়েছে।", true);
      }
    });
    row.append(remove);
    host.append(row);
  });
}

let editingExamId = null;
function editExam(exam) {
  editingExamId = exam.id;
  $("examTitle").value = exam.title || "";
  $("examClass").value = exam.className || "";
  $("examYear").value = exam.academicYear || "";
  $("examStart").value = exam.startDate || "";
  $("examEnd").value = exam.endDate || "";
  $("examSubjects").value = Array.isArray(exam.subjects) ? exam.subjects.join(", ") : "";
  $("examStatus").value = exam.status || "draft";
  $("saveExam").textContent = "পরিবর্তন সংরক্ষণ";
  $("cancelExamEdit").hidden = false;
  $("examForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetExamForm() {
  editingExamId = null;
  $("examForm").reset();
  $("saveExam").textContent = "পরীক্ষার সময়সূচি সংরক্ষণ";
  $("cancelExamEdit").hidden = true;
}

function editFee(fee) {
  editingFeeId = fee.id;
  editingFeeOriginal = fee;
  $("feeStudent").value = fee.studentUid || "";
  $("feeStudent").disabled = true;
  $("feeMonth").value = fee.month || "";
  $("feeYear").value = fee.academicYear || "";
  $("feeTotal").value = Number(fee.totalAmount || 0);
  $("feePaid").value = Number(fee.paidAmount || 0);
  $("feePaid").disabled = true;
  $("feeNote").value = fee.note || "";
  $("saveFee").textContent = "ফি রেকর্ড আপডেট";
  $("cancelFeeEdit").hidden = false;
  $("feeForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetFeeForm() {
  editingFeeId = null;
  editingFeeOriginal = null;
  $("feeForm").reset();
  $("feeStudent").disabled = false;
  $("feePaid").disabled = false;
  $("feePaid").value = "0";
  $("saveFee").textContent = "ফি রেকর্ড সংরক্ষণ";
  $("cancelFeeEdit").hidden = true;
}

async function loadFees() {
  const snapshot = await getDocs(collection(db, "fees"));
  fees = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => String(b.academicYear + b.month).localeCompare(String(a.academicYear + a.month)));
  const host = $("feeList");
  host.replaceChildren();
  if (!fees.length) {
    host.textContent = "এখনো কোনো ফি রেকর্ড নেই।";
    return;
  }
  fees.slice(0, 100).forEach((fee) => {
    const detail = fee.month + " · মোট ৳" + Number(fee.totalAmount || 0).toLocaleString("en-US")
      + " · জমা ৳" + Number(fee.paidAmount || 0).toLocaleString("en-US")
      + " · বকেয়া ৳" + Number(fee.dueAmount || 0).toLocaleString("en-US")
      + " · " + fee.status;
    const history = Array.isArray(fee.paymentHistory) ? fee.paymentHistory : [];
    const row = makeRecord(fee.studentName, detail + " · লেনদেন " + history.length + "টি", "নতুন জমা", async () => {
      const dueBefore = Number(fee.dueAmount ?? (Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0)));
      if (dueBefore <= 0) {
        showMessage("feeMessage", "এই ফি সম্পূর্ণ পরিশোধিত।", true);
        return;
      }
      const input = prompt("আজ নতুন করে কত টাকা জমা হয়েছে? (বকেয়া: " + dueBefore + " টাকা)", "");
      if (input === null) return;
      const amount = Number(input);
      if (!Number.isInteger(amount) || amount <= 0 || amount > dueBefore) {
        showMessage("feeMessage", "জমার পরিমাণ ধনাত্মক পূর্ণ টাকা হতে হবে এবং বকেয়া অতিক্রম করা যাবে না।", true);
        return;
      }
      const note = prompt("পেমেন্টের মাধ্যম/রেফারেন্স (ঐচ্ছিক):", "") || "";
      const paidAmount = Number(fee.paidAmount || 0) + amount;
      const dueAmount = Number(fee.totalAmount || 0) - paidAmount;
      const payment = {
        amount,
        date: new Date().toISOString(),
        method: note.trim().slice(0, 100),
        recordedBy: auth.currentUser?.email || "",
        paidTotalAfter: paidAmount,
        dueAfter: dueAmount
      };
      try {
        await updateDoc(doc(db, "fees", fee.id), {
          paidAmount,
          dueAmount,
          paymentHistory: [...history, payment],
          status: dueAmount === 0 ? "paid" : "partial",
          updatedAt: serverTimestamp()
        });
        showMessage("feeMessage", "নতুন জমা সংরক্ষিত হয়েছে। রসিদ প্রিন্ট করা যাবে।");
        printPaymentReceipt(fee, payment, paidAmount, dueAmount);
        await loadFees();
      } catch (error) {
        console.error("Fee payment update failed:", error);
        showMessage("feeMessage", "জমার তথ্য সংরক্ষণ করা যায়নি।", true);
      }
    });
    const print = document.createElement("button");
    print.type = "button"; print.textContent = "বিবরণী";
    print.addEventListener("click", () => printFeeStatement(fee));
    row.append(print);

    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "সম্পাদনা";
    edit.addEventListener("click", () => editFee(fee));
    row.append(edit);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "রেকর্ড মুছুন";
    remove.addEventListener("click", async () => {
      if (!confirm("এই ফি রেকর্ড ও এর পেমেন্ট হিস্ট্রি স্থায়ীভাবে মুছে ফেলবেন?")) return;
      try {
        await deleteDoc(doc(db, "fees", fee.id));
        if (editingFeeId === fee.id) resetFeeForm();
        showMessage("feeMessage", "ফি রেকর্ড মুছে ফেলা হয়েছে।");
        await loadFees();
      } catch (error) {
        console.error(error);
        showMessage("feeMessage", "ফি রেকর্ড মুছতে ব্যর্থ হয়েছে।", true);
      }
    });
    row.append(remove);
    const ledger = document.createElement("details");
    ledger.style.cssText = "flex-basis:100%;margin:0 0 10px 12px;padding:10px 12px;border:1px solid var(--campus-border);border-radius:10px;background:var(--campus-surface)";
    const summary = document.createElement("summary");
    summary.textContent = "পেমেন্ট হিস্ট্রি (" + history.length + ")";
    ledger.append(summary);
    if (!history.length) {
      const empty = document.createElement("p");
      empty.textContent = "এখনো কোনো পৃথক জমার লেনদেন সংরক্ষিত নেই।";
      ledger.append(empty);
    } else {
      history.forEach((payment, index) => {
        const entry = document.createElement("div");
        entry.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--campus-border)";
        const label = document.createElement("span");
        const date = payment.date ? new Date(payment.date).toLocaleString("bn-BD") : "তারিখ নেই";
        label.textContent = (index + 1).toLocaleString("bn-BD") + ". ৳" + Number(payment.amount || 0).toLocaleString("bn-BD") + " · " + date + (payment.method ? " · " + payment.method : "");
        const receipt = document.createElement("button");
        receipt.type = "button";
        receipt.textContent = "রসিদ প্রিন্ট";
        receipt.addEventListener("click", () => printPaymentReceipt(fee, payment, null, null));
        entry.append(label, receipt);
        ledger.append(entry);
      });
    }
    host.append(row, ledger);
  });
}

function printPaymentReceipt(fee, payment, currentPaid, currentDue) {
  const sheet = $("feePrintSheet");
  sheet.replaceChildren();
  const heading = document.createElement("h1");
  heading.textContent = "Al-Haramain Model Madrasa — পেমেন্ট রসিদ";
  sheet.append(heading);
  const money = value => "৳" + Number(value || 0).toLocaleString("bn-BD");
  const fields = [
    ["রসিদ নম্বর", fee.id + "-" + String((fee.paymentHistory || []).length + (currentPaid === null ? 0 : 1))],
    ["শিক্ষার্থী", fee.studentName], ["শ্রেণি", fee.className], ["রোল", fee.roll],
    ["মাস / খাত", fee.month], ["শিক্ষাবর্ষ", fee.academicYear],
    ["জমার তারিখ", payment.date ? new Date(payment.date).toLocaleString("bn-BD") : "—"],
    ["এইবার জমা", money(payment.amount)],
    ["মোট জমা", money(currentPaid ?? payment.paidTotalAfter ?? fee.paidAmount)],
    ["বর্তমান বকেয়া", money(currentDue ?? payment.dueAfter ?? fee.dueAmount)],
    ["মাধ্যম / রেফারেন্স", payment.method || "—"]
  ];
  for (const [label, value] of fields) {
    const p = document.createElement("p");
    p.textContent = label + ": " + (value || "—");
    sheet.append(p);
  }
  const footer = document.createElement("p");
  footer.textContent = "মাদ্রাসার হিসাব শাখা · সংরক্ষিত ডিজিটাল পেমেন্ট রেকর্ড";
  sheet.append(footer);
  sheet.hidden = false;
  try { window.print(); } finally { sheet.hidden = true; }
}

function printFeeStatement(fee) {
  const sheet = $("feePrintSheet");
  sheet.replaceChildren();
  const heading = document.createElement("h1");
  heading.textContent = "Al-Haramain Model Madrasa — ফি বিবরণী";
  sheet.append(heading);
  const money = value => "৳" + Number(value || 0).toLocaleString("bn-BD");
  const fields = [
    ["শিক্ষার্থী", fee.studentName], ["শ্রেণি", fee.className],
    ["রোল", fee.roll], ["মাস / খাত", fee.month], ["শিক্ষাবর্ষ", fee.academicYear],
    ["মোট নির্ধারিত", money(fee.totalAmount)], ["এ পর্যন্ত জমা", money(fee.paidAmount)],
    ["বকেয়া", money(fee.dueAmount)], ["বিবরণ", fee.note]
  ];
  for (const [label, value] of fields) {
    const p = document.createElement("p"); p.textContent = label + ": " + (value || "—"); sheet.append(p);
  }
  const note = document.createElement("p");
  note.textContent = "এটি বর্তমান ফি রেকর্ডের বিবরণী; পৃথক লেনদেনের রসিদ নয়।";
  sheet.append(note); sheet.hidden = false;
  try { window.print(); } finally { sheet.hidden = true; }
}

let reportData=null, reportRows=[];
function renderReports() {
  if (!reportData) return;
  const data=reportData, cls=$("reportClass").value, month=$("reportMonth").value;
  const scoped=rows=>rows.filter(x=>!cls||x.className===cls);
  const attendance=scoped(data.attendance).filter(x=>!month||String(x.date||"").startsWith(month+"-"));
  const fees=scoped(data.fees);
  const metrics=[
    ["শিক্ষার্থী",scoped(data.students).length],["শিক্ষক অ্যাকাউন্ট",data.teacherAccounts.length],
    ["পরীক্ষা",scoped(data.exams).length],["ফলাফল",scoped(data.results).length],
    ["উপস্থিতি রেকর্ড",attendance.length],["অনুপস্থিত",attendance.filter(x=>x.status==="absent").length],
    ["উপস্থিত",attendance.filter(x=>x.status==="present").length],
    ["বিলম্বে উপস্থিত",attendance.filter(x=>x.status==="late").length],["ছুটি",attendance.filter(x=>x.status==="leave").length],
    ["উপস্থিতির হার (%)",attendance.filter(x=>["present","absent","late"].includes(x.status)).length ? Math.round(10000*attendance.filter(x=>["present","late"].includes(x.status)).length/attendance.filter(x=>["present","absent","late"].includes(x.status)).length)/100 : 0],
    ["মোট বকেয়া (টাকা)",fees.reduce((sum,x)=>sum+Number(x.dueAmount||0),0)]
  ];
  reportRows=metrics;
  const host=$("reportStats");host.replaceChildren();
  for(const [label,value] of metrics){
    const card=document.createElement("div");card.className="stat";
    const strong=document.createElement("strong"),span=document.createElement("span");
    strong.textContent=value.toLocaleString("bn-BD");span.textContent=label;card.append(strong,span);host.append(card);
  }
  $("exportReport").disabled=false;$("printReport").disabled=false;
}
async function loadReports() {
  const names=["students","teacherAccounts","attendance","fees","exams","results"];
  const snapshots=await Promise.all(names.map(name=>getDocs(collection(db,name))));
  reportData=Object.fromEntries(names.map((name,i)=>[name,snapshots[i].docs.map(item=>item.data())]));
  const select=$("reportClass"),previous=select.value;
  select.replaceChildren(new Option("সব শ্রেণি",""));
  const classes=[...new Set(["students","attendance","fees","exams","results"].flatMap(n=>reportData[n].map(x=>x.className)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"bn",{numeric:true}));
  classes.forEach(c=>select.add(new Option(c,c)));select.value=classes.includes(previous)?previous:"";
  renderReports();
}
$("reportClass").addEventListener("change",renderReports);
$("reportMonth").addEventListener("change",renderReports);
$("exportReport").addEventListener("click",()=>{
  if(!reportRows.length)return;
  const cell=v=>{let t=String(v??"");if(/^\s*[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
  const rows=[["শ্রেণি",$("reportClass").value||"সব"],["উপস্থিতির মাস",$("reportMonth").value||"সব"],["হারের হিসাব","(উপস্থিত + বিলম্বে উপস্থিত) / (উপস্থিত + বিলম্বে উপস্থিত + অনুপস্থিত); ছুটি বাদ"],["সূচক","সংখ্যা"],...reportRows];
  const blob=new Blob(["\uFEFF"+rows.map(row=>row.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="campus-report.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$("printReport").addEventListener("click",()=>window.print());

async function downloadBackup() {
  const button = $("downloadBackup");
  button.disabled = true;
  showMessage("backupMessage", "ব্যাকআপ তৈরি হচ্ছে…");
  try {
    const entries = await Promise.all(collectionsForBackup.map(async (name) => {
      const snapshot = await getDocs(collection(db, name));
      return [name, snapshot.docs.map((item) => ({ id: item.id, data: item.data() }))];
    }));
    const [settings, stats] = await Promise.all([
      getDoc(doc(db, "siteSettings", "current")),
      getDoc(doc(db, "publicStats", "current"))
    ]);
    if (settings.exists()) entries.push(["siteSettings", [{ id: "current", data: settings.data() }]]);
    if (stats.exists()) entries.push(["publicStats", [{ id: "current", data: stats.data() }]]);
    const backup = {
      product: "Al-Haramain Digital Campus",
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      collections: Object.fromEntries(entries)
    };
    const json = JSON.stringify(backup, (key, value) => {
      if (value && typeof value.toDate === "function") return value.toDate().toISOString();
      return value;
    }, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "al-haramain-campus-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showMessage("backupMessage", "JSON Backup তৈরি হয়েছে। নিরাপদ স্থানে সংরক্ষণ করুন।");
  } catch (error) {
    console.error("Campus backup failed:", error);
    showMessage("backupMessage", "Backup তৈরি হয়নি। Admin অনুমতি ও Firestore Rules যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
}

$("examForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const startDate = $("examStart").value;
  const endDate = $("examEnd").value;
  const subjects = $("examSubjects").value.split(",").map((item) => item.trim()).filter(Boolean);
  if (endDate < startDate || !subjects.length || subjects.length > 30) {
    showMessage("examMessage", "তারিখের সীমা এবং ১–৩০টি বিষয় সঠিকভাবে দিন।", true);
    return;
  }
  const data = {
    title: $("examTitle").value.trim(),
    className: $("examClass").value.trim(),
    academicYear: $("examYear").value.trim(),
    startDate, endDate, subjects,
    status: $("examStatus").value,
    updatedAt: serverTimestamp()
  };
  const button = $("saveExam");
  button.disabled = true;
  try {
    if (editingExamId) {
      await updateDoc(doc(db, "exams", editingExamId), data);
      showMessage("examMessage", "পরীক্ষার সময়সূচি আপডেট হয়েছে।");
    } else {
      await addDoc(collection(db, "exams"), { ...data, createdAt: serverTimestamp() });
      showMessage("examMessage", "পরীক্ষার সময়সূচি সংরক্ষণ হয়েছে।");
    }
    resetExamForm();
    await loadExams();
  } catch (error) {
    console.error("Exam schedule save failed:", error);
    showMessage("examMessage", "সময়সূচি সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});
$("cancelExamEdit").addEventListener("click", resetExamForm);

$("feeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const student = editingFeeOriginal || students.find((item) => item.uid === $("feeStudent").value);
  const totalAmount = Number($("feeTotal").value);
  const paidAmount = editingFeeOriginal ? Number(editingFeeOriginal.paidAmount || 0) : Number($("feePaid").value);
  if (!student || !Number.isInteger(totalAmount) || !Number.isInteger(paidAmount) || totalAmount < paidAmount || paidAmount < 0) {
    showMessage("feeMessage", "শিক্ষার্থী ও টাকার পরিমাণ সঠিকভাবে দিন। মোট ফি পূর্বে জমা টাকার কম হতে পারবে না।", true);
    return;
  }
  const button = $("saveFee");
  button.disabled = true;
  try {
    const dueAmount = totalAmount - paidAmount;
    const data = {
      studentUid: editingFeeOriginal?.studentUid || student.uid,
      studentName: editingFeeOriginal?.studentName || student.name || "",
      className: editingFeeOriginal?.className || student.className || "",
      roll: String(editingFeeOriginal?.roll || student.roll || ""),
      month: $("feeMonth").value.trim(),
      academicYear: $("feeYear").value.trim(),
      totalAmount,
      paidAmount,
      dueAmount,
      status: dueAmount === 0 ? "paid" : paidAmount > 0 ? "partial" : "due",
      note: $("feeNote").value.trim(),
      updatedAt: serverTimestamp()
    };
    if (!data.month || !data.academicYear) {
      showMessage("feeMessage", "মাস/খাত ও শিক্ষাবর্ষ পূরণ করুন।", true);
      return;
    }
    if (editingFeeId) {
      await updateDoc(doc(db, "fees", editingFeeId), data);
      showMessage("feeMessage", "ফি রেকর্ড আপডেট হয়েছে। পূর্বের পেমেন্ট হিস্ট্রি অক্ষত আছে।");
    } else {
      await addDoc(collection(db, "fees"), { ...data, createdAt: serverTimestamp() });
      showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়েছে।");
    }
    resetFeeForm();
    await loadFees();
  } catch (error) {
    console.error("Fee record save failed:", error);
    showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});
$("cancelFeeEdit").addEventListener("click", resetFeeForm);

$("refreshReports").addEventListener("click", () => {
  loadReports().then(() => showMessage("reportMessage", "রিপোর্ট আপডেট হয়েছে."))
    .catch((error) => {
      console.error(error);
      showMessage("reportMessage", "রিপোর্ট লোড করা যায়নি।", true);
    });
});

$("downloadBackup").addEventListener("click", downloadBackup);
$("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("portal-login.html");
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("portal-login.html");
    return;
  }
  try {
    if (!user.emailVerified || !user.providerData.some((item) => item.providerId === "password")) {
      throw new Error("Verified Email/Password sign-in required");
    }
    const admin = await getDoc(doc(db, "admins", user.uid));
    if (!admin.exists() || admin.data().role !== "admin" || String(admin.data().status).toLowerCase() !== "active" || admin.data().email !== user.email) {
      throw new Error("Active Admin role required");
    }
    $("adminMeta").textContent = (admin.data().name || user.email) + " · Admin access verified";
    await Promise.all([loadStudents(), loadExams(), loadFees(), loadReports()]);
  } catch (error) {
    console.error("Campus management access failed:", error);
    await signOut(auth);
    location.replace("portal-login.html?access=admin");
  }
});

$("backupFile").addEventListener("change",()=>{$("backupPreview").replaceChildren();showMessage("backupMessage","ফাইল নির্বাচন করে প্রিভিউ দেখুন।");});
$("previewBackup").addEventListener("click",async()=>{
 const file=$("backupFile").files[0],host=$("backupPreview");host.replaceChildren();
 if(!file){showMessage("backupMessage","একটি JSON ফাইল নির্বাচন করুন।",true);return;}
 if(file.size>20*1024*1024){showMessage("backupMessage","ফাইলটি ২০ MB-এর বেশি।",true);return;}
 try{
  const backup=JSON.parse(await file.text());
  if(backup.product!=="Al-Haramain Digital Campus"||backup.formatVersion!==1||!backup.collections||typeof backup.collections!=="object"||Array.isArray(backup.collections))throw Error("Invalid backup format");
  const allowed=new Set([...collectionsForBackup,"siteSettings","publicStats"]);
  let total=0;const rows=[];
  for(const [name,items] of Object.entries(backup.collections)){
   if(!allowed.has(name)||!Array.isArray(items))throw Error("Unknown collection or invalid list: "+name);
   const ids=new Set();
   for(const item of items){
    if(!item||typeof item.id!=="string"||!item.id||item.id.includes("/")||ids.has(item.id)||!item.data||typeof item.data!=="object"||Array.isArray(item.data))throw Error("Invalid or duplicate record in "+name);
    ids.add(item.id);
   }
   total+=items.length;rows.push([name,items.length]);
  }
  if(!rows.length)throw Error("Empty backup");
  for(const [name,count] of rows)host.append(makeRecord(name,count.toLocaleString("bn-BD")+"টি রেকর্ড"));
  showMessage("backupMessage","ফরম্যাট যাচাই সম্পন্ন: "+total.toLocaleString("bn-BD")+"টি রেকর্ড। কোনো ডেটা পরিবর্তন করা হয়নি।");
 }catch(error){host.replaceChildren();showMessage("backupMessage","ব্যাকআপ যাচাই ব্যর্থ: "+error.message,true);}
});
