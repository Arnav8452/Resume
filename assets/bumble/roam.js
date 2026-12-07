// Bumble lives on this page the way he lives in Reflect: this is Reflect's BumbleProvider behaviour
// (its skit director, skits, flight/fall physics, gaze engine, taps and drag and drop), ported to a
// plain page and drawn with Reflect's own renderer (bumble.js).
//
// One difference, on purpose: the page is his world, not your screen. Everything is in page
// coordinates, so when you scroll away he stays where he is and leaves the screen like anything else.
// He keeps living there; some of his beats bring him back to whatever you are reading (photobombs,
// coming back from exploring, pressing his face on the glass), others take him off exploring the
// other rooms.
//
// His world here: frames are his cards (sits on their top borders, lounges in their bottom corners,
// hides behind them and peeks over the top, flies behind them), the ruled lines between rooms, Atom's
// prompt bar (where he watches Atom type), his own frame (home). He never sits on words.
(function () {
  const Kit = window.BumbleKit;
  if (!Kit) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reflect's Skit Director: one beat every 3.5-5.0s, in this order (weighted by repetition)
  const SKIT_ROTATION = [
    'flutter_hop_relocate', 'ledge_hang', 'read_and_judge', 'ledge_waddle_audit', 'paragraph_photobomb',
    'flutter_hop_relocate', 'clumsy_slip', 'exhibit_hijack', 'tsk_head_shake', 'side_hide_and_peek',
    'flutter_hop_relocate', 'lazy_stretch', 'spark_chase', 'read_and_judge', 'stamina_crash',
    'flutter_hop_relocate', 'up_close_invasion', 'side_hide_and_peek', 'nod_off_and_startle', 'bottom_seat_judge',
    'wander_off', 'flutter_hop_relocate', 'offscreen_lounge', 'atom_watch', 'bottom_seat_judge',
    'side_hide_and_peek', 'offscreen_lounge', 'ledge_hang', 'dance', 'dramatic_nap',
  ];
  const SKIT_IDLE_GATES = { up_close_invasion: 5, nod_off_and_startle: 10 };
  const ARRIVAL_SKITS = new Set(['flutter_hop_relocate', 'bottom_seat_judge', 'paragraph_photobomb', 'exhibit_hijack', 'ledge_waddle_audit', 'side_hide_and_peek', 'atom_watch', 'react', 'boomerang_return']);
  const nextSkitDelay = () => 3.5 + Math.random() * 1.5;
  const PARK_SECONDS = 20;
  const FRAMES = '.frame, .desk-screen';
  // like Reflect's coversHeading: he never sits on a heading (he does happily sit on everything else)
  const WORDS = 'h1,h2,h3,h4,.room-num,.cat';
  // cards he sits on, like Reflect's insight sections: the captions, wall text, CV entries, the catalogue
  const CARDS = '.label, .wall-text, .cv .entry, .catalogue li, blockquote.cert, .book form';

  // He is drawn on a small canvas that lives in the page (not a full-screen overlay), so the browser
  // scrolls him with the content for free and only a little square is ever repainted. The layer
  // covers the whole page and clips him, so he can never make the page wider than the screen.
  const layer = document.createElement('div');
  layer.className = 'bumble-layer';
  const canvas = document.createElement('canvas');
  canvas.className = 'bumble-roam';
  canvas.setAttribute('aria-hidden', 'true');
  const hit = document.createElement('button');
  hit.className = 'bumble-hit';
  hit.type = 'button';
  hit.setAttribute('aria-label', 'Bumble. Tap him, or drag him somewhere.');
  layer.append(canvas, hit);
  document.body.append(layer);
  const ctx = canvas.getContext('2d');

  const sx = () => window.scrollX, sy = () => window.scrollY;
  const s = {
    x: sx() + innerWidth + 90, y: sy() + innerHeight * 0.32, vx: -120, vy: 0, targetX: 0, targetY: 0,
    scaleX: 1, scaleY: 1, rotation: 0, yaw: -0.4, targetYaw: 0,
    wingPhase: 0, wingAmplitude: 0.7, pupilX: 0, pupilY: 0, blinkTimer: 2.4, isBlinking: false,
    pose: 'struggling_fly', expression: 'curious', depthMode: 'foreground', activePerch: null,
    isDragging: false, dragOffsetX: 0, dragOffsetY: 0, evadeCooldown: 0,
    equippedProp: 'sleep_mask', wingGesture: null, wingGestureTimer: 0, eyeVariant: 3, tuftAngle: 0,
    fx: null, fxTimer: 0, spark: null, glassPress: 0, celebrationSparkles: 0, holdingMirror: false, pointDir: 1,
  };
  let perch = null, skit = null, step = 0, stepTimer = 0, skitAt = 0, skitTimer = 1.5, rot = Math.floor(Math.random() * SKIT_ROTATION.length);
  let idle = 0, queued = null, queuedDelay = 0, reaction = 0, poseTimer = 0, floorY = 0, hangOffset = 0, squash = 0;
  let transitBehind = false, crashLanding = null, relocateAfterCrash = false, lastPreenAt = 0, mirrorTimer = 0;
  let lookTX = null, lookTY = null, ambient = 2.5, pointer = null, touchMode = false;
  let zoom = 1, cards = [], press = null, parkedUntil = 0, homeUntil = 0, taps = [], label = '', sulkAnchor = null;
  let K = 1;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  const NATIVE = () => (innerWidth < 768 ? 36 : 42); // the renderer's body radius
  const R = () => NATIVE() * K;

  // ---------- size: as tall as the typing Atom on his prompt bar ----------
  function measure() {
    const N = 400, c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d');
    const probe = { ...s, x: N / 2, y: N * 0.55, pose: 'sitting', depthMode: 'foreground', wingAmplitude: 0, vx: 0, vy: 0, rotation: 0, yaw: 0, scaleX: 1, scaleY: 1, spark: null, fx: null, celebrationSparkles: 0 };
    try { Kit.renderBumbleWorld(g, probe, [], 0, innerWidth, innerHeight); } catch (e) { return 0; }
    const d = g.getImageData(0, 0, N, N).data;
    let top = -1, bottom = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { if (top < 0) top = y; bottom = y; break; }
    return bottom > top ? bottom - top : 0;
  }
  function resize() {
    const tall = measure() || NATIVE() * 2.9;
    const atom = document.getElementById('mini-atom');
    const h = atom ? atom.getBoundingClientRect().height : 0;
    K = h ? Math.max(0.45, Math.min(1.6, (h * 0.69) / tall)) : 1; // the typing Atom fills 69% of its canvas's height
  }

  // ---------- the world (page coordinates) ----------
  function pageRect(el) {
    const r = el.getBoundingClientRect(), x = sx(), y = sy();
    return { left: r.left + x, right: r.right + x, top: r.top + y, bottom: r.bottom + y, width: r.width, height: r.height };
  }
  function headerH() {
    const h = document.querySelector('header.top');
    return h && getComputedStyle(h).position === 'sticky' ? h.getBoundingClientRect().height : 0;
  }
  const view = () => ({ top: sy() + headerH(), bottom: sy() + innerHeight, mid: sy() + (headerH() + innerHeight) / 2 });
  const docW = () => document.documentElement.clientWidth;
  const frames = () => [...document.querySelectorAll(FRAMES)].filter((f) => f.getBoundingClientRect().width > 0);
  let wordCache = null, wordAt = 0, wordH = 0;
  function wordRects() { // cached for a few seconds: walking every text node is the expensive part
    const h = document.documentElement.scrollHeight;
    if (wordCache && performance.now() - wordAt < 4000 && h === wordH) return wordCache;
    wordCache = measureWords(); wordAt = performance.now(); wordH = h;
    return wordCache;
  }
  function measureWords() {
    const out = [], range = document.createRange(), x = sx(), y = sy();
    for (const el of document.querySelectorAll(WORDS)) {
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
  const seatOn = (el, fx, dy = -16) => () => { const r = pageRect(el); return { x: r.left + r.width * fx, y: r.top + dy * K, edge: r.top }; };
  const spot = (id, fn) => ({ id, kind: 'air', seat: fn }); // a place in mid-air (spark, hover, glass)

  function perchesNow() {
    const words = wordRects(), r = R(), out = [];
    const ledgeBox = (p) => ({ left: p.x - r * 1.3, right: p.x + r * 1.3, top: p.y - r * 2.3, bottom: p.edge });
    const add = (p, weight) => {
      const at = p.seat();
      if (!at || !fits(at.x, at.y)) return;
      if (p.box && words.some((w) => overlaps(p.box(at), w))) return;
      p.weight = weight; out.push(p);
    };
    for (const f of frames()) {
      const top = pageRect(f).top | 0, isHome = f.id === 'bumble-home', isDesk = f.classList.contains('desk-screen');
      for (const fx of [0.2, 0.5, 0.8]) add({ id: `ledge-${top}-${fx}`, el: f, seat: seatOn(f, fx), box: ledgeBox, kind: 'ledge' }, 3);
      if (isHome || isDesk) continue;
      if (!f.classList.contains('book') && !f.querySelector('.printout')) {
        const border = parseFloat(getComputedStyle(f).borderBottomWidth) || 0;
        for (const fx of [0.1, 0.9]) {
          add({ id: `lounge-${top}-${fx}`, el: f, kind: 'lounger', box: ledgeBox, exhibit: true,
            seat: () => { const q = pageRect(f), fl = q.bottom - border - 4; return { x: q.left + q.width * fx, y: fl - r * 1.15, edge: fl }; } }, 2);
        }
      }
      const term = f.querySelector('.printout');
      add({ id: `peek-${top}`, el: f, kind: 'peek', occluder: f, seat: seatOn(f, term ? 0.72 : pickOne([0.25, 0.7]), -20), box: ledgeBox }, term ? 3 : 2);
    }
    for (const el of document.querySelectorAll(CARDS)) {
      if (el.getBoundingClientRect().width < 60) continue;
      const top = pageRect(el).top | 0;
      for (const fx of [0.25, 0.7]) add({ id: `card-${top}-${fx}`, el, seat: seatOn(el, fx), box: ledgeBox, kind: 'ledge' }, 2);
    }
    for (const el of document.querySelectorAll('.room, .catalogue')) {
      const fx = rand(0.15, 0.85);
      add({ id: `rule-${pageRect(el).top | 0}-${fx.toFixed(1)}`, el, seat: seatOn(el, fx), box: ledgeBox, kind: 'ledge' }, 1.5);
    }
    const atom = document.getElementById('mini-atom'), bar = atom && atom.closest('.desk-bar');
    if (bar) {
      add({ id: 'atom-buddy', el: bar, kind: 'ledge', box: ledgeBox,
        lookAt: () => { const a = pageRect(atom); return { x: a.left + a.width * 0.5, y: a.top + a.height * 0.6 }; },
        seat: () => { const b = pageRect(bar), a = pageRect(atom); return { x: a.left + a.width * 0.2 - r * 1.1, y: b.top - 16 * K, edge: b.top }; } }, 5);
    }
    const home = document.getElementById('bumble-home');
    if (home) out.push({ id: 'home', el: home, home: true, kind: 'home', weight: 1.2, seat: () => { const h = pageRect(home); return { x: h.left + h.width / 2, y: h.top + h.height * 0.56, edge: h.top }; } });
    return out;
  }
  const inView = (at) => { const v = view(); return at.y - R() * 2.2 > v.top && at.y < v.bottom - 10; };
  const onScreen = (pad = 0) => {
    const r = R() * zoom * 1.6, x = s.x - sx(), y = s.y - sy();
    return x > -r - pad && x < innerWidth + r + pad && y > -r * 1.6 - pad && y < innerHeight + r + pad;
  };
  // Reflect's pickNextPerchSpot, in his world: seats around where he is (the screen, if he is on it)
  function pickPerch(kind = 'default', opts = {}) {
    const all = perchesNow().filter((p) => !(perch && p.id === perch.id));
    const sight = (p) => { const v = view(), y = p.seat().y, h = v.bottom - v.top; return y > v.top + h * 0.28 && y < v.top + h * 0.78; };
    const match = {
      default: (p) => p.kind !== 'home' || Math.random() < 0.35,
      ledge: (p) => p.kind === 'ledge',
      peek: (p) => p.kind === 'peek',
      bottom: (p) => p.kind === 'lounger',
      exhibit: (p) => p.exhibit,
      sight: (p) => (p.kind === 'ledge' || p.kind === 'lounger') && sight(p),
      inview: (p) => p.kind !== 'home' && inView(p.seat()),
    }[kind];
    const c = all.filter(match);
    if (!c.length) return null;
    const ay = opts.aroundY !== undefined ? opts.aroundY : onScreen() ? view().mid : s.y;
    const span = innerHeight * (opts.span || 0.65);
    let near = c.filter((p) => Math.abs(p.seat().y - ay) < span);
    if (!near.length) near = c.slice().sort((a, b) => Math.abs(a.seat().y - ay) - Math.abs(b.seat().y - ay)).slice(0, 4);
    const scored = near.map((p) => { const at = p.seat(); return [p, p.weight * Math.exp(-Math.hypot(at.x - s.x, at.y - s.y) / 700)]; });
    let roll = Math.random() * scored.reduce((a, [, w]) => a + w, 0);
    for (const [p, w] of scored) { roll -= w; if (roll <= 0) return p; }
    return scored[scored.length - 1][0];
  }
  function parkAt(x, y) { // Reflect's resolveParkPerch: the nearest seat to where he was put down
    let best = null, bd = Infinity;
    for (const p of perchesNow()) {
      if (p.kind === 'peek') continue;
      const at = p.seat(), d = Math.hypot(at.x - x, at.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best || bd > Math.max(140, R() * 3.2)) return null;
    if (best.kind === 'ledge' && best.el && !best.home && best.id !== 'atom-buddy') {
      const el = best.el, q = pageRect(el), fx = Math.max(0.06, Math.min(0.94, (x - q.left) / q.width));
      const r = R(), at = seatOn(el, fx)(), box = { left: at.x - r * 1.3, right: at.x + r * 1.3, top: at.y - r * 2.3, bottom: at.edge };
      if (!wordRects().some((w) => overlaps(box, w)) && fits(at.x, at.y)) return { ...best, id: `parked-${fx.toFixed(2)}`, seat: seatOn(el, fx) };
    }
    return best;
  }

  // ---------- helpers ----------
  const gestureFor = (g, secs) => { s.wingGesture = g; s.wingGestureTimer = g ? secs : 0; };
  const fxFor = (f, secs) => { s.fx = f; s.fxTimer = secs; };
  const queue = (expr, delay) => { queued = expr; queuedDelay = delay; };
  const depthOf = (p) => (!p ? 'foreground' : p.occluder ? 'behind_card' : p.kind === 'ledge' || p.kind === 'lounger' ? 'on_ledge' : 'foreground');
  const seatedPose = () => (perch && perch.pose) || 'sitting';
  const flying = () => s.pose === 'struggling_fly' || s.pose === 'anticipation';

  function placePerch(p, allowWaddle) {
    if (!p) return false;
    const prev = perch;
    perch = p; hangOffset = 0;
    const at = p.seat();
    s.targetX = at.x; s.targetY = at.y; floorY = at.y;
    if (still) { s.x = at.x; s.y = at.y; s.pose = seatedPose(); s.depthMode = depthOf(p); return true; }
    if (allowWaddle && prev && prev.el && prev.el === p.el && !flying() && Math.abs(at.y - s.y) < 20) { s.pose = 'waddling'; return true; }
    // around the cards: a trip across a frame sometimes goes behind it, rising over its top edge at the end
    let inside = 0;
    const fr = frames().map(pageRect);
    for (let i = 1; i <= 5; i++) {
      const px = s.x + ((at.x - s.x) * i) / 6, py = s.y + ((at.y - s.y) * i) / 6;
      if (fr.some((q) => px > q.left && px < q.right && py > q.top && py < q.bottom)) inside++;
    }
    transitBehind = p.kind !== 'lounger' && p.kind !== 'air' && Math.hypot(at.x - s.x, at.y - s.y) > 110 && inside >= 2 && Math.random() < 0.45;
    if (!flying()) { s.pose = 'anticipation'; poseTimer = 0.16; gestureFor(null); }
    return true;
  }
  function beginPanicFall(fy, jumpVy = -220) {
    s.pose = 'panic'; poseTimer = 0.16; s.vy = jumpVy; s.vx = 0;
    s.expression = 'shocked'; floorY = Math.max(fy, s.y + 8); s.wingAmplitude = 0.35;
  }
  function startSkit(name) { skit = name; step = 0; skitAt = performance.now(); skitTimer = nextSkitDelay(); }
  const relocate = () => { skit = 'flutter_hop_relocate'; placePerch(pickPerch('default')); };

  // ---------- the Skit Director ----------
  function startNextSkit() {
    if (press || s.isDragging) return;
    if (s.pose === 'sleep') { s.pose = seatedPose(); s.expression = 'annoyed'; }
    const now = performance.now();
    const parked = now < parkedUntil || now < homeUntil;
    let name = 'narcissistic_preen';
    for (let tries = 0; tries < SKIT_ROTATION.length; tries++) {
      const c = SKIT_ROTATION[rot % SKIT_ROTATION.length];
      rot += 1;
      const gate = SKIT_IDLE_GATES[c];
      if (gate !== undefined && idle < gate) continue;
      if (parked && !['narcissistic_preen', 'nod_off_and_startle', 'read_and_judge', 'dance'].includes(c)) continue;
      name = c;
      break;
    }
    startSkit(name);
    const sitting = perch && !flying() && s.pose !== 'waddling';
    switch (name) {
      case 'flutter_hop_relocate': // curious traveller: flies to another seat and inspects it
        s.expression = 'curious';
        placePerch(pickPerch('default'));
        break;
      case 'paragraph_photobomb': // plants himself on the edge of what you are reading
        s.expression = 'curious';
        if (!placePerch(pickPerch('sight') || pickPerch('inview'))) relocate();
        break;
      case 'exhibit_hijack': // Reflect's button_hijack: sits right on an exhibit, arms crossed
        s.expression = 'curious';
        if (!placePerch(pickPerch('exhibit', { span: 0.9 }))) relocate();
        break;
      case 'atom_watch': { // goes and watches Atom type, if Atom is near
        s.expression = 'curious';
        const p = perchesNow().find((q) => q.id === 'atom-buddy');
        if (p && Math.abs(p.seat().y - s.y) < innerHeight * 1.6) placePerch(p); else relocate();
        break;
      }
      case 'side_hide_and_peek': // hops off, slips behind a frame, peeks over its top
        s.expression = 'suspicious';
        if (!placePerch(pickPerch('peek'))) relocate();
        break;
      case 'bottom_seat_judge':
        s.expression = 'curious';
        if (!placePerch(pickPerch('bottom'))) { skit = 'read_and_judge'; stepTimer = 3.8; }
        break;
      case 'ledge_waddle_audit': {
        s.expression = 'curious';
        if (sitting && perch.kind === 'ledge' && perch.el && !perch.home) {
          const q = pageRect(perch.el), dir = s.x < q.left + q.width / 2 ? 1 : -1;
          const fx = Math.max(0.08, Math.min(0.92, (s.x + dir * rand(80, 140) * K - q.left) / q.width));
          const r = R(), at = seatOn(perch.el, fx)(), box = { left: at.x - r * 1.3, right: at.x + r * 1.3, top: at.y - r * 2.3, bottom: at.edge };
          if (!wordRects().some((w) => overlaps(box, w))) { placePerch({ ...perch, id: `waddle-${fx.toFixed(2)}`, seat: seatOn(perch.el, fx) }, true); break; }
        }
        skit = 'flutter_hop_relocate'; placePerch(pickPerch('ledge'));
        break;
      }
      case 'ledge_hang': // teeters on the edge, slips, hangs off it by his wings, scrambles back up
        if (sitting && perch.kind === 'ledge' && !perch.home) { s.expression = 'neutral'; stepTimer = 0.55; }
        else { skit = 'flutter_hop_relocate'; placePerch(pickPerch('ledge')); }
        break;
      case 'clumsy_slip':
        if (sitting && (perch.kind === 'ledge' || perch.kind === 'lounger')) { s.expression = 'surprised'; stepTimer = 0.7; }
        else skit = null;
        break;
      case 'read_and_judge': s.expression = 'curious'; stepTimer = 3.8; break;
      case 'tsk_head_shake': s.expression = 'curious'; stepTimer = 1.8; break;
      case 'lazy_stretch': s.expression = 'tired'; stepTimer = 2.2; break;
      case 'dance': s.expression = 'smug'; stepTimer = 3.2; fxFor('notes', 3.4); gestureFor('wave', 3.0); break;
      case 'nod_off_and_startle': s.expression = 'tired'; stepTimer = 4.0; skitTimer = 4.6; break;
      case 'narcissistic_preen':
        s.expression = 'smug'; stepTimer = 2.6; lastPreenAt = now; s.holdingMirror = true; mirrorTimer = 2.6;
        s.isBlinking = true; s.blinkTimer = 0.75; s.celebrationSparkles = Math.max(s.celebrationSparkles, 1.8); queue('happy', 1.1);
        break;
      case 'spark_chase': { // a gold thought-mote appears ~100px away; eyes lock on, crouch, pounce
        const dir = s.x - sx() > innerWidth / 2 ? -1 : 1;
        const spx = Math.max(sx() + 54, Math.min(sx() + innerWidth - 54, s.x + dir * 100 * Math.max(0.8, K)));
        const spy = Math.max(view().top + 60, s.y - 10);
        s.spark = { active: true, x: spx, y: spy, vx: dir * 18, vy: -6, timer: 3.2 };
        s.expression = 'surprised'; queue('curious', 0.35);
        placePerch(spot('spark', () => ({ x: s.spark ? s.spark.x : s.x, y: s.spark ? s.spark.y : s.y, edge: s.y })));
        if (s.pose === 'anticipation') poseTimer = 0.22;
        break;
      }
      case 'stamina_crash': { // cocky hover above a ledge, stamina runs out, panic, falls, pancakes onto it
        const land = (onScreen() && pickPerch('sight')) || pickPerch('ledge');
        if (!land) { skit = null; break; }
        crashLanding = land; stepTimer = 1.5; s.expression = 'smug';
        placePerch(spot('stamina-hover', () => { const a = land.seat(); return { x: a.x, y: a.y - 70 * Math.max(0.8, K), edge: a.edge }; }));
        break;
      }
      case 'up_close_invasion': // "Hello?!": the middle of your screen, face pressed against the glass
        s.expression = 'suspicious';
        placePerch(spot('glass', () => ({ x: sx() + innerWidth / 2, y: sy() + Math.max(110 + headerH(), innerHeight * 0.38), edge: 0 })));
        break;
      case 'wander_off': { // explorer: off to another part of the page for a while, then back to you
        const v = view(), far = perchesNow().filter((p) => p.kind !== 'home' && (p.seat().y < v.top - innerHeight * 0.6 || p.seat().y > v.bottom + innerHeight * 0.6));
        if (!far.length) { relocate(); break; }
        const nearish = far.filter((p) => Math.abs(p.seat().y - s.y) < innerHeight * 3.5);
        s.expression = 'curious';
        placePerch(pickOne(nearish.length ? nearish : far));
        break;
      }
      case 'offscreen_lounge': { // his own thing on a ledge just out of view; scroll there and you find him
        const v = view(), opts = perchesNow().filter((p) => (p.kind === 'ledge' || p.kind === 'lounger') && ((p.seat().y < v.top - 20 && p.seat().y > v.top - 900) || (p.seat().y > v.bottom + R() && p.seat().y < v.bottom + 900)));
        if (!opts.length || !onScreen()) { relocate(); break; }
        s.expression = 'curious';
        placePerch(pickOne(opts));
        break;
      }
      case 'dramatic_nap': // yawns and naps right on what you are reading
        s.expression = 'tired';
        if (!placePerch(pickPerch('sight'))) { s.pose = 'sleep'; s.expression = 'sleepy'; skitTimer = 7.0; }
        break;
      default:
        placePerch(pickPerch('default'));
    }
  }

  // Called when he finishes travelling. Returns true to keep hovering.
  function onArrive() {
    switch (skit) {
      case 'flutter_hop_relocate': case 'atom_watch': skit = null; return false;
      case 'paragraph_photobomb':
        s.pointDir = 1; gestureFor('point', 1.6); squash = 0.32; s.expression = 'smug'; queue('cute_smile', 1.6); reaction = 2.6; skit = null; return false;
      case 'exhibit_hijack':
        s.expression = 'smug'; gestureFor('cross', 2.6); squash = 0.24; reaction = 2.8; skit = null; return false;
      case 'side_hide_and_peek':
        s.expression = 'suspicious'; queue('smug', 1.4); reaction = 2.6; skit = null; return false;
      case 'bottom_seat_judge':
        skit = 'read_and_judge'; step = 0; stepTimer = 3.8; skitAt = performance.now(); return false;
      case 'ledge_waddle_audit':
        s.expression = 'confused'; s.targetYaw = 0; lookTX = s.x; lookTY = s.y + 120; queue(Math.random() < 0.4 ? 'judgmental' : 'cute_smile', 1.1); reaction = 2.4; skit = null; return false;
      case 'clumsy_slip':
        if (step === 1) { s.expression = 'smug'; gestureFor('hips', 1.5); queue('cute_smile', 1.2); reaction = 2.2; skit = null; }
        return false;
      case 'stamina_crash':
        if (step === 0) { step = 1; s.expression = 'tired'; return true; }
        return step === 1;
      case 'up_close_invasion':
        if (step === 0) { step = 1; stepTimer = 2.4; squash = 0.32; s.expression = 'suspicious'; queue('annoyed', 1.0); reaction = 2.8; return true; }
        return step === 1;
      case 'spark_chase': return !!(s.spark && s.spark.active);
      case 'wander_off':
        if (step === 0) { step = 1; stepTimer = rand(6, 12); s.expression = 'curious'; return false; }
        if (step === 2) { skit = null; s.expression = 'cute_smile'; gestureFor('wave', 1.8); queue(Math.random() < 0.5 ? 'smug' : 'happy', 1.2); reaction = 2.4; s.celebrationSparkles = Math.max(s.celebrationSparkles, 1.2); squash = 0.28; }
        return false;
      case 'offscreen_lounge':
        if (step === 0) { step = 1; stepTimer = rand(5, 9); s.expression = 'smug'; }
        return false;
      case 'dramatic_nap':
        s.pose = 'sleep'; s.expression = 'sleepy'; skitTimer = 7.0; return false;
      case 'react': {
        const a = perch && perch.arrive;
        if (a) { s.expression = a.expr; if (a.gesture) gestureFor(a.gesture, a.hold); reaction = a.hold || 2; }
        skit = null; return false;
      }
      case 'sulk':
        if (step === 0) { step = 1; stepTimer = 3; s.expression = 'judgmental'; }
        return false;
      case 'boomerang_return':
        s.expression = 'smug'; queue('cute_smile', 1.2); squash = 0.32; s.celebrationSparkles = Math.max(s.celebrationSparkles, 1.6); reaction = 2.4; skit = null; skitTimer = nextSkitDelay(); return false;
      default:
        return false;
    }
  }

  function land() {
    if (flying()) s.pose = seatedPose(); // (an arrival beat may already have put him to sleep)
    s.vx = 0; s.vy = 0; s.rotation = 0; transitBehind = false;
    s.depthMode = depthOf(perch);
    s.wingAmplitude = 0; s.leftWingAngle = undefined; s.rightWingAngle = undefined;
    squash = Math.max(squash, 0.2);
    if (reaction <= 0 && !['smug', 'excited', 'happy', 'cute_smile'].includes(s.expression)) s.expression = perch && perch.kind === 'peek' ? 'suspicious' : 'curious';
    if (perch && perch.lookAt) { const l = perch.lookAt(); lookTX = l.x; lookTY = l.y; ambient = 2.5; }
    if (skit !== 'dramatic_nap') skitTimer = nextSkitDelay();
    // overshot the landing... and grabs the edge
    if (!skit && perch && perch.kind === 'ledge' && !perch.home && Math.random() < 0.12) { startSkit('ledge_hang'); stepTimer = 0.05; }
  }

  // ---------- your input ----------
  const activity = () => { idle = 0; };
  addEventListener('scroll', activity, { passive: true });
  addEventListener('keydown', activity);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pointer = { x: e.clientX + sx(), y: e.clientY + sy(), at: performance.now() }; activity(); }, { passive: true });
  addEventListener('touchstart', () => { touchMode = true; activity(); }, { passive: true });
  addEventListener('resize', () => { wordCache = null; resize(); });

  function startSulk(anchor) { // shooed: storms off behind a frame for 3s, then boomerangs back
    sulkAnchor = anchor;
    startSkit('sulk');
    s.expression = 'angry'; reaction = 3;
    if (!placePerch(pickPerch('peek') || pickPerch('default'))) skit = null;
  }
  function tap() { // Reflect's poke escalation
    const now = performance.now();
    idle = 0;
    taps = taps.filter((t) => now - t < 4000).concat(now);
    const n = taps.length;
    if (s.pose === 'sleep') { s.pose = seatedPose(); s.expression = 'annoyed'; skit = null; reaction = 2; return; }
    if (n === 1) { s.expression = 'cute_smile'; squash = 0.3; s.celebrationSparkles = Math.max(s.celebrationSparkles, 1); queue('happy', 1); reaction = 2; }
    else if (n === 2) { // grumpily scoots a little way along
      s.expression = 'annoyed'; reaction = 2.4;
      if (perch && perch.el && (perch.kind === 'ledge' || perch.kind === 'lounger') && !perch.home && !flying()) {
        const q = pageRect(perch.el), fx = Math.max(0.08, Math.min(0.92, (s.x + (s.x < q.left + q.width / 2 ? 50 : -50) * K - q.left) / q.width));
        placePerch({ ...perch, id: `scoot-${fx.toFixed(2)}`, seat: seatOn(perch.el, fx) }, true);
      }
    } else if (n === 3) { // tantrum: jumps, flips, pancakes, then storms off elsewhere
      skit = null; relocateAfterCrash = true; crashLanding = null; beginPanicFall(s.y, -300); reaction = 2.8;
    } else {
      taps = []; fxFor('steam', 1.6); startSulk({ x: s.x, y: s.y });
    }
  }

  // drag and drop (Reflect's handlePointerDown / Move / Up)
  hit.addEventListener('pointerdown', (e) => {
    if (press) return;
    press = { id: e.pointerId, t: performance.now(), x: e.clientX, y: e.clientY, moved: false };
    try { hit.setPointerCapture(e.pointerId); } catch (err) {}
    s.dragOffsetX = s.x - (e.clientX + sx());
    s.dragOffsetY = s.y - (e.clientY + sy());
    idle = 0;
  });
  hit.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
      press.moved = true; s.isDragging = true; sulkAnchor = { x: s.x, y: s.y };
      s.pose = 'dragged'; s.depthMode = 'foreground'; s.expression = 'surprised';
      skit = null; s.spark = null; transitBehind = false; gestureFor(null); s.fx = null; s.glassPress = 0; hangOffset = 0;
    }
    if (press.moved) {
      const nx = e.clientX + sx() + s.dragOffsetX, ny = e.clientY + sy() + s.dragOffsetY;
      s.vx = (nx - s.x) * 18; s.vy = (ny - s.y) * 18; s.x = nx; s.y = ny;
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
      if (performance.now() - p.t < 450) { tap(); return; }
      // a long press without moving is a pet. He adores it (obviously).
      if (s.pose === 'sleep') s.pose = seatedPose();
      fxFor('hearts', 2.6); s.expression = 'cute_smile'; queue('happy', 1.4); reaction = 3; s.isBlinking = true; s.blinkTimer = 0.6;
      s.celebrationSparkles = Math.max(s.celebrationSparkles, 1.6); taps = [];
      return;
    }
    s.isDragging = false; s.rotation = 0; s.pose = 'struggling_fly';
    const park = parkAt(s.x, s.y);
    if (park) { // dropped somewhere he can sit: he stays there
      parkedUntil = performance.now() + PARK_SECONDS * 1000; skit = null; s.vx = 0; s.vy = 0;
      placePerch(park);
      s.expression = Math.random() < 0.5 ? 'smug' : 'cute_smile'; reaction = 2.5; skitTimer = nextSkitDelay() + 2;
      return;
    }
    startSulk(sulkAnchor || { x: s.x, y: s.y });
  }
  hit.addEventListener('pointerup', release);
  hit.addEventListener('pointercancel', release);
  hit.addEventListener('click', (e) => { if (e.detail === 0) tap(); }); // keyboard
  hit.addEventListener('contextmenu', (e) => e.preventDefault());

  // the exhibits tell him what happened (Atom dancing, a new risk curve, a signature in the book)
  addEventListener('exhibit', (e) => {
    const { what, el } = e.detail || {};
    idle = 0;
    if (press || s.pose === 'fall' || s.pose === 'panic') return;
    if (s.pose === 'sleep') s.pose = seatedPose();
    const how = { 'atom-dance': ['excited', 'clap', 2.6], risk: ['shocked', 'facepalm', 1.4], book: ['happy', 'clap', 2.4] }[what] || ['curious', null, 1];
    s.expression = how[0]; if (how[1]) gestureFor(how[1], how[2]); reaction = how[2] + 1;
    const frame = el && el.closest && el.closest('.frame');
    if (!frame || still || (perch && perch.el === frame && !flying())) return;
    if (Math.abs(pageRect(frame).top - s.y) > innerHeight * 1.5) return;
    const near = perchesNow().filter((p) => p.el === frame);
    const ledges = near.filter((p) => p.kind === 'ledge'), seats = ledges.length ? ledges : near.filter((p) => p.kind === 'lounger');
    if (seats.length) { const p = pickOne(seats); p.arrive = { expr: how[0], gesture: how[1], hold: how[2] }; startSkit('react'); parkedUntil = 0; placePerch(p); }
  });

  window.BumbleRoam = {
    callHome() {
      idle = 0;
      if (press) return;
      const p = perchesNow().find((q) => q.home);
      if (!p) return;
      if (s.pose === 'sleep') s.pose = seatedPose();
      homeUntil = performance.now() + 25000; parkedUntil = 0; s.spark = null;
      p.arrive = { expr: 'happy', gesture: 'wave', hold: 1.6 };
      startSkit('react'); placePerch(p);
    },
  };

  function say(text) {
    const home = document.getElementById('bumble-home');
    if (home) home.classList.toggle('occupied', !!(perch && perch.home && !flying() && s.pose !== 'waddling'));
    if (text === label) return;
    label = text;
    const tag = document.getElementById('bumble-state');
    if (tag) tag.textContent = text;
  }

  // ---------- the frame loop ----------
  let last = performance.now(), lastDraw = 0, blank = false;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000, vw = innerWidth, vh = innerHeight;
    idle += dt;

    // the seat follows the layout; falls own their own targets
    if (perch && !s.isDragging && s.pose !== 'panic' && s.pose !== 'fall' && s.pose !== 'crash_recovery') {
      const at = perch.seat();
      if (at) { s.targetX = at.x; s.targetY = at.y + hangOffset; if (perch.kind !== 'air') floorY = at.y; }
    }

    if (queued) { queuedDelay -= dt; if (queuedDelay <= 0) { s.expression = queued; queued = null; } }
    reaction = Math.max(0, reaction - dt);
    if (s.wingGestureTimer > 0) { s.wingGestureTimer = Math.max(0, s.wingGestureTimer - dt); if (s.wingGestureTimer <= 0) s.wingGesture = null; }
    if (s.fxTimer > 0) { s.fxTimer = Math.max(0, s.fxTimer - dt); if (s.fxTimer <= 0) s.fx = null; }
    s.celebrationSparkles = Math.max(0, s.celebrationSparkles - dt);
    if (mirrorTimer > 0) { mirrorTimer -= dt; if (mirrorTimer <= 0) s.holdingMirror = false; }

    const dist = Math.hypot(s.targetX - s.x, s.targetY - s.y);
    const settled = !s.isDragging && !flying() && !['waddling', 'panic', 'fall', 'crash_recovery'].includes(s.pose) && dist < 12;

    // the Skit Director: one beat every 3.5-5s
    // (exploring, lounging out of view and sulking are journeys: they run to the end first)
    const journey = (skit === 'wander_off' || skit === 'offscreen_lounge' || skit === 'sulk' || skit === 'boomerang_return' || skit === 'react');
    if (!still && !s.isDragging && perch) {
      if (!settled || journey) { if (skitTimer <= 0) skitTimer = settled ? nextSkitDelay() : 6.0; }
      else { skitTimer -= dt; if (skitTimer <= 0) startNextSkit(); }
    }
    // skit watchdog (a skit must never get stuck)
    if (skit) {
      const age = (now - skitAt) / 1000;
      const limit = skit === 'dramatic_nap' ? 15 : skit === 'wander_off' ? 34 : skit === 'offscreen_lounge' ? 18 : skit === 'stamina_crash' ? 10 : 9;
      if (age > limit) { if (s.pose === 'sleep') s.pose = seatedPose(); skit = null; hangOffset = 0; }
      else if (settled && age > 0.3 && ARRIVAL_SKITS.has(skit)) onArrive();
    }
    // random self-admiration while just sitting around
    if (settled && !skit && s.pose !== 'sleep' && now - lastPreenAt > 60000 && Math.random() < dt / 45) {
      startSkit('narcissistic_preen'); stepTimer = 2.6; lastPreenAt = now; s.expression = 'smug';
      s.holdingMirror = Math.random() < 0.5; mirrorTimer = s.holdingMirror ? 2.6 : 0;
      s.isBlinking = true; s.blinkTimer = 0.75; s.celebrationSparkles = Math.max(s.celebrationSparkles, 1.8); fxFor('sparkles', 2.2); queue('happy', 1.3);
      skitTimer = Math.max(skitTimer, 3.0);
    }

    // multi-step skits
    if (skit === 'wander_off' && step === 1 && settled) {
      stepTimer -= dt;
      if (stepTimer <= 0) { // back to you, wherever you are now
        step = 2; s.expression = 'excited';
        placePerch(pickPerch('inview', { aroundY: view().mid }) || pickPerch('default', { aroundY: view().mid }));
      }
    }
    if (skit === 'offscreen_lounge' && step === 1 && settled) {
      stepTimer -= dt;
      if (stepTimer <= 0) { skit = null; s.expression = 'curious'; placePerch(pickPerch('inview', { aroundY: view().mid }) || pickPerch('default')); }
    }
    if (skit === 'sulk' && settled) {
      if (step === 0) onArrive();
      stepTimer -= dt;
      if (s.expression !== 'angry' && s.expression !== 'judgmental' && !queued) s.expression = 'judgmental';
      if (stepTimer <= 0) {
        const a = sulkAnchor || { x: s.x, y: s.y };
        startSkit('boomerang_return'); s.expression = 'smug';
        placePerch(parkAt(a.x, a.y) || pickPerch('default', { aroundY: a.y }));
      }
    }
    if (skit === 'dance') {
      stepTimer -= dt;
      if (stepTimer <= 0) { skit = null; s.expression = 'smug'; gestureFor('hips', 1.2); }
    }
    if (skit === 'ledge_hang') {
      stepTimer -= dt;
      if (step === 0 && stepTimer <= 0) {
        step = 1; stepTimer = 2.6; s.expression = 'neutral'; queue('judgmental', 0.9);
        lookTX = s.x; lookTY = s.y - 6; s.targetYaw = 0; gestureFor('hang', 2.8);
        hangOffset = 16 * K + R() * 1.25; // dangling under the edge by his wings
      } else if (step === 1 && stepTimer <= 0) {
        step = 2; gestureFor(null); hangOffset = 0; s.expression = 'smug'; queue('cute_smile', 1.2); reaction = 2.2; skit = null;
        setTimeout(() => gestureFor('hips', 1.4), 260);
      }
    } else if (skit === 'read_and_judge') {
      stepTimer -= dt;
      const left = stepTimer, textDir = perch && perch.kind === 'lounger' ? -1 : 1;
      ambient = 0.4; reaction = Math.max(reaction, 0.3);
      if (left > 1.4) {
        lookTX = s.x + Math.sin(time * 2.6) * 65; lookTY = s.y + textDir * 85;
        if (step === 0 && left > 3.7) gestureFor('chin', 1.2);
        if (step === 0 && left < 2.6) { step = 1; s.expression = 'suspicious'; s.pointDir = textDir; gestureFor('point', 1.1); }
      } else {
        if (step < 2) {
          step = 2;
          const r = Math.random();
          s.expression = r < 0.5 ? 'judgmental' : r < 0.75 ? 'smug' : 'cute_smile';
          s.targetYaw = 0;
          gestureFor(s.expression === 'judgmental' ? 'cross' : s.expression === 'smug' ? 'hips' : 'wave', 1.4);
        }
        lookTX = s.x; lookTY = s.y - 6;
        if (step === 2 && left < 0.5) { step = 3; s.isBlinking = true; s.blinkTimer = 0.4; }
      }
      if (left <= 0) skit = null;
    } else if (skit === 'lazy_stretch') {
      stepTimer -= dt;
      if (step === 0 && stepTimer < 1.4) { step = 1; squash = 0.32; s.expression = 'sleepy'; }
      if (stepTimer <= 0) { skit = null; s.expression = 'cute_smile'; }
    } else if (skit === 'clumsy_slip') {
      if (step === 0) {
        stepTimer -= dt;
        if (stepTimer <= 0) { // slips off the edge, flapping like mad to get back up
          step = 1; stepTimer = 0.35; s.expression = 'neutral'; s.pose = 'struggling_fly'; s.y += 6; s.vy = 230; s.wingAmplitude = 0.8;
        }
      }
    } else if (skit === 'tsk_head_shake') {
      stepTimer -= dt;
      ambient = 0.4; reaction = Math.max(reaction, 0.3);
      if (stepTimer > 1.0) { lookTX = s.x + 20; lookTY = s.y + 80; }
      else { if (step === 0) { step = 1; s.expression = 'judgmental'; gestureFor('cross', 1.1); } lookTX = s.x; lookTY = s.y - 6; }
      if (stepTimer <= 0) { skit = null; queue('cute_smile', 0.6); }
    } else if (skit === 'narcissistic_preen') {
      stepTimer -= dt;
      if (stepTimer <= 0) skit = null;
    } else if (skit === 'nod_off_and_startle') {
      stepTimer -= dt;
      if (step === 0 && stepTimer < 3.2) { step = 1; s.pose = 'sleep'; s.expression = 'sleepy'; }
      else if (step === 1 && stepTimer < 0.7) { step = 2; s.pose = seatedPose(); s.expression = 'shocked'; squash = 0.25; queue('judgmental', 0.75); }
      if (stepTimer <= 0) skit = null;
    }
    // hover beats: the stamina hover and the face on the glass
    if (step === 1 && (skit === 'stamina_crash' || skit === 'up_close_invasion')) {
      stepTimer -= dt;
      if (skit === 'stamina_crash' && stepTimer < 0.35) s.expression = 'shocked';
      if (skit === 'up_close_invasion') hangOffset += 9 * dt; // slowly slides down the glass
      if (stepTimer <= 0) {
        step = 2;
        if (skit === 'stamina_crash') beginPanicFall(crashLanding ? crashLanding.seat().y : s.y + 120, -60);
        else { s.expression = 'cute_smile'; squash = 0.3; skit = null; placePerch(pickPerch('inview') || pickPerch('default')); }
      }
    }
    const pressing = skit === 'up_close_invasion' && step === 1;
    s.glassPress = Math.max(0, Math.min(1, s.glassPress + (pressing ? dt * 4 : -dt * 3)));
    // the curiosity spark
    if (s.spark && s.spark.active) {
      const sp = s.spark;
      sp.x += sp.vx * dt; sp.y += sp.vy * dt + Math.sin(time * 8) * 0.6; sp.timer -= dt;
      if (Math.hypot(s.x - sp.x, s.y - sp.y) < 28 * Math.max(0.8, K)) { // caught it
        sp.active = false; s.expression = 'excited'; queue('smug', 0.9); s.celebrationSparkles = 2.2; reaction = 2.4; squash = 0.3;
        if (skit === 'spark_chase') skit = null;
        placePerch(pickPerch('ledge') || pickPerch('default'));
      } else if (sp.timer <= 0) { // missed
        sp.active = false; s.expression = Math.random() > 0.5 ? 'annoyed' : 'angry'; reaction = 2;
        if (skit === 'spark_chase') skit = null;
        placePerch(pickPerch('default'));
      }
    }

    // ---------- physics, by pose (Reflect) ----------
    if (s.isDragging) { // dangling from your finger: wings folded, body stretches
      s.wingAmplitude = 0.12; s.wingPhase += dt * 30;
      s.leftWingAngle = -0.2 + Math.sin(s.wingPhase) * 0.08; s.rightWingAngle = 0.2 - Math.sin(s.wingPhase) * 0.08;
      const st = Math.min(Math.hypot(s.vx, s.vy) * 0.0004, 0.15);
      s.scaleX = 1 - st; s.scaleY = 1 / s.scaleX;
      s.rotation = Math.max(-0.35, Math.min(0.35, -s.vx * 0.0014));
      s.vx *= 0.85; s.vy *= 0.85;
    } else if (s.pose === 'anticipation') {
      s.scaleX += (1.16 - s.scaleX) * 20 * dt; s.scaleY += (0.86 - s.scaleY) * 20 * dt;
      poseTimer -= dt;
      if (poseTimer <= 0) { s.pose = 'struggling_fly'; if (s.expression === 'sleepy' || s.expression === 'tired') s.expression = 'curious'; s.vy = -160 * Math.max(0.8, K); }
    } else if (s.pose === 'struggling_fly') {
      if (skit === 'clumsy_slip' && step === 1) stepTimer -= dt;
      const holdHover = (step === 1 && (skit === 'stamina_crash' || skit === 'up_close_invasion')) || (skit === 'clumsy_slip' && step === 1 && stepTimer > 0) || (skit === 'spark_chase' && s.spark && s.spark.active);
      if (dist <= 12 * Math.max(0.8, K) && !holdHover && !onArrive()) {
        land();
      } else {
        if (['sleepy', 'tired', 'disappointed'].includes(s.expression) && skit !== 'stamina_crash') s.expression = 'curious';
        if (transitBehind) {
          const edge = perch && perch.kind !== 'air' ? perch.seat().edge : null;
          if ((edge !== null && s.y < edge - 4 && dist < 160) || dist < 34) transitBehind = false; // rises over the edge
        }
        s.depthMode = transitBehind ? 'behind_card' : depthOf(perch) === 'behind_card' && dist > 60 ? 'foreground' : depthOf(perch);
        s.wingAmplitude += (0.7 - s.wingAmplitude) * 10 * dt;
        s.wingPhase += dt * 32;
        s.flightFrame12 = (Math.floor(time * 16) % 12) + 1;
        s.leftWingAngle = Math.sin(s.wingPhase) * 0.46;
        s.rightWingAngle = -Math.sin(s.wingPhase + 0.18) * 0.46;
        const bob = Math.sin(time * 20) * 4.0 * (1 - Math.min(1, s.glassPress) * 0.85);
        const ax = (s.targetX - s.x) * 11 - s.vx * 4.8, ay = (s.targetY + bob - s.y) * 11 - s.vy * 4.8;
        s.vx += ax * dt; s.vy += ay * dt;
        // slow, lazy, effortful flapper (quicker on long trips across the page)
        const max = 190 * Math.max(0.8, K) * Math.max(1, Math.min(6, dist / 320));
        const sp = Math.hypot(s.vx, s.vy);
        if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        const st = Math.min(sp * 0.0003, 0.1);
        s.scaleX = 1 - st; s.scaleY = 1 + st;
        s.rotation = Math.max(-0.25, Math.min(0.25, s.vx * 0.0012));
        s.targetYaw = Math.abs(s.vx) > 20 ? Math.sign(s.vx) * 0.45 : 0;
      }
    } else if (s.pose === 'waddling') {
      if (s.expression === 'sleepy' || s.expression === 'tired') s.expression = 'curious';
      if (dist <= 10) { s.pose = seatedPose(); s.vx = 0; s.vy = 0; s.rotation = 0; squash = 0.2; onArrive(); skitTimer = nextSkitDelay(); }
      else {
        s.depthMode = depthOf(perch); s.wingAmplitude = 0.35; s.wingPhase += dt * 32;
        s.leftWingAngle = Math.sin(s.wingPhase) * 0.2; s.rightWingAngle = -Math.sin(s.wingPhase) * 0.2;
        s.x += Math.max(-70 * K * dt, Math.min(70 * K * dt, (s.targetX - s.x) * Math.min(1, dt * 8.5)));
        s.y += (s.targetY + Math.abs(Math.sin(time * 22)) * -5.5 * K - s.y) * Math.min(1, dt * 14);
        s.rotation = Math.sin(time * 22) * 0.08; s.scaleX = 1.03; s.scaleY = 0.97;
        s.targetYaw = Math.sign(s.targetX - s.x) * 0.45;
      }
    } else if (s.pose === 'panic') {
      s.vy += 900 * dt; s.y += s.vy * dt; s.x += Math.sin(time * 45) * 1.5;
      s.wingAmplitude = 0.35; s.leftWingAngle = -0.6; s.rightWingAngle = 0.6;
      poseTimer -= dt;
      if (poseTimer <= 0) { s.pose = 'fall'; s.vy = Math.max(s.vy, 280); }
    } else if (s.pose === 'fall') {
      s.vy += 1700 * dt; s.y += s.vy * dt;
      s.rotation = Math.sin(time * 22) * 0.12; s.scaleX = 0.86; s.scaleY = 1.16;
      s.wingAmplitude = 0.35; s.leftWingAngle = -0.65; s.rightWingAngle = 0.65;
      if (s.y >= floorY) {
        s.y = floorY; s.targetY = floorY; s.vy = 0; s.rotation = 0;
        s.pose = 'crash_recovery'; s.expression = 'annoyed'; s.scaleX = 1.06; s.scaleY = 0.94; poseTimer = 0.38; s.wingAmplitude = 0;
      }
    } else if (s.pose === 'crash_recovery') {
      s.wingAmplitude = 0; poseTimer -= dt;
      s.scaleX += (1 - s.scaleX) * 16 * dt; s.scaleY += (1 - s.scaleY) * 16 * dt;
      if (poseTimer < 0.25) { s.expression = 'judgmental'; s.targetYaw = 0; }
      if (poseTimer <= 0) {
        s.scaleX = 1; s.scaleY = 1; skitTimer = nextSkitDelay();
        if (crashLanding) { perch = crashLanding; crashLanding = null; }
        s.pose = seatedPose(); s.depthMode = depthOf(perch);
        if (skit === 'stamina_crash') {
          skit = null; s.expression = 'disappointed'; gestureFor('facepalm', 1.5);
          queue(pickOne(['cute_smile', 'smug', 'surprised', 'annoyed']), 1.1);
        }
        if (relocateAfterCrash) { relocateAfterCrash = false; s.expression = 'angry'; reaction = 2.4; placePerch(pickPerch('default')); }
      }
    } else if (s.pose === 'sleep') { // pure sleep: wings folded, soft mochi breathing
      s.wingAmplitude = 0; s.vx = 0; s.vy = 0; s.rotation += (0 - s.rotation) * 12 * dt;
      s.x += (s.targetX - s.x) * Math.min(1, 15 * dt); s.y += (s.targetY - s.y) * Math.min(1, 15 * dt);
      s.depthMode = skit === 'dramatic_nap' ? 'foreground' : depthOf(perch);
      const b = Math.sin(time * 1.6) * 0.024;
      if (skit === 'dramatic_nap') { s.scaleX = 1.3 + b; s.scaleY = 0.74 - b; } else { s.scaleX = 1.05 + b; s.scaleY = 0.95 - b; }
      s.expression = 'sleepy';
    } else { // seated: sitting, peeking
      s.x += (s.targetX - s.x) * Math.min(1, 15 * dt);
      s.y += (s.targetY - s.y) * Math.min(1, 15 * dt);
      s.depthMode = skit === 'ledge_hang' && step === 1 ? 'foreground' : depthOf(perch);
      s.wingAmplitude += (0 - s.wingAmplitude) * 12 * dt;
      s.rotation += ((skit === 'dance' ? Math.sin(time * 7) * 0.16 : 0) - s.rotation) * Math.min(1, 12 * dt);
      if (skit === 'lazy_stretch' && step === 0) { s.scaleX += (0.9 - s.scaleX) * 8 * dt; s.scaleY += (1.14 - s.scaleY) * 8 * dt; }
      else { const breath = Math.sin(time * 2.2) * 0.02; s.scaleX = 1.02 + breath; s.scaleY = 1 / s.scaleX; }
    }
    if (squash > 0) { // heavy landing thud
      const k = Math.sin((squash / 0.32) * Math.PI) * 0.14;
      s.scaleX += k * 0.8; s.scaleY -= k;
      squash = Math.max(0, squash - dt);
    }

    // ---------- gaze: Reflect's ambient look engine, fast pupils and a lazy head ----------
    ambient -= dt;
    if (ambient <= 0) {
      ambient = rand(2.2, 5);
      const r = Math.random();
      if (perch && perch.lookAt && Math.random() < 0.6) { const l = perch.lookAt(); lookTX = l.x; lookTY = l.y; }
      else if (r < 0.4) { lookTY = s.y + 120; lookTX = s.x + (Math.random() - 0.5) * 90; }
      else if (r < 0.7) { lookTY = s.y + (Math.random() - 0.5) * 24; lookTX = s.x + (Math.random() > 0.5 ? 200 : -200); }
      else { lookTY = s.y - 100; lookTX = s.x; }
    }
    const usePointer = !touchMode && reaction <= 0 && pointer && now - pointer.at < 6000;
    const tx = s.spark && s.spark.active ? s.spark.x : usePointer ? pointer.x : lookTX !== null ? lookTX : s.x;
    const ty = s.spark && s.spark.active ? s.spark.y : usePointer ? pointer.y : lookTY !== null ? lookTY : s.y + 60;
    const gdx = tx - s.x, gdy = ty - s.y;
    const gd = Math.min(Math.hypot(gdx, gdy) * 0.03, 4.2), ga = Math.atan2(gdy, gdx);
    s.pupilX += (Math.cos(ga) * gd - s.pupilX) * Math.min(1, 14 * dt);
    s.pupilY += (Math.sin(ga) * gd - s.pupilY) * Math.min(1, 14 * dt);
    const desiredYaw = Math.max(-0.55, Math.min(0.55, s.targetYaw * 0.6 + Math.max(-0.55, Math.min(0.55, gdx / 340)) * 0.4));
    s.yaw += (desiredYaw - s.yaw) * Math.min(1, 3.5 * dt);
    s.blinkTimer -= dt;
    if (s.blinkTimer <= 0) {
      s.isBlinking = !s.isBlinking;
      if (s.isBlinking) s.blinkTimer = 0.14;
      else { s.blinkTimer = rand(2.8, 6.5); if (Math.random() < 0.28) s.targetYaw = (Math.random() - 0.5) * 0.4; }
    }
    s.tuftAngle = 0.12 * Math.sin(time * 3.1);

    say(s.isDragging ? 'carried' : s.pose === 'sleep' ? 'napping' : skit === 'wander_off' && step < 2 ? 'exploring' : perch && perch.home && !flying() ? 'at home' : flying() ? 'flying' : 'roaming');

    // ---------- size ----------
    const home = document.getElementById('bumble-home');
    const atHome = perch && perch.home && !flying() && home;
    let want = atHome ? Math.max(K, Math.min(2.2, home.getBoundingClientRect().height / (NATIVE() * 5.2))) : K;
    if (pressing) want = K * 1.35; // face on the glass
    const zooming = Math.abs(want - zoom) > 0.005;
    zoom = zooming ? zoom + (want - zoom) * Math.min(1, dt * 5) : want;

    // ---------- draw (only while on screen; off screen he carries on with his life) ----------
    const visible = onScreen(40);
    const moving = zooming || !settled || (s.spark && s.spark.active) || skit === 'dance' || skit === 'lazy_stretch' || squash > 0;
    const every = moving ? 0 : s.pose === 'sleep' ? 64 : 31;
    if (!visible) {
      if (!blank) { canvas.style.visibility = 'hidden'; blank = true; }
      if (!press) hit.style.display = 'none';
    } else if (now - lastDraw >= every || blank) {
      lastDraw = now;
      if (blank) { canvas.style.visibility = ''; blank = false; }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // a square around him, big enough for his gestures, hearts, Zs and the spark
      const S = Math.ceil((NATIVE() * Math.max(zoom, want) * 9) / 32) * 32;
      if (canvas.width !== S * dpr) { canvas.width = S * dpr; canvas.height = S * dpr; canvas.style.width = canvas.style.height = `${S}px`; }
      const ox = Math.round(s.x - S / 2), oy = Math.round(s.y - S * 0.56); // the canvas's top-left on the page
      canvas.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      const px = s.x, py = s.y, cx = px - ox, cy = py - oy; // his position on the canvas
      if (s.depthMode === 'behind_card') {
        const list = perch && perch.occluder && !flying() ? [perch.occluder] : frames();
        cards = list.map((f) => {
          const q = pageRect(f);
          const L = cx + (q.left - px) / zoom, T = cy + (q.top - py) / zoom, W = q.width / zoom, H = q.height / zoom;
          return { id: 'frame', selector: '.frame', left: L, top: T, right: L + W, bottom: T + H, width: W, height: H, borderRadius: 0 };
        });
      } else cards = [];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      const sp = s.spark, spx = sp ? sp.x : 0, spy = sp ? sp.y : 0;
      s.x = cx; s.y = cy;
      if (sp) { sp.x = cx + (spx - px) / zoom; sp.y = cy + (spy - py) / zoom; }
      ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
      try { Kit.renderBumbleWorld(ctx, s, cards, time, vw, Math.max(vh, S * 2)); } catch (e) { console.warn('bumble', e); }
      s.x = px; s.y = py;
      if (sp) { sp.x = spx; sp.y = spy; }
      const r = NATIVE() * zoom;
      hit.style.display = '';
      hit.style.transform = `translate3d(${Math.round(px - r * 1.4)}px, ${Math.round(py - r * 1.7)}px, 0)`;
      hit.style.width = `${Math.round(r * 2.8)}px`; hit.style.height = `${Math.round(r * 3.1)}px`;
    }
    requestAnimationFrame(tick);
  }

  function start() {
    resize();
    s.x = sx() + innerWidth + 90; s.y = sy() + innerHeight * 0.32;
    // flies in from the right to a seat on your screen
    const first = pickPerch('inview', { aroundY: view().mid }) || pickPerch('default', { aroundY: view().mid });
    if (first) { placePerch(first); startSkit('flutter_hop_relocate'); s.pose = 'struggling_fly'; }
    if (still && first) { s.x = s.targetX; s.y = s.targetY; s.pose = 'sitting'; skit = null; }
    requestAnimationFrame(tick);
  }
  // (after the browser has scrolled to a #room link, so he flies in where you are)
  const whenStill = () => { // the page smooth-scrolls to a #room link: wait for it to come to rest
    let y = -1, calm = 0, n = 0;
    const iv = setInterval(() => {
      calm = Math.abs(sy() - y) < 1 ? calm + 1 : 0; y = sy(); n++;
      if (calm >= 3 || n > 30) { clearInterval(iv); start(); }
    }, 100);
  };
  if (document.readyState === 'complete') whenStill(); else addEventListener('load', whenStill, { once: true });
})();
