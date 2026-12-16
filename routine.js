/* Authenticated class routine viewer */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,getDocs} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const firebaseConfig={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const login=document.getElementById("routineLogin"),content=document.getElementById("routineContent"),list=document.getElementById("publicRoutineList"),filter=document.getElementById("classFilter");
let routines=[];
const days=["শনিবার","রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার"];
function render(){
 const selected=filter.value;
 const visible=routines.filter(item=>!selected||item.className===selected);
 list.replaceChildren();
 if(!visible.length){const empty=document.createElement("div");empty.className="routine-message";empty.textContent="এই শ্রেণির জন্য এখনো কোনো রুটিন প্রকাশ করা হয়নি।";list.appendChild(empty);return;}
 days.forEach(day=>{
  const entries=visible.filter(item=>item.day===day).sort((a,b)=>(a.startTime||"").localeCompare(b.startTime||""));
  if(!entries.length)return;
  const card=document.createElement("section");card.className="routine-day-card";
  const heading=document.createElement("h2");heading.textContent=day;
  const table=document.createElement("table");table.className="routine-table";
  const thead=document.createElement("thead"),headRow=document.createElement("tr");
  ["শ্রেণি","সময়","বিষয়","শিক্ষক","কক্ষ"].forEach(label=>{const th=document.createElement("th");th.textContent=label;headRow.appendChild(th);});
  thead.appendChild(headRow);const tbody=document.createElement("tbody");
  entries.forEach(item=>{const tr=document.createElement("tr");[item.className,(item.startTime||"")+"–"+(item.endTime||""),item.subject,item.teacher||"—",item.room||"—"].forEach(value=>{const td=document.createElement("td");td.textContent=value||"—";tr.appendChild(td);});tbody.appendChild(tr);});
  table.append(thead,tbody);card.append(heading,table);list.appendChild(card);
 });
}
async function load(){
 list.innerHTML='<div class="routine-message">রুটিন লোড হচ্ছে...</div>';
 try{
  const snapshot=await getDocs(collection(db,"routines"));
  routines=snapshot.docs.map(item=>item.data());
  const classes=[...new Set(routines.map(item=>item.className).filter(Boolean))].sort();
  classes.forEach(className=>{const option=document.createElement("option");option.value=className;option.textContent=className;filter.appendChild(option);});
  render();
 }catch(error){console.error(error);list.innerHTML='<div class="routine-message">রুটিন লোড করা যায়নি। পরে আবার চেষ্টা করুন।</div>';}
}
filter.addEventListener("change",render);
onAuthStateChanged(auth,user=>{
 login.hidden=Boolean(user);content.hidden=!user;
 if(user){document.getElementById("routineUser").textContent="লগইন করা অ্যাকাউন্ট: "+(user.email||"শিক্ষার্থী/শিক্ষক");load();}
});
