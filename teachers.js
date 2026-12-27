/* =========================================================
   PUBLIC TEACHER DIRECTORY
   The verified register is the primary source. Firestore is
   optional and may add records, but can never hide the register.
========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", initTeacherDirectory);

async function initTeacherDirectory() {
  const list = document.getElementById("teacherList");
  const emptyState = document.getElementById("teacherEmpty");
  const count = document.getElementById("teacherCount");
  const search = document.getElementById("teacherSearch");
  const filterButtons = document.querySelectorAll(".teacher-filter-btn");

  if (!list) return;

  let teachers = [];
  let registerTeachers = [];
  let activeFilter = "all";

  function normalize(value) {
    return String(value || "").trim().toLocaleLowerCase("bn");
  }

  function safeImageUrl(value) {
    const input = String(value || "").trim();
    if (/^[A-Za-z0-9_-]{20,}$/.test(input)) return input;
    try {
      const url = new URL(input, window.location.href);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function setTeacherDriveImage(image, value) {
    const input = String(value || "").trim();
    let fileId = /^[A-Za-z0-9_-]{20,}$/.test(input) ? input : "";
    try {
      const url = new URL(input);
      if (["drive.google.com", "drive.usercontent.google.com"].includes(url.hostname.toLowerCase())) {
        fileId = url.searchParams.get("id") || fileId;
        if (!fileId) {
          const match = url.pathname.match(/\/(?:file\/d|d)\/([A-Za-z0-9_-]+)/);
          if (match) fileId = match[1];
        }
      }
    } catch {
      // A non-URL value is accepted only when it matches a Drive file ID.
    }

    const candidates = fileId
      ? [
          "https://drive.google.com/thumbnail?id=" + encodeURIComponent(fileId) + "&sz=w800",
          "https://drive.google.com/uc?export=view&id=" + encodeURIComponent(fileId),
          "https://lh3.googleusercontent.com/d/" + encodeURIComponent(fileId)
        ]
      : [safeImageUrl(input)].filter(Boolean);

    let index = 0;
    image.addEventListener("error", (event) => {
      if (index + 1 < candidates.length) {
        event.stopImmediatePropagation();
        image.src = candidates[++index];
      }
    }, true);
    image.src = candidates[0] || "";
  }

  function createPlaceholder() {
    const placeholder = document.createElement("div");
    placeholder.className = "teacher-photo-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = "👨‍🏫";
    return placeholder;
  }

  function createTeacherCard(teacher) {
    const card = document.createElement("article");
    card.className = "teacher-card";

    const photo = document.createElement("div");
    photo.className = "teacher-card-photo";
    const imageUrl = safeImageUrl(teacher.image || teacher.photoUrl);

    if (imageUrl) {
      const image = document.createElement("img");
      setTeacherDriveImage(image, imageUrl);
      image.alt = (teacher.name || "শিক্ষক") + " - ছবি";
      image.loading = "lazy";
      image.addEventListener("error", () => photo.replaceChildren(createPlaceholder()), { once: true });
      photo.appendChild(image);
    } else {
      photo.appendChild(createPlaceholder());
    }

    const content = document.createElement("div");
    content.className = "teacher-card-content";

    const name = document.createElement("h3");
    name.textContent = teacher.name || "নাম উল্লেখ নেই";

    const designation = document.createElement("p");
    designation.className = "teacher-designation";
    designation.textContent = teacher.designation || "শিক্ষকমণ্ডলী";

    content.append(name, designation);
    card.append(photo, content);
    return card;
  }

  function renderTeachers() {
    const keyword = normalize(search ? search.value : "");
    const visible = teachers.filter((teacher) => {
      const designation = normalize(teacher.designation);
      const department = normalize(teacher.department);
      const searchable = normalize([teacher.name, teacher.designation, teacher.department].join(" "));
      const matchesFilter = activeFilter === "all" ||
        (activeFilter === "নূরানী" && (designation.includes("নূরানী") || designation.includes("নুরানি"))) ||
        designation.includes(normalize(activeFilter)) ||
        department.includes(normalize(activeFilter));
      return matchesFilter && searchable.includes(keyword);
    });

    list.replaceChildren();
    visible.forEach((teacher) => list.appendChild(createTeacherCard(teacher)));

    if (emptyState) emptyState.style.display = visible.length ? "none" : "block";
    if (count) count.textContent = String(teachers.length);
  }

  function mergeTeachers(records) {
    const byId = new Map();
    records.forEach((teacher, index) => {
      const name = String(teacher.name || "").trim();
      if (!name) return;
      const key = String(teacher.id || teacher.teacherId || (name + "|" + (teacher.designation || "")) || index);
      byId.set(key, {
        ...teacher,
        name,
        designation: String(teacher.designation || teacher.position || "শিক্ষকমণ্ডলী").trim()
      });
    });
    return Array.from(byId.values());
  }

  if (search) search.addEventListener("input", renderTeachers);

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      filterButtons.forEach((item) => item.classList.toggle("active", item === button));
      renderTeachers();
    });
  });

  // A configured sheet is the public source of truth; do not mix stale records.
  if (window.CAMPUS_SHEET_URL) {
    async function refreshSheet() {
      try {
        const rows = await window.CampusSheets.request("teachers");
        teachers = mergeTeachers(rows);
        renderTeachers();
      } catch (error) {
        console.error(error);
        if (!teachers.length) list.textContent = "শিক্ষক তালিকা লোড করা যায়নি। পরে আবার চেষ্টা করুন।";
      }
    }
    await refreshSheet();
    setInterval(refreshSheet, 60000);
    return;
  }

  // Load the complete teacher register first. This works even if Firebase
  // is unavailable, blocked, or its publicTeachers collection is empty.
  try {
    const response = await fetch("./teachers-data.json?v=2", { cache: "no-store" });
    if (!response.ok) throw new Error("teachers-data.json HTTP " + response.status);
    const register = await response.json();
    if (!Array.isArray(register) || register.length === 0) {
      throw new Error("Teacher register is empty or invalid.");
    }

    registerTeachers = register;
    teachers = mergeTeachers(registerTeachers);
    renderTeachers();
  } catch (error) {
    console.error("Could not load the teacher register:", error);
    list.textContent = "শিক্ষকদের তালিকা লোড করা যায়নি। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।";
    return;
  }

  // Firestore is an optional live source. Merge its records into the
  // register instead of replacing the register with an empty/partial list.
  try {
    if (typeof db !== "undefined" && db && db.collection) {
      db.collection("publicTeachers").onSnapshot((snapshot) => {
        const liveRecords = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        teachers = mergeTeachers(registerTeachers.concat(liveRecords)).filter(t => !t.status || t.status === "Active");
        renderTeachers();
      }, (error) => console.warn("Optional teacher live-sync unavailable:", error));
    }
  } catch (error) {
    console.warn("Optional Firestore teacher sync unavailable:", error);
  }
}
