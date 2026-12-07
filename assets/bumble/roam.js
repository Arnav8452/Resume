// Bumble roams the exhibition the way he roams Reflect, adapted to this page.
//
// From Reflect (BumbleProvider + worldScanner), drawn with Reflect's own renderer (bumble.js):
//  - frames are his cards: he sits on their top borders with his feet dangling (on_ledge), hides behind
//    them and peeks over the top or out of a side (behind_card: the renderer clips him out of the card),
//    and sometimes flies behind them on the way to a seat;
//  - he never sits where his body would cover words (measured on the text itself, like coversHeading);
//  - idle life: looks around (at your pointer when you move it), blinks, changes moods, wing gestures,
//    waddles along an edge, naps with his lavender sleep mask pulled down when nobody has moved for a while.
// For this site: he sits beside the typing Atom and watches him, points at the one test that passed, peeks
// suspiciously from behind the Shadow Scanner, goes home to his frame, and reacts to the exhibits
// (the page sends 'exhibit' events: Atom dancing, a new risk curve, a signature in the visitors' book).
// He is drawn at the size of the typing Atom beside the name.
(function () {
  const Kit = window.BumbleKit;
  if (!Kit) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAP_AFTER = 30; // seconds without scrolling, pointer or keys
  const MOODS = ['curious', 'smug', 'happy', 'neutral', 'judgmental', 'suspicious', 'smug', 'curious', 'annoyed'];
  const GESTURES = ['wave', 'hips', 'shrug', 'chin'];
  const WORDS = 'h1,h2,h3,h4,p,li,.cat,.medium,.role,.room-note,.eyebrow,.tests-legend,.caption,blockquote,.frame-tag,.links,.status,.note,header,footer span,label,.when,.what,.where,.materials';

  const canvas = document.createElement('canvas');
  canvas.className = 'bumble-roam';
  canvas.setAttribute('aria-hidden', 'true');
  const hit = document.createElement('button');
  hit.className = 'bumble-hit';
  hit.type = 'button';
  hit.setAttribute('aria-label', 'Bumble, wandering the page. Tap him.');
  document.body.append(canvas, hit);
  const ctx = canvas.getContext('2d');

  const s = {
    x: innerWidth + 90, y: innerHeight * 0.3, vx: -60, vy: 0, targetX: 0, targetY: 0,
    scaleX: 1, scaleY: 1, rotation: 0, yaw: -0.4, targetYaw: -0.4,
    wingPhase: 0, wingAmplitude: 0.7, pupilX: 0, pupilY: 0, blinkTimer: 2.4, isBlinking: false,
    pose: 'struggling_fly', expression: 'curious', depthMode: 'foreground', activePerch: null,
    isDragging: false, dragOffsetX: 0, dragOffsetY: 0, evadeCooldown: 0,
    equippedProp: 'sleep_mask', wingGesture: null, wingGestureTimer: 0, eyeVariant: 3, tuftAngle: 0,
  };
  let mode = 'arrive', perch = null, timer = 1.2, moodTimer = 5, lookTimer = 1.5, gestureTimer = 0, bounce = 0;
  let lookX = 0, lookY = 0, lastActive = performance.now(), homeUntil = 0, taps = [], label = '';
  let pointer = null, zoom = 1, transitBehind = false, cards = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const NATIVE = () => (innerWidth < 768 ? 36 : 42); // the renderer's body radius

  // ---- size: as tall as the typing Atom beside the name ----
  function measure() { // his visible height at scale 1, drawn once off screen
    const N = 400, c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d');
    const probe = { ...s, x: N / 2, y: N * 0.55, pose: 'sitting', depthMode: 'foreground', wingAmplitude: 0, vx: 0, vy: 0, rotation: 0, yaw: 0, scaleX: 1, scaleY: 1 };
    try { Kit.renderBumbleWorld(g, probe, [], 0, innerWidth, innerHeight); } catch (e) { return 0; }
    const d = g.getImageData(0, 0, N, N).data;
    let top = -1, bottom = -1;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { if (top < 0) top = y; bottom = y; break; }
    }
    return bottom > top ? bottom - top : 0;
  }
  let K = 1;
  function resize() {
    const tall = measure() || NATIVE() * 2.9;
    const atom = document.getElementById('mini-atom');
    const h = atom ? atom.getBoundingClientRect().height : 0;
    K = h ? Math.max(0.45, Math.min(1.6, (h * 0.69) / tall)) : 1; // the typing Atom fills 69% of its canvas's height
  }
  const R = () => NATIVE() * K; // his radius as drawn

  // ---- the world: frames are cards; words are off limits ----
  const rectOf = (el) => el.getBoundingClientRect();
  const onScreen = (r) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
  function headerBottom() {
    const h = document.querySelector('header.top');
    return h && getComputedStyle(h).position === 'sticky' ? h.getBoundingClientRect().bottom : 0;
  }
  const frames = () => [...document.querySelectorAll('.frame')].filter((f) => onScreen(rectOf(f)));
  function wordRects() {
    const out = [];
    const range = document.createRange();
    for (const el of document.querySelectorAll(WORDS)) {
      if (!onScreen(rectOf(el))) continue;
      // the text itself, not the boxes of pictures inside (the hero h1 holds Atom's canvas)
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim()) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push(r);
      }
    }
    for (const svg of document.querySelectorAll('[data-hand] svg')) { const r = rectOf(svg); if (onScreen(r)) out.push(r); }
    return out;
  }
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  function inBand(x, y) {
    const r = R();
    return y - r * 2.4 > headerBottom() + 8 && y + r < innerHeight - 8 && x > r * 1.2 && x < innerWidth - r * 1.2;
  }

  // ---- perches: each finds its seat again as the page scrolls ----
  const seatOn = (el, fx, dy = -16) => () => { const r = rectOf(el); return { x: r.left + r.width * fx, y: r.top + dy * K, edge: r.top }; };
  function perchesNow() {
    const words = wordRects(), r = R(), out = [];
    const ledgeBox = (p) => ({ left: p.x - r * 1.4, right: p.x + r * 1.4, top: p.y - r * 2.4, bottom: p.edge });
    const peekBox = (p) => ({ left: p.x - r * 1.3, right: p.x + r * 1.3, top: p.y - r * 2.3, bottom: p.edge });
    const add = (p, weight) => {
      const at = p.seat();
      if (!at || !inBand(at.x, at.y)) return;
      if (p.box && words.some((w) => overlaps(p.box(at), w))) return;
      p.weight = weight; out.push(p);
    };

    for (const f of frames()) {
      const top = rectOf(f).top | 0, isHome = f.id === 'bumble-home';
      // sit on the frame's top border, feet dangling
      for (const fx of [0.2, 0.5, 0.8]) add({ id: `ledge-${top}-${fx}`, el: f, seat: seatOn(f, fx), box: ledgeBox, kind: 'ledge' }, 3);
      if (isHome) continue;
      // lounge inside the frame, on the inner bottom edge, like a visitor resting at the foot of the picture
      if (!f.classList.contains('book') && !f.querySelector('.printout')) {
        const border = parseFloat(getComputedStyle(f).borderBottomWidth) || 0;
        for (const fx of [0.1, 0.9]) {
          add({
            id: `lounge-${top}-${fx}`, el: f, kind: 'lounger', box: ledgeBox,
            seat: () => { const q = rectOf(f), floor = q.bottom - border - 4; return { x: q.left + q.width * fx, y: floor - r * 1.15, edge: floor }; },
          }, 2);
        }
      }
      // hide behind it and peek over the top
      add({ id: `peektop-${top}`, el: f, seat: seatOn(f, pick([0.25, 0.7]), -20), box: peekBox, kind: 'peek', occluder: f }, 2);
      // or out of a side
      const side = Math.random() < 0.5 ? 'left' : 'right';
      add({
        id: `peek-${side}-${top}`, el: f, kind: 'peek', pose: side === 'left' ? 'peek_left' : 'peek_right', occluder: f,
        seat: () => { const q = rectOf(f); return { x: side === 'left' ? q.left - r * 0.35 : q.right + r * 0.35, y: q.top + Math.min(q.height * 0.35, r * 3), edge: q.top }; },
        box: (p) => (side === 'left' ? { left: p.x - r * 1.4, right: p.x, top: p.y - r * 1.8, bottom: p.y + r * 1.2 } : { left: p.x, right: p.x + r * 1.4, top: p.y - r * 1.8, bottom: p.y + r * 1.2 }),
      }, 1.5);
    }
    // the ruled lines between rooms and above the archive catalogue
    for (const el of document.querySelectorAll('.room, .catalogue')) {
      if (!onScreen(rectOf(el))) continue;
      const fx = rand(0.15, 0.85);
      add({ id: `rule-${rectOf(el).top | 0}-${fx.toFixed(1)}`, el, seat: seatOn(el, fx), box: ledgeBox, kind: 'ledge' }, 1.5);
    }
    // beside the typing Atom, watching him work
    const atom = document.getElementById('mini-atom');
    if (atom && onScreen(rectOf(atom))) {
      add({
        id: 'atom-buddy', kind: 'env',
        lookAt: () => { const a = rectOf(atom); return { x: a.left + a.width * 0.6, y: a.top + a.height * 0.6 }; },
        // shoulder to shoulder with the sprite (Atom fills the middle of his canvas, 29%..72% across)
        seat: () => { const a = rectOf(atom); return { x: a.left + a.width * 0.72 + r * 1.05, y: a.top + a.height * 0.9 - r * 1.15, edge: a.top + a.height * 0.9 }; },
        box: (p) => ({ left: p.x - r, right: p.x + r, top: p.y - r * 2.2, bottom: p.edge }),
        arrive: { expr: 'curious' }, moods: ['curious', 'happy', 'smug', 'curious', 'suspicious'],
      }, 4);
    }
    // on top of the hero's wall text, keeping an eye on Atom
    const wall = document.querySelector('.hero .wall-text');
    if (wall && onScreen(rectOf(wall))) {
      for (const fx of [0.2, 0.55, 0.85]) {
        add({
          id: `wall-${fx}`, el: wall, kind: 'ledge', seat: seatOn(wall, fx), box: ledgeBox,
          lookAt: atom ? () => { const a = rectOf(atom); return { x: a.left + a.width * 0.5, y: a.top + a.height * 0.6 }; } : null,
        }, 2);
      }
    }
    // the one test that passed: he leans out from behind the frame, level with it, and points
    const pass = document.querySelector('.tests i.pass');
    if (pass && onScreen(rectOf(pass))) {
      const f = pass.closest('.frame'), fr = rectOf(f), g = rectOf(pass);
      const left = g.left + g.width / 2 < fr.left + fr.width / 2 && fr.left > r * 1.6;
      add({
        id: 'nse-pass', el: f, kind: 'peek', pose: left ? 'peek_left' : 'peek_right', mirror: !left, // he points with his right wing
        seat: () => { const q = rectOf(f), c = rectOf(pass); return { x: left ? q.left - r * 0.45 : q.right + r * 0.45, y: c.top + c.height / 2 - r * 0.35, edge: q.top }; },
        box: (p) => (left ? { left: p.x - r * 1.4, right: p.x, top: p.y - r * 1.8, bottom: p.y + r * 1.2 } : { left: p.x, right: p.x + r * 1.4, top: p.y - r * 1.8, bottom: p.y + r * 1.2 }),
        lookAt: () => { const c = rectOf(pass); return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; },
        arrive: { expr: 'smug', gesture: 'point', hold: 3.2 },
      }, 4);
    }
    // the Shadow Scanner: suspicious, from behind the terminal
    const term = document.querySelector('.printout');
    if (term && onScreen(rectOf(term))) {
      const f = term.closest('.frame');
      add({ id: 'scanner-peek', el: f, kind: 'peek', occluder: f, seat: seatOn(f, 0.72, -20), box: peekBox, arrive: { expr: 'suspicious' } }, 3);
    }
    // home, inside his own frame
    const home = document.getElementById('bumble-home');
    if (home && onScreen(rectOf(home))) {
      const q = rectOf(home);
      if (q.top > headerBottom() - 20 && q.bottom < innerHeight + 30) {
        out.push({ id: 'home', el: home, home: true, kind: 'home', weight: 1.5, arrive: { expr: 'happy' }, seat: () => { const h = rectOf(home); return { x: h.left + h.width / 2, y: h.top + h.height * 0.56, edge: h.top }; } });
      }
    }
    return out;
  }
  function edgePeek() { // nowhere clear to sit: peek in from the right edge of the screen, as in Reflect
    const y = Math.max(headerBottom() + R() * 3, innerHeight * 0.55);
    return { id: 'screen-edge', kind: 'peek', fixed: true, pose: 'peek_right', seat: () => ({ x: innerWidth - R() * 0.55, y, edge: y }) };
  }
  function choosePerch(avoidId) {
    const all = perchesNow().filter((p) => p.id !== avoidId && !(perch && p.id === perch.id));
    if (!all.length) return edgePeek();
    let roll = Math.random() * all.reduce((a, p) => a + p.weight, 0);
    for (const p of all) { roll -= p.weight; if (roll <= 0) return p; }
    return all[all.length - 1];
  }
  function stillValid(p) {
    if (p.fixed) return true;
    const at = p.seat();
    if (!at) return false;
    if (p.home) { const h = rectOf(p.el); return h.bottom > headerBottom() + 20 && h.top < innerHeight - 40; }
    return inBand(at.x, at.y);
  }

  function say(text) {
    const home = document.getElementById('bumble-home');
    if (home) home.classList.toggle('occupied', !!(perch && perch.home && (mode === 'perch' || mode === 'nap')));
    if (text === label) return;
    label = text;
    const tag = document.getElementById('bumble-state');
    if (tag) tag.textContent = text;
  }

  function goTo(p) {
    const from = perch && mode === 'perch' && (perch.kind === 'ledge' || perch.kind === 'lounger') ? perch.el : null;
    const kindBefore = perch && perch.kind;
    perch = p;
    const at = p.seat();
    s.targetX = at.x; s.targetY = at.y;
    if (still) { s.x = at.x; s.y = at.y; land(); return; }
    if (from && p.kind === kindBefore && p.el === from && Math.abs(at.y - s.y) < 18 && Math.abs(at.x - s.x) <= 165 * K) { mode = 'waddle'; s.pose = 'waddling'; return; }
    // "around the card": if the trip crosses a frame, he sometimes ducks behind it on the way
    let inside = 0;
    const fr = frames().map(rectOf);
    for (let i = 1; i <= 5; i++) {
      const px = s.x + ((at.x - s.x) * i) / 6, py = s.y + ((at.y - s.y) * i) / 6;
      if (fr.some((q) => px > q.left && px < q.right && py > q.top && py < q.bottom)) inside++;
    }
    transitBehind = p.kind !== 'lounger' && inside >= 2 && Math.random() < 0.45;
    if (mode === 'fly') return;
    mode = 'takeoff'; s.pose = 'anticipation'; timer = 0.16; s.wingGesture = null;
  }
  function land() {
    mode = 'perch'; transitBehind = false;
    s.pose = perch.pose || 'sitting';
    s.vx = 0; s.vy = 0; s.rotation = 0;
    s.depthMode = perch.occluder ? 'behind_card' : perch.kind === 'ledge' || perch.kind === 'env' || perch.kind === 'lounger' ? 'on_ledge' : 'foreground';
    s.wingAmplitude = 0; s.leftWingAngle = undefined; s.rightWingAngle = undefined;
    bounce = 0.28;
    const a = perch.arrive || {};
    s.expression = a.expr || (perch.kind === 'peek' ? 'suspicious' : 'curious');
    if (a.gesture) { s.wingGesture = a.gesture; s.wingGestureTimer = a.hold || 1.6; gestureTimer = a.hold || 1.6; }
    if (perch.lookAt) { lookTimer = 0; pointer = null; }
    moodTimer = (a.hold || 0) + rand(2.5, 4.5);
    timer = perch.home ? rand(14, 22) : perch.kind === 'peek' ? rand(3.5, 6) : perch.kind === 'env' ? rand(9, 15) : rand(7, 13);
  }
  function nap() { mode = 'nap'; s.pose = 'sleep'; s.expression = 'sleepy'; s.wingGesture = null; }
  function wake(grumpy) { mode = 'perch'; s.pose = (perch && perch.pose) || 'sitting'; s.expression = grumpy ? 'annoyed' : 'curious'; moodTimer = 1.8; timer = rand(4, 8); bounce = 0.2; }

  function active() { lastActive = performance.now(); if (mode === 'nap') wake(false); }
  addEventListener('scroll', active, { passive: true });
  addEventListener('keydown', active);
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY, at: performance.now() }; active(); }, { passive: true });
  addEventListener('touchstart', active, { passive: true });
  addEventListener('resize', () => resize());

  function react(expr, gesture, hold) {
    s.expression = expr;
    if (gesture) { s.wingGesture = gesture; s.wingGestureTimer = hold; gestureTimer = hold; }
    moodTimer = hold + 1;
  }
  hit.addEventListener('click', () => {
    const now = performance.now();
    lastActive = now;
    taps = taps.filter((t) => now - t < 2500).concat(now);
    if (mode === 'nap') { wake(true); return; }
    if (taps.length >= 4) { react('annoyed', 'hips', 1.6); s.fx = 'steam'; s.fxTimer = 1.6; timer = 1.6; return; }
    react('excited', 'wave', 1.3);
    if (mode === 'perch') timer = 1.3;
  });

  // the exhibits tell him what happened; he comes over if he can see it
  addEventListener('exhibit', (e) => {
    const { what, el } = e.detail || {};
    lastActive = performance.now();
    if (mode === 'nap') wake(false);
    const how = { 'atom-dance': ['excited', 'clap', 2.6], risk: ['shocked', 'facepalm', 1.4], book: ['happy', 'clap', 2.4] }[what] || ['curious', null, 1];
    react(...how);
    const frame = el && el.closest && el.closest('.frame');
    if (!frame || still || (perch && perch.el === frame && mode === 'perch')) return;
    const near = perchesNow().filter((p) => p.el === frame);
    const ledges = near.filter((p) => p.kind === 'ledge'), seats = ledges.length ? ledges : near.filter((p) => p.kind === 'lounger');
    if (seats.length) { const p = pick(seats); p.arrive = { expr: how[0], gesture: how[1], hold: how[2] }; goTo(p); }
  });

  window.BumbleRoam = {
    callHome() {
      lastActive = performance.now();
      if (mode === 'nap') wake(false);
      homeUntil = performance.now() + 25000;
      const p = perchesNow().find((q) => q.home);
      if (p) goTo(p);
    },
  };

  let last = performance.now(), lastDraw = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000, vw = innerWidth, vh = innerHeight;

    if (perch) { const at = perch.seat(); if (at) { s.targetX = at.x; s.targetY = at.y; } }

    if (mode === 'arrive') {
      timer -= dt; s.x += s.vx * dt; s.wingPhase += dt * 32;
      if (timer <= 0) { mode = 'perch'; goTo(choosePerch()); }
    } else if (mode === 'takeoff') {
      timer -= dt; s.scaleX = 1.1; s.scaleY = 0.9;
      if (timer <= 0) { mode = 'fly'; s.pose = 'struggling_fly'; s.vy = -120 * K; }
    } else if (mode === 'fly') {
      s.depthMode = transitBehind ? 'behind_card' : 'foreground';
      s.wingAmplitude += (0.7 - s.wingAmplitude) * 10 * dt;
      s.wingPhase += dt * 32;
      s.leftWingAngle = Math.sin(s.wingPhase) * 0.46;
      s.rightWingAngle = -Math.sin(s.wingPhase + 0.18) * 0.46;
      const bob = Math.sin(t * 20) * 4 * K;
      const ax = (s.targetX - s.x) * 11 - s.vx * 4.8, ay = (s.targetY + bob - s.y) * 11 - s.vy * 4.8;
      s.vx += ax * dt; s.vy += ay * dt;
      const sp = Math.hypot(s.vx, s.vy), max = (vw < 768 ? 230 : 280) * Math.max(0.7, K);
      if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const stretch = Math.min(sp * 0.0003, 0.1);
      s.scaleX = 1 - stretch; s.scaleY = 1 + stretch;
      s.rotation = Math.max(-0.25, Math.min(0.25, s.vx * 0.0012));
      s.targetYaw = Math.abs(s.vx) > 20 ? Math.sign(s.vx) * 0.45 : 0;
      if (s.expression === 'sleepy') s.expression = 'curious';
      const dist = Math.hypot(s.targetX - s.x, s.targetY - s.y);
      if (transitBehind && dist < 46 * K && !perch.occluder) transitBehind = false; // out in front for the seat
      if (dist <= 12 * K) land();
      else if (!stillValid(perch)) goTo(choosePerch(perch.id));
    } else if (mode === 'waddle') {
      s.wingPhase += dt * 32;
      s.leftWingAngle = Math.sin(s.wingPhase) * 0.2; s.rightWingAngle = -Math.sin(s.wingPhase) * 0.2;
      s.wingAmplitude = 0.35; s.depthMode = 'on_ledge';
      const step = Math.max(-70 * K * dt, Math.min(70 * K * dt, (s.targetX - s.x) * Math.min(1, dt * 8.5)));
      s.x += step;
      s.y += (s.targetY + Math.abs(Math.sin(t * 22)) * -5.5 * K - s.y) * Math.min(1, dt * 14);
      s.rotation = Math.sin(t * 22) * 0.08; s.scaleX = 1.03; s.scaleY = 0.97;
      s.targetYaw = Math.sign(s.targetX - s.x) * 0.45;
      if (Math.abs(s.targetX - s.x) <= 3) land();
    } else {
      s.x += (s.targetX - s.x) * Math.min(1, 15 * dt);
      s.y += (s.targetY - s.y) * Math.min(1, 15 * dt);
      s.rotation += (0 - s.rotation) * Math.min(1, 12 * dt);
      const breath = 0.018 * Math.sin(t * (mode === 'nap' ? 1.4 : 2.6));
      const b = bounce > 0 ? Math.sin((1 - bounce / 0.28) * Math.PI) * 0.12 : 0;
      bounce = Math.max(0, bounce - dt);
      s.scaleX = (1 + b * 0.8 - breath * 0.5) * (perch.mirror && mode === 'perch' ? -1 : 1); s.scaleY = 1 - b + breath;

      if (!stillValid(perch)) {
        if (mode === 'nap') wake(false);
        goTo(choosePerch(perch.id));
      } else if (mode === 'perch') {
        timer -= dt; moodTimer -= dt; lookTimer -= dt;
        if (gestureTimer > 0) { gestureTimer -= dt; if (gestureTimer <= 0) s.wingGesture = null; }
        if (s.fxTimer > 0) { s.fxTimer -= dt; if (s.fxTimer <= 0) s.fx = null; }
        if (moodTimer <= 0) {
          s.expression = pick(perch.moods || MOODS); moodTimer = rand(4.5, 7.5);
          if (!perch.occluder && Math.random() < 0.3) { s.wingGesture = pick(GESTURES); s.wingGestureTimer = 1.6; gestureTimer = 1.6; }
        }
        if (lookTimer <= 0) {
          lookTimer = rand(1.2, 3);
          const target = pointer && now - pointer.at < 4000 ? pointer : perch.lookAt && Math.random() < 0.75 ? perch.lookAt() : null;
          if (target) { const dx = target.x - s.x, dy = target.y - s.y, d = Math.hypot(dx, dy) || 1; lookX = dx / d; lookY = (dy / d) * 0.7; }
          else { lookX = rand(-1, 1); lookY = rand(-0.5, 0.6); }
          s.targetYaw = Math.max(-0.35, Math.min(0.35, lookX * 0.35));
        }
        if ((now - lastActive) / 1000 > NAP_AFTER && perch.kind !== 'peek') nap();
        else if (timer <= 0 && !still) {
          if (perch.home && now < homeUntil) timer = 3;
          else { const next = choosePerch(perch.id); if (perch.fixed && next.fixed) timer = rand(3, 5); else goTo(next); }
        }
      }
    }
    s.pupilX += (lookX - s.pupilX) * Math.min(1, dt * 8);
    s.pupilY += (lookY - s.pupilY) * Math.min(1, dt * 8);
    s.yaw += (s.targetYaw - s.yaw) * Math.min(1, dt * 6);
    s.blinkTimer -= dt;
    if (s.blinkTimer <= 0) { s.isBlinking = true; if (s.blinkTimer < -0.12) { s.isBlinking = false; s.blinkTimer = rand(2.5, 5); } }
    s.tuftAngle = 0.12 * Math.sin(t * 3.1);

    say(mode === 'nap' ? 'napping' : perch && perch.home && mode === 'perch' ? 'at home' : mode === 'fly' || mode === 'takeoff' ? 'flying' : 'roaming');

    // size: the typing Atom's, larger while he sits in his frame like a portrait
    const home = document.getElementById('bumble-home');
    const atHome = perch && perch.home && (mode === 'perch' || mode === 'nap') && home;
    const want = atHome ? Math.max(K, Math.min(2.2, rectOf(home).height / (NATIVE() * 5.2))) : K;
    const zooming = Math.abs(want - zoom) > 0.005;
    zoom = zooming ? zoom + (want - zoom) * Math.min(1, dt * 5) : want;

    // what hides him: the one frame he peeks from, or every frame he flies behind
    if (s.depthMode === 'behind_card') {
      const list = perch && perch.occluder && mode !== 'fly' ? [perch.occluder] : frames();
      cards = list.map((f) => {
        const q = rectOf(f);
        // the renderer draws inside our zoom around (s.x, s.y), so give it the frame in those coordinates
        const L = s.x + (q.left - s.x) / zoom, T = s.y + (q.top - s.y) / zoom, W = q.width / zoom, H = q.height / zoom;
        return { id: 'frame', selector: '.frame', left: L, top: T, right: L + W, bottom: T + H, width: W, height: H, borderRadius: 0 };
      });
    } else cards = [];

    const moving = zooming || mode === 'fly' || mode === 'waddle' || mode === 'takeoff' || mode === 'arrive' || Math.hypot(s.targetX - s.x, s.targetY - s.y) > 1.5;
    const every = moving ? 0 : mode === 'nap' ? 64 : 31;
    if (now - lastDraw >= every) {
      lastDraw = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(vw * dpr), hh = Math.round(vh * dpr);
      if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.translate(s.x, s.y); ctx.scale(zoom, zoom); ctx.translate(-s.x, -s.y);
      try { Kit.renderBumbleWorld(ctx, s, cards, t, vw, vh); } catch (e) { console.warn('bumble', e); }
      const r = NATIVE() * zoom;
      hit.style.transform = `translate(${Math.round(s.x - r * 1.3)}px, ${Math.round(s.y - r * 1.6)}px)`;
      hit.style.width = `${Math.round(r * 2.6)}px`; hit.style.height = `${Math.round(r * 2.9)}px`;
    }
    requestAnimationFrame(tick);
  }

  function start() {
    resize();
    if (still) { mode = 'perch'; goTo(choosePerch()); }
    requestAnimationFrame(tick);
  }
  // wait for the hero's layout (fonts, the Atom canvas) so his size is right from the first frame
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
