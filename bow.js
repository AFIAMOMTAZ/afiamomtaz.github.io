// ---------- hidden 3D pink bow: click the cover photo and it twirls once in a spotlight, then vanishes ----------
(() => {
  const stage = document.getElementById('bowStage');
  const photo = document.querySelector('.hero-photo');
  if (!stage || !photo) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const svg = (cls, inner) => {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 200 140');
    s.setAttribute('class', cls);
    s.innerHTML = inner;
    return s;
  };

  // stacked layers give the bow real thickness when it turns side-on
  const host = stage.querySelector('.bow-big');
  const body = host.querySelector('.bow3d-body');
  const LAYERS = 14, layers = [];
  for (let i = 0; i < LAYERS; i++) {
    const k = Math.abs(i / (LAYERS - 1) - .5) * 2;   // darker in the middle of the edge
    const s = svg('edge', `<use href="#bow-shape" fill="hsl(333, ${62 + k * 8}%, ${40 + k * 14}%)"/>`);
    layers.push(s); body.appendChild(s);
  }
  const front = svg('face front',
    `<defs><linearGradient id="bowFront" x1="0" y1="0" x2=".35" y2="1">
       <stop offset="0" stop-color="#ffd0e4"/><stop offset=".45" stop-color="#f08db8"/><stop offset="1" stop-color="#cf5689"/>
     </linearGradient></defs>
     <use href="#bow-shape" fill="url(#bowFront)"/>
     <use href="#bow-folds" fill="none" stroke="#b9437a" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
     <ellipse cx="96" cy="56" rx="5" ry="3" fill="#fff" opacity=".55"/>
     <ellipse cx="50" cy="34" rx="14" ry="4" fill="#fff" opacity=".28" transform="rotate(-25 50 34)"/>
     <ellipse cx="150" cy="34" rx="14" ry="4" fill="#fff" opacity=".28" transform="rotate(25 150 34)"/>`);
  const back = svg('face back',
    `<use href="#bow-shape" fill="#c24f82"/>
     <use href="#bow-folds" fill="none" stroke="#9c355f" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>`);
  body.append(front, back);

  const place = () => {
    const T = host.offsetWidth * .085;
    layers.forEach((s, i) => { s.style.transform = `translateZ(${-T / 2 + T * i / (LAYERS - 1)}px)`; });
    front.style.transform = `translateZ(${T / 2 + .5}px)`;
    back.style.transform = `rotateY(180deg) translateZ(${T / 2 + .5}px)`;
  };

  // ---- one twirl ----
  const SPIN = 1900;                 // ms for the full turn
  let raf = 0, timer = 0, playing = false;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  const finish = () => {
    cancelAnimationFrame(raf); clearTimeout(timer);
    stage.classList.remove('show');
    timer = setTimeout(() => { stage.hidden = true; playing = false; }, 450);
  };

  const play = () => {
    if (playing) return;
    playing = true;
    stage.hidden = false;
    place();
    body.style.transform = 'scale(.6) rotateY(0deg)';
    requestAnimationFrame(() => stage.classList.add('show'));
    if (reduce) { timer = setTimeout(finish, 1400); return; }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / SPIN);
      const e = ease(p);
      const grow = .6 + .4 * Math.min(1, p * 2.5);          // pops up to full size early on
      const lift = Math.sin(p * Math.PI) * -14;             // a little float during the turn
      body.style.transform = `translateY(${lift}px) scale(${grow}) rotateX(${Math.sin(p * Math.PI) * -12}deg) rotateY(${e * 360}deg)`;
      if (p < 1) raf = requestAnimationFrame(step);
      else timer = setTimeout(finish, 350);
    };
    raf = requestAnimationFrame(step);
  };

  // the first time someone tries to scroll down from the cover (once per visit)
  const onScrollTry = e => {
    try { if (sessionStorage.getItem('bowSeen')) return; } catch (_) {}
    const html = document.documentElement;
    if (html.classList.contains('splash-open') || html.classList.contains('offline-open')) return;
    if (scrollY > innerHeight * .6) return;                           // only from the cover
    if (e.type === 'wheel' && e.deltaY <= 0) return;                  // scrolling up doesn't count
    if (e.type === 'keydown' && !['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) return;
    try { sessionStorage.setItem('bowSeen', '1'); } catch (_) {}
    play();
  };
  addEventListener('wheel', onScrollTry, { passive: true });
  addEventListener('touchmove', onScrollTry, { passive: true });
  addEventListener('keydown', onScrollTry);

  photo.addEventListener('click', play);
  stage.addEventListener('click', finish);
  addEventListener('keydown', e => { if (playing && e.key === 'Escape') finish(); });
})();
