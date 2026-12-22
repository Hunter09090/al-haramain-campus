import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,signInWithEmailAndPassword,sendPasswordResetEmail,sendEmailVerification,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const config={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app),form=document.getElementById("teacherLoginForm"),button=document.getElementById("loginButton"),message=document.getElementById("loginMessage"),email=document.getElementById("email"),password=document.getElementById("password");
form.addEventListener("submit",async event=>{
 event.preventDefault();button.disabled=true;button.textContent="শিক্ষক পরিচয় যাচাই হচ্ছে…";message.textContent="";
 let signedIn=false;
 try{
  const credential=await signInWithEmailAndPassword(auth,email.value.trim(),password.value);signedIn=true;
  if(!credential.user.providerData.some(item=>item.providerId==="password"))throw new Error("EMAIL_PASSWORD_ONLY");
  if(!credential.user.emailVerified){await sendEmailVerification(credential.user);await signOut(auth);signedIn=false;message.textContent="আপনার শিক্ষক ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। যাচাই করে আবার লগইন করুন।";message.className="auth-message error";return;}
  const profile=await getDoc(doc(db,"teacherAccounts",credential.user.uid));
  if(!profile.exists())throw new Error("TEACHER_NOT_APPROVED");
  const data=profile.data();
  if(String(data.status||"").toLowerCase()!=="active"||String(data.email||"").trim().toLowerCase()!==String(credential.user.email||"").trim().toLowerCase())throw new Error("TEACHER_NOT_APPROVED");
  location.replace("teacher-dashboard.html");
 }catch(error){
  console.error("Teacher sign-in failed:",error);if(signedIn && error.message==="EMAIL_PASSWORD_ONLY") await signOut(auth);
  message.textContent=error.message==="TEACHER_NOT_APPROVED"?"এই শিক্ষক অ্যাকাউন্টটি এখনো সক্রিয় নয়। মাদ্রাসার Admin-এর সঙ্গে যোগাযোগ করুন।":error.message==="EMAIL_PASSWORD_ONLY"?"শুধু ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করা যাবে।":"লগইন/অনুমোদন যাচাই করা যায়নি। ইমেইল, পাসওয়ার্ড ও Firestore Rules পরীক্ষা করুন।";
  message.className="auth-message error";
 }finally{button.disabled=false;button.textContent="শিক্ষক পোর্টালে প্রবেশ";}
});
document.getElementById("resetPassword").addEventListener("click",async()=>{
 if(!email.value.trim()){message.textContent="প্রথমে নিবন্ধিত ইমেইল লিখুন।";message.className="auth-message error";return;}
 try{await sendPasswordResetEmail(auth,email.value.trim());message.textContent="পাসওয়ার্ড রিসেট নির্দেশনা পাঠানো হয়েছে।";message.className="auth-message success";}
 catch(error){console.error(error);message.textContent="পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি।";message.className="auth-message error";}
});
