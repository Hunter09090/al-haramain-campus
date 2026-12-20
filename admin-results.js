/* ADMIN RESULTS — private student-owned result records */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,addDoc,getDocs,updateDoc,deleteDoc,doc,getDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const form=document.getElementById("resultForm"),list=document.getElementById("resultList"),search=document.getElementById("resultSearch"),message=document.getElementById("formMessage"),saveButton=document.getElementById("saveResult"),cancelButton=document.getElementById("cancelEdit");
let records=[],editingId=null,roster=[];
const field=id=>document.getElementById(id).value.trim();
function showMessage(text,error=false){message.textContent=text;message.className="form-message"+(error?" error":"");}
function resetForm(){editingId=null;form.reset();document.getElementById("rosterStudent").value="";document.getElementById("formTitle").textContent="নতুন ফলাফল যোগ করুন";saveButton.textContent="ফলাফল সংরক্ষণ";cancelButton.hidden=true;}
function render(){
 const keyword=search.value.trim().toLocaleLowerCase("bn");
 const filtered=records.filter(item=>[item.studentUid,item.studentName,item.roll,item.className,item.academicYear,item.examType,item.result].join(" ").toLocaleLowerCase("bn").includes(keyword));
 list.replaceChildren();document.getElementById("resultTotal").textContent=records.length.toLocaleString("bn-BD");
 if(!filtered.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent=records.length?"কোনো ফলাফল পাওয়া যায়নি।":"এখনো কোনো ফলাফল সংরক্ষণ করা হয়নি।";list.appendChild(empty);return;}
 filtered.forEach(item=>{
  const row=document.createElement("article");row.className="result-row";
  const main=document.createElement("div");main.className="result-row-main";
  const name=document.createElement("h3");name.textContent=item.studentName||"শিক্ষার্থী";
  const meta=document.createElement("p");meta.textContent=["রোল "+(item.roll||"—"),item.className,item.academicYear,item.examType,item.result].filter(Boolean).join(" • ");
  const uid=document.createElement("p");uid.textContent="UID: "+(item.studentUid||"");
  main.append(name,meta,uid);
  const actions=document.createElement("div");actions.className="result-row-actions";
  const edit=document.createElement("button");edit.type="button";edit.className="edit-btn";edit.textContent="সম্পাদনা";
  edit.addEventListener("click",()=>{editingId=item.id;document.getElementById("studentUid").value=item.studentUid||"";document.getElementById("studentName").value=item.studentName||"";document.getElementById("studentRoll").value=item.roll||"";document.getElementById("studentClass").value=item.className||"";document.getElementById("academicYear").value=item.academicYear||"";document.getElementById("examType").value=item.examType||"";document.getElementById("resultValue").value=item.result||"";document.getElementById("formTitle").textContent="ফলাফল সম্পাদনা";saveButton.textContent="পরিবর্তন সংরক্ষণ";cancelButton.hidden=false;window.scrollTo({top:0,behavior:"smooth"});});
  const remove=document.createElement("button");remove.type="button";remove.className="delete-btn";remove.textContent="মুছুন";
  remove.addEventListener("click",async()=>{if(!window.confirm("এই ফলাফলটি মুছে ফেলবেন?"))return;try{await deleteDoc(doc(db,"results",item.id));await load();}catch(error){console.error(error);window.alert("ফলাফল মুছতে সমস্যা হয়েছে।");}});
  actions.append(edit,remove);row.append(main,actions);list.appendChild(row);
 });
}
async function load(){
 list.innerHTML='<div class="loading-state">ফলাফল লোড হচ্ছে...</div>';
 try{const snapshot=await getDocs(collection(db,"results"));records=snapshot.docs.map(item=>({id:item.id,...item.data()}));render();}
 catch(error){console.error(error);list.innerHTML='<div class="empty-state">ফলাফল লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';}
}
form.addEventListener("submit",async event=>{
 event.preventDefault();
 const data={studentUid:field("studentUid"),studentName:field("studentName"),roll:field("studentRoll"),className:field("studentClass"),academicYear:field("academicYear"),examType:field("examType"),result:field("resultValue")};
 if(Object.values(data).some(value=>!value)){showMessage("সব তথ্য পূরণ করুন।",true);return;}
 const duplicate=records.some(item=>item.id!==editingId&&item.studentUid===data.studentUid&&item.roll===data.roll&&item.className===data.className&&item.academicYear===data.academicYear&&item.examType===data.examType);
 if(duplicate){showMessage("এই শিক্ষার্থীর এই পরীক্ষার ফলাফল আগে থেকেই আছে।",true);return;}
 saveButton.disabled=true;
 try{
  if(editingId)await updateDoc(doc(db,"results",editingId),{...data,updatedAt:serverTimestamp()});
  else await addDoc(collection(db,"results"),{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  showMessage(editingId?"ফলাফল আপডেট হয়েছে।":"ফলাফল সংরক্ষণ হয়েছে।");resetForm();await load();
 }catch(error){console.error(error);showMessage("ফলাফল সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।",true);}
 finally{saveButton.disabled=false;}
});
search.addEventListener("input",render);cancelButton.addEventListener("click",resetForm);
document.getElementById("logoutBtn").addEventListener("click",async()=>{if(!window.confirm("আপনি কি লগআউট করতে চান?"))return;await signOut(auth);window.location.replace("admin.html");});
async function loadRoster(){
 const select=document.getElementById("rosterStudent"),hint=document.getElementById("rosterHint");
 try{
  const snap=await getDocs(collection(db,"students"));
  roster=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>String(a.className||"").localeCompare(String(b.className||""),"bn")||String(a.roll||"").localeCompare(String(b.roll||""),"bn",{numeric:true}));
  select.replaceChildren(new Option("নিজে তথ্য লিখুন",""));
  roster.forEach((s,i)=>select.add(new Option([s.name,s.className,"রোল "+(s.roll||"—"),s.academicYear].filter(Boolean).join(" · "),String(i))));
  hint.textContent=roster.length?"নির্বাচন করলে নাম, রোল, শ্রেণি ও শিক্ষাবর্ষ পূরণ হবে। Firebase UID যাচাই করে লিখুন।":"তালিকা খালি; নিজে তথ্য লিখতে পারবেন।";
 }catch(error){hint.textContent="শিক্ষার্থী তালিকা লোড হয়নি; নিজে তথ্য লিখতে পারবেন।";}
}
document.getElementById("rosterStudent").addEventListener("change",event=>{
 if(event.target.value==="")return;
 const s=roster[Number(event.target.value)];if(!s)return;
 document.getElementById("studentName").value=s.name||"";
 document.getElementById("studentRoll").value=s.roll||"";
 document.getElementById("studentClass").value=s.className||"";
 document.getElementById("academicYear").value=s.academicYear||"";
 document.getElementById("studentUid").value=s.firebaseUid||s.studentUid||"";
});
onAuthStateChanged(auth,async user=>{
 if(!user){window.location.replace("admin.html");return;}
 try{const access=await getDoc(doc(db,"admins",user.uid));if(!access.exists()){window.location.replace("admin.html?unauthorized=1");return;}load();loadRoster();}
 catch(error){console.error(error);window.location.replace("admin.html?access=check-failed");}
});
