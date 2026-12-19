/* =========================================================
   AL-HARAMAIN SHARED PAGE UTILITIES
   Loads reusable header/footer and small UI helpers.
========================================================= */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  ensureThemeAssets();
  loadSharedComponent("header.html", "#header").then(() => { bindMobileNavigation(); injectPageBreadcrumb(); const language = document.createElement("script"); language.src = "public-language.js"; document.body.appendChild(language); });
  loadSharedComponent("footer.html", "#footer").then(updateFooterYear);
  initBackToTop();
  initPageLoader();
  registerServiceWorker();
});

/* Load a shared HTML partial safely and report missing files. */
async function loadSharedComponent(file, selector) {
  const target = document.querySelector(selector);
  if (!target) return;

  try {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    target.innerHTML = await response.text();
    target.querySelectorAll("img").forEach((image) => {
      image.addEventListener("error", () => { image.src = ""; }, { once: true });
    });
  } catch (error) {
    console.error("Shared component could not be loaded:", error);
  }
}

/* Scripts inserted with innerHTML do not execute, so bind menu events here. */
function bindMobileNavigation() {
  const header = document.querySelector("#header");
  const menuButton = header?.querySelector(".menu-btn");
  const navigation = header?.querySelector(".nav-links");
  if (!menuButton || !navigation) return;

  menuButton.addEventListener("click", () => {
    const isOpen = navigation.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.classList.toggle("active", isOpen);
    menuButton.setAttribute("aria-label", isOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন");
    document.body.classList.toggle("menu-open", isOpen);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.classList.remove("active");
      menuButton.setAttribute("aria-label", "মেনু খুলুন");
      document.body.classList.remove("menu-open");
    });
  });
}

/* Keep footer copyright year current. */
function updateFooterYear() {
  const year = document.querySelector("#currentYear, #year");
  if (year) year.textContent = String(new Date().getFullYear());
}

/* Back-to-top button is optional; pages without it remain unaffected. */
function initBackToTop() {
  const button = document.getElementById("backToTop");
  if (!button) return;

  const updateVisibility = () => {
    button.classList.toggle("show", window.scrollY > 300);
  };

  window.addEventListener("scroll", updateVisibility, { passive: true });
  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  updateVisibility();
}

/* Never leave a decorative loader covering the page. */
function initPageLoader() {
  const loader = document.getElementById("pageLoader");
  if (!loader) return;

  const hideLoader = () => {
    loader.classList.add("is-hidden");
    window.setTimeout(() => {
      loader.hidden = true;
      loader.style.display = "none";
    }, 350);
  };

  if (document.readyState === "complete") {
    hideLoader();
  } else {
    window.addEventListener("load", hideLoader, { once: true });
  }

  // Fallback for slow third-party resources.
  window.setTimeout(hideLoader, 2500);
}

/* Register the site worker on secure origins only. */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:") return;
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.warn("Offline support unavailable:", error);
  });
}


/* Load shared theme assets on pages that use the reusable app shell. */
function ensureThemeAssets() {
  if (!document.querySelector('link[href="theme.css"]')) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "theme.css";
    document.head.appendChild(stylesheet);
  }
  if (!document.querySelector('script[src="theme.js"]')) {
    const script = document.createElement("script");
    script.src = "theme.js";
    script.defer = true;
    document.body.appendChild(script);
  }
}


/* Add a consistent breadcrumb to shared-shell content pages that do not
   already provide their own breadcrumb. The homepage and portal pages keep
   their purpose-built navigation. */
function injectPageBreadcrumb() {
  if (!document.querySelector("#header") || location.pathname.endsWith("/index.html") || location.pathname === "/") return;
  if (document.querySelector('nav[aria-label="Breadcrumb"], .page-content p a')) return;
  const main = document.querySelector("main");
  if (!main) return;
  const title = (document.title || "পৃষ্ঠা").split("|")[0].trim();
  const nav = document.createElement("nav");
  nav.className = "campus-breadcrumb";
  nav.setAttribute("aria-label", "Breadcrumb");
  const home = document.createElement("a");
  home.href = "index.html";
  home.textContent = "হোম";
  const separator = document.createElement("span");
  separator.setAttribute("aria-hidden", "true");
  separator.textContent = "›";
  const current = document.createElement("span");
  current.setAttribute("aria-current", "page");
  current.textContent = title;
  nav.append(home, separator, current);
  main.before(nav);
}
