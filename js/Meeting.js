document.addEventListener("DOMContentLoaded", function () {

  // Scroll reveal for .vm-item is handled by js/reveal.js

  // ===== Mobile Swipe Fix =====
  const vmGrid = document.querySelector(".vm-grid");

  if (vmGrid) {

    // Enable native touch scrolling
    vmGrid.style.overflowX = "auto";
    vmGrid.style.webkitOverflowScrolling = "touch";

    // Allow horizontal swipe without blocking
    vmGrid.addEventListener("touchmove", function (e) {
      e.stopPropagation();
    }, { passive: true });

  }

});
