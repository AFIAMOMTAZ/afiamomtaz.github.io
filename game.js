// ---------- offline game: Kitty jumps over rolling gears ----------
(() => {
  const box = document.getElementById('offline');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('kScore');
  const bestEl = document.getElementById('kBest');
  let W = 720; const H = 220, GROUND = 186;
  // colours follow the site theme (in light mode the white parts turn black)
  const palette = () => document.documentElement.dataset.theme === 'light'
    ? { blue: '#2f5bff', pink: '#d95f98', white: '#0a0a0a', dim: '#8a8a94', line: '#d4d4dc', ink: '#f7f5fa', bg: '#f4f4f7' }
    : { blue: '#2f5bff', pink: '#f08db8', white: '#f7f5fa', dim: '#a8a8a8', line: '#2a2a2a', ink: '#111111', bg: '#0e0e0e' };
  let C = palette();

  const touch = matchMedia('(hover: none)').matches;
  let best = +(localStorage.getItem('kittyBest') || 0);
  bestEl.textContent = best;

  let kitty, gears, speed, score, spawnIn, state, raf = 0, last = 0, t = 0;

  const reset = () => {
    kitty = { x: 70, y: GROUND, vy: 0, onGround: true };
    gears = []; speed = 5; score = 0; spawnIn = 60; t = 0;
    scoreEl.textContent = 0;
    state = 'ready';
  };

  const jump = () => {
    if (state === 'over') { reset(); state = 'run'; return; }
    if (state === 'ready') state = 'run';
    if (kitty.onGround) { kitty.vy = -11.5; kitty.onGround = false; }
  };

  // ---- drawing ----
  const sizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth < 560 ? 420 : 720;   // closer view on phones so Kitty isn't tiny
    canvas.style.aspectRatio = W + ' / ' + H;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const drawKitty = (x, y) => {
    // y is the feet line
    const bob = kitty.onGround && state === 'run' ? Math.sin(t / 3) * 1.5 : 0;
    const cx = x, cy = y - 34 + bob;
    ctx.save();
    // body
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.ellipse(cx, cy + 20, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
    // feet
    const step = kitty.onGround && state === 'run' ? Math.sin(t / 2.5) * 3 : 0;
    ctx.beginPath(); ctx.ellipse(cx - 7 + step, y - 2, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7 - step, y - 2, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    // tail
    ctx.strokeStyle = C.white; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 14, cy + 22); ctx.quadraticCurveTo(cx - 30, cy + 14, cx - 26, cy + 2); ctx.stroke();
    // ears
    ctx.beginPath(); ctx.moveTo(cx - 17, cy - 8); ctx.lineTo(cx - 13, cy - 26); ctx.lineTo(cx - 3, cy - 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 17, cy - 8); ctx.lineTo(cx + 13, cy - 26); ctx.lineTo(cx + 3, cy - 14); ctx.fill();
    ctx.fillStyle = C.pink;
    ctx.beginPath(); ctx.moveTo(cx - 14, cy - 11); ctx.lineTo(cx - 12.5, cy - 21); ctx.lineTo(cx - 7, cy - 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 14, cy - 11); ctx.lineTo(cx + 12.5, cy - 21); ctx.lineTo(cx + 7, cy - 14); ctx.fill();
    // head
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    // eyes
    ctx.fillStyle = C.ink;
    const blink = (t % 180) < 6;
    if (blink) { ctx.fillRect(cx - 9, cy - 5, 6, 1.5); ctx.fillRect(cx + 3, cy - 5, 6, 1.5); }
    else {
      ctx.beginPath(); ctx.arc(cx - 6, cy - 5, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 6, cy - 5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // nose + smile
    ctx.fillStyle = C.pink;
    ctx.beginPath(); ctx.moveTo(cx - 2.5, cy + 1); ctx.lineTo(cx + 2.5, cy + 1); ctx.lineTo(cx, cy + 3.5); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx - 2.5, cy + 4, 2.5, 0, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 2.5, cy + 4, 2.5, 0, Math.PI); ctx.stroke();
    // whiskers
    ctx.strokeStyle = C.dim; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 1); ctx.lineTo(cx - 26, cy - 2);
    ctx.moveTo(cx - 10, cy + 4); ctx.lineTo(cx - 26, cy + 5);
    ctx.moveTo(cx + 10, cy + 1); ctx.lineTo(cx + 26, cy - 2);
    ctx.moveTo(cx + 10, cy + 4); ctx.lineTo(cx + 26, cy + 5);
    ctx.stroke();
    // cobalt bow on the right ear
    ctx.fillStyle = C.blue;
    ctx.beginPath(); ctx.ellipse(cx + 8, cy - 20, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 18, cy - 15, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.arc(cx + 13, cy - 17.5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  const drawGear = g => {
    ctx.save();
    ctx.translate(g.x, GROUND - g.r);
    ctx.rotate(g.a);
    ctx.fillStyle = g.c;
    const teeth = 8, rIn = g.r * .78;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 ? rIn : g.r;
      const a1 = ang - Math.PI / (teeth * 2), a2 = ang + Math.PI / (teeth * 2);
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.beginPath(); ctx.arc(0, 0, g.r * .32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    // ground
    ctx.strokeStyle = C.line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, GROUND + 1); ctx.lineTo(W, GROUND + 1); ctx.stroke();
    ctx.fillStyle = C.line;
    for (let i = 0; i < 24; i++) {
      const x = ((i * 37 - t * speed * .5) % W + W) % W;
      ctx.fillRect(x, GROUND + 8 + (i % 3) * 6, 10 + (i % 4) * 4, 1.5);
    }
    gears.forEach(drawGear);
    drawKitty(kitty.x, kitty.y);
    ctx.textAlign = 'center';
    if (state === 'ready') {
      ctx.fillStyle = C.white; ctx.font = '600 16px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(touch ? 'Tap to start' : 'Press Space to start', W / 2, 70);
    } else if (state === 'over') {
      ctx.fillStyle = C.pink; ctx.font = '22px Audiowide, "Trebuchet MS", sans-serif';
      ctx.fillText('Game over', W / 2, 70);
      ctx.fillStyle = C.dim; ctx.font = '500 14px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(touch ? 'Tap to try again' : 'Press Space to try again', W / 2, 96);
    }
  };

  // ---- game loop ----
  const step = () => {
    t++;
    if (state === 'run') {
      kitty.vy += .6; kitty.y += kitty.vy;
      if (kitty.y >= GROUND) { kitty.y = GROUND; kitty.vy = 0; kitty.onGround = true; }

      if (--spawnIn <= 0) {
        const r = 12 + Math.random() * 10;
        gears.push({ x: W + r, r, a: 0, c: Math.random() < .5 ? C.blue : C.dim });
        if (Math.random() < .18 && score > 300) gears.push({ x: W + r * 2 + 18, r: 12, a: 0, c: C.pink });
        spawnIn = 55 + Math.random() * 70 - Math.min(30, speed * 2);
      }
      gears.forEach(g => { g.x -= speed; g.a -= speed / g.r; });
      gears = gears.filter(g => g.x > -40);

      // collision: kitty circle vs gear circle
      const kx = kitty.x, ky = kitty.y - 22;
      for (const g of gears) {
        if (Math.hypot(kx - g.x, ky - (GROUND - g.r)) < g.r * .85 + 16) {
          state = 'over';
          if (score > best) { best = score; localStorage.setItem('kittyBest', best); bestEl.textContent = best; }
        }
      }
      score++; speed = Math.min(W < 600 ? 10 : 12, 5 + score / 400);
      scoreEl.textContent = score;
    }
  };

  const loop = now => {
    // fixed ~60 steps per second regardless of screen refresh rate
    if (!last) last = now;
    let dt = now - last;
    if (dt > 250) dt = 250;
    while (dt >= 1000 / 60) { step(); dt -= 1000 / 60; last += 1000 / 60; }
    draw();
    raf = requestAnimationFrame(loop);
  };

  // ---- show / hide ----
  let auto = false;       // true when we opened it because the connection dropped
  let dismissed = false;  // visitor closed it while still offline: don't keep popping it up
  const open = (byNetwork = false) => {
    if (!box.hidden) return;
    auto = byNetwork;
    C = palette(); sizeCanvas(); reset();
    box.hidden = false;
    document.documentElement.classList.add('offline-open');
    last = 0; raf = requestAnimationFrame(loop);
  };
  const close = () => {
    box.hidden = true;
    document.documentElement.classList.remove('offline-open');
    cancelAnimationFrame(raf);
  };

  addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); jump(); }
    if (e.key === 'Escape') dismiss();
  });
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  const dismiss = () => { if (auto) dismissed = true; close(); };
  box.querySelector('.offline-close').addEventListener('click', dismiss);

  // Is the internet really there? navigator.onLine alone isn't enough: on PCs with
  // virtual network adapters (WSL, VPNs, VirtualBox) it stays "online" even with Wi-Fi off.
  // So ask the server for a tiny file; the service worker lets this request through untouched.
  const reachable = () => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 4000);   // no answer in 4 s = offline
    return fetch('sw.js?probe=' + Date.now(), { method: 'HEAD', cache: 'no-store', signal: stop.signal })
      .then(() => true, () => false)
      .finally(() => clearTimeout(timer));
  };
  let checking = false;
  const check = async () => {
    if (checking) return;
    checking = true;
    const online = navigator.onLine && await reachable();
    checking = false;
    if (!online) { if (!dismissed) open(true); }
    else { dismissed = false; if (auto && !box.hidden) close(); }
  };

  addEventListener('offline', () => open(true));
  addEventListener('online', check);
  addEventListener('focus', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(() => { if (!document.hidden) check(); }, 8000);
  check();
  // little easter egg: yoursite/#kitty opens the game any time
  if (location.hash === '#kitty') open();
  addEventListener('hashchange', () => { if (location.hash === '#kitty') open(); });
})();
