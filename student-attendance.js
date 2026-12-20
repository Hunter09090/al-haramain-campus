import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,collection,query,where,getDocs}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const cfg={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
const quarters=["জানুয়ারি–মার্চ","এপ্রিল–জুন","জুলাই–সেপ্টেম্বর","অক্টোবর–ডিসেম্বর"];
onAuthStateChanged(auth,async user=>{if(!user){location.replace("student-login.html");return;}
try{const snap=await getDocs(query(collection(db,"quarterlyAttendance"),where("kind","==","student"),where("personId","==",user.uid)));
const rows=snap.docs.map(d=>d.data()).sort((a,b)=>b.year-a.year||b.quarter-a.quarter);const host=$("attendanceRecords");host.replaceChildren();$("attendanceStatus").textContent=rows.length?"ত্রৈমাসিক উপস্থিতি":"এখনো উপস্থিতির তথ্য প্রকাশ করা হয়নি।";
for(const r of rows){const row=document.createElement("div");row.className="attendance-row";row.textContent=r.year+" · "+(quarters[r.quarter-1]||"")+" · মোট উপস্থিত "+r.days+" দিন";host.append(row);}
}catch(e){console.error(e);$("attendanceStatus").textContent="উপস্থিতি লোড করা যায়নি।";}});
$("logoutBtn")?.addEventListener("click",async()=>{await signOut(auth);location.replace("student-login.html");});
