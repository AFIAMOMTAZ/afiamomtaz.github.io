// ---------- mobile menu ----------
const consoleEl = document.getElementById('console');
const menuBtn = document.querySelector('.menu-btn');
menuBtn.addEventListener('click', () => {
  const open = consoleEl.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
consoleEl.querySelectorAll('.console-nav a').forEach(a =>
  a.addEventListener('click', () => {
    consoleEl.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  })
);

// ---------- typewriter ----------
const typed = document.querySelector('.typed');
if (typed) {
  const words = typed.dataset.words.split('|');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    typed.textContent = words.join(' · ');
  } else {
    let w = 0, i = 0, deleting = false;
    const tick = () => {
      const word = words[w];
      i += deleting ? -1 : 1;
      typed.textContent = word.slice(0, i);
      let delay = deleting ? 45 : 90;
      if (!deleting && i === word.length) { deleting = true; delay = 1600; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
      setTimeout(tick, delay);
    };
    tick();
  }
}

// ---------- scroll spy ----------
const navLinks = [...document.querySelectorAll('.console-nav a')];
const sections = navLinks
  .map(a => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);
if (sections.length) {
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));
}

// ---------- reveal on scroll ----------
const revealer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealer.observe(el));

// ---------- hero schematic: show everything on wide screens, crop to the T–s diagram on phones ----------
const schematic = document.querySelector('.schematic');
if (schematic) {
  const mq = matchMedia('(max-width: 900px)');
  const fit = () => schematic.setAttribute('preserveAspectRatio', mq.matches ? 'xMidYMax meet' : 'xMidYMid meet');
  fit();
  mq.addEventListener('change', fit);
}

// ---------- light / dark mode ----------
const themeBtns = document.querySelectorAll('.theme-toggle');
const setThemeLabels = () => {
  const light = document.documentElement.dataset.theme === 'light';
  themeBtns.forEach(b => b.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'));
};
themeBtns.forEach(b => b.addEventListener('click', () => {
  const light = document.documentElement.dataset.theme !== 'light';
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
  setThemeLabels();
}));
setThemeLabels();

// ---------- offline support (lets the Kitty game show when there's no internet) ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// ---------- footer year ----------
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- certificate viewer ----------
(() => {
  const box = document.getElementById('lightbox');
  const shots = [...document.querySelectorAll('.cert-shot')];
  if (!box || !shots.length) return;
  const img = box.querySelector('img'), cap = box.querySelector('strong'), sub = box.querySelector('figcaption span');
  let i = 0, last = null;
  const show = n => {
    i = (n + shots.length) % shots.length;
    const s = shots[i].dataset;
    img.src = s.full; img.alt = s.cap + ' certificate';
    cap.textContent = s.cap; sub.textContent = s.sub;
  };
  const open = n => {
    last = document.activeElement; show(n);
    box.hidden = false; document.documentElement.classList.add('lb-open');
    requestAnimationFrame(() => box.classList.add('show'));
    box.querySelector('.lb-close').focus();
  };
  const close = () => {
    box.classList.remove('show'); document.documentElement.classList.remove('lb-open');
    setTimeout(() => { box.hidden = true; }, 250);
    if (last) last.focus();
  };
  shots.forEach((b, n) => b.addEventListener('click', () => open(n)));
  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
  box.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
  box.addEventListener('click', e => { if (e.target === box) close(); });
  addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === 'ArrowRight') show(i + 1);
  });
})();