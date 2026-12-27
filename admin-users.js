import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut, createUserWithEmailAndPassword, sendPasswordResetEmail, deleteUser, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, query, orderBy, setDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const config = {
  apiKey: "AIzaSyDYKfabHaqiUrX7__NT-M1IwOREXlX9IBA",
  authDomain: "al-haramain-digital-campus.firebaseapp.com",
  projectId: "al-haramain-digital-campus",
  storageBucket: "al-haramain-digital-campus.firebasestorage.app",
  messagingSenderId: "306805947710",
  appId: "1:306805947710:web:d0ed996b453928767a406f"
};
const app = initializeApp(config);
const auth = getAuth(app);
const provisioningApp = initializeApp(config, "alharamain-role-provisioning");
const provisioningAuth = getAuth(provisioningApp);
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

function makeEditButton(label, onEdit) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary";
  button.textContent = label;
  button.addEventListener("click", onEdit);
  return button;
}

function makeRemoveButton(label, onRemove, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary";
  button.textContent = label;
  button.disabled = disabled;
  button.addEventListener("click", async () => {
    if (button.disabled || !confirm("এই অনুমতি/রেকর্ড মুছে ফেলবেন? সংযুক্ত ব্যক্তিগত ও একাডেমিক ডেটা আলাদাভাবে সংরক্ষিত থাকবে।")) return;
    button.disabled = true;
    try { await onRemove(); }
    catch (error) { console.error("Role removal failed:", error); message(listMessage, "রেকর্ড মুছে ফেলা যায়নি। Admin অনুমতি ও Firestore Rules পরীক্ষা করুন।", true); button.disabled = false; }
  });
  return button;
}

function temporaryPassword() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("") + "aA1!";
}

async function createAuthAccount(email, name) {
  const credential = await createUserWithEmailAndPassword(provisioningAuth, email, temporaryPassword());
  try {
    if (name) await updateProfile(credential.user, { displayName: name });
    return credential.user;
  } catch (error) {
    try { await deleteUser(credential.user); } catch {}
    try { await signOut(provisioningAuth); } catch {}
    throw error;
  }
}

async function sendSetupEmail(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return true;
  } catch (error) {
    console.error("Password setup email failed:", error);
    return false;
  }
}

async function cleanupProvisionedUser(user) {
  if (user) {
    try { await deleteUser(user); } catch (error) { console.error("Auth rollback failed:", error); }
  }
  try { await signOut(provisioningAuth); } catch {}
}

async function requireActiveAdmin() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error("ADMIN_SESSION_REQUIRED");
  const role = await getDoc(doc(db, "admins", user.uid));
  if (!role.exists() || role.data().role !== "admin" || role.data().status !== "active") {
    throw new Error("ADMIN_SESSION_REQUIRED");
  }
  return user;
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
  meta.textContent = [teacher.email, teacher.designation, teacher.department, (teacher.allowedClasses || []).length ? "শ্রেণি: " + teacher.allowedClasses.join(", ") : "শ্রেণি নির্ধারিত নয়"].filter(Boolean).join(" · ");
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
  const edit = makeEditButton("তথ্য সম্পাদনা", () => {
    document.getElementById("teacherUid").value = teacher.uid;
    document.getElementById("teacherName").value = teacher.name || "";
    document.getElementById("teacherEmail").value = teacher.email || "";
    document.getElementById("teacherDesignation").value = teacher.designation || "";
    document.getElementById("teacherDepartment").value = teacher.department || "";
    document.getElementById("teacherClasses").value = (teacher.allowedClasses || []).join(", ");
    document.getElementById("teacherSubjects").value = (teacher.subjects || []).join(", ");
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  const remove = makeRemoveButton("শিক্ষক অনুমতি মুছুন", async () => {
    await deleteDoc(doc(db, "teacherAccounts", teacher.uid));
    await deleteDoc(doc(db, "publicTeachers", teacher.uid));
    message(listMessage, "শিক্ষক পোর্টাল অনুমতি ও পাবলিক প্রোফাইল মুছে ফেলা হয়েছে।");
    await loadTeachers();
  });
  row.append(avatar, details, toggle, edit, remove);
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


async function loadAdmins() {
  const host=document.getElementById("adminList"),total=document.getElementById("adminCount");
  host.replaceChildren();
  try {
    const snapshot=await getDocs(collection(db,"admins"));
    const rows=snapshot.docs.map(item=>({uid:item.id,...item.data()})).sort((a,b)=>String(a.name||a.email||"").localeCompare(String(b.name||b.email||""),"bn"));
    total.textContent=rows.length.toLocaleString("bn-BD")+" জন";
    if(!rows.length){host.textContent="কোনো Admin অনুমোদন পাওয়া যায়নি।";return;}
    rows.forEach(record=>{
      const row=document.createElement("article");row.className="teacher";
      const details=document.createElement("div");details.className="details";
      const name=document.createElement("strong");name.textContent=record.name||record.email||"Admin";
      const meta=document.createElement("small");meta.textContent=(record.email||"ইমেইল নেই")+" · UID: "+record.uid;
      const status=document.createElement("span");const active=record.status==="active";
      status.className="status "+(active?"active":"inactive");status.textContent=active?"সক্রিয়":"নিষ্ক্রিয়";
      details.append(name,meta,status);row.append(details);
      const edit=makeEditButton("নাম সম্পাদনা",()=>{
        document.getElementById("adminUidInput").value=record.uid;
        document.getElementById("adminNameInput").value=record.name||"";
        document.getElementById("adminEmailInput").value=record.email||"";
        document.getElementById("adminAccountForm").scrollIntoView({behavior:"smooth",block:"center"});
      });
      const toggle=document.createElement("button");toggle.type="button";toggle.className="secondary";
      toggle.textContent=active?"অনুমতি বন্ধ":"আবার চালু";
      toggle.disabled=record.uid===auth.currentUser?.uid;
      toggle.title=toggle.disabled?"নিজের Admin অনুমতি এই পেজ থেকে বন্ধ করা যাবে না.":"";
      toggle.addEventListener("click",async()=>{
        toggle.disabled=true;
        try{await updateDoc(doc(db,"admins",record.uid),{status:active?"inactive":"active"});message(document.getElementById("roleListMessage"),"Admin অনুমতি হালনাগাদ হয়েছে।");await loadAdmins();}
        catch(error){console.error(error);message(document.getElementById("roleListMessage"),"Admin অনুমতি পরিবর্তন করা যায়নি।",true);toggle.disabled=false;}
      });
      const remove = makeRemoveButton("Admin অনুমতি মুছুন", async () => {
        await deleteDoc(doc(db, "admins", record.uid));
        message(document.getElementById("roleListMessage"), "Admin অনুমতি মুছে ফেলা হয়েছে।");
        await loadAdmins();
      }, record.uid === auth.currentUser?.uid);
      row.append(toggle, edit, remove);host.append(row);
    });
  } catch(error){console.error("Admin list failed:",error);total.textContent="—";host.textContent="Admin তালিকা লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।";}
}

async function loadStudents() {
  const host=document.getElementById("studentList"),total=document.getElementById("studentCount");
  host.replaceChildren();
  try {
    const snapshot=await getDocs(collection(db,"students"));
    const rows=snapshot.docs.map(item=>({uid:item.id,...item.data()})).sort((a,b)=>String(a.className||"").localeCompare(String(b.className||""),"bn")||String(a.roll||"").localeCompare(String(b.roll||""),"bn"));
    total.textContent=rows.length.toLocaleString("bn-BD")+" জন";
    if(!rows.length){host.textContent="কোনো শিক্ষার্থী পোর্টাল অ্যাকাউন্ট পাওয়া যায়নি।";return;}
    rows.forEach(record=>{
      const row=document.createElement("article");row.className="teacher";
      const details=document.createElement("div");details.className="details";
      const name=document.createElement("strong");name.textContent=record.name||"শিক্ষার্থী";
      const meta=document.createElement("small");meta.textContent="শ্রেণি: "+(record.className||"—")+" · রোল: "+(record.roll||"—")+" · UID: "+record.uid;
      const status=document.createElement("span");const active=record.status==="active";
      status.className="status "+(active?"active":"inactive");status.textContent=active?"সক্রিয়":"নিষ্ক্রিয়";
      details.append(name,meta,status);row.append(details);
      const toggle=document.createElement("button");toggle.type="button";toggle.className="secondary";toggle.textContent=active?"অ্যাকাউন্ট বন্ধ":"আবার চালু";
      toggle.addEventListener("click",async()=>{
        toggle.disabled=true;
        try{await updateDoc(doc(db,"students",record.uid),{status:active?"inactive":"active",updatedAt:serverTimestamp()});message(document.getElementById("roleListMessage"),"শিক্ষার্থী অ্যাকাউন্টের অবস্থা হালনাগাদ হয়েছে।");await loadStudents();}
        catch(error){console.error(error);message(document.getElementById("roleListMessage"),"শিক্ষার্থী অ্যাকাউন্ট পরিবর্তন করা যায়নি।",true);toggle.disabled=false;}
      });
      const edit = makeEditButton("তথ্য সম্পাদনা", () => {
        document.getElementById("studentUidInput").value = record.uid;
        document.getElementById("studentNameInput").value = record.name || "";
        document.getElementById("studentRollInput").value = record.roll || "";
        document.getElementById("studentClassInput").value = record.className || "";
        document.getElementById("studentYearInput").value = record.academicYear || "";
        document.getElementById("studentAccessForm").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      const remove = makeRemoveButton("শিক্ষার্থী অনুমতি মুছুন", async () => {
        const links = await getDocs(query(collection(db, "guardianLinks"), where("studentUid", "==", record.uid)));
        for (const link of links.docs) await deleteDoc(doc(db, "guardianLinks", link.id));
        await deleteDoc(doc(db, "students", record.uid));
        message(document.getElementById("roleListMessage"), "শিক্ষার্থী পোর্টাল অনুমতি ও সংশ্লিষ্ট Guardian links মুছে ফেলা হয়েছে; একাডেমিক ইতিহাস অক্ষত আছে।");
        await loadStudents();
      });
      row.append(edit, toggle, remove);host.append(row);
    });
  } catch(error){console.error("Student list failed:",error);total.textContent="—";host.textContent="শিক্ষার্থী তালিকা লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।";}
}

document.getElementById("adminAccountForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const requestedUid = document.getElementById("adminUidInput").value.trim();
  const name = document.getElementById("adminNameInput").value.trim();
  const email = document.getElementById("adminEmailInput").value.trim().toLowerCase();
  const target = document.getElementById("adminFormMessage");
  const button = document.getElementById("createAdminButton");
  let createdUser = null;
  button.disabled = true;
  try {
    await requireActiveAdmin();
    if (requestedUid.length > 128) throw new Error("INVALID_UID");
    const uid = requestedUid || (createdUser = await createAuthAccount(email, name)).uid;
    const ref = doc(db, "admins", uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      if (existing.data().email !== email) throw new Error("ADMIN_EMAIL_IMMUTABLE");
      await updateDoc(ref, { name });
      message(target, "Admin-এর নাম হালনাগাদ হয়েছে; বিদ্যমান UID ও Email অপরিবর্তিত আছে।");
    } else {
      await setDoc(ref, { uid, name, email, role: "admin", status: "active", createdAt: serverTimestamp() });
    }
    if (createdUser) {
      const sent = await sendSetupEmail(email);
      await signOut(provisioningAuth);
      message(target, sent
        ? "নতুন Admin account ও অনুমতি তৈরি হয়েছে। পাসওয়ার্ড সেট করার ইমেইল পাঠানো হয়েছে; ইমেইল যাচাই করে লগইন করুন।"
        : "Admin account ও অনুমতি তৈরি হয়েছে, তবে পাসওয়ার্ড সেটের ইমেইল পাঠানো যায়নি। Login পেজ থেকে পাসওয়ার্ড রিসেট চেষ্টা করুন।", !sent);
    } else if (!existing.exists()) {
      message(target, "বিদ্যমান Auth UID-তে Admin অনুমতি সংরক্ষণ হয়েছে।");
    }
    event.target.reset();
    await loadAdmins();
  } catch (error) {
    console.error("Admin role provisioning failed:", error);
    if (createdUser) await cleanupProvisionedUser(createdUser);
    const text = error.message === "ROLE_EXISTS" ? "এই UID-তে আগে থেকেই Admin অনুমতি আছে।"
      : error.message === "ADMIN_EMAIL_IMMUTABLE" ? "নিরাপত্তার জন্য বিদ্যমান Admin Email পরিবর্তন করা যাবে না; শুধু নাম সম্পাদনা করুন।"
      : error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : error.code === "auth/email-already-in-use" ? "এই ইমেইলে Auth account আগে থেকেই আছে। বিদ্যমান UID ব্যবহার করুন।"
      : error.message === "ADMIN_SESSION_REQUIRED" ? "সক্রিয় Admin হিসেবে আবার লগইন করুন।"
      : "Admin account/অনুমতি তৈরি করা যায়নি। Firebase Authentication ও Firestore Rules পরীক্ষা করুন।";
    message(target, text, true);
  } finally { button.disabled = false; }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const requestedUid = document.getElementById("teacherUid").value.trim();
  const payload = {
    name: document.getElementById("teacherName").value.trim(),
    email: document.getElementById("teacherEmail").value.trim().toLowerCase(),
    designation: document.getElementById("teacherDesignation").value.trim(),
    department: document.getElementById("teacherDepartment").value.trim(),
    allowedClasses: document.getElementById("teacherClasses").value.split(",").map(v => v.trim()).filter(Boolean),
    subjects: document.getElementById("teacherSubjects").value.split(",").map(v => v.trim()).filter(Boolean),
    status: "active"
  };
  const target = formMessage;
  let createdUser = null, roleRef = null, publicRef = null;
  createButton.disabled = true;
  createButton.textContent = "অনুমতি সংরক্ষণ হচ্ছে…";
  try {
    await requireActiveAdmin();
    if (requestedUid.length > 128) throw new Error("INVALID_UID");
    if (!payload.allowedClasses.length) throw new Error("CLASSES_REQUIRED");
    const uid = requestedUid || (createdUser = await createAuthAccount(payload.email, payload.name)).uid;
    payload.uid = uid;
    roleRef = doc(db, "teacherAccounts", uid);
    publicRef = doc(db, "publicTeachers", uid);
    const existing = await getDoc(roleRef);
    const record = { ...payload, updatedAt: serverTimestamp() };
    if (!existing.exists()) record.createdAt = serverTimestamp();
    await setDoc(roleRef, record, { merge: true });
    const publicProfile = {
      name: payload.name, designation: payload.designation,
      department: payload.department, status: "active", updatedAt: serverTimestamp()
    };
    if (!existing.exists()) { publicProfile.createdAt = serverTimestamp(); publicProfile.source = "admin-workspace"; }
    await setDoc(publicRef, publicProfile, { merge: true });
    let sent = true;
    if (createdUser) { sent = await sendSetupEmail(payload.email); await signOut(provisioningAuth); }
    message(target, createdUser
      ? (sent ? "নতুন শিক্ষক Auth account ও পোর্টাল অনুমতি তৈরি হয়েছে। পাসওয়ার্ড সেটের ইমেইল পাঠানো হয়েছে।" : "শিক্ষক account ও অনুমতি তৈরি হয়েছে, তবে সেটআপ ইমেইল পাঠানো যায়নি।")
      : "শিক্ষকের অনুমতি, শ্রেণি ও বিষয় হালনাগাদ হয়েছে।", !sent);
    form.reset();
    await loadTeachers();
  } catch (error) {
    console.error("Teacher role provisioning failed:", error);
    if (createdUser) {
      if (roleRef) { try { await deleteDoc(roleRef); } catch {} }
      if (publicRef) { try { await deleteDoc(publicRef); } catch {} }
      await cleanupProvisionedUser(createdUser);
    }
    const text = error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : error.code === "auth/email-already-in-use" ? "এই ইমেইলে Auth account আগে থেকেই আছে। বিদ্যমান UID ব্যবহার করুন।"
      : error.message === "ADMIN_SESSION_REQUIRED" ? "সক্রিয় Admin হিসেবে আবার লগইন করুন।"
      : error.message === "CLASSES_REQUIRED" ? "শিক্ষকের জন্য অন্তত একটি শ্রেণি নির্ধারণ করুন।"
      : "শিক্ষক account/অনুমতি সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।";
    message(target, text, true);
  } finally {
    createButton.disabled = false;
    createButton.textContent = "শিক্ষক অনুমতি সংরক্ষণ করুন";
  }
});

document.getElementById("studentAccessForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const requestedUid = document.getElementById("studentUidInput").value.trim();
  const name = document.getElementById("studentNameInput").value.trim();
  const payload = {
    name,
    roll: document.getElementById("studentRollInput").value.trim(),
    className: document.getElementById("studentClassInput").value.trim(),
    academicYear: document.getElementById("studentYearInput").value.trim(),
    status: "active"
  };
  const button = document.getElementById("saveStudentAccess");
  const target = document.getElementById("studentAccessMessage");
  let createdUser = null;
  button.disabled = true;
  try {
    await requireActiveAdmin();
    if (requestedUid.length > 128) throw new Error("INVALID_UID");
    const email = document.getElementById("studentEmailInput").value.trim().toLowerCase();
    if (!requestedUid && !email) throw new Error("EMAIL_REQUIRED");
    const uid = requestedUid || (createdUser = await createAuthAccount(email, name)).uid;
    const ref = doc(db, "students", uid);
    const existing = await getDoc(ref);
    const record = { uid, ...payload, updatedAt: serverTimestamp() };
    if (!existing.exists()) record.createdAt = serverTimestamp();
    await setDoc(ref, record, { merge: true });
    let sent = true;
    if (createdUser) { sent = await sendSetupEmail(email); await signOut(provisioningAuth); }
    message(target, createdUser
      ? (sent ? "নতুন শিক্ষার্থী Auth account ও পোর্টাল অনুমতি তৈরি হয়েছে। পাসওয়ার্ড সেটের ইমেইল পাঠানো হয়েছে।" : "শিক্ষার্থী account ও অনুমতি তৈরি হয়েছে, তবে সেটআপ ইমেইল পাঠানো যায়নি।")
      : "শিক্ষার্থীর পোর্টাল তথ্য হালনাগাদ হয়েছে।", !sent);
    event.target.reset();
    await loadStudents();
  } catch (error) {
    console.error("Student role provisioning failed:", error);
    if (createdUser) await cleanupProvisionedUser(createdUser);
    const text = error.message === "INVALID_UID" ? "সঠিক Firebase Auth UID দিন।"
      : error.code === "auth/email-already-in-use" ? "এই ইমেইলে Auth account আগে থেকেই আছে। বিদ্যমান UID ব্যবহার করুন।"
      : error.message === "ADMIN_SESSION_REQUIRED" ? "সক্রিয় Admin হিসেবে আবার লগইন করুন।"
      : error.message === "EMAIL_REQUIRED" ? "নতুন শিক্ষার্থী account তৈরির জন্য ইমেইল দিন।"
      : "শিক্ষার্থী account/অনুমতি সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।";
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
