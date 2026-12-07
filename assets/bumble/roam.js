// Bumble roams the exhibition the way he roams Reflect: he flies between perches on the page,
// sits on their top edges, looks around, waddles along an edge, changes his mind about you, and
// naps with his lavender sleep mask pulled down when nobody has moved for a while.
// A small port of the core of Reflect's BumbleProvider (flight, perches, idle life, naps), drawn
// with Reflect's own renderer (bumble.js, window.BumbleKit.renderBumbleWorld).
(function () {
  const Kit = window.BumbleKit;
  if (!Kit) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PERCHES = '.room, .catalogue, footer, .frame, .label, .catalogue li, .cv .entry, blockquote.cert, .wall-text'; // .room and .catalogue tops are ruled lines with open wall above
  const NAP_AFTER = 30; // seconds without scrolling, pointer or keys
  const MOODS = ['curious', 'smug', 'happy', 'neutral', 'judgmental', 'suspicious', 'smug', 'curious', 'annoyed'];
  const GESTURES = ['wave', 'hips', 'shrug', 'chin'];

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
  // brain
  let mode = 'arrive', perch = null, timer = 1.2, moodTimer = 5, lookTimer = 1.5, gestureTimer = 0, bounce = 0;
  let lookX = 0, lookY = 0, lastActive = performance.now(), homeUntil = 0, taps = [], label = '';
  let pointer = null, zoom = 1; // he is drawn larger while he sits in his frame, like a portrait

  const SIZE = () => (innerWidth < 700 ? 0.82 : 1); // a little smaller on narrow screens
  const R = () => (innerWidth < 768 ? 36 : 42) * SIZE(); // the renderer's body radius, as drawn
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const home = () => document.getElementById('bumble-home');

  function headerBottom() {
    const h = document.querySelector('header.top');
    if (!h || getComputedStyle(h).position !== 'sticky') return 0;
    return h.getBoundingClientRect().bottom;
  }
  function seat(p) {
    if (p.peek) return { x: innerWidth - R() * 0.55, y: p.y };
    if (p.fixed) return { x: p.x, y: p.y };
    const r = p.el.getBoundingClientRect();
    if (p.home) return { x: r.left + r.width / 2, y: r.top + r.height * 0.56 };
    return { x: r.left + p.fx * r.width, y: r.top - R() * 1.1 }; // feet on the edge, body above it (Reflect's cards use top - 16)
  }
  function visible(p) {
    const { x, y } = seat(p);
    return y > headerBottom() + 60 && y < innerHeight - 40 && x > 30 && x < innerWidth - 30;
  }
  // Is the space above this edge, where his body goes, empty wall? He shouldn't sit on top of words.
  const CONTENT = 'p,h1,h2,h3,h4,li,a,em,small,blockquote,cite,pre,input,button,label,nav,header,.room-num,.room-title,.cat,.medium,.role,.caption,.tests-legend,.frame-tag'; // words, not pictures
  function clearAbove(x, edge) {
    const r = R();
    for (const [dx, dy] of [[-r * 0.8, r * 0.4], [0, r * 0.4], [r * 0.8, r * 0.4], [0, r * 1.4]]) { // his body; the tuft may brush what is above
      const px = x + dx, py = edge - dy;
      if (px < 0 || px > innerWidth || py < 0) return false;
      const el = document.elementFromPoint(px, py);
      if (!el || el === hit) continue;
      if (el.closest(CONTENT)) return false;
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
    }
    return true;
  }
  function choosePerch(avoid) {
    const top = headerBottom() + 60;
    const els = [...document.querySelectorAll(PERCHES)].filter((el) => {
      const r = el.getBoundingClientRect();
      return el !== avoid && r.width > 150 && r.top - R() * 1.1 > top && r.top < innerHeight - 50;
    });
    const h = home();
    if (h) {
      const r = h.getBoundingClientRect();
      const hp = { el: h, home: true };
      if (r.top > top - 40 && r.bottom < innerHeight + 40 && visible(hp) && Math.random() < 0.35) return hp;
    }
    // try a few edges and spots along each; keep the first with empty wall above it
    for (let tries = 0; tries < 14 && els.length; tries++) {
      const el = pick(els);
      const r = el.getBoundingClientRect();
      const margin = Math.min(60, r.width * 0.3) / r.width;
      const fx = rand(margin, 1 - margin);
      if (clearAbove(r.left + fx * r.width, r.top)) return { el, fx };
    }
    // nowhere clear to sit: peek in from the right edge of the screen, as he does in Reflect
    return { fixed: true, peek: 'peek_right', x: innerWidth - R() * 0.55, y: Math.max(top + 90, innerHeight * 0.55) };
  }

  function say(text) {
    if (text === label) return;
    label = text;
    const tag = document.getElementById('bumble-state');
    if (tag) tag.textContent = text;
    const h = home();
    if (h) h.classList.toggle('occupied', !!(perch && perch.home && (mode === 'perch' || mode === 'nap')));
  }

  function goTo(p) {
    perch = p;
    const { x, y } = seat(p);
    s.targetX = x; s.targetY = y;
    if (still) { s.x = x; s.y = y; land(); return; }
    const sameLine = mode === 'perch' && !p.fixed && !p.home && Math.abs(y - s.y) < 18 && Math.hypot(x - s.x, y - s.y) <= 165;
    if (sameLine) { mode = 'waddle'; s.pose = 'waddling'; return; }
    if (mode === 'fly') { timer = 2; return; } // already in the air: just change course
    mode = 'takeoff'; s.pose = 'anticipation'; timer = 0.16; s.wingGesture = null;
  }
  function land() {
    mode = 'perch'; s.pose = perch && perch.peek ? perch.peek : 'sitting'; s.vx = 0; s.vy = 0; s.rotation = 0; s.depthMode = perch && perch.peek ? 'foreground' : 'on_ledge';
    s.wingAmplitude = 0; s.leftWingAngle = undefined; s.rightWingAngle = undefined;
    bounce = 0.28;
    s.expression = perch && perch.home ? 'happy' : 'curious';
    timer = perch && perch.home ? rand(14, 22) : perch && perch.peek ? rand(3, 5) : rand(7, 14);
    moodTimer = rand(2.5, 4.5);
  }
  function nap() { mode = 'nap'; s.pose = 'sleep'; s.expression = 'sleepy'; s.wingGesture = null; }
  function wake(grumpy) {
    mode = 'perch'; s.pose = 'sitting'; s.expression = grumpy ? 'annoyed' : 'curious';
    moodTimer = 1.8; timer = rand(4, 8); bounce = 0.2;
  }

  function active() {
    lastActive = performance.now();
    if (mode === 'nap') wake(false);
  }
  addEventListener('scroll', active, { passive: true });
  addEventListener('keydown', active);
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY, at: performance.now() }; active(); }, { passive: true });
  addEventListener('touchstart', active, { passive: true });

  hit.addEventListener('click', () => {
    const now = performance.now();
    lastActive = now;
    taps = taps.filter((t) => now - t < 2500).concat(now);
    if (mode === 'nap') { wake(true); return; }
    if (taps.length >= 4) { s.expression = 'annoyed'; s.fx = 'steam'; s.fxTimer = 1.6; gestureTimer = 0; s.wingGesture = 'hips'; s.wingGestureTimer = 1.6; timer = 1.6; return; }
    s.expression = 'excited'; s.wingGesture = 'wave'; s.wingGestureTimer = 1.3; gestureTimer = 1.3;
    if (mode === 'perch') timer = 1.3;
  });

  window.BumbleRoam = {
    callHome() {
      const h = home();
      if (!h) return;
      lastActive = performance.now();
      if (mode === 'nap') wake(false);
      homeUntil = performance.now() + 25000;
      goTo({ el: h, home: true });
    },
  };

  let last = performance.now(), lastDraw = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const vw = innerWidth, vh = innerHeight;

    // perch follows the page as it scrolls
    if (perch && !perch.fixed) {
      const p = seat(perch);
      s.targetX = p.x; s.targetY = p.y;
    }

    if (mode === 'arrive') {
      timer -= dt;
      s.x += s.vx * dt; s.wingPhase += dt * 32;
      if (timer <= 0) { mode = 'perch'; goTo(choosePerch()); }
    } else if (mode === 'takeoff') {
      timer -= dt;
      s.scaleX = 1.1; s.scaleY = 0.9;
      if (timer <= 0) { mode = 'fly'; s.pose = 'struggling_fly'; s.depthMode = 'foreground'; s.vy = -120; }
    } else if (mode === 'fly') {
      s.wingAmplitude += (0.7 - s.wingAmplitude) * 10 * dt;
      s.wingPhase += dt * 32;
      s.leftWingAngle = Math.sin(s.wingPhase) * 0.46;
      s.rightWingAngle = -Math.sin(s.wingPhase + 0.18) * 0.46;
      const bob = Math.sin(t * 20) * 4;
      const ax = (s.targetX - s.x) * 11 - s.vx * 4.8;
      const ay = (s.targetY + bob - s.y) * 11 - s.vy * 4.8;
      s.vx += ax * dt; s.vy += ay * dt;
      const sp = Math.hypot(s.vx, s.vy), max = vw < 768 ? 230 : 280;
      if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const stretch = Math.min(sp * 0.0003, 0.1);
      s.scaleX = 1 - stretch; s.scaleY = 1 + stretch;
      s.rotation = Math.max(-0.25, Math.min(0.25, s.vx * 0.0012));
      s.targetYaw = Math.abs(s.vx) > 20 ? Math.sign(s.vx) * 0.45 : 0;
      if (s.expression === 'sleepy') s.expression = 'curious';
      if (Math.hypot(s.targetX - s.x, s.targetY - s.y) <= 12) land();
      else if (perch && !visible(perch)) goTo(choosePerch(perch.el));
    } else if (mode === 'waddle') {
      s.wingPhase += dt * 32;
      s.leftWingAngle = Math.sin(s.wingPhase) * 0.2; s.rightWingAngle = -Math.sin(s.wingPhase) * 0.2;
      s.wingAmplitude = 0.35;
      const step = Math.max(-70 * dt, Math.min(70 * dt, (s.targetX - s.x) * Math.min(1, dt * 8.5)));
      s.x += step;
      s.y += (s.targetY + Math.abs(Math.sin(t * 22)) * -5.5 - s.y) * Math.min(1, dt * 14);
      s.rotation = Math.sin(t * 22) * 0.08; s.scaleX = 1.03; s.scaleY = 0.97;
      s.targetYaw = Math.sign(s.targetX - s.x) * 0.45;
      if (Math.abs(s.targetX - s.x) <= 3) land();
    } else {
      // perched or napping: stick to the seat, idle micro-life
      s.x += (s.targetX - s.x) * Math.min(1, 15 * dt);
      s.y += (s.targetY - s.y) * Math.min(1, 15 * dt);
      s.rotation += (0 - s.rotation) * Math.min(1, 12 * dt);
      const breath = 0.018 * Math.sin(t * (mode === 'nap' ? 1.4 : 2.6));
      const b = bounce > 0 ? Math.sin((1 - bounce / 0.28) * Math.PI) * 0.12 : 0;
      bounce = Math.max(0, bounce - dt);
      s.scaleX = 1 + b * 0.8 - breath * 0.5; s.scaleY = 1 - b + breath;

      if (perch && !perch.fixed && !visible(perch)) {
        if (mode === 'nap') wake(false);
        goTo(choosePerch(perch.el));
      } else if (mode === 'perch') {
        timer -= dt; moodTimer -= dt; lookTimer -= dt;
        if (gestureTimer > 0) { gestureTimer -= dt; if (gestureTimer <= 0) s.wingGesture = null; }
        if (s.fxTimer > 0) { s.fxTimer -= dt; if (s.fxTimer <= 0) s.fx = null; }
        if (moodTimer <= 0) {
          s.expression = pick(MOODS); moodTimer = rand(4.5, 7.5);
          if (Math.random() < 0.3) { s.wingGesture = pick(GESTURES); s.wingGestureTimer = 1.6; gestureTimer = 1.6; }
        }
        if (lookTimer <= 0) {
          lookTimer = rand(1.2, 3);
          const recent = pointer && now - pointer.at < 4000;
          if (recent) {
            const dx = pointer.x - s.x, dy = pointer.y - s.y, d = Math.hypot(dx, dy) || 1;
            lookX = dx / d; lookY = dy / d * 0.7;
          } else { lookX = rand(-1, 1); lookY = rand(-0.5, 0.6); }
          s.targetYaw = Math.max(-0.35, Math.min(0.35, lookX * 0.35));
        }
        if ((now - lastActive) / 1000 > NAP_AFTER && !(perch && perch.peek)) nap();
        else if (timer <= 0 && !still) {
          if (perch && perch.home && now < homeUntil) timer = 3;
          else {
            const el = perch && perch.el;
            const fx = rand(0.15, 0.85), r = el && el.getBoundingClientRect();
            const shuffle = el && !perch.home && Math.random() < 0.3 && clearAbove(r.left + fx * r.width, r.top);
            const next = shuffle ? { el, fx } : choosePerch(el);
            if (perch.peek && next.peek) timer = rand(3, 5); // still nowhere to sit: keep peeking
            else goTo(next);
          }
        }
      }
    }
    // eyes, blinks, tuft
    s.pupilX += (lookX - s.pupilX) * Math.min(1, dt * 8);
    s.pupilY += (lookY - s.pupilY) * Math.min(1, dt * 8);
    s.yaw += (s.targetYaw - s.yaw) * Math.min(1, dt * 6);
    s.blinkTimer -= dt;
    if (s.blinkTimer <= 0) { s.isBlinking = true; if (s.blinkTimer < -0.12) { s.isBlinking = false; s.blinkTimer = rand(2.5, 5); } }
    s.tuftAngle = 0.12 * Math.sin(t * 3.1);

    say(mode === 'nap' ? 'napping' : perch && perch.home && mode === 'perch' ? 'at home' : mode === 'fly' || mode === 'takeoff' ? 'flying' : 'roaming');

    const h = home(), atHome = perch && perch.home && (mode === 'perch' || mode === 'nap') && h;
    const want = atHome ? Math.max(1, Math.min(2.2, h.getBoundingClientRect().height / (R() * 5.2))) : SIZE();
    const zoomMoving = Math.abs(want - zoom) > 0.005;
    zoom = zoomMoving ? zoom + (want - zoom) * Math.min(1, dt * 5) : want;

    // draw: every frame while moving, ~30 fps sitting, ~15 fps asleep
    const moving = zoomMoving || mode === 'fly' || mode === 'waddle' || mode === 'takeoff' || mode === 'arrive' || Math.hypot(s.targetX - s.x, s.targetY - s.y) > 1.5;
    const every = moving ? 0 : mode === 'nap' ? 64 : 31;
    if (now - lastDraw >= every) {
      lastDraw = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(vw * dpr), h = Math.round(vh * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (zoom !== 1) { ctx.translate(s.x, s.y); ctx.scale(zoom, zoom); ctx.translate(-s.x, -s.y); }
      try { Kit.renderBumbleWorld(ctx, s, [], t, vw, vh); } catch (e) { console.warn('bumble', e); }
      const r = R() / SIZE() * zoom;
      hit.style.transform = `translate(${Math.round(s.x - r * 1.3)}px, ${Math.round(s.y - r * 1.6)}px)`;
      hit.style.width = `${Math.round(r * 2.6)}px`; hit.style.height = `${Math.round(r * 2.9)}px`;
    }
    requestAnimationFrame(tick);
  }
  if (still) { mode = 'perch'; goTo(choosePerch()); }
  requestAnimationFrame(tick);
})();
