import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,serverTimestamp,query,where} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const cfg={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(cfg),auth=getAuth(app),db=getFirestore(app),$=id=>document.getElementById(id);
let roster=[],records=new Map(),ready=false,version=0;
const node=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;return e;};
const status=txt=>$("status").textContent=txt;
const norm=x=>String(x??"").trim().toLocaleLowerCase("bn");
const digits=x=>norm(x).replace(/[০-৯]/g,c=>String("০১২৩৪৫৬৭৮৯".indexOf(c)));
function maxDays(y,q){let m=(q-1)*3;return new Date(y,m+3,0).getDate()+new Date(y,m+2,0).getDate()+new Date(y,m+1,0).getDate();}
function params(){return {kind:$("kind").value,year:Number($("year").value),quarter:Number($("quarter").value)};}
function key(p,id){return [p.kind,p.year,p.quarter,encodeURIComponent(id)].join("_");}
function render(){
 if(!ready)return;
 const p=params(), host=$("rows");host.replaceChildren();
 if(!$("year").checkValidity()||!p.year){status("সঠিক শিক্ষাবর্ষ লিখুন।");return;}
 const cls=$("classFilter").value,term=digits($("search").value);
 const items=roster.filter(x=>x.kind===p.kind&&(x.kind!=="student"||!/^\d{4}$/.test(x.academicYear)||x.academicYear===String(p.year))&&(!cls||p.kind==="teacher"||x.className===cls)&&digits([x.name,x.roll,x.className,x.designation].join(" ")).includes(term));
 status(items.length+" জন পাওয়া গেছে। সর্বোচ্চ "+maxDays(p.year,p.quarter)+" দিন।");
 for(const x of items){
  const id=key(p,x.id),old=records.get(id),row=node("article","");row.className="record";
  const info=node("div","");info.append(node("strong",x.name),node("small",[x.className,x.academicYear?"শিক্ষাবর্ষ: "+x.academicYear:"",x.roll?"রোল: "+x.roll:"",x.designation,x.id.startsWith("register:")?"মূল শিক্ষক তালিকা":x.id.startsWith("firebase:")?"অ্যাডমিন শিক্ষক তালিকা":""].filter(Boolean).join(" • ")));
  const form=node("form","");form.className="ops-form";
  const label=node("label","মোট উপস্থিত দিন");const input=document.createElement("input");input.type="number";input.min="0";input.max=String(maxDays(p.year,p.quarter));input.step="1";input.required=true;input.value=old?String(old.days):"";label.append(input);
  const btn=node("button","সংরক্ষণ");btn.type="submit";const msg=node("small",old?"সংরক্ষিত":"এখনো দেওয়া হয়নি");msg.setAttribute("role","status");form.append(label,btn,msg);
  form.addEventListener("submit",async e=>{e.preventDefault();if(!form.reportValidity())return;const days=Number(input.value);if(!Number.isInteger(days)||days<0||days>maxDays(p.year,p.quarter))return;btn.disabled=true;msg.textContent="সংরক্ষণ হচ্ছে…";
   try{await setDoc(doc(db,"quarterlyAttendance",id),{kind:p.kind,personId:x.id,name:x.name,className:x.className||"",roll:x.roll||"",designation:x.designation||"",year:p.year,quarter:p.quarter,days,updatedAt:serverTimestamp(),updatedBy:auth.currentUser.uid});records.set(id,{days});msg.textContent="সংরক্ষিত";}catch(err){console.error(err);msg.textContent="সংরক্ষণ হয়নি। Firebase অনুমতি ও সংযোগ পরীক্ষা করুন।";}finally{btn.disabled=false;}
  });row.append(info,form);host.append(row);
 }
}
async function refresh(){const v=++version;ready=false;$("rows").replaceChildren();const p=params();if(!$("year").checkValidity()||!p.year){status("সঠিক শিক্ষাবর্ষ লিখুন।");return;}status("লোড হচ্ছে…");
 try{const snap=await getDocs(query(collection(db,"quarterlyAttendance"),where("kind","==",p.kind),where("year","==",p.year),where("quarter","==",p.quarter)));if(v!==version)return;records=new Map(snap.docs.map(d=>[d.id,d.data()]));ready=true;render();}catch(err){if(v!==version)return;console.error(err);status("হাজিরা লোড হয়নি। Firebase Rules ও সংযোগ পরীক্ষা করুন।");}
}
async function loadRoster(){
 const [students,teachers,reg]=await Promise.all([getDocs(collection(db,"students")),getDocs(collection(db,"publicTeachers")),fetch("teachers-data.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("register");return r.json();})]);
 const allStudents=students.docs.map(d=>{const x=d.data();return {kind:"student",id:d.id,uid:x.uid||"",name:x.name||"",className:x.className||"",roll:String(x.roll??""),academicYear:digits(x.academicYear)};}).filter(x=>x.name);
 const normDigits=v=>norm(v).replace(/[০-৯]/g,c=>String("০১২৩৪৫৬৭৮৯".indexOf(c)));
 const identity=x=>[x.name,x.className,x.roll,x.academicYear].map(normDigits).join("|");
 const linked=new Set(allStudents.filter(x=>x.uid).map(identity));
 const s=allStudents.filter(x=>x.uid||!linked.has(identity(x))).map(x=>({...x,id:x.uid||x.id}));
 const live=teachers.docs.map(d=>{const x=d.data();return {kind:"teacher",id:"firebase:"+d.id,name:x.name||"",designation:x.designation||""};}).filter(x=>x.name);
 // Register IDs and Firestore IDs are separate namespaces; do not silently merge names.
 const liveById=new Map(teachers.docs.map(d=>[d.id,d.data()]));
 const registerIds=new Set(reg.map(x=>String(x.id)));
 const base=reg.map(x=>{const t={...x,...(liveById.get(String(x.id))||{})};return {kind:"teacher",id:"register:"+x.id,name:t.name||"",designation:t.designation||"",status:t.status};}).filter(x=>x.name&&x.status!=="Inactive");
 const extra=live.filter(x=>!registerIds.has(x.id.slice("firebase:".length)));
 roster=s.concat(base,extra);
 const classes=[...new Set(s.map(x=>x.className).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"bn",{numeric:true}));
 for(const c of classes){const o=node("option",c);o.value=c;$("classFilter").append(o);}
}
$("filters").addEventListener("submit",e=>e.preventDefault());
$("kind").addEventListener("change",()=>{$("classLabel").hidden=$("kind").value==="teacher";$("search").value="";$("classFilter").value="";refresh();});
$("quarter").addEventListener("change",refresh);$("year").addEventListener("change",refresh);
$("classFilter").addEventListener("change",render);$("search").addEventListener("input",render);
$("logoutBtn").addEventListener("click",async()=>{await signOut(auth);location.replace("admin.html");});
onAuthStateChanged(auth,async u=>{if(!u){location.replace("admin.html");return;}try{const a=await getDoc(doc(db,"admins",u.uid));if(!a.exists()||a.data().role!=="admin"||a.data().status!=="active"){location.replace("admin.html?unauthorized=1");return;}
 $("year").value=String(new Date().getFullYear());$("quarter").value=String(Math.floor(new Date().getMonth()/3)+1);await loadRoster();await refresh();
 }catch(err){console.error(err);status("তালিকা লোড হয়নি। অ্যাডমিন অনুমতি ও সংযোগ পরীক্ষা করুন।");}});

$("exportCsv").addEventListener("click",()=>{
 if(!ready)return;
 const p=params(),cls=$("classFilter").value,term=digits($("search").value);
 const items=roster.filter(x=>x.kind===p.kind&&(x.kind!=="student"||!/^\d{4}$/.test(x.academicYear)||x.academicYear===String(p.year))&&(!cls||p.kind==="teacher"||x.className===cls)&&digits([x.name,x.roll,x.className,x.designation].join(" ")).includes(term));
 const cell=v=>{let t=String(v??"");if(/^[\s]*[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
 const rows=[["নাম","ধরন","শ্রেণি","রোল","পদবি","বছর","ত্রৈমাসিক","মোট উপস্থিত দিন"],...items.map(x=>[x.name,p.kind==="student"?"শিক্ষার্থী":"শিক্ষক",x.className,x.roll,x.designation,p.year,p.quarter,records.get(key(p,x.id))?.days??""])];
 const blob=new Blob(["\uFEFF"+rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="quarterly-"+p.kind+"-"+p.year+"-Q"+p.quarter+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
