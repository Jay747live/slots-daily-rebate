document.documentElement.classList.add('js');

// 747 top nav bar (same script as the Angpao Rain page): "Tournaments" only opens its menu, the theme switch flips, search needs a query
(() => {
  const lh = document.getElementById('lh');
  if (!lh) return;
  lh.querySelectorAll('.lh__link[href="#"]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
  const theme = lh.querySelector('.lh__theme');
  theme.addEventListener('click', () => {
    const dark = theme.getAttribute('aria-pressed') !== 'true';
    theme.setAttribute('aria-pressed', dark);
    theme.setAttribute('aria-label', dark ? 'Dark mode' : 'Light mode');
  });
  const form = lh.querySelector('.lh__search');
  form.addEventListener('submit', e => { if (!form.search.value.trim()) e.preventDefault(); });
})();

// Photos and 3D illustrations only on this page (no background videos), so the video map is empty.
const VIDEOS = {};

// Promo status from the real date in Philippine time (GMT+8): 18.12.2026 00:00 to 28.12.2026 23:59.
(() => {
  const START = Date.parse('2026-12-18T00:00:00+08:00');
  const END = Date.parse('2026-12-28T23:59:59+08:00');
  const now = Date.now();
  const state = now < START ? 'soon' : now <= END ? 'open' : 'ended';
  const text = { soon: 'Starts 18 Dec 2026 · runs to 28 Dec', open: 'Open now · until 28 Dec 2026', ended: 'This promo ended on 28 Dec 2026' }[state];
  document.querySelectorAll('[data-status]').forEach(el => {
    el.classList.add('is-' + state);
    el.querySelector('[data-status-text]').textContent = text;
  });
  if (state === 'soon') document.querySelectorAll('[data-claim]').forEach(a => {
    a.setAttribute('href', '#games');
    (a.querySelector('span') || a).textContent = 'See the qualifying slots';
  });
  if (state === 'ended') document.querySelectorAll('[data-claim]').forEach(a => {
    a.setAttribute('href', 'https://www.747ppl.com/forums/topic/2931-live-promos/');
    (a.querySelector('span') || a).textContent = 'See current promos';
  });
})();

(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1) background videos: fade the still out once the video actually plays
  Object.entries(VIDEOS).forEach(([id, url]) => {
    const v = document.getElementById(id);
    const still = document.querySelector('[data-fallback="' + id + '"]');
    if (!v) return;
    v.src = url;
    v.addEventListener('playing', () => {
      if (still) { still.style.transition = 'opacity 1.2s'; still.style.opacity = 0; }
    }, { once: true });
    v.play().catch(() => {});
  });

  // 2) split headings into words, keeping nested spans and <br>
  document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  });

  // 3) count-up
  const countUp = el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = reduce ? 1 : 2000;
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // 4) reveal on scroll (low threshold so tall blocks, like the stacked hero card on phones, still trigger)
  const reveal = el => {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    // once the entrance has played, drop its stagger delay so hover and tilt respond instantly
    setTimeout(() => el.classList.add('done'), reduce ? 0 : 1700);
  };
  const targets = document.querySelectorAll('.rv,[data-split]');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
  }), { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  targets.forEach(el => io.observe(el));
  // safety net: reveal anything already on screen even if the observer is late
  const sweep = () => targets.forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.94 && r.bottom > 0) reveal(el);
  });
  requestAnimationFrame(() => requestAnimationFrame(sweep));
  addEventListener('load', sweep);

  // 6) smooth scroll + one scroll handler: nav state, progress bar, hero parallax, podium parallax
  const nav = document.getElementById('lh');
  const hand = document.getElementById('hand-img');
  const stage = document.getElementById('stage');
  const bar = document.querySelector('.progress');
  const heroEl = document.querySelector('.hero');
  const par = [['.hero__group', .08, 0], ['.hero .rays', 0, .04]]
    .map(([sel, k, r]) => [document.querySelector(sel), k, r]).filter(x => x[0]);
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 20);
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4) + ')';
    if (reduce) return;
    if (heroEl && y < heroEl.offsetHeight + 200) par.forEach(([el, k, r]) => {
      if (k) el.style.translate = '0 ' + (y * k).toFixed(1) + 'px';
      if (r) el.style.rotate = (y * r).toFixed(2) + 'deg';
    });
    if (hand && stage) {
      const rc = stage.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - rc.top) / (innerHeight + rc.height)));
      hand.style.transform = 'translate3d(0,' + (-p * 12).toFixed(2) + '%,0)';
    }
  };
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.25, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', onScroll);
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  } else {
    let ticking = false;
    addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
    }, { passive: true });
  }
  onScroll();

  // 7) qualifying games: copy each row until one set is wider than the screen, then loop it endlessly
  if (!reduce) document.querySelectorAll('.mq').forEach(mq => {
    const track = mq.querySelector('.mq__track');
    const items = [...track.children];
    const setW = track.scrollWidth;
    const copies = Math.max(1, Math.ceil(innerWidth / setW));
    const addSet = () => items.forEach(li => {
      const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('img').forEach(i => i.alt = ''); c.querySelectorAll('[aria-label]').forEach(i => i.removeAttribute('aria-label'));
      track.appendChild(c);
    });
    for (let k = 1; k < copies * 2; k++) addSet();
    mq.style.setProperty('--dur', Math.round(setW * copies / 38) + 's');
    mq.classList.add('go');
  });

  // 8) full terms box (same behaviour as the Angpao Rain page): opens in place, closed content stays out of the tab order
  (() => {
    const box = document.getElementById('tc');
    if (!box) return;
    const btn = box.querySelector('.tc-btn'), body = document.getElementById('tc-body'), label = btn.querySelector('span');
    box.classList.add('tc-js');
    body.inert = true;
    btn.addEventListener('click', () => {
      const open = !box.classList.contains('open');
      box.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      label.textContent = open ? 'Hide terms' : 'Read all terms';
      body.inert = !open;
      if (lenis) setTimeout(() => lenis.resize(), 850);
    });
  })();

  // 9) hover tilt on cards (mouse and pen only; phones keep the plain press state)
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelectorAll('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      el.style.setProperty('--mx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--my', ((y + .5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  // 10) anchor links (offset by the sticky 747 header)
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || a.closest('#lh')) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const off = -(nav.offsetHeight + 16);
    if (lenis) lenis.scrollTo(target, { offset: off });
    else scrollTo({ top: target.getBoundingClientRect().top + scrollY + off, behavior: 'smooth' });
  }));
})();
