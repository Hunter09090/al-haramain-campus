/* Confirmed public institution statistics; do not replace with stale zero aggregates. */
const PUBLIC_STATISTICS = Object.freeze({
  departmentCount: 5,
  teacherCount: 13,
  studentCount: 400
});

function renderInstitutionStatistics() {
  Object.entries(PUBLIC_STATISTICS).forEach(([key, value]) => {
    const target = document.querySelector('[data-stat="' + key + '"]');
    if (!target) return;
    target.dataset.count = String(value);
    target.textContent = Number(value).toLocaleString("bn-BD");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderInstitutionStatistics, { once: true });
} else {
  renderInstitutionStatistics();
}
