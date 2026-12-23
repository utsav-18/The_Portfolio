/* ===============================
   HOME HERO
   1. The entrance itself is CSS only (css/hero.css, "Load animation"): photo at 0s,
      headline and panel at 0.1s, number boxes at 0.3s, 0.06s apart. This script only
      follows that clock: it types the search text from 0.2s (0.8s), and runs the count-up.
      The numbers show lower values, wait 1s after the last box appears, then go up
      one box at a time, following the UPDATES list below (about 15s in all), and stop on
      their finals. Paused while the tab is hidden; jumps to the finals if the hero is
      scrolled off screen. Everything runs once per page load.
   2. On phones, keeps the floating WhatsApp button hidden while the hero is on screen.
================================ */
(function () {
  const hero = document.getElementById('home');
  if (!hero || !hero.classList.contains('sr-hero')) return;

  const root = document.documentElement;
  const textEl = hero.querySelector('.sr-search-text');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----- Count-up for the results row -----
  // Edit the timing here. Boxes are numbered in HTML order:
  //   0 = 4,820   1 = 3.6×   2 = 42%   3 = 26+
  // The final values are the text in the HTML (shown as-is without JS or with reduced
  // motion; screen readers read the hidden copy next to each one, never the moving number).
  const WAIT_MS = 1000;                          // start values hold this long after the boxes appear
  const START = ['4,731', '3.1×', '36%', '20+'];  // what each box shows first
  // One update at a time: [box, new value, gap in ms before it]. Gaps run one after another
  // after the wait: 1s + these gaps = about 15s in all. The last value of each box should be
  // its final; whatever is left over is set to the final at the end anyway.
  const UPDATES = [
    [0, '4,750',  600],  // +19
    [2, '38%',   1300],  // +2
    [1, '3.3×',   900],  // +0.2
    [3, '22+',   1450],  // +2
    [0, '4,781',  750],  // +31
    [2, '41%',   1150],  // +3
    [3, '23+',   1000],  // +1
    [1, '3.4×',  1400],  // +0.1
    [0, '4,795',  800],  // +14
    [3, '26+',   1250],  // +3
    [2, '42%',    950],  // +1
    [1, '3.6×',  1350],  // +0.2
    [0, '4,820', 1100],  // +25
  ];
  const ROLL_MS = 300;        // changed digits roll up
  const FLASH_MS = 600;       // the number goes from this colour back to its own
  const FLASH = '#FF8C00';

  // The entrance clock: 0 = when the photo's CSS animation started (the first paint of the hero)
  const photo = hero.querySelector('.sr-photo-img');
  const photoAnim = photo && photo.getAnimations ? photo.getAnimations().find(a => a.animationName === 'sr-photo-in') : null;
  const t0 = photoAnim && photoAnim.startTime !== null ? photoAnim.startTime : performance.now();
  const sinceT0 = () => performance.now() - t0;
  const TYPE_AT = 200, TYPE_MS = 800;         // search text: starts at 0.2s, takes 0.8s
  const BOXES_AT = 300, BOX_GAP = 60;         // number boxes: 0.3s, 0.06s apart (css/hero.css)

  // If this script runs late (slow network) and the boxes are already showing their finals,
  // there is no count-up: the numbers would have to go down first.
  const canCount = !reduceMotion && !!window.requestAnimationFrame && !!document.body.animate &&
    sinceT0() < BOXES_AT - 20;
  const isPhone = () => window.matchMedia('(max-width: 768px)').matches;
  const numberOf = text => parseFloat(text.replace(/[^\d.]/g, '')) || 0;

  const counters = (canCount ? Array.from(hero.querySelectorAll('.sr-stat-num')) : [])
    .map((el, i) => {
      const card = el.closest('.sr-stat');
      const final = el.textContent;
      const start = START[i] && numberOf(START[i]) <= numberOf(final) ? START[i] : final;
      return { el, card, final, shown: start,
        // width with the final number: phone boxes keep it the whole time, so nothing moves
        width: card ? card.getBoundingClientRect().width : 0 };
    });

  const lockWidths = canCount && isPhone();
  counters.forEach(c => {
    if (lockWidths && c.card && c.width) c.card.style.width = c.width + 'px';
    // start values go in while the boxes are still hidden, so the finals never flash first
    c.el.textContent = c.shown;
  });

  // Shows `text` in box c: only the characters that differ roll up (the old one rises and
  // fades out, the new one comes up from below), and the number flashes orange.
  function show(c, text) {
    const old = c.shown;
    c.shown = text;
    c.el.textContent = '';
    const rolls = [];
    for (let i = 0; i < text.length; i++) {
      const was = old.length === text.length ? old[i] : '';
      if (was === text[i]) { c.el.append(text[i]); continue; }
      const slot = document.createElement('span');
      slot.className = 'sr-ch';
      const inEl = document.createElement('span');
      inEl.className = 'sr-ch-in';
      inEl.textContent = text[i];
      slot.append(inEl);
      if (was) {
        const outEl = document.createElement('span');
        outEl.className = 'sr-ch-out';
        outEl.textContent = was;
        slot.append(outEl);
        rolls.push([outEl, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-0.5em)', opacity: 0 }]]);
      }
      rolls.push([inEl, [{ transform: 'translateY(0.5em)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }]]);
      c.el.append(slot);
    }
    rolls.forEach(([el, frames]) => el.animate(frames, { duration: ROLL_MS, easing: 'ease-out', fill: 'both' }));
    c.el.getAnimations().forEach(a => a.cancel());
    c.el.animate([{ color: FLASH }, { color: c.color }], { duration: FLASH_MS, easing: 'ease-out' });
  }

  let finished = false;
  let next = 0;         // index in UPDATES of the next update
  let timer = 0;
  let dueAt = 0;        // when the pending update is due (performance.now time)
  let remaining = 0;    // its time left while the tab is hidden
  let seen = null;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    if (seen) seen.disconnect();
    counters.forEach(c => {
      c.shown = c.final;
      c.el.textContent = c.final;
      if (lockWidths && c.card) c.card.style.width = '';
    });
  }

  // The one timer: waits `ms`, shows the next update, then waits for the one after it
  function schedule(ms) {
    dueAt = performance.now() + ms;
    timer = setTimeout(runNext, ms);
  }

  function runNext() {
    if (finished) return;
    const [box, text] = UPDATES[next++];
    const c = counters[box];
    // never down, never past the final
    if (c && numberOf(text) >= numberOf(c.shown) && numberOf(text) <= numberOf(c.final) && text !== c.shown) {
      show(c, text);
    }
    if (next < UPDATES.length) schedule(UPDATES[next][2]);
    else setTimeout(finish, FLASH_MS);   // everything lands on its final, then stays still
  }

  // Hidden tab: pause the pending update and keep its time left; resume on return
  function onVisibility() {
    if (finished) return;
    if (document.hidden) {
      clearTimeout(timer);
      remaining = Math.max(dueAt - performance.now(), 0);
    } else {
      schedule(remaining);
    }
  }

  function startCount() {
    if (!counters.length) return;
    counters.forEach(c => { c.color = getComputedStyle(c.el).color; });

    // when the last box appears (CSS), measured from now
    const shownAt = Math.max(BOXES_AT + (counters.length - 1) * BOX_GAP - sinceT0(), 0);

    if (!UPDATES.length) { finish(); return; }
    document.addEventListener('visibilitychange', onVisibility);
    schedule(shownAt + WAIT_MS + UPDATES[0][2]);
    if (document.hidden) onVisibility();

    // Hero scrolled off screen: jump to the finals
    if ('IntersectionObserver' in window) {
      seen = new IntersectionObserver(entries => {
        if (!entries[entries.length - 1].isIntersecting) finish();
      });
      seen.observe(hero);
    }
  }

  // ----- 1. Count-up, and typing at 0.2s -----
  startCount();

  if (reduceMotion || !textEl || !window.requestAnimationFrame) {
    hero.classList.add('sr-in');
  } else {
    const fullText = textEl.textContent;
    // late script: type whatever time is left, but never faster than 0.3s
    const typeMs = Math.max(TYPE_MS - Math.max(sinceT0() - TYPE_AT, 0), 300);
    let start = null;

    const step = now => {
      if (start === null) {
        start = now;
        textEl.textContent = '';
        hero.classList.add('sr-typing');
      }
      const progress = Math.min((now - start) / typeMs, 1);
      textEl.textContent = fullText.slice(0, Math.round(progress * fullText.length));
      if (progress < 1) requestAnimationFrame(step);
      else hero.classList.add('sr-in');
    };
    setTimeout(() => requestAnimationFrame(step), Math.max(TYPE_AT - sinceT0(), 0));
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
