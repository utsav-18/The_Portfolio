/* ===============================
   HOME HERO
   1. Types the search text in 1.2s, then fades in the photo and card (.sr-in).
      Desktop: the results row appears with the card. Phones: after the photo, the four
      number cards appear 0.1s apart. The numbers show lower values, wait 2s, then step
      up together to their finals: 10 steps, 0.5s apart. Everything runs once per page load.
   2. On phones, keeps the floating WhatsApp button hidden while the hero is on screen.
================================ */
(function () {
  const hero = document.getElementById('home');
  if (!hero || !hero.classList.contains('sr-hero')) return;

  const root = document.documentElement;
  const textEl = hero.querySelector('.sr-search-text');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----- Count-up for the results row -----
  // Speed: change these three.
  const WAIT_MS = 2000;    // the start values stay this long after the boxes appear
  const STEP_MS = 500;     // time between steps (even speed, no easing)
  const STEPS = 10;        // steps from the start value to the final value

  // The final numbers are the text in the HTML (shown as-is without JS or with reduced
  // motion; screen readers read the hidden copy next to each one, never the moving number).
  // Each number starts STEPS steps below its final value and goes up one step at a time;
  // its step is the largest of 0.1 / 1 / 10 / 100 ... (no finer than its decimals) that fits
  // STEPS times below the final: 26+ from 16+ by 1, 3.6x from 2.6x by 0.1, 4,820 from 3,820
  // by 100. All numbers step together and land on their finals on the last step. Once per load.
  const canCount = !reduceMotion && !!window.requestAnimationFrame;
  const isPhone = () => window.matchMedia('(max-width: 768px)').matches;

  // "12,456+" -> {prefix: '', value: 12456, decimals: 0, suffix: '+'}
  function parseFinal(text) {
    const m = text.trim().match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    const digits = m[2].replace(/,/g, '');
    const dot = digits.indexOf('.');
    return { prefix: m[1], value: parseFloat(digits), decimals: dot < 0 ? 0 : digits.length - dot - 1,
             commas: m[2].indexOf(',') >= 0, suffix: m[3] };
  }

  // Values are counted in whole "units" of the last decimal (3.6 -> 36 tenths), so
  // the shown value is always exact (never 3.5999)
  function stepPlan(value, decimals) {
    const scale = Math.pow(10, decimals);
    const finalUnits = Math.round(value * scale);
    let stepUnits = 1;
    while (stepUnits * 10 * STEPS < finalUnits) stepUnits *= 10;
    return { scale, finalUnits, stepUnits };
  }

  const counters = (canCount ? Array.from(hero.querySelectorAll('.sr-stat-num')) : [])
    .map(el => {
      const parsed = parseFinal(el.textContent);
      if (!parsed) return null;
      const card = el.closest('.sr-stat');
      return Object.assign(parsed, stepPlan(parsed.value, parsed.decimals), { el, card, final: el.textContent,
        // width with the final number: phone boxes keep it the whole time, so nothing moves
        width: card ? card.getBoundingClientRect().width : 0 });
    })
    .filter(Boolean);

  // The value after `step` steps (0 = start value, STEPS = final value)
  const valueAt = (c, step) => Math.max(c.finalUnits - (STEPS - step) * c.stepUnits, 0) / c.scale;

  const format = (c, value) => c.prefix + value.toLocaleString('en-US', {
    minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals, useGrouping: c.commas }) + c.suffix;

  const lockWidths = canCount && isPhone();
  counters.forEach(c => {
    if (lockWidths && c.card && c.width) c.card.style.width = c.width + 'px';
    // start values go in while the boxes are still hidden, so the finals never flash first
    c.el.textContent = format(c, valueAt(c, 0));
  });

  // Each new value fades from half to full opacity: no movement or size change
  const fadeIn = el => {
    if (el.animate) el.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  };

  let finished = false;
  let frame = 0;
  let safety = 0;

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    clearTimeout(safety);
    document.removeEventListener('visibilitychange', onVisibility);
    counters.forEach(c => {
      c.el.textContent = c.final;
      if (lockWidths && c.card) c.card.style.width = '';
    });
  }

  // A hidden tab pauses frames: jump straight to the finals, so they are there on return
  function onVisibility() {
    if (document.hidden) finish();
  }

  // Phones: the photo fades in (0.7s), then the boxes appear 0.1s apart
  const PHOTO_MS = 700;
  const CARD_GAP_MS = 100;

  function startCount() {
    if (!counters.length) return;
    document.addEventListener('visibilitychange', onVisibility);
    if (document.hidden) { finish(); return; }

    // when the boxes appear (the last one on phones), measured from now
    let shownAt = 0;
    if (isPhone()) {
      counters.forEach((c, i) => {
        setTimeout(() => { if (c.card) c.card.classList.add('sr-stat-in'); }, PHOTO_MS + i * CARD_GAP_MS);
      });
      shownAt = PHOTO_MS + (counters.length - 1) * CARD_GAP_MS;
    } else {
      counters.forEach(c => { if (c.card) c.card.classList.add('sr-stat-in'); });
    }

    // Runs on the clock, whether or not the hero is on screen; the timer is a backstop.
    // Step n (1 to STEPS) is shown STEP_MS x n after the wait ends.
    const begin = performance.now() + shownAt + WAIT_MS;
    safety = setTimeout(finish, shownAt + WAIT_MS + STEPS * STEP_MS + 250);
    let shownStep = 0;
    const tick = now => {
      if (finished) return;
      const step = Math.min(Math.floor((now - begin) / STEP_MS), STEPS);
      if (step > shownStep) {
        shownStep = step;
        counters.forEach(c => { c.el.textContent = format(c, valueAt(c, step)); fadeIn(c.el); });
        if (step === STEPS) { finish(); return; }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  // ----- 1. Type, then reveal -----
  function reveal() {
    hero.classList.add('sr-in');
    startCount();
  }

  if (reduceMotion || !textEl || !window.requestAnimationFrame) {
    reveal();
  } else {
    const fullText = textEl.textContent;
    const TYPE_MS = 1200;
    let start = null;

    textEl.textContent = '';
    hero.classList.add('sr-typing');

    const step = now => {
      if (start === null) start = now;
      const progress = Math.min((now - start) / TYPE_MS, 1);
      textEl.textContent = fullText.slice(0, Math.round(progress * fullText.length));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        reveal();
      }
    };
    requestAnimationFrame(step);
  }

  // ----- 2. Floating WhatsApp button (hidden by CSS on phones until past the hero) -----
  const popup = document.querySelector('.wa-popup');

  if (!('IntersectionObserver' in window)) {
    root.classList.add('sr-past-hero');
    return;
  }

  new IntersectionObserver(entries => {
    const onScreen = entries[entries.length - 1].isIntersecting;
    root.classList.toggle('sr-past-hero', !onScreen);
    if (onScreen && popup && window.matchMedia('(max-width: 768px)').matches) {
      popup.classList.remove('active');
    }
  }).observe(hero);
})();
