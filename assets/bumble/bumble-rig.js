// BumbleRig — draws the app's real Bumble (assets/bumble.js) from keyed states.
// Everything is a pure function of time t, so HyperFrames renders identically every time.
//
// keys: [{ t, x, y, s, rot, yaw, wing, lookX, lookY,      <- numbers, eased into from the previous key
//          expr, pose, gesture, pointDir, fx, prop, mirror, layer ('front'|'back'),  <- steps, switch at t
//          ease: 'out' | 'inOut' | 'back' | 'linear' | 'drop' }]
// x, y are canvas pixels of Bumble's centre; s is size (1 = about 290 px wide).
(function () {
  const EASE = {
    linear: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => {
      const c1 = 2.1, c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    },
    drop: (x) => x * x * x,
  };
  const NUM = { x: 0, y: 0, s: 1, rot: 0, yaw: 0, wing: 0, lookX: 0, lookY: 0, shock: 0, cs: 1, cx: 540, cy: 960, sh: 0 };
  const STEP = { expr: 'smug', pose: 'sitting', gesture: null, pointDir: 1, fx: null, prop: 'none', mirror: false, layer: 'front' };

  function num(keys, t, f, dflt) {
    let prev = null, next = null;
    for (const k of keys) {
      if (!(f in k)) continue;
      if (k.t <= t) prev = k;
      else { next = k; break; }
    }
    if (!prev) return next ? next[f] : (dflt !== undefined ? dflt : NUM[f]);
    if (!next) return prev[f];
    const u = (t - prev.t) / (next.t - prev.t);
    return prev[f] + (next[f] - prev[f]) * (EASE[next.ease || 'inOut'] || EASE.inOut)(u);
  }
  function step(keys, t, f) {
    let v = STEP[f], at = -99;
    for (const k of keys) if (f in k && k.t <= t) { v = k[f]; at = k.t; }
    return { v, at };
  }

  function create(canvas, keys, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    const BASE = 2.75; // renderer draws R = 42; s = 1 is about 300 px wing to wing, tuft 1.5R above centre, feet 1.2R below
    const blinkEvery = opts.blinkEvery || 3.3;

    function render(t, cam) {
      // Two canvases (behind and in front of the cards) share one key list; each draws only its layer.
      if (opts.layer && step(keys, t, 'layer').v !== opts.layer) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      const g = {};
      for (const f in NUM) g[f] = num(keys, t, f);
      const e = step(keys, t, 'expr');
      const pose = step(keys, t, 'pose').v;
      const gesture = step(keys, t, 'gesture').v;
      const fx = step(keys, t, 'fx').v;

      // A mood change is a take: quick squash, then overshoot, then settle.
      const since = t - e.at;
      let sq = 0;
      if (since >= 0 && since < 0.42) {
        sq = since < 0.1 ? -0.09 * (since / 0.1) : -0.09 + 0.15 * Math.sin(((since - 0.1) / 0.32) * Math.PI) + 0.09 * ((since - 0.1) / 0.32);
        sq *= since < 0.1 ? 1 : 1 - (since - 0.1) / 0.32;
      }
      const flying = g.wing > 0.05;
      const breath = flying ? 0 : 0.018 * Math.sin(t * 2.6);
      const blinkPhase = (t + 0.7) % blinkEvery;
      const blinking = e.v !== 'sleepy' && blinkPhase < 0.11;

      const k = BASE * g.s;
      const st = {
        x: g.x / k, y: g.y / k, vx: 0, vy: flying ? -0.5 : 0, targetX: g.x / k, targetY: g.y / k,
        scaleX: 1 - sq * 0.6 - breath * 0.5, scaleY: 1 + sq + breath, rotation: g.rot,
        yaw: g.yaw, targetYaw: g.yaw,
        wingPhase: t * 30, wingAmplitude: g.wing,
        leftWingAngle: flying ? -0.46 + Math.sin(t * 30) * 0.5 * g.wing : undefined,
        rightWingAngle: flying ? 0.46 - Math.sin(t * 30) * 0.5 * g.wing : undefined,
        tuftAngle: 0.12 * Math.sin(t * 3.1) + sq * 2.2,
        pupilX: g.lookX, pupilY: g.lookY,
        blinkTimer: 3, isBlinking: blinking,
        pose, expression: e.v, depthMode: 'foreground', activePerch: null,
        isDragging: false, dragOffsetX: 0, dragOffsetY: 0, evadeCooldown: 0,
        equippedProp: step(keys, t, 'prop').v,
        holdingMirror: step(keys, t, 'mirror').v,
        wingGesture: gesture, wingGestureTimer: gesture ? 5 : 0, pointDir: step(keys, t, 'pointDir').v,
        fx, fxTimer: fx ? 5 : 0,
        shockwaveProgress: g.shock, shockwaveX: g.x / k, shockwaveY: g.y / k,
        flightFrame12: Math.floor(t * 12) % 12 + 1,
      };
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // camera: the canvas draws at full resolution through the same zoom the cards get, so close-ups stay sharp
      if (cam) ctx.setTransform(cam.s, 0, 0, cam.s, cam.x, cam.y);
      ctx.save();
      ctx.scale(k, k);
      window.BumbleKit.renderBumbleWorld(ctx, st, [], t, 800, 600);
      ctx.restore();
    }
    return { render };
  }

  // Camera keys: [{ t, cs, cx, cy, sh, ease }] = zoom and the world point at frame centre.
  // A hard cut is two keys 0.01 s apart. Returns { s, x, y } for the canvases and the CSS for the card stage.
  function camera(keys, t, w, h) {
    const cs = num(keys, t, 'cs', 1), cx = num(keys, t, 'cx', w / 2), cy = num(keys, t, 'cy', h / 2);
    // shake: 'sh' is the amplitude in px. Key it up on a hit and let it ease back to 0. Deterministic (sines, no random).
    const sh = num(keys, t, 'sh', 0);
    const dx = sh * (Math.sin(t * 97.3) + 0.6 * Math.sin(t * 211.7));
    const dy = sh * (Math.cos(t * 83.9) + 0.6 * Math.sin(t * 173.1));
    const x = w / 2 - cs * cx + dx, y = h / 2 - cs * cy + dy;
    return { s: cs, x, y, css: `translate(${x}px, ${y}px) scale(${cs})` };
  }

  // hits: [[t, amplitude px, decay s], ...] -> shake keys merged into the camera keys, sorted by time.
  function withHits(camKeys, hits) {
    const out = camKeys.slice();
    for (const [t, amp, dur] of hits) {
      out.push({ t: t - 0.005, sh: 0 }, { t, sh: amp, ease: 'linear' }, { t: t + (dur || 0.35), sh: 0, ease: 'out' });
    }
    return out.sort((a, b) => a.t - b.t);
  }

  window.BumbleRig = { create, camera, withHits, EASE };
})();
