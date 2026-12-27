/* English labels for public navigation and selected homepage headings.
   Editorial and live records remain in their original language. */
(()=>{
const dict={
"হোম":"Home","আমাদের সম্পর্কে":"About","বিভাগসমূহ":"Departments","শিক্ষকমণ্ডলী":"Teachers","অর্জনসমূহ":"Achievements","নোটিশ":"Notices","অনলাইন ভর্তি":"Online admission","ক্যাম্পাস পোর্টাল":"Campus portal","গ্যালারি":"Gallery","যোগাযোগ":"Contact",
"শিক্ষক ও শিক্ষিকা":"Teachers","শিক্ষার্থী":"Students","শিক্ষা বিভাগ":"Departments","বছরের পথচলা":"Years of service","আমাদের সম্পর্কে":"About us","জ্ঞান ও নৈতিকতার সমন্বয়ে সুন্দর ভবিষ্যৎ":"A brighter future through knowledge and ethics","পরিচালকের বাণী":"Director's message","আমাদের বিভাগসমূহ":"Our departments","নুরানী বিভাগ":"Noorani department","ইবতেদায়ী বিভাগ":"Ebtedayi department","দাখিল বিভাগ":"Dakhil department","মডেল হিফজ বিভাগ":"Model Hifz department","মডেল মক্তব বিভাগ":"Model Maktab department","আমাদের শিক্ষা দর্শন":"Our educational philosophy","মানসম্মত শিক্ষা":"Quality education","নৈতিকতা":"Ethics","মানবিকতা":"Humanity","সুন্দর ভবিষ্যৎ":"A brighter future","আমাদের অর্জনসমূহ":"Our achievements","ভর্তি সংক্রান্ত তথ্য":"Admission information","গুরুত্বপূর্ণ নোটিশ":"Important notices","সকল নোটিশ ও আপডেট":"All notices and updates","আমাদের কিছু মুহূর্ত":"Our moments","যোগাযোগ করুন":"Contact us","শিক্ষার আলোয় আলোকিত হোক ভবিষ্যৎ":"Let education illuminate the future"
};
const key="campusPublicLanguage";let lang="bn";try{lang=localStorage.getItem(key)||"bn";}catch{}
const originals=new WeakMap();
function apply(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode,p=n.parentElement;
  if(!p||p.closest("script,style,button,textarea,input,select,[data-no-translate]"))continue;
  const original=originals.get(n)||n.textContent, trimmed=original.trim();
  if(!Object.prototype.hasOwnProperty.call(dict,trimmed))continue;
  originals.set(n,original);n.textContent=lang==="en"?original.replace(trimmed,dict[trimmed]):original;
 }
 document.documentElement.lang=lang==="en"?"en":"bn";
}
function init(){
 const b=document.createElement("button");b.type="button";b.className="public-language-toggle";
 const header=document.querySelector(".header-inner");if(!header||header.querySelector(".public-language-toggle"))return;
 function update(){b.textContent=lang==="en"?"বাং/Eng":"Eng/বাং";b.setAttribute("aria-label",lang==="en"?"বাংলায় দেখুন":"View English labels");apply(document.body);}
 b.addEventListener("click",()=>{lang=lang==="en"?"bn":"en";try{localStorage.setItem(key,lang);}catch{}update();});
 const menu=header.querySelector(".mobile-menu-btn");header.insertBefore(b,menu||null);update();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
document.addEventListener("campusHeaderReady",init);
})();
