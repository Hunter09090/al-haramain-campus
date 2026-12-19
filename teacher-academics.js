import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc,collection,query,where,getDocs,setDoc,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const config={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id);let teacher=null,attendanceStudents=[],resultStudents=[];
function msg(id,text,error=false){$(id).textContent=text;$(id).classList.toggle("error",error)}
function fillClasses(){["attendanceClass","resultClass"].forEach(id=>{$(id).replaceChildren(...teacher.allowedClasses.map(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;return o;}));});}
async function loadStudents(className, updateAttendance=true, updateResults=true){
 const snap=await getDocs(query(collection(db,"students"),where("className","==",className),where("status","==","active")));
 const loaded=snap.docs.map(d=>({uid:d.id,...d.data()})).filter(s=>s.status!=="inactive");
 if(updateAttendance){attendanceStudents=loaded;$("attendanceStudents").replaceChildren();}
 if(updateResults){resultStudents=loaded;$("resultStudent").replaceChildren();const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="শিক্ষার্থী নির্বাচন করুন";$("resultStudent").append(placeholder);}
 loaded.forEach(s=>{
  if(updateAttendance){const row=document.createElement("label");row.className="student";
  const info=document.createElement("span");info.textContent=s.name||"শিক্ষার্থী";const small=document.createElement("small");small.textContent="রোল: "+(s.roll||"—");info.append(small);
  const select=document.createElement("select");select.dataset.uid=s.uid;select.setAttribute("aria-label",(s.name||"শিক্ষার্থী")+" উপস্থিতি");
  [["present","উপস্থিত"],["absent","অনুপস্থিত"],["late","বিলম্ব"],["leave","ছুটি"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o);});
  row.append(info,select);$("attendanceStudents").append(row);}
  if(updateResults){const option=document.createElement("option");option.value=s.uid;option.textContent=(s.name||"শিক্ষার্থী")+" — "+(s.roll||"");$("resultStudent").append(option);}
 });
 if(updateAttendance&&!loaded.length)$("attendanceStudents").textContent="এই শ্রেণিতে কোনো সক্রিয় শিক্ষার্থীর তথ্য পাওয়া যায়নি।";
 if(updateResults){const subjects=teacher.subjects||[];$("resultSubject").replaceChildren();(subjects.length?subjects:["সাধারণ"]).forEach(s=>{const o=document.createElement("option");o.value=s;o.textContent=s;$("resultSubject").append(o);});}
}
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("teacher-login.html");return;}
 try{
  if(!user.emailVerified||!user.providerData.some(p=>p.providerId==="password"))throw new Error("UNVERIFIED");
  const snap=await getDoc(doc(db,"teacherAccounts",user.uid));if(!snap.exists())throw new Error("NO_ROLE");
  teacher=snap.data();if(teacher.status!=="active"||!Array.isArray(teacher.allowedClasses)||!teacher.allowedClasses.length)throw new Error("NO_CLASSES");
  $("teacherMeta").textContent=(teacher.name||user.email)+" · অনুমোদিত শ্রেণি: "+teacher.allowedClasses.join(", ");
  fillClasses();$("attendanceDate").value=new Date().toLocaleDateString("en-CA");
  await loadStudents(teacher.allowedClasses[0]);
 }catch(e){console.error(e);await signOut(auth);location.replace("teacher-login.html?access=1");}
});
$("attendanceClass").addEventListener("change",e=>loadStudents(e.target.value,true,false).catch(err=>{console.error(err);msg("attendanceMessage","শিক্ষার্থী তালিকা লোড হয়নি। Firestore Rules পরীক্ষা করুন।",true)}));
$("resultClass").addEventListener("change",e=>loadStudents(e.target.value,false,true).catch(err=>{console.error(err);msg("resultMessage","শিক্ষার্থী তালিকা লোড হয়নি।",true)}));
$("saveAttendance").addEventListener("click",async()=>{
 const date=$("attendanceDate").value;if(!date){msg("attendanceMessage","তারিখ নির্বাচন করুন।",true);return;}
 const selects=[...$("attendanceStudents").querySelectorAll("select[data-uid]")];if(!selects.length){msg("attendanceMessage","সংরক্ষণের মতো শিক্ষার্থী নেই।",true);return;}
 const button=$("saveAttendance");button.disabled=true;
 try{for(const s of selects){const student=attendanceStudents.find(x=>x.uid===s.dataset.uid);const ref=doc(db,"attendance",s.dataset.uid+"_"+date);await setDoc(ref,{studentUid:s.dataset.uid,studentName:student.name||"",className:student.className,date,status:s.value,createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});}msg("attendanceMessage","উপস্থিতি সংরক্ষণ হয়েছে।");}
 catch(e){console.error(e);msg("attendanceMessage","সংরক্ষণ হয়নি। আপনার শ্রেণির অনুমতি ও Firestore Rules পরীক্ষা করুন।",true);}
 finally{button.disabled=false;}
});
$("saveResult").addEventListener("click",async()=>{
 const student=resultStudents.find(s=>s.uid===$("resultStudent").value),examType=$("examType").value.trim(),resultValue=$("resultValue").value.trim();
 if(!student||!examType||!resultValue){msg("resultMessage","শ্রেণি, শিক্ষার্থী, পরীক্ষার নাম ও ফলাফল পূরণ করুন।",true);return;}
 const button=$("saveResult");button.disabled=true;
 try{await setDoc(doc(collection(db,"results")),{studentUid:student.uid,studentName:student.name||"",roll:student.roll||"",className:student.className,academicYear:student.academicYear||"",examType,subject:$("resultSubject").value,resultValue,createdAt:serverTimestamp()});msg("resultMessage","ফলাফল সংরক্ষণ হয়েছে।");$("examType").value="";$("resultValue").value="";}
 catch(e){console.error(e);msg("resultMessage","ফলাফল সংরক্ষণ হয়নি। শ্রেণির অনুমতি ও Firestore Rules পরীক্ষা করুন।",true);}
 finally{button.disabled=false;}
});
$("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("teacher-login.html")});
