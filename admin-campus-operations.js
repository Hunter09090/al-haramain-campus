import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,getDocs,query,where,setDoc,deleteDoc,serverTimestamp,orderBy,limit} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=id=>document.getElementById(id), clean=id=>$(id).value.trim();
const bnStatus={present:"উপস্থিত",absent:"অনুপস্থিত",late:"বিলম্বে উপস্থিত",leave:"ছুটি"};
function message(id,text,error=false){$(id).textContent=text;$(id).className="message"+(error?" error":"");}
function safeText(tag,text){const el=document.createElement(tag);el.textContent=text||"—";return el;}
async function loadGuardians(){
 const host=$("guardianList");host.textContent="লোড হচ্ছে…";
 try{const snap=await getDocs(collection(db,"guardianLinks"));host.replaceChildren();
 if(snap.empty){host.textContent="এখনো কোনো সংযোগ নেই।";return;}
 snap.forEach(d=>{const x=d.data(),row=document.createElement("article");row.className="record";
 const info=document.createElement("div");info.append(safeText("strong",x.studentName+" — "+x.className),safeText("small","Guardian UID: "+x.guardianUid),safeText("small","Student UID: "+x.studentUid));
 const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="সংযোগ বাতিল";del.addEventListener("click",async()=>{if(!confirm("এই অভিভাবক সংযোগ বাতিল করবেন?"))return;try{await deleteDoc(doc(db,"guardianLinks",d.id));await loadGuardians();}catch(e){console.error(e);message("guardianMessage","সংযোগ বাতিল করা যায়নি। Rules Deploy হয়েছে কি না দেখুন।",true);}});
 row.append(info,del);host.append(row);});
 }catch(e){console.error(e);host.textContent="তালিকা লোড হয়নি। Firestore Rules Deploy ও Admin access পরীক্ষা করুন।";}
}
async function loadAttendance(){
 const host=$("attendanceList");host.textContent="লোড হচ্ছে…";
 try{const snap=await getDocs(query(collection(db,"attendance"),orderBy("date","desc"),limit(30)));host.replaceChildren();
 if(snap.empty){host.textContent="এখনো উপস্থিতি যোগ করা হয়নি।";return;}
 snap.forEach(d=>{const x=d.data(),row=document.createElement("article");row.className="record";
 const info=document.createElement("div");info.append(safeText("strong",x.studentName+" — "+bnStatus[x.status]),safeText("small",[x.className,x.date,x.studentUid].join(" • ")));
 const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="মুছুন";del.addEventListener("click",async()=>{if(!confirm("উপস্থিতির রেকর্ড মুছবেন?"))return;try{await deleteDoc(doc(db,"attendance",d.id));await loadAttendance();}catch(e){console.error(e);message("attendanceMessage","রেকর্ড মুছতে সমস্যা হয়েছে।",true);}});
 row.append(info,del);host.append(row);});
 }catch(e){console.error(e);host.textContent="উপস্থিতি লোড হয়নি। Firestore Rules Deploy ও Index পরীক্ষা করুন।";}
}
$("guardianForm").addEventListener("submit",async e=>{e.preventDefault();const guardianUid=clean("guardianUid"),studentUid=clean("studentUidForLink"),studentName=clean("linkedStudentName"),className=clean("linkedClassName");
 if(guardianUid===studentUid){message("guardianMessage","অভিভাবক UID ও শিক্ষার্থী UID আলাদা হতে হবে।",true);return;}
 const button=$("saveGuardian");button.disabled=true;
 try{const guardian=await getDoc(doc(db,"admins",guardianUid));if(guardian.exists()){message("guardianMessage","এই UID Admin অ্যাকাউন্টের। আলাদা Guardian অ্যাকাউন্ট ব্যবহার করুন।",true);return;}
 const id=guardianUid+"_"+studentUid;await setDoc(doc(db,"guardianLinks",id),{guardianUid,studentUid,studentName,className,status:"active",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
 message("guardianMessage","অভিভাবক সংযোগ সংরক্ষিত হয়েছে।");$("guardianForm").reset();await loadGuardians();
 }catch(e){console.error(e);message("guardianMessage","সংরক্ষণ হয়নি। UID যাচাই করুন এবং নতুন Firestore Rules Deploy হয়েছে কি না নিশ্চিত করুন।",true);}
 finally{button.disabled=false;}
});
$("attendanceForm").addEventListener("submit",async e=>{e.preventDefault();const studentUid=clean("attendanceStudentUid"),studentName=clean("attendanceStudentName"),className=clean("attendanceClassName"),date=clean("attendanceDate"),status=clean("attendanceStatus"),note=clean("attendanceNote");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){message("attendanceMessage","সঠিক তারিখ দিন।",true);return;}
 const button=$("saveAttendance");button.disabled=true;
 try{const id=studentUid+"_"+date;await setDoc(doc(db,"attendance",id),{studentUid,studentName,className,date,status,note,createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
 message("attendanceMessage","উপস্থিতি সংরক্ষিত হয়েছে।");$("attendanceForm").reset();$("attendanceDate").value=new Date().toISOString().slice(0,10);await loadAttendance();
 }catch(e){console.error(e);message("attendanceMessage","উপস্থিতি সংরক্ষণ হয়নি। Student UID এবং Firestore Rules পরীক্ষা করুন।",true);}
 finally{button.disabled=false;}
});
$("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("admin.html");});
onAuthStateChanged(auth,async user=>{if(!user){location.replace("admin.html");return;}try{const a=await getDoc(doc(db,"admins",user.uid));if(!a.exists()){location.replace("admin.html?unauthorized=1");return;} $("attendanceDate").value=new Date().toISOString().slice(0,10);await Promise.all([loadGuardians(),loadAttendance()]);}catch(e){console.error(e);location.replace("admin.html?access=check-failed");}});
