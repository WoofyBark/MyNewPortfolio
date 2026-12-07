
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
   DOCK KEYBOARD INTERACTION
   ========================================= */

function initialiseDockAccessibility() {
    const dockItems = document.querySelectorAll(".dock-item");

    dockItems.forEach((item) => {
        item.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") {
                return;
            }

            event.preventDefault();
            item.click();
        });
    });
}

initialiseDockAccessibility();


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
