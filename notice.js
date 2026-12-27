/* =================================================
   AL-HARAMAIN DIGITAL
   NOTICE SYSTEM
================================================= */


/* ================================================
   ELEMENTS
================================================ */

const noticeList =
  document.getElementById("noticeList");

const noticeEmpty =
  document.getElementById("noticeEmpty");

const noticeSearch =
  document.getElementById("noticeSearch");



let allNotices = [];
let noticesLoaded = false;
// Read markers are local to this browser, not synchronized to an account.
const noticeReadKey = "campus-notices-read-v1";
function readNoticeIds() {
  try {
    const value = JSON.parse(localStorage.getItem(noticeReadKey) || "[]");
    return new Set(Array.isArray(value) ? value.filter(id => typeof id === "string") : []);
  } catch { return new Set(); }
}
const readIds = readNoticeIds();
function markNoticeRead(id) {
  readIds.add(id);
  try { localStorage.setItem(noticeReadKey, JSON.stringify([...readIds].slice(-1000))); } catch { /* storage unavailable */ }
}



/* ================================================
   LOAD HEADER
================================================ */

async function loadHeader() {

  const header =
    document.getElementById("header");

  if (!header) return;


  try {

    const response =
      await fetch("header.html");

    header.innerHTML =
      await response.text();


    const menuBtn =
      header.querySelector(".menu-btn");

    const navLinks =
      header.querySelector(".nav-links");


    if (menuBtn && navLinks) {

      menuBtn.addEventListener(
        "click",
        () => {

          const open =
            navLinks.classList.toggle("open");

          menuBtn.setAttribute(
            "aria-expanded",
            open
          );

          menuBtn.classList.toggle("active", open);

        }
      );


      navLinks
        .querySelectorAll("a")
        .forEach(link => {

          link.addEventListener(
            "click",
            () => {

              navLinks
                .classList
                .remove("open");

              menuBtn.classList.remove("active");

            }
          );

        });

    }

  } catch (error) {

    console.error(
      "Header Error:",
      error
    );

  }

}



/* ================================================
   LOAD FOOTER
================================================ */

async function loadFooter() {

  const footer =
    document.getElementById("footer");

  if (!footer) return;


  try {

    const response =
      await fetch("footer.html");

    footer.innerHTML =
      await response.text();


  } catch (error) {

    console.error(
      "Footer Error:",
      error
    );

  }

}



/* ================================================
   LOAD NOTICES
================================================ */

async function loadNotices() {

  if (!window.noticeDB) {

    showEmpty("নোটিশ লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন।");

    return;

  }


  try {

    const {
      collection,
      getDocs,
      query,
      orderBy
    } = await import(
      "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js"
    );


    const noticeQuery =
      query(
        collection(
          window.noticeDB,
          "notices"
        ),
        orderBy(
          "createdAt",
          "desc"
        )
      );


    const snapshot =
      await getDocs(
        noticeQuery
      );


    allNotices = [];


    snapshot.forEach(doc => {

      allNotices.push({

        id: doc.id,

        ...doc.data()

      });

    });


    noticesLoaded = true;
    applyNoticeFilters();


  } catch (error) {

    console.error(
      "Notice Loading Error:",
      error
    );


    /*
      যদি database-এ notice collection
      এখনো না থাকে, website ভেঙে যাবে না।
    */

    showEmpty("নোটিশ লোড করা যায়নি। পরে আবার চেষ্টা করুন।");

  }

}



/* ================================================
   RENDER NOTICES
================================================ */

function renderNotices(notices) {

  noticeList.innerHTML = "";


  if (!notices.length) {

    showEmpty(document.getElementById("noticeUnreadOnly")?.checked ? "কোনো অপঠিত নোটিশ পাওয়া যায়নি।" : noticeSearch.value.trim() ? "অনুসন্ধানে কোনো নোটিশ পাওয়া যায়নি।" : "বর্তমানে প্রদর্শনের জন্য কোনো নোটিশ নেই।");

    return;

  }


  noticeEmpty.hidden = true;


  notices.forEach(notice => {

    const card =
      document.createElement("article");


    card.className =
      "notice-page-card";


    if (notice.important === true) {

      card.classList.add(
        "important"
      );

    }


    const date =
      formatDate(
        notice.createdAt ||
        notice.date
      );


    card.innerHTML = `

      <div class="notice-date-box">

        <strong>
          ${date.day}
        </strong>

        <span>
          ${date.month}
        </span>

      </div>


      <div class="notice-page-content">

        ${
          notice.important === true
          ? `
            <span class="important-label">
              গুরুত্বপূর্ণ
            </span>
          `
          : ""
        }


        <h2>
          ${escapeHTML(
            notice.title ||
            "নোটিশ"
          )}
        </h2>


        <p>
          ${escapeHTML(
            notice.description ||
            notice.text ||
            ""
          )}
        </p>


        <div class="notice-meta">

          প্রকাশের তারিখ:
          ${date.full}

        </div>

      </div>

    `;


    const readButton = document.createElement("button");
    readButton.type = "button";
    readButton.textContent = readIds.has(notice.id) ? "পঠিত" : "পঠিত হিসেবে চিহ্নিত করুন";
    readButton.disabled = readIds.has(notice.id);
    readButton.addEventListener("click", () => {
      markNoticeRead(notice.id);
      readButton.textContent = "পঠিত";
      readButton.disabled = true;
      if (document.getElementById("noticeUnreadOnly")?.checked) applyNoticeFilters();
    });
    card.querySelector(".notice-page-content").appendChild(readButton);
    noticeList.appendChild(card);

  });

}



/* ================================================
   SEARCH
================================================ */

const unreadOnly = document.getElementById("noticeUnreadOnly");
function applyNoticeFilters() {
  if (!noticesLoaded) return;
  const search = noticeSearch.value.trim().toLowerCase();
  const filtered = allNotices.filter(notice => {
    if (unreadOnly && unreadOnly.checked && readIds.has(notice.id)) return false;
    return !search || [notice.title, notice.description || notice.text].some(
      value => String(value || "").toLowerCase().includes(search)
    );
  });
  renderNotices(filtered);
}
noticeSearch.addEventListener("input", applyNoticeFilters);
if (unreadOnly) unreadOnly.addEventListener("change", applyNoticeFilters);


/* ================================================
   DATE FORMAT
================================================ */

function formatDate(value) {

  let date;


  if (
    value &&
    typeof value.toDate === "function"
  ) {

    date = value.toDate();

  }

  else if (value) {

    date = new Date(value);

  }

  else {

    date = new Date();

  }


  if (Number.isNaN(date.getTime())) {
    return { day: "—", month: "", full: "তারিখ পাওয়া যায়নি" };
  }

  const months = [

    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর"

  ];


  return {

    day:
      date.getDate(),

    month:
      months[
        date.getMonth()
      ],

    full:
      `${date.getDate()} ${
        months[date.getMonth()]
      } ${date.getFullYear()}`

  };

}



/* ================================================
   HTML SECURITY
================================================ */

function escapeHTML(value) {

  return String(value)

    .replace(
      /&/g,
      "&amp;"
    )

    .replace(
      /</g,
      "&lt;"
    )

    .replace(
      />/g,
      "&gt;"
    )

    .replace(
      /"/g,
      "&quot;"
    )

    .replace(
      /'/g,
      "&#039;"
    );

}



/* ================================================
   EMPTY
================================================ */

function showEmpty(message = "বর্তমানে প্রদর্শনের জন্য কোনো নোটিশ নেই।") {

  noticeList.innerHTML = "";
  const heading = noticeEmpty.querySelector("h3");
  if (heading) heading.textContent = message.includes("যায়নি") || message.includes("যাচ্ছে না") ? "নোটিশ প্রদর্শন" : "কোনো নোটিশ পাওয়া যায়নি";
  const description = noticeEmpty.querySelector("p");
  if (description) description.textContent = message;
  noticeEmpty.hidden = false;

}



/* ================================================
   START
================================================ */

(async function () {

  await loadHeader();

  await loadFooter();

  await loadNotices();

  // Apply a search already entered while notices were loading.
  if (noticeSearch.value.trim()) noticeSearch.dispatchEvent(new Event("input"));

})();
