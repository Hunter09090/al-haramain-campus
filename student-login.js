import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,signInWithEmailAndPassword,sendPasswordResetEmail,sendEmailVerification,signOut}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
const c={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"},auth=getAuth(initializeApp(c)),form=document.getElementById("studentLoginForm"),button=document.getElementById("loginButton"),message=document.getElementById("loginMessage"),email=document.getElementById("email"),password=document.getElementById("password");
const access=new URLSearchParams(location.search).get("access");
if(access==="not-approved"){message.textContent="এই ইমেইলের জন্য শিক্ষার্থী/অভিভাবক পোর্টাল অনুমোদন পাওয়া যায়নি। মাদ্রাসার Admin-এর সঙ্গে যোগাযোগ করুন।";message.className="auth-message error";}
else if(access==="verification"){message.textContent="পোর্টালে প্রবেশের আগে ইমেইল যাচাই করতে হবে।";message.className="auth-message error";}
form.addEventListener("submit",async e=>{
 e.preventDefault();button.disabled=true;button.textContent="প্রবেশ যাচাই হচ্ছে…";message.textContent="";
 try{
  const credential=await signInWithEmailAndPassword(auth,email.value.trim(),password.value);
  if(!credential.user.providerData.some(p=>p.providerId==="password"))throw new Error("PASSWORD_ONLY");
  if(!credential.user.emailVerified){await sendEmailVerification(credential.user);await signOut(auth);message.textContent="আপনার ইমেইলে যাচাইকরণ লিংক পাঠানো হয়েছে। ইমেইল যাচাই করে আবার প্রবেশ করুন।";message.className="auth-message error";return;}
  location.replace("dashboard.html");
 }catch(error){console.error(error);message.textContent=error.code==="auth/too-many-requests"?"অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন。":error.message==="PASSWORD_ONLY"?"শুধু ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।":"লগইন করা যায়নি। নিবন্ধিত ইমেইল ও পাসওয়ার্ড যাচাই করুন।";message.className="auth-message error";}
 finally{button.disabled=false;button.textContent="শিক্ষার্থী পোর্টালে প্রবেশ →";}
});
document.getElementById("resetPassword").addEventListener("click",async()=>{if(!email.value.trim()){message.textContent="প্রথমে নিবন্ধিত ইমেইল লিখুন।";message.className="auth-message error";return;}try{await sendPasswordResetEmail(auth,email.value.trim());message.textContent="পাসওয়ার্ড পরিবর্তনের নির্দেশনা ইমেইলে পাঠানো হয়েছে।";message.className="auth-message success";}catch(e){console.error(e);message.textContent="রিসেট ইমেইল পাঠানো যায়নি। ইমেইল যাচাই করুন।";message.className="auth-message error";}});
