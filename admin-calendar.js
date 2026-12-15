/* Admin calendar and activity CRUD */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,addDoc,getDocs,updateDoc,deleteDoc,doc,getDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),events=collection(db,"academicEvents");
const form=document.getElementById("eventForm"),list=document.getElementById("eventList"),search=document.getElementById("eventSearch"),message=document.getElementById("formMessage"),save=document.getElementById("saveEvent"),cancel=document.getElementById("cancelEdit");
let records=[],editingId=null;
const val=id=>document.getElementById(id).value.trim();
const labels={academic:"একাডেমিক",exam:"পরীক্ষা",holiday:"ছুটি","co-curricular":"সহ-শিক্ষা কার্যক্রম"};
function notify(text,error=false){message.textContent=text;message.className="form-message"+(error?" error":"");}
function reset(){editingId=null;form.reset();document.getElementById("formTitle").textContent="নতুন ইভেন্ট যোগ করুন";save.textContent="ইভেন্ট সংরক্ষণ";cancel.hidden=true;}
function render(){
 const key=search.value.trim().toLocaleLowerCase("bn");
 const filtered=records.filter(x=>[x.title,x.description,labels[x.category]].join(" ").toLocaleLowerCase("bn").includes(key));
 list.replaceChildren();document.getElementById("eventCount").textContent=records.length.toLocaleString("bn-BD")+"টি ইভেন্ট";
 if(!filtered.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent=records.length?"কোনো ইভেন্ট পাওয়া যায়নি।":"এখনো কোনো ইভেন্ট যোগ করা হয়নি।";list.appendChild(empty);return;}
 filtered.forEach(item=>{
  const row=document.createElement("article");row.className="event-row";const date=document.createElement("div");date.className="event-date";date.textContent=item.date||"—";
  const main=document.createElement("div");main.className="event-main";const title=document.createElement("h3");title.textContent=item.title||"ইভেন্ট";const meta=document.createElement("p");meta.textContent=labels[item.category]||"অন্যান্য";main.append(title,meta);
  const actions=document.createElement("div");actions.className="event-actions";const edit=document.createElement("button");edit.type="button";edit.className="edit-btn";edit.textContent="সম্পাদনা";edit.addEventListener("click",()=>{editingId=item.id;document.getElementById("eventTitle").value=item.title||"";document.getElementById("eventDate").value=item.date||"";document.getElementById("eventCategory").value=item.category||"academic";document.getElementById("eventDescription").value=item.description||"";document.getElementById("formTitle").textContent="ইভেন্ট সম্পাদনা";save.textContent="পরিবর্তন সংরক্ষণ";cancel.hidden=false;window.scrollTo({top:0,behavior:"smooth"});});
  const remove=document.createElement("button");remove.type="button";remove.className="delete-btn";remove.textContent="মুছুন";remove.addEventListener("click",async()=>{if(!confirm("এই ইভেন্টটি মুছে ফেলবেন?"))return;try{await deleteDoc(doc(db,"academicEvents",item.id));await load();}catch(error){console.error(error);alert("ইভেন্ট মুছতে সমস্যা হয়েছে।");}});
  actions.append(edit,remove);row.append(date,main,actions);list.appendChild(row);
 });
}
async function load(){list.innerHTML='<div class="loading-state">ইভেন্ট লোড হচ্ছে...</div>';try{const snap=await getDocs(events);records=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.date||"").localeCompare(b.date||""));render();}catch(error){console.error(error);list.innerHTML='<div class="empty-state">ইভেন্ট লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';}}
form.addEventListener("submit",async event=>{event.preventDefault();const data={title:val("eventTitle"),date:val("eventDate"),category:val("eventCategory"),description:val("eventDescription")};if(!data.title||!data.date){notify("শিরোনাম ও তারিখ পূরণ করুন।",true);return;}save.disabled=true;try{if(editingId)await updateDoc(doc(db,"academicEvents",editingId),{...data,updatedAt:serverTimestamp()});else await addDoc(events,{...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});notify(editingId?"ইভেন্ট আপডেট হয়েছে।":"ইভেন্ট সংরক্ষণ হয়েছে।");reset();await load();}catch(error){console.error(error);notify("ইভেন্ট সংরক্ষণ করা যায়নি।",true);}finally{save.disabled=false;}});
search.addEventListener("input",render);cancel.addEventListener("click",reset);
document.getElementById("logoutBtn").addEventListener("click",async()=>{if(!confirm("লগআউট করতে চান?"))return;await signOut(auth);location.replace("admin.html");});
onAuthStateChanged(auth,async user=>{if(!user){location.replace("admin.html");return;}try{const access=await getDoc(doc(db,"admins",user.uid));if(!access.exists()){location.replace("admin.html?unauthorized=1");return;}load();}catch(error){console.error(error);location.replace("admin.html?access=check-failed");}});
