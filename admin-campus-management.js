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
    host.append(makeRecord(
      exam.title,
      [exam.className, exam.academicYear, exam.startDate + " – " + exam.endDate, exam.status === "published" ? "প্রকাশিত" : "খসড়া"].join(" · "),
      "মুছুন",
      async () => {
        if (!confirm("এই পরীক্ষার সময়সূচি মুছে ফেলতে চান?")) return;
        try {
          await deleteDoc(doc(db, "exams", exam.id));
          await loadExams();
        } catch (error) {
          console.error(error);
          showMessage("examMessage", "সময়সূচি মুছতে ব্যর্থ হয়েছে।", true);
        }
      }
    ));
  });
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
    const row = makeRecord(fee.studentName, detail, "জমা আপডেট", async () => {
      const input = prompt("এ পর্যন্ত মোট কত টাকা জমা হয়েছে?", String(fee.paidAmount || 0));
      if (input === null) return;
      const paidAmount = Number(input);
      if (!Number.isInteger(paidAmount) || paidAmount < 0 || paidAmount > Number(fee.totalAmount || 0)) {
        showMessage("feeMessage", "জমার পরিমাণ পূর্ণ টাকা হতে হবে এবং মোট ফি অতিক্রম করা যাবে না।", true);
        return;
      }
      const dueAmount = Number(fee.totalAmount || 0) - paidAmount;
      try {
        await updateDoc(doc(db, "fees", fee.id), {
          paidAmount,
          dueAmount,
          status: dueAmount === 0 ? "paid" : paidAmount > 0 ? "partial" : "due",
          updatedAt: serverTimestamp()
        });
        showMessage("feeMessage", "জমার তথ্য আপডেট হয়েছে।");
        await loadFees();
      } catch (error) {
        console.error("Fee payment update failed:", error);
        showMessage("feeMessage", "জমার তথ্য আপডেট করা যায়নি।", true);
      }
    });
    const print = document.createElement("button");
    print.type = "button"; print.textContent = "বিবরণী";
    print.addEventListener("click", () => printFeeStatement(fee));
    row.append(print); host.append(row);
  });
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
  const button = $("saveExam");
  button.disabled = true;
  try {
    await addDoc(collection(db, "exams"), {
      title: $("examTitle").value.trim(),
      className: $("examClass").value.trim(),
      academicYear: $("examYear").value.trim(),
      startDate,
      endDate,
      subjects,
      status: $("examStatus").value,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("examForm").reset();
    showMessage("examMessage", "পরীক্ষার সময়সূচি সংরক্ষণ হয়েছে।");
    await loadExams();
  } catch (error) {
    console.error("Exam schedule save failed:", error);
    showMessage("examMessage", "সময়সূচি সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});

$("feeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const student = students.find((item) => item.uid === $("feeStudent").value);
  const totalAmount = Number($("feeTotal").value);
  const paidAmount = Number($("feePaid").value);
  if (!student || !Number.isInteger(totalAmount) || !Number.isInteger(paidAmount) || totalAmount < 0 || paidAmount < 0 || paidAmount > totalAmount) {
    showMessage("feeMessage", "শিক্ষার্থী ও টাকার পরিমাণ সঠিকভাবে নির্বাচন করুন।", true);
    return;
  }
  const button = $("saveFee");
  button.disabled = true;
  try {
    const dueAmount = totalAmount - paidAmount;
    await addDoc(collection(db, "fees"), {
      studentUid: student.uid,
      studentName: student.name || "",
      className: student.className || "",
      roll: String(student.roll || ""),
      month: $("feeMonth").value.trim(),
      academicYear: $("feeYear").value.trim(),
      totalAmount,
      paidAmount,
      dueAmount,
      status: dueAmount === 0 ? "paid" : paidAmount > 0 ? "partial" : "due",
      note: $("feeNote").value.trim(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("feeForm").reset();
    showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়েছে।");
    await loadFees();
  } catch (error) {
    console.error("Fee record save failed:", error);
    showMessage("feeMessage", "ফি রেকর্ড সংরক্ষণ হয়নি। Firestore Rules প্রকাশিত হয়েছে কি না যাচাই করুন।", true);
  } finally {
    button.disabled = false;
  }
});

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
    if (!admin.exists() || admin.data().role !== "admin" || String(admin.data().status).toLowerCase() !== "active") {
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
