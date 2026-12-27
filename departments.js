/* =================================================
   AL-HARAMAIN DIGITAL — PUBLIC DEPARTMENT LIST
================================================= */

const departmentList = document.getElementById("departmentList");

const defaultDepartments = [
  { icon: "📖", name: "নূরানী বিভাগ", description: "শুদ্ধভাবে কুরআন শিক্ষা ও প্রাথমিক দ্বীনি শিক্ষার ব্যবস্থা।" },
  { icon: "📗", name: "নাজেরা বিভাগ", description: "শুদ্ধ তিলাওয়াত ও নিয়মিত কুরআন পাঠের জন্য বিশেষ শিক্ষা কার্যক্রম।" },
  { icon: "📕", name: "হিফজ বিভাগ", description: "পবিত্র কুরআন হিফজ করার জন্য পরিকল্পিত ও নিয়মিত শিক্ষা ব্যবস্থা।" },
  { icon: "📚", name: "কিতাব বিভাগ", description: "ইসলামী জ্ঞান ও প্রয়োজনীয় কিতাবি শিক্ষার সমন্বিত কার্যক্রম।" }
];

async function loadHeader() {
  const header = document.getElementById("header");
  if (!header) return;
  try {
    const response = await fetch("header.html");
    header.innerHTML = await response.text();
    const menuBtn = header.querySelector(".menu-btn");
    const navLinks = header.querySelector(".nav-links");
    if (menuBtn && navLinks) {
      menuBtn.addEventListener("click", () => {
        const open = navLinks.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.classList.toggle("active", open);
      });
      navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.classList.remove("active");
      }));
    }
  } catch (error) {
    console.error("Header Error:", error);
  }
}

async function loadFooter() {
  const footer = document.getElementById("footer");
  if (!footer) return;
  try {
    const response = await fetch("footer.html");
    footer.innerHTML = await response.text();
  } catch (error) {
    console.error("Footer Error:", error);
  }
}

async function loadDepartments() {
  try {
    const { collection, getDocs } = await import(
      "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js"
    );
    const snapshot = await getDocs(collection(window.departmentDB, "departments"));

    if (snapshot.empty) {
      renderDepartments(defaultDepartments);
      return;
    }

    const departments = snapshot.docs
      .map((item) => ({ id: item.id, ...item.data() }))
      .filter((item) => item.active !== false)
      .sort((a, b) => {
        const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
        const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
        return orderA - orderB || String(a.name || "").localeCompare(String(b.name || ""), "bn");
      });

    renderDepartments(departments);
  } catch (error) {
    console.error("Department Error:", error);
    renderDepartments(defaultDepartments);
  }
}

function renderDepartments(departments) {
  departmentList.replaceChildren();
  if (!departments.length) {
    const empty = document.createElement("p");
    empty.className = "department-loading";
    empty.textContent = "বর্তমানে কোনো বিভাগ প্রকাশিত নেই।";
    departmentList.append(empty);
    return;
  }

  for (const department of departments) {
    const card = document.createElement("article");
    card.className = "department-card";
    const icon = document.createElement("div");
    icon.className = "department-icon";
    icon.textContent = department.icon || "📚";
    const heading = document.createElement("h3");
    heading.textContent = department.name || "শিক্ষা বিভাগ";
    const description = document.createElement("p");
    description.textContent = department.description || "";
    card.append(icon, heading, description);
    departmentList.append(card);
  }
}

(async () => {
  await loadHeader();
  await loadFooter();
  await loadDepartments();
})();
