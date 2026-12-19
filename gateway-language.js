/* Optional English labels for the campus gateway. No account data is translated. */
const labels = [
["ক্যাম্পাস পোর্টালে স্বাগতম","Welcome to the Campus Portal"],
["আপনার ভূমিকা অনুযায়ী সঠিক প্রবেশপথ নির্বাচন করুন। নিরাপত্তার জন্য কেবল অনুমোদিত অ্যাকাউন্ট ব্যবহার করে প্রবেশ করুন।","Choose your role to continue. Sign in using your authorized account."],
["মূল ওয়েবসাইট →","Main website →"],
["নোটিশ, ভর্তি, শিক্ষার্থী, শিক্ষক, ফলাফল ও একাডেমিক কার্যক্রম পরিচালনা।","Manage notices, admissions, students, teachers, results and academic activities."],
["Admin প্রবেশ →","Admin sign in →"],
["সক্রিয় শিক্ষক অ্যাকাউন্ট দিয়ে ক্লাস ও একাডেমিক তথ্য দেখুন।","Use your active teacher account to view classes and academic information."],
["শিক্ষক প্রবেশ →","Teacher sign in →"],
["শিক্ষার্থী ও অভিভাবক একই লগইন ব্যবহার করবেন; সংযুক্ত সন্তানের তথ্যও এখানে দেখা যাবে।","Students and guardians use the same login; linked children's information is available here."],
["শিক্ষার্থী/অভিভাবক প্রবেশ →","Student / guardian sign in →"],
["প্রবেশপথ:","Access:"],
["Admin, Teacher এবং Student—এই তিনটি লগইন রয়েছে। অভিভাবকরা আলাদা লগইন করবেন না; শিক্ষার্থী লগইন ব্যবহার করবেন।","There are three logins: Admin, Teacher and Student. Guardians should use the Student login."],
["শিক্ষা • নৈতিকতা • আদর্শ","Education • Ethics • Values"]
];
const nodes = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode;
 if(node.parentElement.closest("script,style,button")) continue;
 const raw=node.textContent.trim();
 const pair=labels.find(([bn])=>bn===raw);
 if(node.parentElement.classList.contains("gateway-note")){ const note=node.parentElement; if(!note.dataset.originalNote) note.dataset.originalNote=node.textContent; nodes.push({node,pair:["", " Admin, Teacher and Student are the three logins. Guardians should use Student login."],original:node.textContent}); continue; }
 if(pair) nodes.push({node,pair,original:node.textContent});
}
const button=document.getElementById("gatewayLanguage");
function setLanguage(lang){
 document.documentElement.lang=lang;
 nodes.forEach(({node,pair,original})=>{node.textContent=lang==="en"?(pair[0]===""?pair[1]:original.replace(pair[0],pair[1])):original;});
 button.textContent=lang==="en"?"বাংলা":"English";
 button.setAttribute("aria-label",lang==="en"?"বাংলায় দেখুন":"View in English");
 try{localStorage.setItem("campusGatewayLanguage",lang);}catch{}
}
let saved="bn";try{saved=localStorage.getItem("campusGatewayLanguage")||"bn";}catch{}
setLanguage(saved==="en"?"en":"bn");
button.addEventListener("click",()=>setLanguage(document.documentElement.lang==="en"?"bn":"en"));
