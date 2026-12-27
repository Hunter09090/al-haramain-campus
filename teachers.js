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