/* Authenticated student result lookup */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, getDocs, query, where, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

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
const form=document.getElementById("resultForm");
const loginNotice=document.getElementById("loginNotice");
const output=document.getElementById("resultOutput");
let currentUser=null,ownResults=[],adminMode=false;

function showMessage(message,isError=false){
  const box=document.createElement("div");
  box.className="result-message"+(isError?" error":"");
  box.textContent=message;
  output.replaceChildren(box);
}
function addResultItem(parent,label,value){
  const item=document.createElement("div");
  item.className="result-card-item";
  const caption=document.createElement("span");
  caption.textContent=label;
  const content=document.createElement("strong");
  content.textContent=value||"—";
  item.append(caption,content);
  parent.appendChild(item);
}
function renderResult(data){
  const card=document.createElement("section");
  card.className="result-card";
  const title=document.createElement("h3");
  title.textContent=data.studentName||"শিক্ষার্থীর ফলাফল";
  const grid=document.createElement("div");
  grid.className="result-card-grid";
  addResultItem(grid,"রোল",data.roll);
  addResultItem(grid,"শ্রেণি",data.className);
  addResultItem(grid,"শিক্ষাবর্ষ",data.academicYear);
  addResultItem(grid,"পরীক্ষা",data.examType);
  addResultItem(grid,"বিষয়",data.subject);
  addResultItem(grid,"ফলাফল",data.resultValue||data.result||data.grade||data.gpa);
  card.append(title,grid);
  output.replaceChildren(card);
}

form.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!currentUser){showMessage("ফলাফল দেখতে আবার লগইন করুন।",true);return;}
  const filters={
    roll:document.getElementById("resultRoll").value.trim(),
    className:document.getElementById("resultClass").value.trim(),
    academicYear:document.getElementById("resultYear").value.trim(),
    examType:document.getElementById("resultExam").value.trim()
  };
  if(Object.values(filters).some(value=>!value)){showMessage("সব তথ্য পূরণ করুন।",true);return;}
  showMessage("ফলাফল খোঁজা হচ্ছে...");
  try{
    // Non-admin queries are scoped to the signed-in student; Admin can search all records.
    const match=ownResults.find(item=>
      String(item.roll||"")===filters.roll&&
      String(item.className||"")===filters.className&&
      String(item.academicYear||"")===filters.academicYear&&
      String(item.examType||"")===filters.examType
    );
    if(!match){showMessage("আপনার দেওয়া তথ্য অনুযায়ী কোনো ফলাফল পাওয়া যায়নি।",true);return;}
    renderResult(match);
  }catch(error){
    console.error("Student result lookup failed:",error);
    showMessage("ফলাফল লোড করা যায়নি। Firestore Rules বা সংযোগ পরীক্ষা করুন।",true);
  }
});

onAuthStateChanged(auth,async user=>{
  currentUser=user;
  loginNotice.hidden=Boolean(user);
  form.hidden=!user;
  if(!user)return;
  document.getElementById("resultUser").textContent=user.email||"সাইন ইন করা শিক্ষার্থী";
  try{
    const adminSnap=await getDoc(doc(db,"admins",user.uid));
    adminMode=adminSnap.exists()&&adminSnap.data().role==="admin"&&String(adminSnap.data().status||"").toLowerCase()==="active";
    const resultsSnapshot=adminMode
      ? await getDocs(collection(db,"results"))
      : await getDocs(query(collection(db,"results"),where("studentUid","==",currentUser.uid)));
    document.getElementById("resultUser").textContent=adminMode?"Admin · সব শিক্ষার্থীর ফলাফল":(user.email||"সাইন ইন করা শিক্ষার্থী");
    ownResults=resultsSnapshot.docs.map(item=>item.data());
    const examSelect=document.getElementById("resultExam");
    const availableExams=[...new Set(ownResults.map(item=>String(item.examType||"").trim()).filter(Boolean))];
    if(availableExams.length){
      examSelect.replaceChildren();
      const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="পরীক্ষা নির্বাচন";examSelect.append(placeholder);
      availableExams.forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;examSelect.append(option);});
    }
    const profile=adminMode?null:await getDoc(doc(db,"students",user.uid));
    if(profile&&profile.exists()&&profile.data().status==="active"){
      const data=profile.data(),classSelect=document.getElementById("resultClass");
      const classValue=String(data.className||"").trim();
      if(classValue&&!Array.from(classSelect.options).some(option=>option.value===classValue)){
        const option=document.createElement("option");option.value=classValue;option.textContent=classValue;classSelect.append(option);
      }
      if(classValue)classSelect.value=classValue;
      document.getElementById("resultYear").value=data.academicYear||"";
      document.getElementById("resultRoll").value=data.roll||"";
    }
  }catch(error){console.warn("Student profile could not prefill result filters:",error);}
});
