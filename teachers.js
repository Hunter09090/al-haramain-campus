/* =========================================================
   PUBLIC TEACHER DIRECTORY
   Reads the existing Firestore "teachers" collection.
========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const list = document.getElementById("teacherList");
  const emptyState = document.getElementById("teacherEmpty");
  const count = document.getElementById("teacherCount");
  const search = document.getElementById("teacherSearch");
  const filterButtons = document.querySelectorAll(".teacher-filter-btn");

  if (!list || typeof db === "undefined") {
    if (list) list.textContent = "শিক্ষকদের তথ্য লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন।";
    return;
  }

  let teachers = [];
  let activeFilter = "all";

  /* Only active teachers should appear on the public directory. */
  function isActiveTeacher(data) {
    const status = String(data.status || "active").trim().toLowerCase();
    return ["active", "অ্যাক্টিভ", "সক্রিয়", "সক্রিয়"].includes(status);
  }

  function safeImageUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function createTeacherCard(data) {
    const card = document.createElement("article");
    card.className = "teacher-card";

    const photoWrap = document.createElement("div");
    photoWrap.className = "teacher-card-photo";

    const imageUrl = safeImageUrl(data.image);
    if (imageUrl) {
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = data.name ? `${data.name} - শিক্ষক` : "শিক্ষকের ছবি";
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => {
        photoWrap.replaceChildren(createTeacherPlaceholder());
      }, { once: true });
      photoWrap.appendChild(image);
    } else {
      photoWrap.appendChild(createTeacherPlaceholder());
    }

    const content = document.createElement("div");
    content.className = "teacher-card-content";

    const name = document.createElement("h3");
    name.textContent = data.name || "শিক্ষক";

    const designation = document.createElement("p");
    designation.className = "teacher-designation";
    designation.textContent = data.designation || "শিক্ষকমণ্ডলী";

    content.append(name, designation);
    card.append(photoWrap, content);
    return card;
  }

  function createTeacherPlaceholder() {
    const placeholder = document.createElement("div");
    placeholder.className = "teacher-photo-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = "👨‍🏫";
    return placeholder;
  }

  function renderTeachers() {
    const keyword = (search?.value || "").trim().toLocaleLowerCase("bn");
    const visibleTeachers = teachers.filter((teacher) => {
      const department = String(teacher.department || "").toLocaleLowerCase("bn");
      const designationText = String(teacher.designation || "").toLocaleLowerCase("bn");
      const searchable = [
        teacher.name,
        teacher.designation,
        teacher.department
      ].join(" ").toLocaleLowerCase("bn");

      // Match department filters against both department and designation.
      const filterText = department + " " + designationText;
      const matchesFilter = activeFilter === "all" || filterText.includes(activeFilter.toLocaleLowerCase("bn"));
      return matchesFilter && searchable.includes(keyword);
    });

    list.replaceChildren();
    visibleTeachers.forEach((teacher) => list.appendChild(createTeacherCard(teacher)));

    if (emptyState) emptyState.style.display = visibleTeachers.length ? "none" : "block";
    if (count) count.textContent = teachers.length.toLocaleString("bn-BD");
  }

  search?.addEventListener("input", renderTeachers);

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      filterButtons.forEach((item) => item.classList.toggle("active", item === button));
      renderTeachers();
    });
  });

  /* Realtime updates keep the public list in sync with admin changes. */
  // Use the live Firestore directory when it has records; otherwise load
  // the verified starter list extracted from the supplied teacher register.
  async function loadFallbackTeachers() {
    try {
      const response = await fetch("teachers-data.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Teacher data request failed.");
      const data = await response.json();
      teachers = data.filter(isActiveTeacher);
      renderTeachers();
    } catch (error) {
      console.error("Teacher fallback load failed:", error);
      list.textContent = "শিক্ষকদের তথ্য এখন লোড করা যাচ্ছে না।";
    }
  }

  db.collection("publicTeachers")
    // Sheets-synced documents may not contain createdAt, so avoid orderBy.
    .onSnapshot((snapshot) => {
      const liveTeachers = snapshot.docs
        .map((document) => document.data())
        .filter(isActiveTeacher);

      if (liveTeachers.length) {
        teachers = liveTeachers;
        renderTeachers();
      } else {
        loadFallbackTeachers();
      }
    }, (error) => {
      console.error("Teacher directory load failed:", error);
      loadFallbackTeachers();
    });
});
