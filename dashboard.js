/* Authenticated campus portal */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig={
  apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain:"al-haramain-digital-campus.firebaseapp.com",
  projectId:"al-haramain-digital-campus",
  storageBucket:"al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId:"306805947710",
  appId:"1:306805947710:web:d0ed996b453928767a406f"
};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
document.getElementById("portalYear").textContent=new Date().getFullYear();

onAuthStateChanged(auth,async user=>{
  if(!user){window.location.replace("login.html");return;}
  document.getElementById("userEmail").textContent=user.email||"সাইন ইন করা ব্যবহারকারী";
  document.getElementById("welcomeName").textContent=(user.displayName||user.email||"প্রিয় ব্যবহারকারী")+" — আপনার ডিজিটাল ক্যাম্পাসে স্বাগতম।";
  try{
    const adminDoc=await getDoc(doc(db,"admins",user.uid));
    if(adminDoc.exists())document.getElementById("adminShortcut").hidden=false;
  }catch(error){
    console.info("Admin shortcut not available for this account.");
  }
});

document.getElementById("logoutBtn").addEventListener("click",async()=>{
  if(!window.confirm("আপনি কি লগআউট করতে চান?"))return;
  await signOut(auth);
  window.location.replace("index.html");
});
