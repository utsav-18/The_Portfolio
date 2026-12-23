/* ===============================
   LOGO TRAIN – SEAMLESS LOOP
================================ */

document.addEventListener("DOMContentLoaded", () => {
  const logoTrack = document.getElementById("logoTrainTrack");

  if (!logoTrack) return;

  // Prevent double duplication
  if (logoTrack.dataset.cloned === "true") return;

  const originalCells = Array.from(logoTrack.children);

  // Clone ONLY the original set once
  originalCells.forEach(cell => {
    const clone = cell.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    logoTrack.appendChild(clone);
  });

  // Mark as cloned to avoid re-run
  logoTrack.dataset.cloned = "true";

  // GPU hint for smooth animation
  logoTrack.style.willChange = "transform";
  logoTrack.style.transform = "translateZ(0)";

  // The logos are loading="lazy", but the strip clips them sideways, so the browser would only
  // load each one as it slides into view. When the strip comes within 800px of the screen,
  // load them all at once.
  const logos = logoTrack.querySelectorAll('img[loading="lazy"]');
  const loadAll = () => logos.forEach(img => { img.loading = "eager"; });
  if (!("IntersectionObserver" in window)) { loadAll(); return; }
  const near = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { loadAll(); near.disconnect(); }
  }, { rootMargin: "800px 0px" });
  near.observe(logoTrack.closest("section") || logoTrack);
});
