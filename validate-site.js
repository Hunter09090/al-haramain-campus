#!/usr/bin/env node
"use strict";

/*
 * Lightweight repository checks for the Al-Haramain static website.
 * Runs in GitHub Actions with Node.js; no third-party packages required.
 */

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = process.cwd();
const files = fs.readdirSync(root);
const errors = [];
let checkedHtml = 0;
let checkedCss = 0;
let checkedJs = 0;

function reportError(message) {
  errors.push(message);
  console.error("✖ " + message);
}

function isExternalReference(value) {
  return (
    !value ||
    value.startsWith("#") ||
    value.startsWith("/") ||
    value.startsWith("${") ||
    /^(?:[a-z]+:|\/\/)/i.test(value)
  );
}

// Check local HTML href/src references to prevent broken pages and assets.
for (const file of files.filter((name) => name.endsWith(".html"))) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  checkedHtml += 1;

  const references = html.matchAll(/(?:href|src)=["']([^"']+)["']/gi);

  for (const match of references) {
    const reference = match[1].split(/[?#]/)[0].trim();
    if (isExternalReference(reference)) continue;

    const resolved = path.resolve(root, path.dirname(file), reference);
    if (!fs.existsSync(resolved)) {
      reportError(file + " references missing file: " + reference);
    }
  }
}

// Validate CSS block balance as a fast structural sanity check.
for (const file of files.filter((name) => name.endsWith(".css"))) {
  const css = fs.readFileSync(path.join(root, file), "utf8");
  checkedCss += 1;

  const opening = (css.match(/{/g) || []).length;
  const closing = (css.match(/}/g) || []).length;

  if (opening !== closing) {
    reportError(file + " has unbalanced CSS braces (" + opening + " / " + closing + ")");
  }
}

// Shared firebase-config.js initializes Firebase Storage, so load its compat SDK first.
for (const file of files.filter((name) => name.endsWith(".html"))) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  const configIndex = html.indexOf("firebase-config.js");
  if (configIndex >= 0) {
    const storageIndex = html.indexOf("firebase-storage.js");
    if (storageIndex < 0 || storageIndex > configIndex) {
      reportError(file + " must load firebase-storage.js before firebase-config.js");
    }
  }
}

// Parse repository configuration JSON files.
for (const file of ["manifest.json", "appsscript.json", "firebase.json", ".firebaserc"]) {
  try {
    JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  } catch (error) {
    reportError(file + " is not valid JSON: " + error.message);
  }
}

// Ask Node to parse each JavaScript file as an ES module without executing it.
for (const file of files.filter((name) => /\.(?:js|gs)$/.test(name))) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  checkedJs += 1;

  const result = spawnSync(
    process.execPath,
    ["--check", "--input-type=module"],
    { input: source, encoding: "utf8" }
  );

  if (result.status !== 0) {
    reportError(file + " failed JavaScript syntax validation: " + (result.stderr || result.stdout).trim());
  }
}

// Prevent hardcoded student rosters from being shipped in any public HTML page.
for (const file of files.filter((name) => name.endsWith(".html"))) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  if (/const\s+allStudents\s*=/.test(html)) {
    reportError(file + " must not embed a hardcoded student roster");
  }
}

// The student lookup page must verify an administrator before querying private records.
const studentLookupScript = path.join(root, "student-profile.js");
if (fs.existsSync(studentLookupScript)) {
  const source = fs.readFileSync(studentLookupScript, "utf8");
  if (!/onAuthStateChanged/.test(source) || !/doc\(db,\s*"admins"/.test(source)) {
    reportError("student-profile.js must verify an authenticated admin before lookup");
  }
}

// The Admin login/dashboard entry point must check the signed-in UID's admin document.
const adminEntryScript = path.join(root, "admin.js");
if (fs.existsSync(adminEntryScript)) {
  const source = fs.readFileSync(adminEntryScript, "utf8");
  if (
    !/onAuthStateChanged/.test(source) ||
    !/doc\(db,\s*"admins"/.test(source) ||
    !/adminAccess\.exists\(\)/.test(source)
  ) {
    reportError("admin.js must verify admins/{uid} before showing the dashboard");
  }
}

// Every privileged management script must verify an explicitly provisioned admin UID.
const protectedScripts = files.filter((name) =>
  /^admin-[a-z-]+\.js$/.test(name) ||
  name === "teacher-management.js" ||
  name === "students.js"
);

for (const file of protectedScripts) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  if (
    !/onAuthStateChanged/.test(source) ||
    !/admins/.test(source) ||
    !/\.exists(?:\(\))?/.test(source) ||
    !/(?:admin\.html|portal-login\.html)/.test(source)
  ) {
    reportError(file + " must verify admins/{uid} before exposing management data");
  }
}

// Student result reads must be constrained to the signed-in student's UID.
const resultScript = path.join(root, "result.js");
if (fs.existsSync(resultScript)) {
  const source = fs.readFileSync(resultScript, "utf8");
  if (!/where\(["']studentUid["'],\s*["']==["'],\s*currentUser\.uid\)/.test(source)) {
    reportError("result.js must query only the signed-in student's result records");
  }
}

// Keep the security policy present and structurally balanced.
const rulesPath = path.join(root, "firestore.rules");
if (!fs.existsSync(rulesPath)) {
  reportError("firestore.rules is missing");
} else {
  const rules = fs.readFileSync(rulesPath, "utf8");
  if ((rules.match(/{/g) || []).length !== (rules.match(/}/g) || []).length) {
    reportError("firestore.rules has unbalanced braces");
  }
}

if (errors.length > 0) {
  console.error("\nValidation failed with " + errors.length + " error(s).");
  process.exit(1);
}

console.log(
  "Validation passed: " +
  checkedHtml + " HTML, " +
  checkedCss + " CSS and " +
  checkedJs + " JavaScript files checked."
);
