// ---------- 3D pink bow: stacked layers give it thickness; small one spins on the photo, big one can be dragged ----------
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uid = 0;

  const svg = (cls, inner) => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 200 140');
    s.setAttribute('class', cls);
    s.innerHTML = inner;
    return s;
  };

  // build one bow inside a .bow3d element
  const build = host => {
    const body = host.querySelector('.bow3d-body');
    const id = 'bowg' + (++uid);
    const LAYERS = 14;
    const layers = [];
    for (let i = 0; i < LAYERS; i++) {
      // side wall: darker in the middle, lighter towards the faces
      const k = Math.abs(i / (LAYERS - 1) - .5) * 2;
      const shade = `hsl(333, ${62 + k * 8}%, ${40 + k * 14}%)`;
      const s = svg('edge', `<use href="#bow-shape" fill="${shade}"/>`);
      layers.push(s); body.appendChild(s);
    }
    const front = svg('face front',
      `<defs><linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1">
         <stop offset="0" stop-color="#ffd0e4"/><stop offset=".45" stop-color="#f08db8"/><stop offset="1" stop-color="#cf5689"/>
       </linearGradient></defs>
       <use href="#bow-shape" fill="url(#${id})"/>
       <use href="#bow-folds" fill="none" stroke="#b9437a" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
       <ellipse cx="96" cy="56" rx="5" ry="3" fill="#fff" opacity=".55"/>
       <ellipse cx="50" cy="34" rx="14" ry="4" fill="#fff" opacity=".28" transform="rotate(-25 50 34)"/>
       <ellipse cx="150" cy="34" rx="14" ry="4" fill="#fff" opacity=".28" transform="rotate(25 150 34)"/>`);
    const back = svg('face back',
      `<use href="#bow-shape" fill="#c24f82"/>
       <use href="#bow-folds" fill="none" stroke="#9c355f" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>`);
    body.append(front, back);

    // spread the layers through the bow's thickness (scaled to its size)
    const place = () => {
      const T = host.offsetWidth * .085;
      layers.forEach((s, i) => { s.style.transform = `translateZ(${-T / 2 + T * i / (LAYERS - 1)}px)`; });
      front.style.transform = `translateZ(${T / 2 + .5}px)`;
      back.style.transform = `rotateY(180deg) translateZ(${T / 2 + .5}px)`;
    };
    place();
    addEventListener('resize', place);
    return body;
  };

  // ---- small bow on the photo ----
  const mini = document.querySelector('.bow-mini');
  const stage = document.getElementById('bowStage');
  if (!mini || !stage) return;
  const miniBody = build(mini);
  let miniOn = true, ry = -25, t0 = performance.now();
  const spinMini = now => {
    if (miniOn) {
      const t = (now - t0) / 1000;
      if (!reduce) ry = (t * 50) % 360;
      const bob = reduce ? 0 : Math.sin(t * 2) * 3;
      miniBody.style.transform = `translateY(${bob}px) rotateX(${reduce ? 0 : Math.sin(t * 1.3) * 8}deg) rotateY(${ry}deg)`;
    }
    requestAnimationFrame(spinMini);
  };
  requestAnimationFrame(spinMini);
  // stop spinning when the cover is off screen
  new IntersectionObserver(([e]) => { miniOn = e.isIntersecting; }).observe(mini);

  // ---- big bow in the spotlight ----
  const big = stage.querySelector('.bow-big');
  const bigBody = build(big);
  let open = false, bx = -10, by = 0, vy = 30, drag = null, last = 0;
  const AUTO = reduce ? 0 : 30;   // degrees per second when nobody is touching it

  const spinBig = now => {
    if (!open) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    if (!drag) {
      by += vy * dt;
      vy += (AUTO - vy) * Math.min(1, dt * 1.5);    // flick slows back to the gentle spin
      bx += (-10 - bx) * Math.min(1, dt * 2);        // tilt settles back
    }
    const float = reduce ? 0 : Math.sin(now / 700) * 6;
    bigBody.style.transform = `translateY(${float}px) rotateX(${bx}deg) rotateY(${by}deg)`;
    requestAnimationFrame(spinBig);
  };

  big.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    big.setPointerCapture(e.pointerId);
    stage.classList.add('grabbing');
  });
  big.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    by += dx * .6;
    bx = Math.max(-40, Math.min(40, bx - dy * .4));
    vy = (dx * .6) / Math.max(.016, (now - drag.t) / 1000);
    drag = { x: e.clientX, y: e.clientY, t: now };
  });
  const release = () => { drag = null; stage.classList.remove('grabbing'); vy = Math.max(-900, Math.min(900, vy)); };
  big.addEventListener('pointerup', release);
  big.addEventListener('pointercancel', release);

  const show = () => {
    stage.hidden = false; open = true; last = 0; vy = 240;   // arrives with a twirl
    document.documentElement.classList.add('bow-open');
    stage.querySelector('.bow-close').focus({ preventScroll: true });
    requestAnimationFrame(spinBig);
  };
  const hide = () => {
    stage.hidden = true; open = false;
    document.documentElement.classList.remove('bow-open');
    mini.focus({ preventScroll: true });
  };
  mini.addEventListener('click', show);
  stage.querySelector('.bow-close').addEventListener('click', hide);
  stage.addEventListener('click', e => { if (e.target === stage || e.target.classList.contains('bow-light')) hide(); });
  addEventListener('keydown', e => { if (open && e.key === 'Escape') hide(); });
})();
