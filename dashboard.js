import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc,collection,query,where,getDocs}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const c={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"},app=initializeApp(c),auth=getAuth(app),db=getFirestore(app);
document.getElementById("portalYear").textContent=new Date().getFullYear();
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("student-login.html");return;}
 try{
  if(!user.emailVerified||!user.providerData.some(p=>p.providerId==="password"))throw new Error("UNVERIFIED");
  document.getElementById("userEmail").textContent=user.email||"সাইন ইন করা ব্যবহারকারী";
  const adminSnap=await getDoc(doc(db,"admins",user.uid));
  if(adminSnap.exists()&&adminSnap.data().role==="admin"&&adminSnap.data().status==="active"){
   document.getElementById("welcomeName").textContent="Admin — শিক্ষার্থী পোর্টালের প্রিভিউ।";
   document.getElementById("adminShortcut").hidden=false;
   document.getElementById("adminPortalSwitcher").hidden=false;
   return;
  }
  const studentSnap=await getDoc(doc(db,"students",user.uid));
  let isGuardian=false,profile=null;
  if(studentSnap.exists()&&studentSnap.data().status!=="inactive"){
   profile=studentSnap.data();
   document.getElementById("welcomeName").textContent=(profile.name||user.displayName||"প্রিয় শিক্ষার্থী")+" — আপনার ডিজিটাল ক্যাম্পাসে স্বাগতম।";
   const card=document.getElementById("studentProfile");card.hidden=false;
   card.textContent="শ্রেণি: "+(profile.className||"—")+" · রোল: "+(profile.roll||"—")+" · শিক্ষাবর্ষ: "+(profile.academicYear||"—");
  }else{
   const links=await getDocs(query(collection(db,"guardianLinks"),where("guardianUid","==",user.uid),where("status","==","active")));
   if(links.empty)throw new Error("NO_STUDENT_ROLE");
   isGuardian=true;
   document.getElementById("welcomeName").textContent=(user.displayName||user.email||"অভিভাবক")+" — অভিভাবক পোর্টালে স্বাগতম।";
   document.getElementById("guardianPortalCard").hidden=false;
   document.getElementById("studentProfile").hidden=true;
  }
  const a=await getDoc(doc(db,"admins",user.uid));if(a.exists()&&a.data().role==="admin"&&a.data().status==="active")document.getElementById("adminShortcut").hidden=false;
  if(isGuardian)document.querySelectorAll(".portal-card[href='student-attendance.html'],.portal-card[href='result.html']").forEach(el=>el.hidden=true);
 }catch(error){
  console.error("Student portal authorization failed:",error);
  await signOut(auth);
  const reason=error.message==="NO_STUDENT_ROLE"?"?access=not-approved":"?access=verification";
  location.replace("student-login.html"+reason);
 }
});
document.getElementById("logoutBtn").addEventListener("click",async()=>{if(!confirm("আপনি কি লগআউট করতে চান?"))return;await signOut(auth);location.replace("student-login.html");});
