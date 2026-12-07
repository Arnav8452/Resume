// Bumble lives on this page the way he lives in Reflect, drawn with Reflect's own renderer (bumble.js).
//
// The page is his world, not your screen: he sits at places on the page and stays there when you scroll
// away, so he leaves the screen like anything else on it. He wanders the whole site, mostly nearby, and
// sometimes flies over to wherever you are reading.
//
// From Reflect (BumbleProvider + worldScanner):
//  - frames are his cards: he sits on their top borders with his feet dangling (on_ledge), lounges in
//    their corners, hides behind them and peeks over the top (behind_card: the renderer clips him out of
//    the card), and sometimes flies behind one on the way somewhere;
//  - he never sits where his body would cover words (measured on the text itself, like coversHeading);
//  - drag and drop: pick him up (surprised, then annoyed, then angry the longer you hold him), put him on
//    an edge and he stays there; drop him in mid-air and he tumbles and flies off in a huff. A long press
//    without moving pets him. A tap gets a wave; too many taps get steam;
//  - idle life: looks around (at your pointer), blinks, changes moods, waddles along an edge, naps with
//    his lavender sleep mask pulled down when nobody has moved for a while.
// For this site: he sits on Atom's prompt bar and watches him type, peeks suspiciously from behind the
// Shadow Scanner, goes home to his frame, and reacts to the exhibits (the page sends 'exhibit' events:
// Atom dancing, a new risk curve, a signature in the visitors' book). He is the size of the typing Atom.
(function () {
  const Kit = window.BumbleKit;
  if (!Kit) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAP_AFTER = 30; // seconds without scrolling, pointer or keys
  const PARK_SECONDS = 20; // how long he stays where you put him
  const MOODS = ['curious', 'smug', 'happy', 'neutral', 'judgmental', 'suspicious', 'smug', 'curious', 'annoyed'];
  const FRAMES = '.frame, .desk-screen';
  const WORDS = 'h1,h2,h3,h4,p,li,.cat,.medium,.role,.room-note,.eyebrow,.tests-legend,.caption,blockquote,.frame-tag,.links,.status,.note,header,footer span,label,figcaption,.when,.what,.where,.materials';

  const canvas = document.createElement('canvas');
  canvas.className = 'bumble-roam';
  canvas.setAttribute('aria-hidden', 'true');
  const hit = document.createElement('button');
  hit.className = 'bumble-hit';
  hit.type = 'button';
  hit.setAttribute('aria-label', 'Bumble. Tap him, or drag him somewhere.');
  document.body.append(canvas, hit);
  const ctx = canvas.getContext('2d');

  // page coordinates throughout; converted to the screen only to draw
  const sx = () => window.scrollX, sy = () => window.scrollY;
  const s = {
    x: sx() + innerWidth + 90, y: sy() + innerHeight * 0.3, vx: -60, vy: 0, targetX: 0, targetY: 0,
    scaleX: 1, scaleY: 1, rotation: 0, yaw: -0.4, targetYaw: -0.4,
    wingPhase: 0, wingAmplitude: 0.7, pupilX: 0, pupilY: 0, blinkTimer: 2.4, isBlinking: false,
    pose: 'struggling_fly', expression: 'curious', depthMode: 'foreground', activePerch: null,
    isDragging: false, dragOffsetX: 0, dragOffsetY: 0, evadeCooldown: 0,
    equippedProp: 'sleep_mask', wingGesture: null, wingGestureTimer: 0, eyeVariant: 3, tuftAngle: 0,
  };
  let mode = 'arrive', perch = null, timer = 1.2, moodTimer = 5, lookTimer = 1.5, gestureTimer = 0, bounce = 0;
  let lookX = 0, lookY = 0, lastActive = performance.now(), homeUntil = 0, parkedUntil = 0, taps = [], label = '';
  let pointer = null, zoom = 1, transitBehind = false, cards = [], press = null, first = true;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const NATIVE = () => (innerWidth < 768 ? 36 : 42); // the renderer's body radius

  // ---- size: as tall as the typing Atom on the prompt bar ----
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
  function pageRect(el) {
    const r = el.getBoundingClientRect(), x = sx(), y = sy();
    return { left: r.left + x, right: r.right + x, top: r.top + y, bottom: r.bottom + y, width: r.width, height: r.height };
  }
  const docW = () => document.documentElement.clientWidth;
  const view = () => ({ top: sy(), bottom: sy() + innerHeight });
  const frames = () => [...document.querySelectorAll(FRAMES)].filter((f) => f.getBoundingClientRect().width > 0);
  function wordRects() {
    const out = [], range = document.createRange(), x = sx(), y = sy();
    for (const el of document.querySelectorAll(WORDS)) {
      // the text itself, not boxes around pictures
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim()) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ left: r.left + x, right: r.right + x, top: r.top + y, bottom: r.bottom + y });
      }
    }
    for (const svg of document.querySelectorAll('[data-hand] svg')) out.push(pageRect(svg));
    return out;
  }
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const fits = (x, y) => { const r = R(); return y - r * 2.4 > 0 && x > r * 1.2 && x < docW() - r * 1.2; };

  // ---- perches: each finds its seat again if the layout moves ----
  const seatOn = (el, fx, dy = -16) => () => { const r = pageRect(el); return { x: r.left + r.width * fx, y: r.top + dy * K, edge: r.top }; };
  function perchesNow() {
    const words = wordRects(), r = R(), out = [];
    const ledgeBox = (p) => ({ left: p.x - r * 1.3, right: p.x + r * 1.3, top: p.y - r * 2.3, bottom: p.edge });
    const add = (p, weight) => {
      const at = p.seat();
      if (!at || !fits(at.x, at.y)) return;
      if (p.box && words.some((w) => overlaps(p.box(at), w))) return;
      p.weight = weight; out.push(p);
    };
    const atom = document.getElementById('mini-atom');

    for (const f of frames()) {
      const top = pageRect(f).top | 0, isHome = f.id === 'bumble-home', isDesk = f.classList.contains('desk-screen');
      // sit on the frame's top border, feet dangling
      for (const fx of [0.2, 0.5, 0.8]) add({ id: `ledge-${top}-${fx}`, el: f, seat: seatOn(f, fx), box: ledgeBox, kind: 'ledge' }, 3);
      if (isHome || isDesk) continue;
      // lounge in a bottom corner of the picture
      if (!f.classList.contains('book') && !f.querySelector('.printout')) {
        const border = parseFloat(getComputedStyle(f).borderBottomWidth) || 0;
        for (const fx of [0.1, 0.9]) {
          add({
            id: `lounge-${top}-${fx}`, el: f, kind: 'lounger', box: ledgeBox,
            seat: () => { const q = pageRect(f), floor = q.bottom - border - 4; return { x: q.left + q.width * fx, y: floor - r * 1.15, edge: floor }; },
          }, 2);
        }
      }
      // hide behind it and peek over the top: head and eyes only
      const term = f.querySelector('.printout');
      add({ id: `peek-${top}`, el: f, kind: 'peek', occluder: f, seat: seatOn(f, term ? 0.72 : pick([0.25, 0.7]), -20), box: ledgeBox, arrive: { expr: term ? 'suspicious' : 'curious' } }, term ? 3 : 2);
    }
    // the ruled lines between rooms
    for (const el of document.querySelectorAll('.room, .catalogue')) {
      const fx = rand(0.15, 0.85);
      add({ id: `rule-${pageRect(el).top | 0}-${fx.toFixed(1)}`, el, seat: seatOn(el, fx), box: ledgeBox, kind: 'ledge' }, 1.5);
    }
    // on Atom's prompt bar, next to him, watching him type
    const bar = atom && atom.closest('.desk-bar');
    if (bar) {
      const look = () => { const a = pageRect(atom); return { x: a.left + a.width * 0.5, y: a.top + a.height * 0.6 }; };
      add({
        id: 'atom-buddy', el: bar, kind: 'ledge', lookAt: look, box: ledgeBox,
        seat: () => { const b = pageRect(bar), a = pageRect(atom); return { x: a.left + a.width * 0.2 - r * 1.1, y: b.top - 16 * K, edge: b.top }; },
        arrive: { expr: 'curious' }, moods: ['curious', 'happy', 'smug', 'curious', 'suspicious'],
      }, 5);
    }
    // home, inside his own frame
    const home = document.getElementById('bumble-home');
    if (home) out.push({ id: 'home', el: home, home: true, kind: 'home', weight: 1.5, arrive: { expr: 'happy' }, seat: () => { const h = pageRect(home); return { x: h.left + h.width / 2, y: h.top + h.height * 0.56, edge: h.top }; } });
    return out;
  }
  // mostly nearby, mostly where you are reading, sometimes anywhere on the page
  function choosePerch(avoidId) {
    const all = perchesNow().filter((p) => p.id !== avoidId && !(perch && p.id === perch.id));
    if (!all.length) return null;
    const v = view(), vh = innerHeight;
    const scored = all.map((p) => {
      const at = p.seat(), seen = at.y > v.top + R() * 2.4 && at.y < v.bottom - 20;
      const near = Math.abs(at.y - (v.top + v.bottom) / 2) < vh * 1.5;
      const hop = Math.exp(-Math.abs(at.y - s.y) / (vh * 1.6));
      return [p, p.weight * (first ? (seen ? 1 : 0) : (seen ? 1 : near ? 0.35 : 0.08) * (0.3 + hop))];
    }).filter(([, w]) => w > 0);
    if (!scored.length) return all[0];
    let roll = Math.random() * scored.reduce((a, [, w]) => a + w, 0);
    for (const [p, w] of scored) { roll -= w; if (roll <= 0) return p; }
    return scored[scored.length - 1][0];
  }
  // where he can be put down: the nearest seat to the drop point (Reflect's resolveParkPerch)
  function parkAt(x, y) {
    let best = null, bd = Infinity;
    for (const p of perchesNow()) {
      if (p.kind === 'peek') continue;
      const at = p.seat(), d = Math.hypot(at.x - x, at.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best || bd > Math.max(140, R() * 3.2)) return null;
    // along a ledge, keep him where he was dropped
    if (best.kind === 'ledge' && best.el && !best.home) {
      const el = best.el, fx = Math.max(0.06, Math.min(0.94, (x - pageRect(el).left) / pageRect(el).width));
      const words = wordRects(), r = R(), at = seatOn(el, fx)();
      const box = { left: at.x - r * 1.3, right: at.x + r * 1.3, top: at.y - r * 2.3, bottom: at.edge };
      if (!words.some((w) => overlaps(box, w)) && fits(at.x, at.y)) return { ...best, id: `parked-${fx.toFixed(2)}`, seat: seatOn(el, fx) };
    }
    return best;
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
    if (!p) return;
    const from = perch && mode === 'perch' && (perch.kind === 'ledge' || perch.kind === 'lounger') ? perch : null;
    perch = p;
    const at = p.seat();
    s.targetX = at.x; s.targetY = at.y;
    s.wingGesture = null;
    if (still) { s.x = at.x; s.y = at.y; land(); return; }
    if (from && p.kind === from.kind && p.el === from.el && Math.abs(at.y - s.y) < 18 && Math.abs(at.x - s.x) <= 165 * K) { mode = 'waddle'; s.pose = 'waddling'; return; }
    // around the cards: if the trip crosses a frame, he sometimes ducks behind it on the way
    let inside = 0;
    const fr = frames().map(pageRect);
    for (let i = 1; i <= 5; i++) {
      const px = s.x + ((at.x - s.x) * i) / 6, py = s.y + ((at.y - s.y) * i) / 6;
      if (fr.some((q) => px > q.left && px < q.right && py > q.top && py < q.bottom)) inside++;
    }
    transitBehind = p.kind !== 'lounger' && inside >= 2 && Math.random() < 0.45;
    if (mode === 'fly') return;
    mode = 'takeoff'; s.pose = 'anticipation'; timer = 0.16;
  }
  function land() {
    mode = 'perch'; transitBehind = false; first = false;
    s.pose = 'sitting';
    s.vx = 0; s.vy = 0; s.rotation = 0;
    s.depthMode = perch.occluder ? 'behind_card' : perch.kind === 'home' ? 'foreground' : 'on_ledge';
    s.wingAmplitude = 0; s.leftWingAngle = undefined; s.rightWingAngle = undefined;
    bounce = 0.28;
    const a = perch.arrive || {};
    s.expression = a.expr || 'curious';
    if (a.gesture) { s.wingGesture = a.gesture; s.wingGestureTimer = a.hold || 1.6; gestureTimer = a.hold || 1.6; }
    if (perch.lookAt) lookTimer = 0;
    moodTimer = (a.hold || 0) + rand(2.5, 4.5);
    timer = perch.home ? rand(14, 22) : perch.kind === 'peek' ? rand(4, 7) : rand(8, 15);
    if (performance.now() < parkedUntil) timer = Math.max(timer, (parkedUntil - performance.now()) / 1000);
  }
  function nap() { mode = 'nap'; s.pose = 'sleep'; s.expression = 'sleepy'; s.wingGesture = null; }
  function wake(grumpy) { mode = 'perch'; s.pose = 'sitting'; s.expression = grumpy ? 'annoyed' : 'curious'; moodTimer = 1.8; timer = Math.max(timer, rand(4, 8)); bounce = 0.2; }

  function active() { lastActive = performance.now(); if (mode === 'nap' && onScreen()) wake(false); }
  addEventListener('scroll', active, { passive: true });
  addEventListener('keydown', active);
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX + sx(), y: e.clientY + sy(), at: performance.now() }; active(); }, { passive: true });
  addEventListener('touchstart', active, { passive: true });
  addEventListener('resize', () => resize());

  function react(expr, gesture, hold) {
    s.expression = expr;
    if (gesture) { s.wingGesture = gesture; s.wingGestureTimer = hold; gestureTimer = hold; }
    moodTimer = hold + 1;
  }
  function tap() {
    const now = performance.now();
    lastActive = now;
    taps = taps.filter((t) => now - t < 2500).concat(now);
    if (mode === 'nap') { wake(true); return; }
    if (taps.length >= 4) { react('annoyed', 'hips', 1.6); s.fx = 'steam'; s.fxTimer = 1.6; return; }
    react('excited', 'wave', 1.3);
  }

  // ---- drag and drop ----
  hit.addEventListener('pointerdown', (e) => {
    if (press || mode === 'arrive') return;
    press = { id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY, moved: false, wasNap: mode === 'nap' };
    try { hit.setPointerCapture(e.pointerId); } catch (err) {}
    s.dragOffsetX = s.x - (e.clientX + sx());
    s.dragOffsetY = s.y - (e.clientY + sy());
    lastActive = performance.now();
  });
  hit.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
      press.moved = true;
      mode = 'drag'; s.isDragging = true; s.pose = 'dragged'; s.depthMode = 'foreground';
      s.wingGesture = null; s.fx = null; transitBehind = false; s.rotation = 0;
    }
    if (press.moved) {
      const nx = e.clientX + sx() + s.dragOffsetX, ny = e.clientY + sy() + s.dragOffsetY;
      s.vx = (nx - s.x) * 18; s.vy = (ny - s.y) * 18;
      s.x = nx; s.y = ny;
      const held = performance.now() - press.t;
      s.expression = held < 280 ? 'surprised' : held < 1500 ? 'annoyed' : 'angry';
    }
  });
  function release(e) {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    press = null;
    try { hit.releasePointerCapture(e.pointerId); } catch (err) {}
    if (!p.moved) {
      if (performance.now() - p.t < 450 || p.wasNap) { tap(); return; }
      // a long press without moving is a pet, and he adores it
      s.fx = 'hearts'; s.fxTimer = 2.6; react('happy', null, 2.6); s.isBlinking = true; s.blinkTimer = 0.6;
      if (mode === 'perch') timer = Math.max(timer, 6);
      return;
    }
    s.isDragging = false; s.rotation = 0;
    const spot = parkAt(s.x, s.y);
    if (spot) {
      parkedUntil = performance.now() + PARK_SECONDS * 1000;
      spot.arrive = { expr: Math.random() < 0.5 ? 'smug' : 'happy' };
      mode = 'fly'; s.pose = 'struggling_fly'; perch = null;
      goTo(spot);
    } else {
      // put down in mid-air: he tumbles, then flies off in a huff
      mode = 'tumble'; s.pose = 'fall'; timer = 0.45; s.expression = 'annoyed';
    }
  }
  hit.addEventListener('pointerup', release);
  hit.addEventListener('pointercancel', release);
  hit.addEventListener('click', (e) => { if (e.detail === 0) tap(); }); // keyboard
  hit.addEventListener('contextmenu', (e) => e.preventDefault());

  // the exhibits tell him what happened; he comes over if he is close enough to see it
  addEventListener('exhibit', (e) => {
    const { what, el } = e.detail || {};
    lastActive = performance.now();
    if (mode === 'drag' || mode === 'tumble') return;
    if (mode === 'nap') wake(false);
    const how = { 'atom-dance': ['excited', 'clap', 2.6], risk: ['shocked', 'facepalm', 1.4], book: ['happy', 'clap', 2.4] }[what] || ['curious', null, 1];
    react(...how);
    const frame = el && el.closest && el.closest('.frame');
    if (!frame || still || (perch && perch.el === frame && mode === 'perch')) return;
    if (Math.abs(pageRect(frame).top - s.y) > innerHeight * 1.5) return;
    const near = perchesNow().filter((p) => p.el === frame);
    const ledges = near.filter((p) => p.kind === 'ledge'), seats = ledges.length ? ledges : near.filter((p) => p.kind === 'lounger');
    if (seats.length) { const p = pick(seats); p.arrive = { expr: how[0], gesture: how[1], hold: how[2] }; parkedUntil = 0; goTo(p); }
  });

  window.BumbleRoam = {
    callHome() {
      lastActive = performance.now();
      if (mode === 'drag') return;
      if (mode === 'nap') wake(false);
      homeUntil = performance.now() + 25000; parkedUntil = 0;
      const p = perchesNow().find((q) => q.home);
      if (p) goTo(p);
    },
  };

  function onScreen(pad = 0) {
    const r = R() * zoom * 1.6, x = s.x - sx(), y = s.y - sy();
    return x > -r - pad && x < innerWidth + r + pad && y > -r * 1.6 - pad && y < innerHeight + r + pad;
  }

  let last = performance.now(), lastDraw = 0, blank = false;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000, vw = innerWidth, vh = innerHeight;

    if (perch && mode !== 'drag' && mode !== 'tumble') { const at = perch.seat(); if (at) { s.targetX = at.x; s.targetY = at.y; } }

    if (mode === 'arrive') {
      timer -= dt; s.x += s.vx * dt; s.wingPhase += dt * 32;
      if (timer <= 0) { mode = 'perch'; goTo(choosePerch()); }
    } else if (mode === 'drag') {
      s.wingPhase += dt * 40;
      s.vx *= 0.8; s.vy *= 0.8;
      s.targetYaw = Math.max(-0.4, Math.min(0.4, s.vx * 0.002));
    } else if (mode === 'tumble') {
      timer -= dt; s.vy += 900 * dt; s.vx *= 0.96;
      s.x += s.vx * dt; s.y += s.vy * dt; s.rotation += dt * 6;
      if (timer <= 0) { s.rotation = 0; mode = 'fly'; s.pose = 'struggling_fly'; s.fx = 'steam'; s.fxTimer = 1.4; perch = null; goTo(choosePerch()); }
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
      const dist = Math.hypot(s.targetX - s.x, s.targetY - s.y);
      const sp = Math.hypot(s.vx, s.vy), max = (vw < 768 ? 230 : 280) * Math.max(0.7, K) * (dist > vh ? 2.2 : 1); // long trips: faster
      if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const stretch = Math.min(sp * 0.0003, 0.1);
      s.scaleX = 1 - stretch; s.scaleY = 1 + stretch;
      s.rotation = Math.max(-0.25, Math.min(0.25, s.vx * 0.0012));
      s.targetYaw = Math.abs(s.vx) > 20 ? Math.sign(s.vx) * 0.45 : 0;
      if (s.expression === 'sleepy') s.expression = 'curious';
      if (s.fxTimer > 0) { s.fxTimer -= dt; if (s.fxTimer <= 0) s.fx = null; }
      if (transitBehind && dist < 46 * K && !perch.occluder) transitBehind = false; // out in front for the seat
      if (dist <= 12 * K) land();
    } else if (mode === 'waddle') {
      s.wingPhase += dt * 32;
      s.leftWingAngle = Math.sin(s.wingPhase) * 0.2; s.rightWingAngle = -Math.sin(s.wingPhase) * 0.2;
      s.wingAmplitude = 0.35; s.depthMode = 'on_ledge';
      s.x += Math.max(-70 * K * dt, Math.min(70 * K * dt, (s.targetX - s.x) * Math.min(1, dt * 8.5)));
      s.y += (s.targetY + Math.abs(Math.sin(t * 22)) * -5.5 * K - s.y) * Math.min(1, dt * 14);
      s.rotation = Math.sin(t * 22) * 0.08; s.scaleX = 1.03; s.scaleY = 0.97;
      s.targetYaw = Math.sign(s.targetX - s.x) * 0.45;
      if (Math.abs(s.targetX - s.x) <= 3) land();
    } else if (perch) {
      s.x += (s.targetX - s.x) * Math.min(1, 15 * dt);
      s.y += (s.targetY - s.y) * Math.min(1, 15 * dt);
      s.rotation += (0 - s.rotation) * Math.min(1, 12 * dt);
      const breath = 0.018 * Math.sin(t * (mode === 'nap' ? 1.4 : 2.6));
      const b = bounce > 0 ? Math.sin((1 - bounce / 0.28) * Math.PI) * 0.12 : 0;
      bounce = Math.max(0, bounce - dt);
      s.scaleX = 1 + b * 0.8 - breath * 0.5; s.scaleY = 1 - b + breath;
      if (gestureTimer > 0) { gestureTimer -= dt; if (gestureTimer <= 0) s.wingGesture = null; }
      if (s.fxTimer > 0) { s.fxTimer -= dt; if (s.fxTimer <= 0) s.fx = null; }

      if (mode === 'perch') {
        timer -= dt; moodTimer -= dt; lookTimer -= dt;
        if (moodTimer <= 0) { s.expression = pick(perch.moods || MOODS); moodTimer = rand(4.5, 7.5); }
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
          else goTo(choosePerch(perch.id));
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
    const want = atHome ? Math.max(K, Math.min(2.2, home.getBoundingClientRect().height / (NATIVE() * 5.2))) : K;
    const zooming = Math.abs(want - zoom) > 0.005;
    zoom = zooming ? zoom + (want - zoom) * Math.min(1, dt * 5) : want;

    // draw only while he is on screen; off screen he carries on with his life
    const visible = onScreen(40);
    const moving = zooming || mode === 'fly' || mode === 'waddle' || mode === 'takeoff' || mode === 'arrive' || mode === 'drag' || mode === 'tumble' || Math.hypot(s.targetX - s.x, s.targetY - s.y) > 1.5;
    const every = moving ? 0 : mode === 'nap' ? 64 : 31;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(vw * dpr), hh = Math.round(vh * dpr);
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; blank = false; }
    if (!visible) {
      if (!blank) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); blank = true; }
      hit.style.display = 'none';
    } else if (now - lastDraw >= every || blank) {
      lastDraw = now; blank = false;
      const ox = sx(), oy = sy();
      // what hides him: the frame he peeks from, or every frame he flies behind (in the renderer's zoomed space)
      if (s.depthMode === 'behind_card') {
        const list = perch && perch.occluder && mode !== 'fly' ? [perch.occluder] : frames();
        const cx = s.x - ox, cy = s.y - oy;
        cards = list.map((f) => {
          const q = f.getBoundingClientRect();
          const L = cx + (q.left - cx) / zoom, T = cy + (q.top - cy) / zoom, W = q.width / zoom, H = q.height / zoom;
          return { id: 'frame', selector: '.frame', left: L, top: T, right: L + W, bottom: T + H, width: W, height: H, borderRadius: 0 };
        });
      } else cards = [];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      s.x -= ox; s.y -= oy; // the renderer draws in screen space
      ctx.translate(s.x, s.y); ctx.scale(zoom, zoom); ctx.translate(-s.x, -s.y);
      try { Kit.renderBumbleWorld(ctx, s, cards, t, vw, vh); } catch (e) { console.warn('bumble', e); }
      const r = NATIVE() * zoom;
      hit.style.display = '';
      hit.style.transform = `translate(${Math.round(s.x - r * 1.3)}px, ${Math.round(s.y - r * 1.6)}px)`;
      hit.style.width = `${Math.round(r * 2.6)}px`; hit.style.height = `${Math.round(r * 2.9)}px`;
      s.x += ox; s.y += oy;
    }
    requestAnimationFrame(tick);
  }

  function start() {
    resize();
    if (still) { mode = 'perch'; goTo(choosePerch()); }
    requestAnimationFrame(tick);
  }
  // wait for the layout (fonts, Atom's canvas) so his size is right from the first frame
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
