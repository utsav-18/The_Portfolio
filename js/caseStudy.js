/* ===============================
   CASE STUDIES: full-screen image viewer
   Tap (or click, or Enter/Space on) a dashboard image to open it full screen.
   It opens fitted to the screen; tap the image to see it at full size and pan around,
   tap again to fit. Close with the × button, Escape, or a tap outside the image.
================================ */
(function () {
  const section = document.getElementById('case-studies');
  if (!section || typeof HTMLDialogElement !== 'function') return;

  const media = Array.from(section.querySelectorAll('.case-media'));
  if (!media.length) return;

  const root = document.documentElement;
  let viewer = null;
  let stage = null;
  let big = null;
  let opener = null;

  function build() {
    viewer = document.createElement('dialog');
    viewer.className = 'cs-viewer';
    viewer.setAttribute('aria-label', 'Dashboard image');

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'cs-viewer-close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';
    close.addEventListener('click', () => viewer.close());

    stage = document.createElement('div');
    stage.className = 'cs-viewer-stage';
    big = document.createElement('img');
    big.className = 'cs-viewer-img';
    big.decoding = 'async';
    stage.append(big);
    viewer.append(close, stage);
    document.body.append(viewer);

    // Tap outside the image (on the dark area): close. Tap the image: fit <-> full size.
    viewer.addEventListener('click', e => {
      if (e.target === big) toggleZoom(e);
      else if (e.target === stage || e.target === viewer) viewer.close();
    });

    // Escape closes the dialog by itself; tidy up however it closes
    viewer.addEventListener('close', () => {
      root.classList.remove('cs-viewer-open');
      viewer.classList.remove('is-zoomed');
      big.removeAttribute('src');
      if (opener) opener.focus({ preventScroll: true });
      opener = null;
    });
  }

  // Full size, keeping the tapped point under the finger
  function toggleZoom(e) {
    const zoomIn = !viewer.classList.contains('is-zoomed');
    const r = big.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    viewer.classList.toggle('is-zoomed', zoomIn);
    if (zoomIn) {
      const z = big.getBoundingClientRect();
      stage.scrollLeft += z.left + fx * z.width - e.clientX;
      stage.scrollTop += z.top + fy * z.height - e.clientY;
    }
  }

  function open(item) {
    const img = item.querySelector('img');
    if (!img) return;
    if (!viewer) build();
    opener = item;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    root.classList.add('cs-viewer-open');
    viewer.showModal();
    stage.scrollTo(0, 0);
  }

  media.forEach(item => {
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    const img = item.querySelector('img');
    item.setAttribute('aria-label', 'Open full screen: ' + (img && img.alt ? img.alt : 'image'));
    item.addEventListener('click', () => open(item));
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(item);
      }
    });
  });
})();
