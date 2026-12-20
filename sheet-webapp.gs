// Google Apps Script: bind to your spreadsheet, deploy as a web app.
// Set SPREADSHEET_ID in Script Properties. Only publish data intended for public viewing.
// Tabs: Teachers (id,name,designation,department,image,status)
// Results (name,roll,academicYear,className,examType,result,published)
// Do not put private student comments or contact details in these public tabs.
function doGet(e) {
  const p = e.parameter || {};
  const out = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  try {
    const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID"));
    const action = p.action;
    const tab = action === "teachers" ? "Teachers" : action === "results" ? "Results" : "";
    if (!tab) return out({ok:false,error:"Unknown action"});
    const sheet = ss.getSheetByName(tab);
    if (!sheet) return out({ok:false,error:"Sheet not found"});
    const values = sheet.getDataRange().getDisplayValues();
    const headers = values.shift().map(x=>x.trim());
    const rows = values.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]||""])));
    const norm = s=>String(s||"").trim().toLowerCase().replace(/[০-৯]/g,c=>String("০১২৩৪৫৬৭৮৯".indexOf(c)));
    if (action === "teachers") {
      return out({ok:true,rows:rows.filter(r=>r.name && norm(r.status)==="active").map(r=>({id:r.id,name:r.name,designation:r.designation,department:r.department,image:r.image,status:"Active"}))});
    }
    if (!norm(p.name)||!norm(p.roll)||!norm(p.academicYear)) return out({ok:false,error:"Name, roll and year required"});
    const found = rows.filter(r=>norm(r.published)==="yes" && norm(r.name)===norm(p.name) && norm(r.roll)===norm(p.roll) && norm(r.academicYear)===norm(p.academicYear));
    return out({ok:true,rows:found.map(r=>({studentName:r.name,roll:r.roll,academicYear:r.academicYear,className:r.className,examType:r.examType,result:r.result}))});
  } catch (err) { return out({ok:false,error:"Sheet unavailable"}); }
}
