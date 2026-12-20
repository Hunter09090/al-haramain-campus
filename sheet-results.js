"use strict";
if (window.CAMPUS_SHEET_URL) {
  const form = document.getElementById("sheetResultForm");
  const output = document.getElementById("sheetResultOutput");
  form.hidden = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    output.textContent = "ফলাফল খোঁজা হচ্ছে…";
    try {
      const rows = await window.CampusSheets.request("results", {
        name: document.getElementById("sheetName").value.trim(),
        roll: document.getElementById("sheetRoll").value.trim(),
        academicYear: document.getElementById("sheetYear").value.trim()
      });
      output.replaceChildren();
      if (!rows.length) output.textContent = "কোনো প্রকাশিত ফলাফল পাওয়া যায়নি।";
      for (const row of rows) {
        const item = document.createElement("p");
        item.textContent = [row.studentName, "রোল: "+row.roll, row.className, row.academicYear, row.examType, row.result].filter(Boolean).join(" • ");
        output.append(item);
      }
    } catch (error) { output.textContent = "ফলাফল লোড করা যায়নি। পরে চেষ্টা করুন।"; }
    finally { button.disabled = false; }
  });
}
