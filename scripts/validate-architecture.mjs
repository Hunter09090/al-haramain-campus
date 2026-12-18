import fs from "node:fs";
import path from "node:path";
const root=process.cwd(),failures=[];
const exists=file=>fs.existsSync(path.join(root,file));
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const routeMap=JSON.parse(read("campus-navigation.json"));
function collect(value,out=[]){if(typeof value==="string"&&value.endsWith(".html"))out.push(value);else if(Array.isArray(value))value.forEach(x=>collect(x,out));else if(value&&typeof value==="object")Object.values(value).forEach(x=>collect(x,out));return out;}
const routes=[...new Set(collect(routeMap))];
for(const route of routes)if(!exists(route))failures.push("Missing navigation route: "+route);
const pages=fs.readdirSync(root).filter(f=>f.endsWith(".html")&&!["header.html","footer.html","modals.html"].includes(f));
for(const page of pages){if(!read(page).includes('href="professional-design-system.css"'))failures.push("Missing shared design system link: "+page);}
for(const file of ["professional-design-system.css","admin-workspace.css","auth-pages.css","functions/index.js","functions/package.json","FIREBASE_AUTH_DEPLOYMENT_GUIDE.md"])if(!exists(file))failures.push("Required file missing: "+file);
const admin=read("admin.html"),adminJs=read("admin.js"),portal=read("campus-portal.html"),rules=read("firestore.rules"),sw=read("sw.js"),home=read("index.html");
if(!admin.includes("admin-sidebar")||!admin.includes("admin-workspace.css"))failures.push("Admin workspace shell is incomplete");
if(admin.includes("googleLogin")||admin.includes("Login with Google"))failures.push("Admin page must not offer Google sign-in");
if(adminJs.includes("GoogleAuthProvider")||adminJs.includes("signInWithPopup"))failures.push("Admin JavaScript must not use Google sign-in");
if(!adminJs.includes("ensureAdminProfile"))failures.push("Trusted Admin UID provisioning is missing");
if((portal.match(/class="gateway-card"/g)||[]).length!==3)failures.push("Campus Portal must contain exactly three login cards");
for(const route of ["admin.html","teacher-login.html","student-login.html"])if(!portal.includes(route))failures.push("Campus Portal is missing "+route);
if(portal.includes("guardian-login.html"))failures.push("Guardian must not have a separate login route");
if(!rules.includes("date.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')"))failures.push("Attendance date validation is malformed");
if(!rules.includes("match /teacherAccounts/{uid}"))failures.push("Teacher account privacy rule is missing");
if(!read("functions/index.js").includes("xvTlGfmI22Zn4V3P7pxXEln4hFl1"))failures.push("Bootstrap Admin UID allowlist is missing");
if(!home.includes('href="campus-portal.html"'))failures.push("Homepage does not link to Campus Portal");
if(!sw.includes('const CACHE_NAME = "al-haramain-campus-v8"'))failures.push("PWA cache version is not v8");
for(const asset of ["./auth-pages.css","./student-login.html","./student-login.js","./teacher-login.html","./teacher-login.js","./teacher-dashboard.html","./teacher-dashboard.js"])if(!sw.includes('"'+asset+'"'))failures.push("PWA shell is missing "+asset);
const brandCss=read("professional-design-system.css");
if(!brandCss.includes(".site-header .brand-text strong"))failures.push("Responsive full-name header styling is missing");
if(failures.length){console.error("Architecture validation failed:");failures.forEach(x=>console.error("- "+x));process.exit(1);}
console.log("Architecture validation passed: "+pages.length+" pages, "+routes.length+" routes, three login roles, Admin provisioning and PWA shell.");
