// ---------- opening intro: molecules that react to the cursor, then "Enter" ----------
(() => {
  const intro = document.getElementById('splash');
  if (!intro) return;

  // only once per visit
  if (sessionStorage.getItem('introSeen')) { intro.remove(); return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = intro.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const enterBtn = intro.querySelector('.splash-enter');
  const nameEl = intro.querySelector('.splash-name');
  const bar = intro.querySelector('.splash-bar i');
  const light = document.documentElement.dataset.theme === 'light';
  const colors = ['#2f5bff', light ? '#d95f98' : '#f08db8', light ? '#0a0a0a' : '#f7f5fa'];
  const bond = light ? '85,85,95' : '168,168,168';
  const mouse = { x: -9999, y: -9999 };
  let atoms = [], w = 0, h = 0, dpr = 1, raf = 0, closed = false;

  document.documentElement.classList.add('splash-open');

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (w * h) / 16000));
    atoms = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5,
      r: 2 + Math.random() * 3,
      c: colors[Math.floor(Math.random() * colors.length)]
    }));
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const a of atoms) {
      // push away from the cursor
      const dx = a.x - mouse.x, dy = a.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140 && d2 > 1) {
        const f = (1 - Math.sqrt(d2) / 140) * .9;
        a.vx += dx / Math.sqrt(d2) * f; a.vy += dy / Math.sqrt(d2) * f;
      }
      // thermal jiggle + damping
      a.vx += (Math.random() - .5) * .06; a.vy += (Math.random() - .5) * .06;
      a.vx *= .96; a.vy *= .96;
      a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;
    }
    // bonds between close atoms
    ctx.lineWidth = 1;
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        const a = atoms[i], b = atoms[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) {
          ctx.strokeStyle = `rgba(${bond},${(1 - d / 110) * .35})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (const a of atoms) {
      ctx.fillStyle = a.c; ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  };

  // name appears letter by letter
  const full = nameEl.textContent;
  nameEl.textContent = '';
  nameEl.setAttribute('aria-label', full);
  let k = 0;
  const type = () => {
    nameEl.textContent = full.slice(0, ++k);
    if (k < full.length) setTimeout(type, reduce ? 0 : 70);
    else intro.classList.add('ready');
  };

  const close = () => {
    if (closed) return;
    closed = true;
    sessionStorage.setItem('introSeen', '1');
    intro.classList.add('leaving');
    document.documentElement.classList.remove('splash-open');
    setTimeout(() => { cancelAnimationFrame(raf); intro.remove(); }, reduce ? 0 : 900);
  };

  addEventListener('resize', resize);
  intro.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  intro.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  enterBtn.addEventListener('click', close);
  intro.addEventListener('click', e => { if (intro.classList.contains('ready') && e.target === canvas) close(); });
  addEventListener('keydown', e => { if (intro.classList.contains('ready') && !closed && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); close(); } });

  resize();
  if (!reduce) draw(); else { draw(); cancelAnimationFrame(raf); }
  requestAnimationFrame(() => { bar.style.width = '100%'; });
  setTimeout(type, reduce ? 0 : 500);
  enterBtn.focus({ preventScroll: true });
})();
