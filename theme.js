/* =========================================================
   AL-HARAMAIN LIGHT / DARK THEME
   Saves the visitor's choice on this device.
========================================================= */
(() => {
    "use strict";

    const button = document.getElementById("themeToggle");
    if (!button) return;

    const icon = button.querySelector("i");
    const label = button.querySelector("span");
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    function applyTheme(theme) {
        const isDark = theme === "dark";

        document.body.dataset.theme = isDark ? "dark" : "light";
        button.setAttribute("aria-pressed", String(isDark));
        button.setAttribute(
            "aria-label",
            isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"
        );
        button.title = isDark ? "লাইট মোড" : "ডার্ক মোড";

        if (icon) {
            icon.className = isDark
                ? "fa-solid fa-sun"
                : "fa-solid fa-moon";
        }

        if (label) {
            label.textContent = isDark ? "Light" : "Dark";
        }

        if (metaTheme) {
            metaTheme.setAttribute(
                "content",
                isDark ? "#101b17" : "#0d5c46"
            );
        }
    }

    let savedTheme = "light";

    try {
        savedTheme = localStorage.getItem("alharamain-theme") || "light";
    } catch (error) {
        // Theme still works for the current page if storage is unavailable.
    }

    applyTheme(savedTheme);

    button.addEventListener("click", () => {
        const nextTheme =
            document.body.dataset.theme === "dark" ? "light" : "dark";

        applyTheme(nextTheme);

        try {
            localStorage.setItem("alharamain-theme", nextTheme);
        } catch (error) {
            // Ignore storage restrictions; current-page theme remains active.
        }
    });
})();
