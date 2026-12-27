import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc,collection,query,where,getDocs}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const c={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"},app=initializeApp(c),auth=getAuth(app),db=getFirestore(app);


function safeStudentPhoto(value) {
  const input = String(value || "").trim();
  const driveId = input.match(/(?:\\/file\\/d\\/|[?&]id=)([A-Za-z0-9_-]+)/);
  if (driveId) return "https://drive.google.com/thumbnail?id=" + driveId[1] + "&sz=w500";
  try { const url = new URL(input); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}

function renderDigitalIdCard(profile, uid) {
  const section = document.getElementById("studentDigitalId");
  const photo = document.getElementById("digitalIdPhoto");
  const qr = document.getElementById("digitalIdQr");
  document.getElementById("digitalIdName").textContent = profile.name || "শিক্ষার্থী";
  document.getElementById("digitalIdClass").textContent = profile.className || "—";
  document.getElementById("digitalIdRoll").textContent = profile.roll || "—";
  document.getElementById("digitalIdYear").textContent = profile.academicYear || "—";
  document.getElementById("digitalIdNumber").textContent = profile.studentId || uid;
  photo.replaceChildren();
  const photoUrl = safeStudentPhoto(profile.photoUrl);
  if (photoUrl) {
    const img = document.createElement("img");
    img.src = photoUrl; img.alt = "শিক্ষার্থীর ছবি"; img.referrerPolicy = "no-referrer";
    img.onerror = () => { photo.textContent = "🎓"; };
    photo.append(img);
  } else photo.textContent = "🎓";
  qr.replaceChildren();
  if (window.QRCode) {
    new window.QRCode(qr, { text: String(profile.studentId || uid), width: 88, height: 88, correctLevel: window.QRCode.CorrectLevel.M });
  } else {
    qr.textContent = String(profile.studentId || uid);
  }
  section.hidden = false;
}

function printStudentFeeReceipt(fee, payment) {
  const sheet = document.getElementById("studentFeeReceipt");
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

async function loadStudentFinanceAndExams(uid, profile) {
  const section = document.getElementById("studentAcademicSnapshot");
  const examHost = document.getElementById("studentExamSnapshot");
  const feeHost = document.getElementById("studentFeeSnapshot");
  section.hidden = false;
  try {
    const [examSnapshot, feeSnapshot] = await Promise.all([
      getDocs(query(collection(db, "exams"), where("status", "==", "published"))),
      getDocs(query(collection(db, "fees"), where("studentUid", "==", uid)))
    ]);
    examHost.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "প্রকাশিত পরীক্ষার সময়সূচি";
    examHost.append(heading);
    const exams = examSnapshot.docs.map((item) => item.data())
      .filter((exam) => exam.className === profile.className)
      .sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || "")));
    if (!exams.length) {
      const empty = document.createElement("p");
      empty.textContent = "এখনো কোনো পরীক্ষার সময়সূচি প্রকাশ করা হয়নি।";
      examHost.append(empty);
    } else {
      exams.forEach((exam) => {
        const row = document.createElement("p");
        row.textContent = exam.title + " · " + exam.startDate + " – " + exam.endDate;
        examHost.append(row);
      });
    }
    feeHost.replaceChildren();
    const feeHeading = document.createElement("h3");
    feeHeading.textContent = "আমার ফি ও বকেয়া";
    feeHost.append(feeHeading);
    if (feeSnapshot.empty) {
      const empty = document.createElement("p");
      empty.textContent = "এখনো কোনো ফি রেকর্ড প্রকাশ করা হয়নি।";
      feeHost.append(empty);
    } else {
      feeSnapshot.docs.forEach((item) => {
        const fee = item.data();
        const card = document.createElement("div");
        card.className = "fee-ledger";
        const row = document.createElement("p");
        row.textContent = fee.month + " · মোট ৳" + Number(fee.totalAmount || 0).toLocaleString("bn-BD")
          + " · জমা ৳" + Number(fee.paidAmount || 0).toLocaleString("bn-BD")
          + " · বকেয়া ৳" + Number(fee.dueAmount ?? (Number(fee.totalAmount || 0) - Number(fee.paidAmount || 0))).toLocaleString("bn-BD");
        card.append(row);
        const history = Array.isArray(fee.paymentHistory) ? fee.paymentHistory : [];
        const ledger = document.createElement("details");
        ledger.className = "fee-ledger-history";
        const summary = document.createElement("summary");
        summary.textContent = "পেমেন্ট হিস্ট্রি (" + history.length.toLocaleString("bn-BD") + "টি)";
        ledger.append(summary);
        if (!history.length) {
          const empty = document.createElement("p");
          empty.textContent = "এই রেকর্ডে পৃথক লেনদেনের হিস্ট্রি নেই।";
          ledger.append(empty);
        } else {
          history.slice().reverse().forEach(payment => {
            const entry = document.createElement("div");
            entry.className = "fee-payment";
            const info = document.createElement("span");
            info.textContent = "৳" + Number(payment.amount || 0).toLocaleString("bn-BD")
              + " · " + (payment.date ? new Date(payment.date).toLocaleString("bn-BD") : "তারিখ নেই")
              + (payment.method ? " · " + payment.method : "");
            const receipt = document.createElement("button");
            receipt.type = "button";
            receipt.textContent = "রসিদ প্রিন্ট";
            receipt.addEventListener("click", () => printStudentFeeReceipt(fee, payment));
            entry.append(info, receipt);
            ledger.append(entry);
          });
        }
        card.append(ledger);
        feeHost.append(card);
      });
    }
  } catch (error) {
    console.error("Student finance and exam summary failed:", error);
    const message = document.createElement("p");
    message.textContent = "পরীক্ষা বা ফি তথ্য এখন লোড করা যায়নি।";
    section.append(message);
  }
}

document.getElementById("portalYear").textContent=new Date().getFullYear();
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("student-login.html");return;}
 try{
  const adminPreview = new URLSearchParams(location.search).get("adminPreview")==="1";
  if(adminPreview){
   const previewAdmin = await getDoc(doc(db,"admins",user.uid));
   if(!previewAdmin.exists() || previewAdmin.data().role!=="admin" || String(previewAdmin.data().status||"").toLowerCase()!=="active") throw new Error("ADMIN_PREVIEW_NOT_ALLOWED");
   document.getElementById("userEmail").textContent=user.email||"Admin";
   document.getElementById("welcomeName").textContent="Admin — শিক্ষার্থী পোর্টালের প্রিভিউ।";
   document.getElementById("adminShortcut").hidden=false;
   document.getElementById("adminPortalSwitcher").hidden=false;
   document.getElementById("studentProfile").hidden=true;
   document.getElementById("studentAcademicSnapshot").hidden=true;
   document.querySelectorAll(".portal-card[href='student-attendance.html'],.portal-card[href='result.html']").forEach(el=>el.hidden=true);
   return;
  }
  const isVerifiedPasswordUser = user.emailVerified && user.providerData.some(p=>p.providerId==="password");
  const isVerifiedGoogleUser = user.emailVerified && user.providerData.some(p=>p.providerId==="google.com");
  if(!isVerifiedPasswordUser && !isVerifiedGoogleUser)throw new Error("UNVERIFIED");
  document.getElementById("userEmail").textContent=user.email||"সাইন ইন করা ব্যবহারকারী";
  const adminSnap=await getDoc(doc(db,"admins",user.uid));
  if(adminSnap.exists()&&adminSnap.data().role==="admin"&&String(adminSnap.data().status||"").toLowerCase()==="active"){
   document.getElementById("welcomeName").textContent="Admin — শিক্ষার্থী পোর্টালের প্রিভিউ।";
   document.getElementById("adminShortcut").hidden=false;
   document.getElementById("adminPortalSwitcher").hidden=false;
   return;
  }
  const studentSnap=await getDoc(doc(db,"students",user.uid));
  let isGuardian=false,profile=null;
  if(studentSnap.exists()&&studentSnap.data().status!=="inactive"){
   profile=studentSnap.data();
   if(String(profile.status||"").toLowerCase()==="active") await loadStudentFinanceAndExams(user.uid, profile);
   document.getElementById("welcomeName").textContent=(profile.name||user.displayName||"প্রিয় শিক্ষার্থী")+" — আপনার ডিজিটাল ক্যাম্পাসে স্বাগতম।";
   const card=document.getElementById("studentProfile");card.hidden=false;
   card.textContent="শ্রেণি: "+(profile.className||"—")+" · রোল: "+(profile.roll||"—")+" · শিক্ষাবর্ষ: "+(profile.academicYear||"—");
   renderDigitalIdCard(profile, user.uid);
  }else{
   // Unlinked Google users get public portal access only, never private student records.
   if(isVerifiedGoogleUser && new URLSearchParams(location.search).get("googleStudent")==="1"){
    document.getElementById("welcomeName").textContent=(user.displayName||"প্রিয় ব্যবহারকারী")+" — শিক্ষার্থী পোর্টালে স্বাগতম।";
    document.getElementById("studentProfile").hidden=true;
    document.getElementById("studentAcademicSnapshot").hidden=true;
    document.querySelectorAll(".portal-card[href='student-attendance.html'],.portal-card[href='result.html']").forEach(el=>el.hidden=true);
    return;
   }
   const links=await getDocs(query(collection(db,"guardianLinks"),where("guardianUid","==",user.uid),where("status","==","active")));
   if(links.empty)throw new Error("NO_STUDENT_ROLE");
   isGuardian=true;
   document.getElementById("welcomeName").textContent=(user.displayName||user.email||"অভিভাবক")+" — অভিভাবক পোর্টালে স্বাগতম।";
   document.getElementById("guardianPortalCard").hidden=false;
   document.getElementById("studentProfile").hidden=true;
  }
  const a=await getDoc(doc(db,"admins",user.uid));if(a.exists()&&a.data().role==="admin"&&String(a.data().status||"").toLowerCase()==="active")document.getElementById("adminShortcut").hidden=false;
  if(isGuardian)document.querySelectorAll(".portal-card[href='student-attendance.html'],.portal-card[href='result.html']").forEach(el=>el.hidden=true);
 }catch(error){
  console.error("Student portal authorization failed:",error);
  const welcome=document.getElementById("welcomeName");
  welcome.textContent = error.message==="NO_STUDENT_ROLE"
    ? "এই Google Account-এ এখনো শিক্ষার্থী/অভিভাবক প্রোফাইল যুক্ত নেই। Admin-এর সঙ্গে যোগাযোগ করুন।"
    : "পোর্টাল যাচাই করা যায়নি: "+(error.code||error.message)+"। লগইন সেশন চালু আছে; Admin-এর সহায়তা নিন।";
 }
});
document.getElementById("logoutBtn").addEventListener("click",async()=>{if(!confirm("আপনি কি লগআউট করতে চান?"))return;await signOut(auth);location.replace("student-login.html");});
