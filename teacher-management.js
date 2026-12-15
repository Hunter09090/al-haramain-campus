/* Teacher management using Firebase compat SDK. */
"use strict";
const teacherAuth = firebase.auth();
const teacherDb = firebase.firestore();
const teacherCollection = teacherDb.collection("teachers");
const publicTeacherCollection = teacherDb.collection("publicTeachers");

function publicTeacherData(teacher) {
  return {
    name: teacher.name || "",
    designation: teacher.designation || "",
    department: teacher.department || "",
    image: safeTeacherImage(teacher.image),
    status: teacher.status || "Inactive"
  };
}
const teacherForm = document.getElementById("teacherForm");
const teacherList = document.getElementById("teacherList");
const teacherSearch = document.getElementById("searchTeacher");
const teacherMessage = document.getElementById("formMessage");
const saveTeacherButton = document.getElementById("saveTeacher");
const cancelEditButton = document.getElementById("cancelEdit");
let teacherRecords = [];
let editingTeacherId = null;

function safeTeacherImage(value) {
  try { const url = new URL(String(value || "")); return url.protocol === "https:" ? url.href : ""; }
  catch { return ""; }
}
function readTeacherForm() {
  return {
    name: document.getElementById("teacherName").value.trim(),
    designation: document.getElementById("teacherDesignation").value.trim(),
    department: document.getElementById("teacherDepartment").value.trim(),
    phone: document.getElementById("teacherPhone").value.trim(),
    email: document.getElementById("teacherEmail").value.trim(),
    image: safeTeacherImage(document.getElementById("teacherImage").value.trim()),
    joinDate: document.getElementById("teacherJoinDate").value,
    status: document.getElementById("teacherStatus").value
  };
}
function showTeacherMessage(text,error=false) {
  teacherMessage.textContent=text;
  teacherMessage.classList.toggle("error",error);
}
function resetTeacherForm() {
  editingTeacherId=null; teacherForm.reset();
  document.getElementById("formTitle").textContent="শিক্ষকের তথ্য";
  saveTeacherButton.textContent="শিক্ষকের তথ্য সংরক্ষণ";
  cancelEditButton.hidden=true;
}
function renderTeacherList() {
  const keyword=teacherSearch.value.trim().toLocaleLowerCase("bn");
  const filtered=teacherRecords.filter(t=>[t.name,t.designation,t.department,t.phone,t.email].join(" ").toLocaleLowerCase("bn").includes(keyword));
  teacherList.replaceChildren();
  document.getElementById("teacherCount").textContent=filtered.length.toLocaleString("bn-BD")+" জন শিক্ষক দেখানো হচ্ছে";
  if(!filtered.length){const empty=document.createElement("div");empty.className="loading-state";empty.textContent=teacherRecords.length?"কোনো শিক্ষক পাওয়া যায়নি।":"এখনো কোনো শিক্ষক যোগ করা হয়নি।";teacherList.appendChild(empty);return;}
  filtered.forEach(teacher=>{
    const row=document.createElement("article");row.className="teacher-item";
    const info=document.createElement("div");info.className="teacher-item-info";
    const photoUrl=safeTeacherImage(teacher.image);
    if(photoUrl){const img=document.createElement("img");img.className="teacher-photo";img.src=photoUrl;img.alt="";img.loading="lazy";info.appendChild(img);}
    else{const avatar=document.createElement("div");avatar.className="teacher-avatar";avatar.textContent="👩‍🏫";info.appendChild(avatar);}
    const details=document.createElement("div");const name=document.createElement("h3");name.textContent=teacher.name||"শিক্ষক";
    const meta=document.createElement("p");meta.textContent=[teacher.designation||"পদবি নেই",teacher.department||"বিভাগ নেই",teacher.status==="Active"?"প্রকাশিত":"অপ্রকাশিত"].join(" • ");
    details.append(name,meta);info.appendChild(details);
    const actions=document.createElement("div");actions.className="teacher-item-actions";
    const edit=document.createElement("button");edit.type="button";edit.className="edit-btn";edit.textContent="সম্পাদনা";
    edit.addEventListener("click",()=>{
      editingTeacherId=teacher.id;
      for(const [id,key] of [["teacherName","name"],["teacherDesignation","designation"],["teacherDepartment","department"],["teacherPhone","phone"],["teacherEmail","email"],["teacherImage","image"],["teacherJoinDate","joinDate"],["teacherStatus","status"]]) document.getElementById(id).value=teacher[key]||"";
      document.getElementById("formTitle").textContent="শিক্ষকের তথ্য সম্পাদনা";
      saveTeacherButton.textContent="পরিবর্তন সংরক্ষণ";cancelEditButton.hidden=false;
      window.scrollTo({top:0,behavior:"smooth"});
    });
    const remove=document.createElement("button");remove.type="button";remove.className="delete-btn";remove.textContent="মুছুন";
    remove.addEventListener("click",async()=>{
      if(!window.confirm("এই শিক্ষকের তথ্য মুছে ফেলবেন?"))return;
      try{await teacherCollection.doc(teacher.id).delete();await loadTeacherRecords();}
      catch(error){console.error(error);window.alert("তথ্য মুছে ফেলা যায়নি। Firestore Rules পরীক্ষা করুন।");}
    });
    actions.append(edit,remove);row.append(info,actions);teacherList.appendChild(row);
  });
}
async function loadTeacherRecords() {
  teacherList.innerHTML='<div class="loading-state">শিক্ষকের তথ্য লোড হচ্ছে...</div>';
  try{const snapshot=await teacherCollection.orderBy("createdAt","desc").get();teacherRecords=snapshot.docs.map(item=>({id:item.id,...item.data()}));\n    // Backfill limited public profiles for existing teacher records.\n    for (const teacher of teacherRecords) {\n      const publicRef = publicTeacherCollection.doc(teacher.id);\n      const publicDoc = await publicRef.get();\n      if (!publicDoc.exists) {\n        await publicRef.set({\n          ...publicTeacherData(teacher),\n          createdAt: teacher.createdAt || firebase.firestore.FieldValue.serverTimestamp(),\n          updatedAt: firebase.firestore.FieldValue.serverTimestamp()\n        });\n      }\n    }\n    renderTeacherList();}
  catch(error){console.error(error);teacherList.innerHTML='<div class="loading-state">শিক্ষকের তথ্য লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';}
}
teacherForm.addEventListener("submit",async event=>{
  event.preventDefault();const data=readTeacherForm();
  if(!data.name||!data.designation||!data.department){showTeacherMessage("নাম, পদবি ও বিভাগ পূরণ করুন।",true);return;}
  if(document.getElementById("teacherImage").value.trim()&&!data.image){showTeacherMessage("ছবির URL অবশ্যই HTTPS হতে হবে।",true);return;}
  saveTeacherButton.disabled=true;
  try{
    if(editingTeacherId) await teacherCollection.doc(editingTeacherId).update({...data,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
    else await teacherCollection.add({...data,createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
    showTeacherMessage(editingTeacherId?"শিক্ষকের তথ্য আপডেট হয়েছে।":"নতুন শিক্ষকের তথ্য সংরক্ষণ হয়েছে।");
    resetTeacherForm();await loadTeacherRecords();
  }catch(error){console.error(error);showTeacherMessage("তথ্য সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।",true);}
  finally{saveTeacherButton.disabled=false;}
});
teacherSearch.addEventListener("input",renderTeacherList);
cancelEditButton.addEventListener("click",resetTeacherForm);
document.getElementById("logoutBtn").addEventListener("click",async()=>{
  if(!window.confirm("আপনি কি লগআউট করতে চান?"))return;
  await teacherAuth.signOut();window.location.replace("admin.html");
});
teacherAuth.onAuthStateChanged(async user=>{
  if(!user){window.location.replace("admin.html");return;}
  try{const adminDoc=await teacherDb.collection("admins").doc(user.uid).get();if(!adminDoc.exists){window.location.replace("admin.html?unauthorized=1");return;}loadTeacherRecords();}
  catch(error){console.error("Admin permission check failed:",error);window.location.replace("admin.html?access=check-failed");}
});