import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];
const exists = (file) => fs.existsSync(path.join(root, file));
const routeMap = JSON.parse(fs.readFileSync(path.join(root, "campus-navigation.json"), "utf8"));

function collectHtmlRoutes(value, output = []) {
  if (typeof value === "string" && value.endsWith(".html")) output.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectHtmlRoutes(item, output));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => collectHtmlRoutes(item, output));
  return output;
}

const routes = [...new Set(collectHtmlRoutes(routeMap))];
for (const route of routes) if (!exists(route)) failures.push(`Navigation route does not exist: ${route}`);

const standalonePages = fs.readdirSync(root)
  .filter((file) => file.endsWith(".html") && !["header.html", "footer.html", "modals.html"].includes(file));
for (const page of standalonePages) {
  const source = fs.readFileSync(path.join(root, page), "utf8");
  if (!source.includes('href="professional-design-system.css"')) {
    failures.push(`Shared design system is not linked: ${page}`);
  }
}

if (!exists("professional-design-system.css")) failures.push("Shared design system stylesheet is missing");
if (!exists("admin-workspace.css")) failures.push("Admin workspace stylesheet is missing");
const adminPage = fs.readFileSync(path.join(root, "admin.html"), "utf8");
if (!adminPage.includes("admin-sidebar") || !adminPage.includes("admin-workspace.css")) failures.push("Admin workspace shell is incomplete");
const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
if (!home.includes('href="campus-portal.html"')) failures.push("Homepage does not link to the Campus Portal gateway");
const serviceWorker = fs.readFileSync(path.join(root, "sw.js"), "utf8");
if (!serviceWorker.includes('const CACHE_NAME = "al-haramain-campus-v7"')) {
  failures.push("Service worker cache version is not v6");
}
if (!serviceWorker.includes('"./professional-design-system.css"')) {
  failures.push("Shared design system stylesheet is not included in the PWA app shell");
}

if (failures.length) {
  console.error("Architecture validation failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log(`Architecture validation passed: ${standalonePages.length} standalone pages, ${routes.length} mapped routes, shared design system and PWA cache verified.`);
