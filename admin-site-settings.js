import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getAuth,onAuthStateChanged}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import{getFirestore,doc,getDoc,setDoc,serverTimestamp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const config={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"},app=initializeApp(config),auth=getAuth(app),db=getFirestore(app),ref=doc(db,"siteSettings","current");
const $=id=>document.getElementById(id),form=$("directorForm"),button=$("saveButton"),message=$("message");
function say(text,error=false){message.textContent=text;message.classList.toggle("error",error);}
onAuthStateChanged(auth,async user=>{
 if(!user){location.replace("portal-login.html?portal=admin");return;}
 try{
  if(!user.emailVerified)throw new Error("UNVERIFIED");
  const role=await getDoc(doc(db,"admins",user.uid));
  if(!role.exists()||role.data().role!=="admin"||String(role.data().status||"").toLowerCase()!=="active")throw new Error("DENIED");
  const current=await getDoc(ref);
  if(current.exists()){const d=current.data();$("directorNameInput").value=d.directorName||"";$("directorDesignationInput").value=d.directorDesignation||"";$("directorMessageInput").value=d.directorMessage||"";}
  else{
   $("directorNameInput").value="মাওলানা মোঃ জুনাইদ বোগদাদী";
   $("directorDesignationInput").value="পরিচালক, আল-হারামাইন মডেল মাদ্রাসা";
   $("directorMessageInput").value="বিসমিল্লাহির রাহমানির রাহিম।\n\nআল-হারামাইন মডেল মাদ্রাসার পক্ষ থেকে সম্মানিত অভিভাবক, শিক্ষার্থী ও শুভানুধ্যায়ীদের জানাই আন্তরিক শুভেচ্ছা ও অভিনন্দন।\n\nআমাদের দৃঢ় বিশ্বাস, শিক্ষা কেবল পাঠ্যবইয়ের জ্ঞান অর্জনের মধ্যে সীমাবদ্ধ নয়; শিক্ষা মানুষের চিন্তা, চরিত্র, নৈতিকতা ও দায়িত্ববোধকে আলোকিত করে। তাই শিক্ষার্থীদের মাঝে ইসলামী মূল্যবোধ, কুরআন-সুন্নাহর শিক্ষা এবং প্রয়োজনীয় সাধারণ জ্ঞানের সমন্বয়ে একটি সুন্দর, সুশৃঙ্খল ও আনন্দময় শিক্ষার পরিবেশ গড়ে তোলাই আমাদের অন্যতম লক্ষ্য।\n\nআমরা প্রত্যেক শিক্ষার্থীর মেধা, সৃজনশীলতা ও সুপ্ত প্রতিভার বিকাশে যত্নশীল। পাঠ্যশিক্ষার পাশাপাশি শিষ্টাচার, সততা, সহমর্মিতা, আত্মবিশ্বাস ও দেশপ্রেমে উদ্বুদ্ধ হয়ে তারা যেন আদর্শ মানুষ হিসেবে গড়ে উঠতে পারে—সে লক্ষ্যেই আমাদের নিরন্তর প্রচেষ্টা।\n\nএকটি শিক্ষাপ্রতিষ্ঠানের অগ্রযাত্রা শিক্ষক, শিক্ষার্থী ও অভিভাবকদের পারস্পরিক সহযোগিতার ওপর নির্ভরশীল। সম্মানিত অভিভাবকবৃন্দের আস্থা, শিক্ষক-শিক্ষিকাদের আন্তরিকতা এবং শিক্ষার্থীদের অধ্যবসায় আমাদের পথচলার সবচেয়ে বড় প্রেরণা।\n\nআমরা এমন একটি প্রজন্ম গড়ে তুলতে চাই, যারা জ্ঞান ও চরিত্রে সমৃদ্ধ হয়ে পরিবার, সমাজ ও দেশের কল্যাণে ইতিবাচক ভূমিকা রাখবে। আল-হারামাইন মডেল মাদ্রাসার এই শিক্ষাযাত্রায় আপনাদের দোয়া, ভালোবাসা ও সহযোগিতা একান্তভাবে কামনা করছি।\n\nআল্লাহ তাআলা আমাদের সকল নেক প্রচেষ্টা কবুল করুন। আমিন।";
  }
 }catch(e){
  console.error("Director settings authorization failed:",e);
  form.querySelectorAll("input,textarea,button[type='submit']").forEach(el=>el.disabled=true);
  say(e.message==="DENIED"
   ?"এই অ্যাকাউন্টে সক্রিয় Admin অনুমতি নেই। লগইন সেশন চালু আছে; Admin-এর সঙ্গে যোগাযোগ করুন।"
   :"Admin অনুমতি যাচাই করা যায়নি। ইন্টারনেট ও Firestore Rules পরীক্ষা করুন।",true);
 }
});
form.addEventListener("submit",async e=>{
 e.preventDefault();button.disabled=true;button.textContent="সংরক্ষণ হচ্ছে…";
 try{const directorName=$("directorNameInput").value.trim(),directorDesignation=$("directorDesignationInput").value.trim(),directorMessage=$("directorMessageInput").value.trim();if(!directorName||!directorDesignation||!directorMessage)throw new Error("EMPTY");await setDoc(ref,{directorName,directorDesignation,directorMessage,updatedAt:serverTimestamp()});say("পরিচালকের বাণী সংরক্ষণ হয়েছে। হোমপেজ রিফ্রেশ করলে নতুন লেখা দেখা যাবে।");}
 catch(e){console.error(e);say("সংরক্ষণ করা যায়নি। Firestore Rules প্রকাশ ও Admin অনুমতি পরীক্ষা করুন।",true);}
 finally{button.disabled=false;button.textContent="পরিবর্তন সংরক্ষণ";}
});
$("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("admin.html")});
