import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const config={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("portal-login.html");return;}
 try{
  // Admin preview is checked before teacher-specific sign-in requirements.
  // This prevents the shared Admin account from being signed out of this portal.
  if(new URLSearchParams(location.search).get("adminPreview")==="1"){
   const admin=await getDoc(doc(db,"admins",user.uid));
   if(!admin.exists()||admin.data().role!=="admin"||String(admin.data().status||"").toLowerCase()!=="active")throw new Error("Admin preview not permitted");
   document.getElementById("teacherName").textContent="Admin Preview";
   document.getElementById("teacherMeta").textContent="এটি Teacher Portal-এর read-only preview। উপস্থিতি বা ফলাফল পরিবর্তনের জন্য Admin Dashboard-এর একাডেমিক মডিউল ব্যবহার করুন।";
   document.getElementById("adminPortalSwitcher").hidden=false;
   const tile=document.querySelector('.teacher-tile[href="teacher-academics.html"]');if(tile)tile.hidden=true;
   return;
  }
  const validProvider=user.providerData.some(item=>item.providerId==="password"||item.providerId==="google.com");
  if(!validProvider||!user.emailVerified)throw new Error("Invalid sign-in method");
  const snapshot=await getDoc(doc(db,"teacherAccounts",user.uid));
  if(!snapshot.exists())throw new Error("Teacher profile missing");
  const teacher=snapshot.data();
  if(String(teacher.status||"").toLowerCase()!=="active"||String(teacher.email||"").trim().toLowerCase()!==String(user.email||"").trim().toLowerCase())throw new Error("Teacher account inactive");
  document.getElementById("teacherName").textContent=teacher.name||user.displayName||"শিক্ষক";
  document.getElementById("teacherMeta").textContent=[teacher.designation,teacher.department,teacher.email].filter(Boolean).join(" · ")||"আপনার শিক্ষক পোর্টালে স্বাগতম।";
 }catch(error){console.error("Teacher authorization failed:",error);document.getElementById("teacherName").textContent="প্রবেশ যাচাই অসম্পূর্ণ";document.getElementById("teacherMeta").textContent="সেশন চালু আছে, কিন্তু পোর্টাল অনুমতি যাচাই হয়নি: "+(error.code||error.message)+"। Admin-এর সঙ্গে যোগাযোগ করুন।";}
});
document.getElementById("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("portal-login.html");});
