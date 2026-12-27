/* Shared Google Drive image-link support for the Digital Campus. */
"use strict";

export function getGoogleDriveFileId(value) {
  const input = String(value || "").trim();
  if (!input) return "";
  if (/^[A-Za-z0-9_-]{20,}$/.test(input)) return input;

  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase();
    if (host !== "drive.google.com" && host !== "drive.usercontent.google.com") return "";
    const queryId = url.searchParams.get("id");
    if (queryId && /^[A-Za-z0-9_-]+$/.test(queryId)) return queryId;
    const match = url.pathname.match(/\/(?:file\/d|d)\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : "";
  } catch {
    return "";
  }
}

export function normalizeDriveImageUrl(value, size = "w1200") {
  const input = String(value || "").trim();
  if (!input) return "";
  const id = getGoogleDriveFileId(input);
  if (id) return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=" + size;
  try {
    const url = new URL(input);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

/* Try alternate Google image endpoints if Drive's thumbnail endpoint fails. */
export function setDriveImage(image, value, size = "w1200") {
  if (!image) return;
  const input = String(value || "").trim();
  const id = getGoogleDriveFileId(input);
  let candidates = [];

  if (id) {
    const safeId = encodeURIComponent(id);
    candidates = [
      "https://drive.google.com/thumbnail?id=" + safeId + "&sz=" + size,
      "https://drive.google.com/uc?export=view&id=" + safeId,
      "https://lh3.googleusercontent.com/d/" + safeId
    ];
  } else {
    const normalized = normalizeDriveImageUrl(input, size);
    if (normalized) candidates = [normalized];
  }

  if (!candidates.length) {
    image.removeAttribute("src");
    return;
  }

  let index = 0;
  if (!image.dataset.driveFallbackBound) {
    image.addEventListener("error", (event) => {
      const next = Number(image.dataset.driveCandidateIndex || "0") + 1;
      const list = image._driveImageCandidates || [];
      if (next < list.length) {
        event.stopImmediatePropagation();
        image.dataset.driveCandidateIndex = String(next);
        image.src = list[next];
      }
    }, true);
    image.dataset.driveFallbackBound = "true";
  }

  image._driveImageCandidates = candidates;
  image.dataset.driveCandidateIndex = "0";
  image.src = candidates[0];
}
