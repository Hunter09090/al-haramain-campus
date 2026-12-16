/* Shared Light / Dark Theme — supports asynchronously loaded headers. */
(() => {
  "use strict";
  const STORAGE_KEY = "alharamain-theme";

  function readTheme() {
    try { return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light"; }
    catch (error) { return "light"; }
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    document.body.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#101b17" : "#0d5c46";

    const button = document.getElementById("themeToggle");
    if (!button) return;
    const icon = button.querySelector("i");
    const label = button.querySelector("span");
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন");
    button.title = dark ? "লাইট মোড" : "ডার্ক মোড";
    if (icon) icon.className = dark ? "fa-solid fa-sun" : "fa-solid fa-moon";
    if (label) label.textContent = dark ? "Light" : "Dark";
  }

  function bindThemeButton() {
    const button = document.getElementById("themeToggle");
    if (!button || button.dataset.themeBound === "true") return;
    button.dataset.themeBound = "true";
    applyTheme(readTheme());
    button.addEventListener("click", () => {
      const next = document.body.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(STORAGE_KEY, next); }
      catch (error) { /* Current-page theme still works. */ }
    });
  }

  applyTheme(readTheme());
  bindThemeButton();
  new MutationObserver(bindThemeButton).observe(document.documentElement, { childList: true, subtree: true });
})();
