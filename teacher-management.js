/* =========================================================
   TEACHER MANAGEMENT
   Private contact fields stay in "teachers".
   Public profile fields are copied to "publicTeachers".
========================================================= */
"use strict";

const teacherAuth = firebase.auth();
const teacherDb = firebase.firestore();
const teacherCollection = teacherDb.collection("teachers");
const publicTeacherCollection = teacherDb.collection("publicTeachers");

const teacherForm = document.getElementById("teacherForm");
const teacherList = document.getElementById("teacherList");
const teacherSearch = document.getElementById("searchTeacher");
const teacherMessage = document.getElementById("formMessage");
const saveTeacherButton = document.getElementById("saveTeacher");
const cancelEditButton = document.getElementById("cancelEdit");

let teacherRecords = [];
let editingTeacherId = null;

function setTeacherDriveImage(image, value, size = "w800") {
  const input = String(value || "").trim();
  let id = "";
  try {
    const url = new URL(input);
    if (url.hostname === "drive.google.com" || url.hostname === "drive.usercontent.google.com") {
      id = url.searchParams.get("id") || "";
      if (!id) {
        const parts = url.pathname.split("/").filter(Boolean);
        const marker = parts.indexOf("d");
        if (marker >= 0) id = parts[marker + 1] || "";
      }
    }
  } catch {}
  const safeId = encodeURIComponent(id);
  const candidates = id
    ? [
        "https://drive.google.com/thumbnail?id=" + safeId + "&sz=" + size,
        "https://drive.google.com/uc?export=view&id=" + safeId,
        "https://lh3.googleusercontent.com/d/" + safeId
      ]
    : [input];
  let index = 0;
  image.addEventListener("error", (event) => {
    if (index + 1 < candidates.length) {
      event.stopImmediatePropagation();
      image.src = candidates[++index];
    }
  }, true);
  image.src = candidates[0] || "";
}
function safeTeacherImage(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

/* Whitelist only the fields intended for the public directory. */
function publicTeacherData(teacher) {
  return {
    name: teacher.name || "",
    designation: teacher.designation || "",
    department: teacher.department || "",
    image: safeTeacherImage(teacher.image),
    status: teacher.status || "Inactive"
  };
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

function showTeacherMessage(message, isError = false) {
  teacherMessage.textContent = message;
  teacherMessage.classList.toggle("error", isError);
}

function resetTeacherForm() {
  editingTeacherId = null;
  teacherForm.reset();
  document.getElementById("formTitle").textContent = "শিক্ষকের তথ্য";
  saveTeacherButton.textContent = "শিক্ষকের তথ্য সংরক্ষণ";
  cancelEditButton.hidden = true;
}

/* Render rows using DOM APIs so Firestore text is never injected as HTML. */
function renderTeacherList() {
  const keyword = teacherSearch.value.trim().toLocaleLowerCase("bn");
  const filtered = teacherRecords.filter((teacher) => {
    const searchable = [
      teacher.name,
      teacher.designation,
      teacher.department,
      teacher.phone,
      teacher.email
    ].join(" ").toLocaleLowerCase("bn");

    return searchable.includes(keyword);
  });

  teacherList.replaceChildren();
  document.getElementById("teacherCount").textContent =
    filtered.length.toLocaleString("bn-BD") + " জন শিক্ষক দেখানো হচ্ছে";

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "loading-state";
    empty.textContent = teacherRecords.length
      ? "কোনো শিক্ষক পাওয়া যায়নি।"
      : "এখনো কোনো শিক্ষক যোগ করা হয়নি।";
    teacherList.appendChild(empty);
    return;
  }

  filtered.forEach((teacher) => {
    const row = document.createElement("article");
    row.className = "teacher-item";

    const info = document.createElement("div");
    info.className = "teacher-item-info";

    const photoUrl = safeTeacherImage(teacher.image);
    if (photoUrl) {
      const photo = document.createElement("img");
      photo.className = "teacher-photo";
      setTeacherDriveImage(photo, photoUrl);
      photo.alt = "";
      photo.loading = "lazy";
      info.appendChild(photo);
    } else {
      const avatar = document.createElement("div");
      avatar.className = "teacher-avatar";
      avatar.textContent = "👩‍🏫";
      info.appendChild(avatar);
    }

    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.textContent = teacher.name || "শিক্ষক";
    name.tabIndex = 0;
    name.setAttribute("role", "button");
    name.style.cursor = "pointer";
    name.setAttribute("aria-label", (teacher.name || "শিক্ষক") + " সম্পাদনা");

    const meta = document.createElement("p");
    meta.textContent = [
      teacher.designation || "পদবি নেই",
      teacher.department || "বিভাগ নেই",
      teacher.status === "Active" ? "প্রকাশিত" : "অপ্রকাশিত"
    ].join(" • ");

    details.append(name, meta);
    info.appendChild(details);

    const actions = document.createElement("div");
    actions.className = "teacher-item-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit-btn";
    edit.textContent = "সম্পাদনা";
    edit.addEventListener("click", () => {
      editingTeacherId = teacher.id;

      document.getElementById("teacherName").value = teacher.name || "";
      document.getElementById("teacherDesignation").value = teacher.designation || "";
      document.getElementById("teacherDepartment").value = teacher.department || "";
      document.getElementById("teacherPhone").value = teacher.phone || "";
      document.getElementById("teacherEmail").value = teacher.email || "";
      document.getElementById("teacherImage").value = teacher.image || "";
      document.getElementById("teacherJoinDate").value = teacher.joinDate || "";
      document.getElementById("teacherStatus").value = teacher.status || "Active";

      document.getElementById("formTitle").textContent = "শিক্ষকের তথ্য সম্পাদনা";
      saveTeacherButton.textContent = "পরিবর্তন সংরক্ষণ";
      cancelEditButton.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    name.addEventListener("click", () => edit.click());
    name.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); edit.click(); } });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-btn";
    remove.textContent = "মুছুন";
    remove.addEventListener("click", async () => {
      if (!window.confirm("এই শিক্ষকের তথ্য মুছে ফেলবেন?")) return;

      try {
        const batch = teacherDb.batch();
        batch.delete(teacherCollection.doc(teacher.id));
        batch.delete(publicTeacherCollection.doc(teacher.id));
        await batch.commit();
        await loadTeacherRecords();
      } catch (error) {
        console.error("Teacher delete failed:", error);
        window.alert("তথ্য মুছে ফেলা যায়নি। Firestore Rules পরীক্ষা করুন।");
      }
    });

    actions.append(edit);
    if (!teacher.fromRegister) actions.append(remove);
    row.append(info, actions);
    teacherList.appendChild(row);
  });
}

/* Load private teacher records and backfill their safe public profiles. */
async function loadTeacherRecords() {
  teacherList.innerHTML = '<div class="loading-state">শিক্ষকের তথ্য লোড হচ্ছে...</div>';

  try {
    const [snapshot, response] = await Promise.all([
      teacherCollection.get(), fetch("teachers-data.json", { cache: "no-store" })
    ]);
    if (!response.ok) throw new Error("Teacher register unavailable");
    const register = await response.json();
    const byId = new Map(register.map(t => [String(t.id), { ...t, id: String(t.id), fromRegister: true }]));
    snapshot.docs.forEach(item => byId.set(item.id, { ...byId.get(item.id), ...item.data(), id: item.id }));
    teacherRecords = Array.from(byId.values());

    for (const teacher of teacherRecords) {
      const publicRef = publicTeacherCollection.doc(teacher.id);
      const publicDoc = await publicRef.get();

      if (!publicDoc.exists) {
        await publicRef.set({
          ...publicTeacherData(teacher),
          createdAt: teacher.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    }

    renderTeacherList();
  } catch (error) {
    console.error("Teacher list load failed:", error);
    teacherList.innerHTML =
      '<div class="loading-state">শিক্ষকের তথ্য লোড করা যায়নি। Firestore Rules পরীক্ষা করুন।</div>';
  }
}

/* Save private and public records atomically with the same document ID. */
teacherForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = readTeacherForm();

  if (!data.name || !data.designation || !data.department) {
    showTeacherMessage("নাম, পদবি ও বিভাগ পূরণ করুন।", true);
    return;
  }

  if (document.getElementById("teacherImage").value.trim() && !data.image) {
    showTeacherMessage("ছবির URL অবশ্যই HTTPS হতে হবে।", true);
    return;
  }

  saveTeacherButton.disabled = true;

  try {
    const batch = teacherDb.batch();
    const timestamp = firebase.firestore.FieldValue.serverTimestamp();

    if (editingTeacherId) {
      batch.set(teacherCollection.doc(editingTeacherId), {
        ...data,
        updatedAt: timestamp
      }, { merge: true });

      batch.set(publicTeacherCollection.doc(editingTeacherId), {
        ...publicTeacherData(data),
        updatedAt: timestamp
      }, { merge: true });
    } else {
      const teacherRef = teacherCollection.doc();

      batch.set(teacherRef, {
        ...data,
        createdAt: timestamp,
        updatedAt: timestamp
      });

      batch.set(publicTeacherCollection.doc(teacherRef.id), {
        ...publicTeacherData(data),
        createdAt: timestamp,
        updatedAt: timestamp
      });
    }

    await batch.commit();
    showTeacherMessage(editingTeacherId
      ? "শিক্ষকের তথ্য আপডেট হয়েছে।"
      : "নতুন শিক্ষকের তথ্য সংরক্ষণ হয়েছে।");

    resetTeacherForm();
    await loadTeacherRecords();
  } catch (error) {
    console.error("Teacher save failed:", error);
    showTeacherMessage("তথ্য সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।", true);
  } finally {
    saveTeacherButton.disabled = false;
  }
});

teacherSearch.addEventListener("input", renderTeacherList);
cancelEditButton.addEventListener("click", resetTeacherForm);

document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (!window.confirm("আপনি কি লগআউট করতে চান?")) return;
  await teacherAuth.signOut();
  window.location.replace("admin.html");
});

/* Only explicitly provisioned admins can open this management page. */
teacherAuth.onAuthStateChanged(async (user) => {
  if (!user) {
    window.location.replace("admin.html");
    return;
  }

  try {
    const adminDoc = await teacherDb.collection("admins").doc(user.uid).get();

    if (!adminDoc.exists) {
      window.location.replace("admin.html?unauthorized=1");
      return;
    }

    loadTeacherRecords();
  } catch (error) {
    console.error("Admin permission check failed:", error);
    window.location.replace("admin.html?access=check-failed");
  }
});
