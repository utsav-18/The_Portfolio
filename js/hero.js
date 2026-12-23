/* ===============================
   HOME HERO
   1. Types the search text in 1.2s, then fades in the photo and card (.sr-in).
      Desktop: as the card appears, the results row counts up (all four together).
      Phones: after the photo, the four number cards appear 0.1s apart and each
      number counts up as its card appears. Everything runs once per page load.
   2. On phones, keeps the floating WhatsApp button hidden while the hero is on screen.
================================ */
(function () {
  const hero = document.getElementById('home');
  if (!hero || !hero.classList.contains('sr-hero')) return;

  const root = document.documentElement;
  const textEl = hero.querySelector('.sr-search-text');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----- Count-up for the results row -----
  // The final numbers are in the HTML (shown as-is without JS or with reduced motion).
  // Each counts from 40% of its value to the final value: 1.8s, all together, easing out.
  const COUNT_MS = 1800;
  const COUNT_FROM = 0.4;
  const canCount = !reduceMotion && !!window.requestAnimationFrame;
  const format = (value, decimals) =>
    value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const counters = (canCount ? Array.from(hero.querySelectorAll('.sr-stat-num[data-count]')) : [])
    .map(el => {
      const to = parseFloat(el.dataset.count);
      const card = el.closest('.sr-stat');
      return { el, card, to, from: to * COUNT_FROM, decimals: parseInt(el.dataset.decimals, 10) || 0,
               suffix: el.dataset.suffix || '', final: el.textContent,
               // width with the final number, so a phone card can keep it while counting
               width: card ? card.getBoundingClientRect().width : 0 };
    })
    .filter(c => isFinite(c.to));

  // Shown values round down while counting, so each number reaches its final value
  // right at the end of the 1.8s (rounding would land on 43 or 3.6x half a second early)
  const shownValue = (c, raw) => {
    const step = Math.pow(10, c.decimals);
    return Math.max(Math.round(c.from * step), Math.floor(raw * step + 1e-9)) / step;
  };

  // Start values go in while the card is still hidden, so the final numbers never flash first
  counters.forEach(c => { c.el.textContent = format(shownValue(c, c.from), c.decimals) + c.suffix; });

  const isPhone = () => window.matchMedia('(max-width: 768px)').matches;

  // One counter per number: each list is run once, and each number is in one list
  function runCount(list) {
    const lockWidth = isPhone();
    if (lockWidth) list.forEach(c => { if (c.card && c.width) c.card.style.width = c.width + 'px'; });
    let start = null;
    const tick = now => {
      if (start === null) start = now;
      const progress = Math.min((now - start) / COUNT_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // slows down at the end
      list.forEach(c => {
        c.el.textContent = progress < 1
          ? format(shownValue(c, c.from + (c.to - c.from) * eased), c.decimals) + c.suffix
          : c.final;
      });
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else if (lockWidth) {
        list.forEach(c => { if (c.card) c.card.style.width = ''; });
      }
    };
    requestAnimationFrame(tick);
  }

  // Phones: the photo fades in (0.7s), then the cards follow 0.1s apart
  const PHOTO_MS = 700;
  const CARD_GAP_MS = 100;

  function startCount() {
    if (!counters.length) return;

    if (isPhone()) {
      counters.forEach((c, i) => {
        setTimeout(() => {
          if (c.card) c.card.classList.add('sr-stat-in');
          runCount([c]);
        }, PHOTO_MS + i * CARD_GAP_MS);
      });
      return;
    }

    // Desktop: when the card appears and the row is on screen, all four together
    counters.forEach(c => { if (c.card) c.card.classList.add('sr-stat-in'); });
    const runAll = () => runCount(counters);
    const row = hero.querySelector('.sr-stats');
    if (!row || !('IntersectionObserver' in window)) {
      runAll();
      return;
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        io.disconnect();
        runAll();
      }
    }, { threshold: 0.5 });
    io.observe(row);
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
