import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import{getFirestore,doc,getDoc}from"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
const config={apiKey:"AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",authDomain:"al-haramain-digital-campus.firebaseapp.com",projectId:"al-haramain-digital-campus",storageBucket:"al-haramain-digital-campus.firebasestorage.app",messagingSenderId:"306805947710",appId:"1:306805947710:web:d0ed996b453928767a406f"};
const app=initializeApp(config),db=getFirestore(app);
async function applyDirectorSettings(){
 try{
  const snap=await getDoc(doc(db,"siteSettings","current"));if(!snap.exists())return;
  const data=snap.data(),name=document.getElementById("directorName"),designation=document.getElementById("directorDesignation"),message=document.getElementById("directorMessage");
  if(name&&typeof data.directorName==="string")name.textContent=data.directorName;
  if(designation&&typeof data.directorDesignation==="string")designation.textContent=data.directorDesignation;
  if(message&&typeof data.directorMessage==="string"){
   message.replaceChildren();
   data.directorMessage.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean).forEach(paragraph=>{const p=document.createElement("p");p.textContent=paragraph;message.appendChild(p);});
  }
 }catch(error){console.warn("Director settings unavailable; using the published fallback text.",error);}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyDirectorSettings,{once:true});else applyDirectorSettings();
