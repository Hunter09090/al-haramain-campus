/* Shared public academic calendar and co-curricular activities renderer */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getFirestore,collection,getDocs} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),db=getFirestore(app);
const mode=document.body.dataset.calendarMode||"calendar",container=document.getElementById("calendarEvents"),total=document.getElementById("calendarTotal");
const labels={academic:"একাডেমিক",exam:"পরীক্ষা",holiday:"ছুটি","co-curricular":"সহ-শিক্ষা কার্যক্রম"};
function formatDate(value){if(!value)return "তারিখ নির্ধারিত নয়";const date=new Date(value+"T00:00:00");return Number.isNaN(date.getTime())?value:date.toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"});}
function renderEvent(item){
 const card=document.createElement("article");card.className="calendar-event";
 const date=document.createElement("div");date.className="calendar-event-date";
 const dateValue=item.date?new Date(item.date+"T00:00:00"):null;
 const day=document.createElement("strong");day.textContent=dateValue&&!Number.isNaN(dateValue.getTime())?dateValue.toLocaleDateString("bn-BD",{day:"numeric"}):"—";
 const month=document.createElement("span");month.textContent=dateValue&&!Number.isNaN(dateValue.getTime())?dateValue.toLocaleDateString("bn-BD",{month:"short",year:"numeric"}):"";
 date.append(day,month);
 const body=document.createElement("div");body.className="calendar-event-body";
 const tag=document.createElement("span");tag.className="calendar-event-tag";tag.textContent=labels[item.category]||"অন্যান্য";
 const title=document.createElement("h3");title.textContent=item.title||"ইভেন্ট";
 body.append(tag,title);
 if(item.description){const description=document.createElement("p");description.textContent=item.description;body.appendChild(description);}
 card.append(date,body);return card;
}
async function load(){
 container.innerHTML='<div class="calendar-empty">তথ্য লোড হচ্ছে...</div>';
 try{
  const snapshot=await getDocs(collection(db,"academicEvents"));
  let items=snapshot.docs.map(doc=>doc.data()).filter(item=>mode!=="activities"||item.category==="co-curricular");
  items.sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  total.textContent=items.length.toLocaleString("bn-BD")+"টি";
  container.replaceChildren();
  if(!items.length){const empty=document.createElement("div");empty.className="calendar-empty";empty.textContent=mode==="activities"?"এখনো কোনো অনুমোদিত সহ-শিক্ষা কার্যক্রম প্রকাশ করা হয়নি।":"এখনো কোনো একাডেমিক ইভেন্ট প্রকাশ করা হয়নি।";container.appendChild(empty);return;}
  items.forEach(item=>container.appendChild(renderEvent(item)));
 }catch(error){console.error("Calendar load failed:",error);container.innerHTML='<div class="calendar-empty">তথ্য লোড করা যায়নি। পরে আবার চেষ্টা করুন।</div>';total.textContent="তথ্য নেই";}
}
load();
