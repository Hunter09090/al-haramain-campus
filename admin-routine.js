/* Admin class routine CRUD */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,addDoc,getDocs,updateDoc,deleteDoc,doc,getDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),items=collection(db,"routines");
const form=document.getElementById("routineForm"),list=document.getElementById("routineList"),search=document.getElementById("routineSearch"),message=document.getElementById("formMessage"),save=document.getElementById("saveRoutine"),cancel=document.getElementById("cancelEdit");
let records=[],editingId=null;
const val=id=>document.getElementById(id).value.trim();
function notify(text,error=false){message.textContent=text;message.className="form-message"+(error?" error":"");}
function reset(){editingId=null;form.reset();document.getElementById("formTitle").textContent="নতুন ক্লাস যোগ করুন";save.textContent="রুটিন সংরক্ষণ";cancel.hidden=true;}
function render(){
 const key=search.value.trim().toLocaleLowerCase("bn");
 const filtered=records.filter(x=>[x.className,x.day,x.subject,x.teacher,x.room].join(" ").toLocaleLowerCase("bn").includes(key));
 list.replaceChildren();document.getElementById("routineCount").textContent=records.length.toLocaleString("bn-BD")+"টি ক্লাস";
 if(!filtered.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent=records.length?"কোনো রুটিন পাওয়া যায়নি।":"এখনো কোনো রুটিন যোগ করা হয়নি।";list.appendChild(empty);return;}
 filtered.forEach(item=>{
  const row=document.createElement("article");row.className="routine-row";const main=document.createElement("div");main.className="routine-main";
  const title=document.createElement("h3");title.textContent=item.className+" — "+item.subject;
  const detail=document.createElement("p");detail.textContent=[item.day,item.startTime+"–"+item.endTime,item.teacher,item.room].filter(Boolean).join(" • ");main.append(title,detail);
  const actions=document.createElement("div");actions.className="routine-actions";
  const edit=document.createElement("button");edit.type="button";edit.className="edit-btn";edit.textContent="সম্পাদনা";edit.addEventListener("click",()=>{editingId=item.id;for(const [id,key] of [["className","className"],["day","day"],["subject","subject"],["teacher","teacher"],["startTime","startTime"],["endTime","endTime"],["room","room"]])document.getElementById(id).value=item[key]||"";document.getElementById("formTitle").textContent="রুটিন সম্পাদনা";save.textContent="পরিবর্তন সংরক্ষণ";cancel.hidden=false;window.scrollTo({top:0,behavior:"smooth"});});
  const remove=document.createElement("button");remove.type="button";remove.className="delete-btn";remove.textContent="মুছুন";remove.addEventListener("click",async()=>{if(!confirm("এই ক্লাসের রুটিন মুছে ফেলবেন?"))return;try{await deleteDoc(doc(db,"routines",item.id));await load();}catch(error){console.error(error);alert("রুটিন মুছতে সমস্যা হয়েছে।");}});
  actions.append(edit,remove);row.append(main,actions);list.appendChild(row);
 });
}
async function load(){list.innerHTML='<div class="loading-state">রুটিন লোড হচ্ছে...</div>';try{const snap=await getDocs(items);records=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.day||"").localeCompare(b.day||"")||(a.startTime||"").localeCompare(b.startTime||""));render();}catch(error){console.error(error);list.innerHTML='<div class="empty-state">রুটিন লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';}}
form.addEventListener("submit",async event=>{event.preventDefault();const data={className:val("className"),day:val("day"),subject:val("subject"),teacher:val("teacher"),startTime:val("startTime"),endTime:val("endTime"),room:val("room")};if(!data.className||!data.day||!data.subject||!data.startTime||!data.endTime){notify("প্রয়োজনীয় তথ্য পূরণ করুন।",true);return;}if(data.endTime<=data.startTime){notify("শেষের সময় শুরুর সময়ের পরে হতে হবে।",true);return;}save.disabled=true;try{if(editingId)await updateDoc(doc(db,"routines",editingId),{...data,updatedAt:serverTimestamp()});else await addDoc(items,{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});notify(editingId?"রুটিন আপডেট হয়েছে।":"নতুন রুটিন সংরক্ষণ হয়েছে।");reset();await load();}catch(error){console.error(error);notify("রুটিন সংরক্ষণ করা যায়নি।",true);}finally{save.disabled=false;}});
search.addEventListener("input",render);cancel.addEventListener("click",reset);
document.getElementById("logoutBtn").addEventListener("click",async()=>{if(!confirm("লগআউট করতে চান?"))return;await signOut(auth);location.replace("admin.html");});
onAuthStateChanged(auth,async user=>{if(!user){location.replace("admin.html");return;}try{const access=await getDoc(doc(db,"admins",user.uid));if(!access.exists()){location.replace("admin.html?unauthorized=1");return;}load();}catch(error){console.error(error);location.replace("admin.html?access=check-failed");}});
