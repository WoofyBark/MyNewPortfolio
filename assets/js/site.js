
/* =========================================
   WOOFYBARK — SHARED SITE JAVASCRIPT
   ========================================= */

"use strict";


/* =========================================
   HOMEPAGE ROTATING DESCRIPTIONS
   ========================================= */

const rotatingDescriptions = [
    "Local PuppyGirl",
    "Local Dog",
    "Local Developer"
];

const rotatingElement = document.getElementById(
    "rotating-description"
);

let rotatingIndex = 0;

function rotateDescription() {
    if (!rotatingElement) return;

    rotatingElement.style.opacity = "0";

    setTimeout(() => {
        rotatingIndex =
            (rotatingIndex + 1) % rotatingDescriptions.length;

        rotatingElement.textContent =
            rotatingDescriptions[rotatingIndex];

        rotatingElement.style.opacity = "1";
    }, 200);
}

if (
    rotatingElement &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
    rotatingElement.textContent = rotatingDescriptions[0];

    setInterval(rotateDescription, 3000);
}


/* =========================================
   ACTIVE NAVIGATION
   ========================================= */

function initialiseNavigation() {
    const currentPath = window.location.pathname;

    const dockItems = document.querySelectorAll(".dock-item");

    dockItems.forEach((item) => {
        const href = item.getAttribute("href");

        if (!href || href.startsWith("https://")) {
            return;
        }

        const targetPath = new URL(
            href,
            window.location.origin
        ).pathname;

        const isActive = targetPath === currentPath;

        item.classList.toggle("active", isActive);

        if (isActive) {
            item.setAttribute("aria-current", "page");
        } else {
            item.removeAttribute("aria-current");
        }
    });
}

initialiseNavigation();


/* =========================================
   EXTERNAL LINK SAFETY
   ========================================= */

document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    link.setAttribute("rel", "noopener noreferrer");
});


/* =========================================
   PAGE FADE-IN
   ========================================= */

if (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
    document.documentElement.classList.add("js-enabled");
}


/* =========================================
   DEBUGGING / SITE INFORMATION
   ========================================= */

console.info(
    "%cWoofyBark.wtf",
    "color: #b8a0ff; font-size: 20px; font-weight: bold;"
);

console.info(
    "Welcome to my dog bed of the web! 🐾"
);


/* =========================================
   INTENT-BASED PAGE PREFETCH
   ========================================= */

const prefetchedPages = new Set();
function prefetchPage(link) {
    if (!link || link.target === "_blank" || link.origin !== window.location.origin) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname === window.location.pathname || prefetchedPages.has(url.href)) return;
    prefetchedPages.add(url.href);
    const hint = document.createElement("link");
    hint.rel = "prefetch";
    hint.href = url.href;
    hint.as = "document";
    document.head.appendChild(hint);
}
document.querySelectorAll('a[href$=".html"]').forEach(link => {
    link.addEventListener("pointerenter", () => prefetchPage(link), { once: true, passive: true });
    link.addEventListener("focus", () => prefetchPage(link), { once: true });
});
