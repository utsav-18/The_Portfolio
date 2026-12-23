/* ===============================
   CASE STUDIES
   1. The full dashboard screenshot (data-full) opens over the page: on phones from
      "Tap to enlarge", on desktop (769px and up) by clicking the image, as before.
      It opens fitted to the screen; pinch to zoom, or tap the image to see it at full
      size and pan around (tap again to fit). Close with ×, Escape or a tap outside.
   2. "How we did it" (<details>) opens and closes smoothly in 0.3s; the + becomes −.
      With reduced motion it simply opens and closes.
================================ */
(function () {
  const section = document.getElementById('case-studies');
  if (!section) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----- 1. Full-screen image viewer -----
  const buttons = Array.from(section.querySelectorAll('.case-zoom[data-full]'));

  if (buttons.length && typeof HTMLDialogElement === 'function') {
    const root = document.documentElement;
    let viewer = null;
    let stage = null;
    let big = null;
    let opener = null;

    const build = () => {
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

      // Tap outside the image (the dark area): close. Tap the image: fit <-> full size.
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
    };

    // Full size, keeping the tapped point under the finger
    const toggleZoom = e => {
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
    };

    // `from` is the button, or on desktop the image box (its button holds the data)
    const open = from => {
      const btn = from.classList.contains('case-zoom') ? from : from.querySelector('.case-zoom');
      if (!btn) return;
      if (!viewer) build();
      opener = from;
      big.width = Number(btn.dataset.width) || 0;
      big.height = Number(btn.dataset.height) || 0;
      big.alt = btn.dataset.alt || '';
      big.src = btn.dataset.full;
      root.classList.add('cs-viewer-open');
      viewer.showModal();
      stage.scrollTo(0, 0);
    };

    buttons.forEach(btn => btn.addEventListener('click', () => open(btn)));

    // Desktop: the image itself is the control (the button is hidden there)
    const desktop = window.matchMedia('(min-width: 769px)');
    const items = buttons.map(btn => ({ btn, media: btn.closest('.case-media') })).filter(x => x.media);

    const setMode = () => {
      items.forEach(({ btn, media }) => {
        if (desktop.matches) {
          media.setAttribute('role', 'button');
          media.setAttribute('tabindex', '0');
          media.setAttribute('aria-label', 'Open full screen: ' + (btn.dataset.alt || 'image'));
        } else {
          media.removeAttribute('role');
          media.removeAttribute('tabindex');
          media.removeAttribute('aria-label');
        }
      });
    };

    items.forEach(({ btn, media }) => {
      media.addEventListener('click', e => {
        if (desktop.matches && !btn.contains(e.target)) open(media);
      });
      media.addEventListener('keydown', e => {
        if (desktop.matches && e.target === media && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          open(media);
        }
      });
    });

    setMode();
    if (desktop.addEventListener) desktop.addEventListener('change', setMode);
    else if (desktop.addListener) desktop.addListener(setMode);
  }

  // ----- 2. "How we did it" -----
  const DURATION = 300;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  section.querySelectorAll('details.case-more').forEach(details => {
    const summary = details.querySelector('summary');
    const body = details.querySelector('.case-more-body');
    if (!summary || !body || reduceMotion || !body.animate) return;

    let anim = null;

    summary.addEventListener('click', e => {
      e.preventDefault();
      const opening = !details.open || details.classList.contains('is-closing');
      // where it is now: 0 when closed (Chrome still reports the hidden body's full height), mid-way during an animation
      const from = details.open ? body.getBoundingClientRect().height : 0;
      if (anim) anim.cancel();

      if (opening) {
        details.classList.remove('is-closing');
        details.open = true;
        const to = body.scrollHeight;
        anim = body.animate([{ height: from + 'px', opacity: from ? 1 : 0 }, { height: to + 'px', opacity: 1 }],
          { duration: DURATION, easing: EASE });
      } else {
        details.classList.add('is-closing');                // the − turns back into + right away
        anim = body.animate([{ height: from + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
          { duration: DURATION, easing: EASE });
      }

      anim.onfinish = () => {
        anim = null;
        if (!opening) {
          details.open = false;
          details.classList.remove('is-closing');
        }
      };
    });
  });
})();
