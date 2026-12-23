/* ===============================
   SCROLL REVEAL (shared)
   One IntersectionObserver for every reveal element on the page.
   Each element gets its existing reveal class once (.visible, or .animate
   for roadmap connectors) and is then no longer watched. The motion itself
   (fade in, 24px up, 0.7s) is the revealUp keyframe in css/homePage.css.
================================ */
(function () {
  const targets = Array.from(document.querySelectorAll(
    '.reveal, .reveal-lp, .vm-item, [data-animate], .network-pro-card, .step-container'
  ));
  if (!targets.length) return;

  function show(el) {
    // Roadmap steps: pin, card and connector have their own reveal classes
    if (el.classList.contains('step-container')) {
      el.querySelectorAll('.step-number-badge, .step-card').forEach(part => part.classList.add('visible'));
      el.querySelectorAll('.connector-path').forEach(part => part.classList.add('animate'));
    }
    el.classList.add('visible');
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach(show);
    return;
  }

  // Items that enter together (a grid row) follow each other by 80ms
  const STAGGER_S = 0.08;
  const MAX_STEPS = 4;
  let firstPending = 0; // targets are in page order; everything before this index is shown

  function reveal(el, delay) {
    if (el.classList.contains('visible')) return;
    observer.unobserve(el);
    el.style.animationDelay = delay;
    show(el);
  }

  // Anything earlier in the page that is still hidden was skipped by a fast
  // jump (anchor link, scrollbar drag): show it so it's never left invisible.
  function revealEarlier(el) {
    const index = targets.indexOf(el);
    for (let i = firstPending; i < index; i++) reveal(targets[i], '0s');
    while (firstPending < targets.length && targets[firstPending].classList.contains('visible')) firstPending++;
  }

  // On phones some rows (meetings, networking) scroll sideways. Cards that are
  // off to the side can't intersect, so show the whole row together and start
  // loading its photos now rather than mid-swipe.
  function revealRow(el) {
    const row = el.parentElement;
    if (!row || row.scrollWidth <= row.clientWidth + 1) return;
    const overflowX = getComputedStyle(row).overflowX;
    if (overflowX !== 'auto' && overflowX !== 'scroll') return;
    Array.prototype.forEach.call(row.children, card => reveal(card, el.style.animationDelay));
    row.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
  }

  const observer = new IntersectionObserver(entries => {
    let step = 0;
    entries.forEach(entry => {
      const el = entry.target;
      // Already scrolled past on load (e.g. opened at an anchor): show without waiting
      const above = entry.boundingClientRect.bottom <= 0;
      if (!entry.isIntersecting && !above) return;

      revealEarlier(el);
      reveal(el, entry.isIntersecting ? Math.min(step++, MAX_STEPS) * STAGGER_S + 's' : '0s');
      revealRow(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  targets.forEach(el => observer.observe(el));
})();
