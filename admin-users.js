import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, query, orderBy, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXl9XIBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};
const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
const form = document.getElementById("teacherAccountForm");
const createButton = document.getElementById("createButton");
const formMessage = document.getElementById("formMessage");
const listMessage = document.getElementById("listMessage");
const list = document.getElementById("teacherList");
const count = document.getElementById("teacherCount");

function message(target, value, isError = false) {
  target.textContent = value;
  target.className = "message" + (isError ? " error" : " success");
}

function makeTeacherRow(teacher) {
  const row = document.createElement("article");
  row.className = "teacher";
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = "👩‍🏫";
  const details = document.createElement("div");
  details.className = "details";
  const name = document.createElement("strong");
  name.textContent = teacher.name || "শিক্ষক";
  const meta = document.createElement("small");
  meta.textContent = [teacher.email, teacher.designation, teacher.department].filter(Boolean).join(" · ");
  const status = document.createElement("span");
  const active = String(teacher.status || "").toLowerCase() === "active";
  status.className = "status " + (active ? "active" : "inactive");
  status.textContent = active ? "সক্রিয়" : "নিষ্ক্রিয়";
  details.append(name, meta, status);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "secondary";
  toggle.textContent = active ? "অ্যাকাউন্ট বন্ধ" : "আবার চালু";
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      const next = active ? "inactive" : "active";
      await updateDoc(doc(db, "teacherAccounts", teacher.uid), { status: next, updatedAt: serverTimestamp() });
      await setDoc(doc(db, "publicTeachers", teacher.uid), { name: teacher.name || "শিক্ষক", designation: teacher.designation || "শিক্ষক", department: teacher.department || "সাধারণ", status: next, updatedAt: serverTimestamp() }, { merge: true });
      message(listMessage, "অ্যাকাউন্টের অবস্থা হালনাগাদ হয়েছে।");
      await loadTeachers();
    await loadAdmins();
    await loadStudents();
    } catch (error) {
      console.error("Teacher status update failed:", error);
      message(listMessage, "অ্যাকাউন্টের অবস্থা পরিবর্তন করা যায়নি। Firestore Rules প্রকাশ এবং Admin অনুমতি পরীক্ষা করুন।", true);
      toggle.disabled = false;
    }
  });
  row.append(avatar, details, toggle);
  return row;
}

async function loadTeachers() {
  list.replaceChildren();
  const loading = document.createElement("div");
  loading.className = "empty";
  loading.textContent = "শিক্ষকের তথ্য লোড হচ্ছে…";
  list.appendChild(loading);
  try {
    const snapshot = await getDocs(query(collection(db, "teacherAccounts"), orderBy("name")));
    list.replaceChildren();
    count.textContent = snapshot.size.toLocaleString("bn-BD") + " জন";
    if (snapshot.empty) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "এখনো কোনো শিক্ষক অ্যাকাউন্ট তৈরি করা হয়নি।";
      list.appendChild(empty);
      return;
    }
    snapshot.forEach((item) => list.appendChild(makeTeacherRow({ uid: item.id, ...item.data() })));
  } catch (error) {
    console.error("Teacher accounts load failed:", error);
    list.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "তালিকা লোড করা যায়নি। Firestore Rules প্রকাশ এবং Admin অনুমতি যাচাই করুন।";
    list.appendChild(empty);
    count.textContent = "—";
  }
}

document.getElementById("adminAccountForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const uid = document.getElementById("adminUidInput").value.trim();
  const name = document.getElementById("adminNameInput").value.trim();
  const email = document.getElementById("adminEmailInput").value.trim().toLowerCase();
  const target = document.getElementById("adminFormMessage");
  const button = document.getElementById("createAdminButton");
  button.disabled = true;
  try {
    if (!uid || uid.length > 128) throw new Error("INVALID_UID");
    const ref = doc(db, "admins", uid);
    const existing = await getDoc(ref);
    if (existing.exists()) throw new Error("ROLE_EXISTS");
    await setDoc(ref, { uid, name, email, role: "admin", status: "active", createdAt: serverTimestamp() });
    message(target, "Admin অনুমতি সফলভাবে সংরক্ষণ হয়েছে। ব্যবহারকারীকে এখন ইমেইল যাচাই করে Admin Login করতে বলুন।");
    event.target.reset();
    await loadAdmins();
  } catch (error) {
    console.error("Admin role provisioning failed:", error);
    const text = error.message === "ROLE_EXISTS" ? "এই UID-তে আগে থেকেই Admin অনুমতি আছে।"
      : error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : "Admin অনুমতি সংরক্ষণ করা যায়নি। Firestore Rules প্রকাশ ও Admin access পরীক্ষা করুন।";
    message(target, text, true);
  } finally { button.disabled = false; }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const uid = document.getElementById("teacherUid").value.trim();
  const payload = {
    uid,
    name: document.getElementById("teacherName").value.trim(),
    email: document.getElementById("teacherEmail").value.trim().toLowerCase(),
    designation: document.getElementById("teacherDesignation").value.trim(),
    department: document.getElementById("teacherDepartment").value.trim(),
    allowedClasses: document.getElementById("teacherClasses").value.split(",").map(v => v.trim()).filter(Boolean),
    subjects: document.getElementById("teacherSubjects").value.split(",").map(v => v.trim()).filter(Boolean),
    status: "active"
  };
  createButton.disabled = true;
  createButton.textContent = "অনুমতি সংরক্ষণ হচ্ছে…";
  try {
    if (!uid || uid.length > 128) throw new Error("INVALID_UID");
    const ref = doc(db, "teacherAccounts", uid);
    const existing = await getDoc(ref);
    const record = { ...payload, updatedAt: serverTimestamp() };
    if (!existing.exists()) record.createdAt = serverTimestamp();
    await setDoc(ref, record, { merge: true });
    await setDoc(doc(db, "publicTeachers", uid), {
      name: payload.name, designation: payload.designation,
      department: payload.department, status: "active",
      createdAt: serverTimestamp(), source: "admin-workspace"
    });
    message(formMessage, "শিক্ষক পোর্টাল অনুমতি সংরক্ষণ হয়েছে। নতুন অনুমতি বা শ্রেণি/বিষয় পরিবর্তন কার্যকর হয়েছে।");
    form.reset();
    await loadTeachers();
  } catch (error) {
    console.error("Teacher role provisioning failed:", error);
    const text = error.message === "ROLE_EXISTS" ? "এই UID-তে অনুমতি আপডেট করা যায়নি। তথ্য ও Firestore Rules পরীক্ষা করুন।"
      : error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : "শিক্ষক অনুমতি সংরক্ষণ করা যায়নি। Firestore Rules প্রকাশ এবং UID পরীক্ষা করুন।";
    message(formMessage, text, true);
  } finally {
    createButton.disabled = false;
    createButton.textContent = "শিক্ষক অনুমতি সংরক্ষণ করুন";
  }
});

function makeSimpleRoleRow(item, roleType) {
  const row=document.createElement("article");row.className="teacher";
  const avatar=document.createElement("span");avatar.className="avatar";avatar.textContent=roleType==="admin"?"🛡️":"🎓";
  const details=document.createElement("div");details.className="details";
  const name=document.createElement("strong");name.textContent=item.name||item.email||item.uid;
  const meta=document.createElement("small");meta.textContent=roleType==="student"?["রোল: "+(item.roll||"—"),item.className,item.email].filter(Boolean).join(" · "):(item.email||item.uid);
  const status=document.createElement("span");const active=String(item.status||"").toLowerCase()==="active";status.className="status "+(active?"active":"inactive");status.textContent=active?"সক্রিয়":"নিষ্ক্রিয়";
  details.append(name,meta,status);row.append(avatar,details);
  if(!(roleType==="admin"&&item.uid===auth.currentUser?.uid)){
   const toggle=document.createElement("button");toggle.type="button";toggle.className="secondary";toggle.textContent=active?"নিষ্ক্রিয় করুন":"সক্রিয় করুন";
   toggle.addEventListener("click",async()=>{toggle.disabled=true;try{await updateDoc(doc(db,roleType==="admin"?"admins":"students",item.uid),{status:active?"inactive":"active"});message(document.getElementById("roleListMessage"),"অনুমতি হালনাগাদ হয়েছে।");await (roleType==="admin"?loadAdmins():loadStudents());}catch(error){console.error(error);message(document.getElementById("roleListMessage"),"অনুমতি পরিবর্তন করা যায়নি।",true);toggle.disabled=false;}});
   row.append(toggle);
  }
  return row;
}
async function loadAdmins(){
 const list=document.getElementById("adminList");list.replaceChildren();
 try{const snap=await getDocs(collection(db,"admins"));document.getElementById("adminCount").textContent=snap.size.toLocaleString("bn-BD")+" জন";
  if(snap.empty){list.textContent="কোনো Admin role পাওয়া যায়নি।";return;}
  snap.forEach(d=>list.append(makeSimpleRoleRow({uid:d.id,...d.data()},"admin")));
 }catch(error){console.error(error);list.textContent="Admin তালিকা লোড করা যায়নি।";document.getElementById("adminCount").textContent="—";}
}
async function loadStudents(){
 const list=document.getElementById("studentList");list.replaceChildren();
 try{const snap=await getDocs(collection(db,"students"));document.getElementById("studentCount").textContent=snap.size.toLocaleString("bn-BD")+" জন";
  if(snap.empty){list.textContent="কোনো শিক্ষার্থী অ্যাকাউন্ট পাওয়া যায়নি।";return;}
  snap.forEach(d=>list.append(makeSimpleRoleRow({uid:d.id,...d.data()},"student")));
 }catch(error){console.error(error);list.textContent="শিক্ষার্থী তালিকা লোড করা যায়নি।";document.getElementById("studentCount").textContent="—";}
}

document.getElementById("studentAccessForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const uid = document.getElementById("studentUidInput").value.trim();
  const payload = {
    uid,
    name: document.getElementById("studentNameInput").value.trim(),
    roll: document.getElementById("studentRollInput").value.trim(),
    className: document.getElementById("studentClassInput").value.trim(),
    academicYear: document.getElementById("studentYearInput").value.trim(),
    status: "active",
    createdAt: serverTimestamp()
  };
  const button = document.getElementById("saveStudentAccess");
  const target = document.getElementById("studentAccessMessage");
  button.disabled = true;
  try {
    if (!uid || uid.length > 128) throw new Error("INVALID_UID");
    const ref = doc(db, "students", uid);
    const existing = await getDoc(ref);
    const record = { ...payload, updatedAt: serverTimestamp() };
    if (!existing.exists()) record.createdAt = serverTimestamp();
    await setDoc(ref, record, { merge: true });
    message(target, "শিক্ষার্থী পোর্টাল তথ্য সংরক্ষণ হয়েছে। নতুন অনুমতি বা শ্রেণি/রোল পরিবর্তন কার্যকর হয়েছে।");
    event.target.reset();
    await loadStudents();
  } catch (error) {
    console.error("Student role provisioning failed:", error);
    const text = error.message === "ROLE_EXISTS" ? "এই UID-তে শিক্ষার্থী তথ্য আপডেট করা যায়নি। তথ্য ও Firestore Rules পরীক্ষা করুন।"
      : error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : "শিক্ষার্থী অনুমতি সংরক্ষণ করা যায়নি। Firestore Rules প্রকাশ ও UID পরীক্ষা করুন।";
    message(target, text, true);
  } finally { button.disabled = false; }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  location.replace("admin.html");
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("admin.html");
    return;
  }
  try {
    const role = await getDoc(doc(db, "admins", user.uid));
    if (!user.emailVerified || !role.exists() || role.data().role !== "admin" || role.data().status !== "active") {
      await signOut(auth);
      location.replace("admin.html?unauthorized=1");
      return;
    }
    await loadTeachers();
    await loadAdmins();
    await loadStudents();
  } catch (error) {
    console.error("Admin role check failed:", error);
    await signOut(auth);
    location.replace("admin.html?access=check-failed");
  }
});
