import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,getDocs,query,where,setDoc,deleteDoc,serverTimestamp,orderBy,limit} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id), clean=id=>$(id).value.trim();
const bnStatus={present:"উপস্থিত",absent:"অনুপস্থিত",late:"বিলম্বে উপস্থিত",leave:"ছুটি"};
function message(id,text,error=false){$(id).textContent=text;$(id).className="message"+(error?" error":"");}
function safeText(tag,text){const el=document.createElement(tag);el.textContent=text||"—";return el;}
let dailyRecords=[];
function renderDailyAttendance(){
 const host=$("dailyAttendanceList"),date=$("dailyDate").value,cls=$("dailyClass").value,state=$("dailyStatus").value;
 const labels={present:"উপস্থিত",absent:"অনুপস্থিত",late:"বিলম্বে উপস্থিত",leave:"ছুটি"};
 const rows=dailyRecords.filter(x=>(!date||x.date===date)&&(!cls||x.className===cls)&&(!state||x.status===state));
 host.replaceChildren();$("dailyCount").textContent=rows.length+"টি রেকর্ড দেখানো হচ্ছে (সর্বশেষ ১০০টির মধ্যে)।";
 if(!rows.length){host.textContent="নির্বাচিত ফিল্টারে কোনো রেকর্ড নেই।";return;}
 for(const record of rows){
  const row=document.createElement("article");row.className="record";const details=document.createElement("div");
  details.append(safeText("strong",(record.studentName||"শিক্ষার্থী")+" · "+(record.className||"")),safeText("small",(record.date||"")+" · "+(labels[record.status]||record.status||"")));
  if(record.note)details.append(safeText("p","শিক্ষকের মন্তব্য: "+record.note));row.append(details);host.append(row);
 }
}
async function loadDailyAttendance(){
 const host=$("dailyAttendanceList");host.textContent="লোড হচ্ছে…";
 try{
  const snapshot=await getDocs(query(collection(db,"attendance"),orderBy("date","desc"),limit(100)));
  dailyRecords=snapshot.docs.map(d=>d.data());
  const select=$("dailyClass");select.replaceChildren(new Option("সব শ্রেণি",""));
  for(const cls of [...new Set(dailyRecords.map(x=>x.className).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"bn",{numeric:true})))select.add(new Option(cls,cls));
  renderDailyAttendance();
 }catch(error){console.error(error);host.textContent="দৈনিক উপস্থিতি লোড করা যায়নি। পরে আবার চেষ্টা করুন।";$("dailyCount").textContent="";}
}
for(const id of ["dailyDate","dailyClass","dailyStatus"])$(id).addEventListener("change",renderDailyAttendance);
$("dailyReset").addEventListener("click",()=>{for(const id of ["dailyDate","dailyClass","dailyStatus"])$(id).value="";renderDailyAttendance();});

async function loadGuardians(){
 const host=$("guardianList");host.textContent="লোড হচ্ছে…";
 try{const snap=await getDocs(collection(db,"guardianLinks"));host.replaceChildren();
 if(snap.empty){host.textContent="এখনো কোনো সংযোগ নেই।";return;}
 snap.forEach(d=>{const x=d.data(),row=document.createElement("article");row.className="record";
 const info=document.createElement("div");info.append(safeText("strong",x.studentName+" — "+x.className),safeText("small","Guardian UID: "+x.guardianUid),safeText("small","Student UID: "+x.studentUid));
 const edit=document.createElement("button");edit.type="button";edit.textContent="তথ্য সম্পাদনা";edit.addEventListener("click",()=>{$("guardianUid").value=x.guardianUid||"";$("studentUidForLink").value=x.studentUid||"";$("linkedStudentName").value=x.studentName||"";$("linkedClassName").value=x.className||"";$("guardianForm").scrollIntoView({behavior:"smooth",block:"center"});});
 const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="সংযোগ বাতিল";del.addEventListener("click",async()=>{if(!confirm("এই অভিভাবক সংযোগ বাতিল করবেন?"))return;try{await deleteDoc(doc(db,"guardianLinks",d.id));await loadGuardians();}catch(e){console.error(e);message("guardianMessage","সংযোগ বাতিল করা যায়নি। Rules Deploy হয়েছে কি না দেখুন।",true);}});
 row.append(info,edit,del);host.append(row);});
 }catch(e){console.error(e);host.textContent="তালিকা লোড হয়নি। Firestore Rules Deploy ও Admin access পরীক্ষা করুন।";}
}

$("guardianForm").addEventListener("submit",async e=>{e.preventDefault();const guardianUid=clean("guardianUid"),studentUid=clean("studentUidForLink"),studentName=clean("linkedStudentName"),className=clean("linkedClassName");
 if(guardianUid===studentUid){message("guardianMessage","অভিভাবক UID ও শিক্ষার্থী UID আলাদা হতে হবে।",true);return;}
 const button=$("saveGuardian");button.disabled=true;
 try{if(guardianUid===auth.currentUser.uid){message("guardianMessage","নিজের Admin UID-কে অভিভাবক হিসেবে যুক্ত করা যাবে না।",true);return;}
 const id=guardianUid+"_"+studentUid;await setDoc(doc(db,"guardianLinks",id),{guardianUid,studentUid,studentName,className,status:"active",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
 message("guardianMessage","অভিভাবক সংযোগ সংরক্ষিত হয়েছে।");$("guardianForm").reset();await loadGuardians();
 }catch(e){console.error(e);message("guardianMessage","সংরক্ষণ হয়নি। UID যাচাই করুন এবং নতুন Firestore Rules Deploy হয়েছে কি না নিশ্চিত করুন।",true);}
 finally{button.disabled=false;}
});
$("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("admin.html");});
onAuthStateChanged(auth,async user=>{if(!user){location.replace("admin.html");return;}try{if(!user.emailVerified||!user.providerData.some(p=>p.providerId==="password"))throw new Error("ADMIN_AUTH_METHOD_REQUIRED");const a=await getDoc(doc(db,"admins",user.uid));if(!a.exists()||a.data().role!=="admin"||String(a.data().status||"").toLowerCase()!=="active")throw new Error("ADMIN_NOT_ACTIVE");await Promise.all([loadGuardians(),loadDailyAttendance()]);}catch(e){console.error(e);location.replace("admin.html?unauthorized=1");}});
