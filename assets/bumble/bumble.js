(() => {
  // ../../reflect-final/web/lib/mascot/wardrobeRenderer.ts
  function drawSafeRoundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }
  function renderEquippedProp(ctx, R, s, prop, time) {
    var _a;
    if (prop === "none") return;
    const scaleFactor = R / 38;
    const faceX = s.yaw * R * 0.42;
    const faceY = s.pose === "crash" ? R * 0.18 : -R * 0.16;
    const eyeSpacing = 13.5 * scaleFactor;
    ctx.save();
    switch (prop) {
      case "round_glasses": {
        ctx.translate(faceX, faceY);
        ctx.strokeStyle = "#3B232E";
        ctx.lineWidth = 2.3;
        ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
        const lensRadius = 11.8 * scaleFactor;
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.arc(side * eyeSpacing, 0.5, lensRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(-eyeSpacing + lensRadius, 0);
        ctx.quadraticCurveTo(0, -3.2 * scaleFactor, eyeSpacing - lensRadius, 0);
        ctx.stroke();
        break;
      }
      case "tiny_crown": {
        ctx.translate(s.yaw * 5 + 3, -R * 1.24 + Math.sin(time * 4) * 2.2);
        ctx.rotate(0.12 + ((_a = s.tuftAngle) != null ? _a : 0) * 0.4);
        ctx.fillStyle = "#FFD86B";
        ctx.strokeStyle = BUMBLE_PALETTE.plum;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-13, 6);
        ctx.lineTo(-15, -7);
        ctx.lineTo(-5.5, -1);
        ctx.lineTo(0, -11);
        ctx.lineTo(5.5, -1);
        ctx.lineTo(15, -7);
        ctx.lineTo(13, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case "coffee_mug": {
        ctx.translate(R * 0.78, R * 0.2);
        ctx.rotate(-0.1);
        ctx.fillStyle = "#FFF8F0";
        ctx.strokeStyle = BUMBLE_PALETTE.plum;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(8, 0, 5, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.beginPath();
        drawSafeRoundRect(ctx, -8, -8, 16, 17, 3);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 1.8;
        const steamY = time * 12 % 10;
        ctx.beginPath();
        ctx.moveTo(-2, -11 - steamY);
        ctx.quadraticCurveTo(3, -15 - steamY, -1, -19 - steamY);
        ctx.stroke();
        break;
      }
      case "sleep_mask": {
        const maskY = s.pose === "sleep" ? faceY : -R * 0.6;
        ctx.translate(faceX, maskY);
        ctx.fillStyle = BUMBLE_PALETTE.lavender;
        ctx.strokeStyle = BUMBLE_PALETTE.plum;
        ctx.lineWidth = 2.3;
        const maskW = 50 * scaleFactor;
        const maskH = 18 * scaleFactor;
        ctx.beginPath();
        drawSafeRoundRect(ctx, -maskW / 2, -maskH / 2, maskW, maskH, 9 * scaleFactor);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-eyeSpacing, 1, 5.8 * scaleFactor, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.moveTo(eyeSpacing - 5.2 * scaleFactor, 1 + Math.sin(0.15 * Math.PI) * 5.8 * scaleFactor);
        ctx.arc(eyeSpacing, 1, 5.8 * scaleFactor, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        break;
      }
      case "frog_hat": {
        ctx.translate(s.yaw * 5, -R * 0.88);
        ctx.fillStyle = "#A8E6A3";
        ctx.strokeStyle = BUMBLE_PALETTE.plum;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 2, 23 * scaleFactor, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        [-11 * scaleFactor, 11 * scaleFactor].forEach((fx) => {
          ctx.beginPath();
          ctx.arc(fx, -17 * scaleFactor, 6.8 * scaleFactor, 0, Math.PI * 2);
          ctx.fillStyle = "#A8E6A3";
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(fx, -17 * scaleFactor, 3 * scaleFactor, 0, Math.PI * 2);
          ctx.fillStyle = BUMBLE_PALETTE.plum;
          ctx.fill();
        });
        break;
      }
    }
    ctx.restore();
  }

  // ../../reflect-final/web/lib/mascot/bumbleRenderer.ts
  var BUMBLE_PALETTE = {
    cream: "#FFF2D6",
    creamTop: "#FFF6E0",
    peach: "#FFC599",
    peachMid: "#FFE8C2",
    peachDeep: "#F5B082",
    bellyShadowLight: "#E8D5D5",
    bellyShadowDeep: "#D9C3C9",
    lavender: "#CBC3E3",
    wingPeriwinkleMid: "#DFD6FF",
    wingPeriwinkleTip: "#B3A2F2",
    purple: "#8E82B8",
    plum: "#543844",
    outlineUmber: "#4A2E35",
    irisEspresso: "#462726",
    irisAmber: "#8A4F38",
    irisWarm: "#6D4654",
    eyelidApricot: "#F6BE94",
    eyelidApricotLight: "#FAD6B8",
    white: "#FFFFFF",
    sweatBlue: "#8CE0FF",
    sparkleGold: "#FFD86B",
    blushPink: "rgba(244, 146, 128, 0.55)",
    spotTaupe: "rgba(168, 142, 162, 0.42)",
    mouthCoral: "#FF8A75",
    mouthDarkBurgundy: "#4A2E35",
    mouthTongue: "#F48B7B",
    mouthLipTint: "#E07A68",
    irisAmberGlow: "rgba(138, 79, 56, 0.75)",
    ambientRimShadow: "rgba(168, 142, 162, 0.32)"
  };
  var EYE_STYLES = [
    // Duo-style lids only: always tilted, arched, squinted or cocked — never a flat (sad/tired) line
    { id: "C", label: "diagonal (inner down)", params: { eyelidTop: 0.26, eyelidBottom: 0.08, eyelidSlant: -4.5, lidArch: -1 } },
    { id: "D", label: "arched", params: { eyelidTop: 0.24, eyelidBottom: 0.08, eyelidSlant: -1.5, lidArch: -3.2 } },
    { id: "E", label: "diagonal + arched", params: { eyelidTop: 0.27, eyelidBottom: 0.12, eyelidSlant: -4, lidArch: -2.5 } },
    { id: "F", label: "smize (lower squint)", params: { eyelidTop: 0.22, eyelidBottom: 0.22, eyelidSlant: -3, lidArch: -2.2 } },
    {
      id: "G",
      label: "asymmetric cocky",
      params: { eyelidTop: 0.26, leftEyelidTop: 0.2, rightEyelidTop: 0.36, eyelidBottom: 0.1, eyelidSlant: -3.5, lidArch: -1.5 }
    },
    { id: "H", label: "strong diagonal", params: { eyelidTop: 0.3, eyelidBottom: 0.08, eyelidSlant: -6, lidArch: -1 } }
  ];
  var LIDDED_FACES = /* @__PURE__ */ new Set(["smug", "judgmental", "suspicious", "neutral", "cute_smile", "annoyed"]);
  var EXPRESSION_MAP = {
    judgmental: {
      eyelidTop: 0.28,
      leftEyelidTop: 0.22,
      rightEyelidTop: 0.36,
      eyelidBottom: 0.1,
      eyelidSlant: -4.5,
      lidArch: -1.5,
      leftBrowAngle: 6,
      rightBrowAngle: -10,
      browYOffset: 0,
      leftBrowYOffset: -4,
      rightBrowYOffset: 2,
      mouth: "tiny_smirk",
      pupilScale: 0.94,
      sideEyeBias: -0.55
    },
    smug: {
      eyelidTop: 0.27,
      eyelidBottom: 0.16,
      eyelidSlant: -4,
      lidArch: -2.5,
      leftBrowAngle: 6,
      rightBrowAngle: -6,
      browYOffset: -2,
      mouth: "smirk_dimple",
      pupilScale: 0.94,
      sideEyeBias: 0.55,
      extraBlush: true
    },
    suspicious: {
      eyelidTop: 0.3,
      leftEyelidTop: 0.38,
      rightEyelidTop: 0.2,
      eyelidBottom: 0.16,
      eyelidSlant: -3.5,
      lidArch: -1.5,
      leftBrowAngle: 10,
      rightBrowAngle: -10,
      browYOffset: 0,
      leftBrowYOffset: 2,
      rightBrowYOffset: -3,
      mouth: "wavy_doubt",
      pupilScale: 0.88,
      sideEyeBias: -0.75
    },
    neutral: {
      eyelidTop: 0.25,
      eyelidBottom: 0.08,
      eyelidSlant: -3,
      lidArch: -2.2,
      leftBrowAngle: 2,
      rightBrowAngle: -2,
      browYOffset: -1,
      mouth: "soft_smile",
      pupilScale: 0.95,
      sideEyeBias: -0.15
    },
    annoyed: {
      eyelidTop: 0.3,
      eyelidBottom: 0.1,
      eyelidSlant: -5.5,
      lidArch: -1,
      leftBrowAngle: 16,
      rightBrowAngle: -16,
      browYOffset: 2,
      mouth: "flat_pout",
      pupilScale: 0.92
    },
    tired: {
      eyelidTop: 0.6,
      eyelidBottom: 0,
      eyelidSlant: -1,
      lidArch: -1,
      leftBrowAngle: 1,
      rightBrowAngle: -1,
      browYOffset: 2,
      mouth: "soft_smile",
      pupilScale: 0.9
    },
    disappointed: {
      eyelidTop: 0.64,
      eyelidBottom: 0,
      eyelidSlant: 0.8,
      leftBrowAngle: -12,
      rightBrowAngle: 12,
      browYOffset: 3,
      mouth: "disappointed_frown",
      pupilScale: 0.88
    },
    angry: {
      eyelidTop: 0.52,
      eyelidBottom: 0.14,
      eyelidSlant: 2.6,
      leftBrowAngle: 22,
      rightBrowAngle: -22,
      browYOffset: 3,
      mouth: "flat_pout",
      pupilScale: 0.85
    },
    confused: {
      eyelidTop: 0.28,
      eyelidBottom: 0.04,
      eyelidSlant: -0.6,
      leftBrowAngle: 12,
      rightBrowAngle: -8,
      browYOffset: -2,
      leftBrowYOffset: -5,
      rightBrowYOffset: 2,
      mouth: "wavy_doubt",
      pupilScale: 0.96,
      sideEyeBias: 0.35,
      showQuestionMark: true
    },
    curious: {
      eyelidTop: 0.18,
      eyelidBottom: 0,
      eyelidSlant: 0,
      leftBrowAngle: 4,
      rightBrowAngle: -10,
      browYOffset: -4,
      mouth: "shocked_o",
      pupilScale: 1.1
    },
    happy: {
      eyelidTop: 0.44,
      eyelidBottom: 0.2,
      eyelidSlant: 0.4,
      leftBrowAngle: 4,
      rightBrowAngle: -4,
      browYOffset: -3,
      mouth: "happy_beak",
      pupilScale: 1,
      sideEyeBias: -0.15,
      extraBlush: true
    },
    excited: {
      eyelidTop: 0.12,
      eyelidBottom: 0.12,
      eyelidSlant: 0,
      leftBrowAngle: 8,
      rightBrowAngle: -8,
      browYOffset: -6,
      mouth: "happy_beak",
      pupilScale: 1.2,
      extraBlush: true
    },
    surprised: {
      eyelidTop: 0.04,
      eyelidBottom: 0,
      eyelidSlant: 0,
      leftBrowAngle: 6,
      rightBrowAngle: -6,
      browYOffset: -7,
      mouth: "shocked_o",
      pupilScale: 0.74
    },
    shocked: {
      eyelidTop: 0,
      eyelidBottom: 0,
      eyelidSlant: 0,
      leftBrowAngle: 8,
      rightBrowAngle: -8,
      browYOffset: -9,
      mouth: "shocked_o",
      pupilScale: 0.52
    },
    sleepy: {
      eyelidTop: 1,
      eyelidBottom: 0,
      eyelidSlant: 0,
      leftBrowAngle: 0,
      rightBrowAngle: 0,
      browYOffset: 2,
      mouth: "cute_arch",
      pupilScale: 1
    },
    cute_smile: {
      eyelidTop: 0.24,
      eyelidBottom: 0.16,
      eyelidSlant: -1.5,
      lidArch: -3,
      leftBrowAngle: 3,
      rightBrowAngle: -3,
      browYOffset: -2,
      mouth: "cute_w",
      pupilScale: 1,
      extraBlush: true
    }
  };
  function drawSafeRoundRect2(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }
  function drawCardWithPeekNotch(ctx, c, notchCenterX) {
    const x = c.left;
    const y = c.top;
    const w = c.width;
    const h = c.height;
    const r = c.borderRadius;
    const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    const notchHalfW = 28;
    const notchDepth = 20;
    const clampedNotchX = Math.max(
      x + radius + notchHalfW + 4,
      Math.min(x + w - radius - notchHalfW - 4, notchCenterX)
    );
    ctx.moveTo(x + radius, y);
    ctx.lineTo(clampedNotchX - notchHalfW, y);
    ctx.bezierCurveTo(
      clampedNotchX - notchHalfW + 6,
      y + notchDepth,
      clampedNotchX + notchHalfW - 6,
      y + notchDepth,
      clampedNotchX + notchHalfW,
      y
    );
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
  function renderBumbleWorld(ctx, s, cards, time, viewportW = 800, viewportH = 600, exprOverride) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const effectiveExpression = s.pose === "vent_pancake" || s.pose === "vent_windup" || s.pose === "vent_slam" ? "angry" : s.expression;
    const baseExpr = (_a = EXPRESSION_MAP[effectiveExpression]) != null ? _a : EXPRESSION_MAP.judgmental;
    const eyeStyle = s.eyeVariant !== void 0 && LIDDED_FACES.has(effectiveExpression) ? EYE_STYLES[(s.eyeVariant % EYE_STYLES.length + EYE_STYLES.length) % EYE_STYLES.length] : null;
    const expr = { ...eyeStyle ? { ...baseExpr, ...eyeStyle.params } : baseExpr, ...exprOverride != null ? exprOverride : {} };
    const R = viewportW < 768 ? 36 : 42;
    if ((_b = s.spark) == null ? void 0 : _b.active) {
      ctx.save();
      const pulse = 0.8 + Math.sin(time * 12) * 0.25;
      const radGrad = ctx.createRadialGradient(s.spark.x, s.spark.y, 1, s.spark.x, s.spark.y, 14 * pulse);
      radGrad.addColorStop(0, "#FFFFFF");
      radGrad.addColorStop(0.4, BUMBLE_PALETTE.sparkleGold);
      radGrad.addColorStop(1, "rgba(255, 216, 107, 0)");
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(s.spark.x, s.spark.y, 14 * pulse, 0, Math.PI * 2);
      ctx.fill();
      drawFourPointStar(ctx, s.spark.x, s.spark.y, 7 * pulse);
      ctx.restore();
    }
    ctx.save();
    if (s.depthMode === "behind_card" && !s.isDragging && cards.length > 0) {
      ctx.beginPath();
      ctx.rect(0, 0, viewportW, viewportH);
      for (const c of cards) {
        if (c.selector === ".bumble-env-perch-header") continue;
        const isCardBeingPeeked = (s.pose.startsWith("peek_") || s.pose === "sitting") && s.x >= c.left - 14 && s.x <= c.right + 14 && Math.abs(s.y - c.top) < 48;
        if (isCardBeingPeeked && viewportW < 768) {
          drawCardWithPeekNotch(ctx, c, s.x);
        } else {
          drawSafeRoundRect2(ctx, c.left, c.top, c.width, c.height, c.borderRadius);
        }
      }
      ctx.clip("evenodd");
    }
    if (s.pose === "vent_pancake" || ((_c = s.shockwaveProgress) != null ? _c : 0) > 0) {
      drawVentSmashShockwave(ctx, s, R);
    }
    const isLedgeRest = s.pose === "vent_pancake" || s.depthMode === "on_ledge" && (s.pose === "sitting" || s.pose === "waddling" || s.pose === "anticipation" || s.pose === "crash_recovery" || s.pose === "crash" || s.pose === "sleep" || s.pose === "smug");
    if (isLedgeRest) {
      ctx.save();
      ctx.fillStyle = "rgba(84, 56, 68, 0.16)";
      ctx.beginPath();
      const shadowScale = s.pose === "vent_pancake" ? 1.75 : s.pose === "crash" ? 1.45 : s.scaleX * 0.95;
      const shadowYOffset = s.pose === "vent_pancake" ? R * 0.42 : R * 0.94;
      ctx.ellipse(s.x, s.y + shadowYOffset, R * 0.88 * shadowScale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.pose === "vent_windup") {
      drawVentWindupAura(ctx, R, time);
    }
    if (s.pose === "peek_left") ctx.rotate(-0.2);
    else if (s.pose === "peek_right") ctx.rotate(0.2);
    else ctx.rotate(s.rotation);
    const renderScaleX = s.pose === "vent_pancake" ? Math.max(s.scaleX, 1.55) : s.pose === "vent_windup" ? Math.max(s.scaleX, 1.25) : s.pose === "vent_slam" ? Math.min(s.scaleX, 0.82) : s.scaleX;
    const renderScaleY = s.pose === "vent_pancake" ? Math.min(s.scaleY, 0.48) : s.pose === "vent_windup" ? Math.max(s.scaleY, 1.25) : s.pose === "vent_slam" ? Math.max(s.scaleY, 1.28) : s.scaleY;
    ctx.scale(renderScaleX, renderScaleY);
    if (s.pose === "fall") {
      drawFallLines(ctx, R, time);
    }
    if (s.pose === "vent_slam") {
      drawVentSlamLines(ctx, R, time);
    }
    if (s.pose === "crash") {
      drawCrashPose(ctx, R, s);
      ctx.restore();
      ctx.restore();
      return;
    }
    const isRestingWing = s.pose !== "vent_pancake" && s.pose !== "vent_windup" && s.pose !== "vent_slam" && (s.wingAmplitude < 0.05 || s.pose === "sitting" || s.pose === "anticipation" || s.pose === "sleep");
    const defaultFlap = Math.sin(s.wingPhase) * (s.pose === "flying" || s.pose === "struggling_fly" || s.pose === "vent_windup" ? 0.7 : 0.45);
    const restingWingAngle = 0.16;
    const leftFlap = s.pose === "vent_pancake" ? 1.12 : s.pose === "vent_slam" ? -0.78 : isRestingWing ? restingWingAngle : (s.leftWingAngle !== void 0 ? s.leftWingAngle : defaultFlap) * s.wingAmplitude;
    const rightFlap = s.pose === "vent_pancake" ? 1.12 : s.pose === "vent_slam" ? 0.78 : isRestingWing ? restingWingAngle : (s.rightWingAngle !== void 0 ? s.rightWingAngle : defaultFlap) * s.wingAmplitude;
    const isFrontWingInFront = s.pose === "vent_pancake" || s.pose === "smug" || Math.abs(s.yaw) > 0.25;
    const frontWingX = s.pose === "vent_pancake" ? R * 1.04 : s.pose === "smug" ? R * 0.68 : isRestingWing ? R * 0.84 - s.yaw * 6 : R * 0.86 - s.yaw * 8;
    const frontWingY = isRestingWing ? R * 0.02 : -R * 0.04;
    const frontWingFlap = s.pose === "vent_pancake" ? 1.12 : s.pose === "smug" ? 0.88 : rightFlap;
    const gestureActive = !!s.wingGesture && ((_d = s.wingGestureTimer) != null ? _d : 0) > 0 && s.pose !== "struggling_fly" && s.pose !== "vent_windup" && s.pose !== "vent_slam" && s.pose !== "vent_pancake" && s.pose !== "fall" && s.pose !== "panic" && s.pose !== "sleep";
    const gesture = gestureActive ? gestureWings(s.wingGesture, R, s, time) : [];
    if (gestureActive) {
      for (const w of gesture) if (!w.front) drawWing(ctx, w.x, w.y, w.dir, w.angle, w.scale);
    }
    const armsAtSides = !gestureActive && isRestingWing && s.pose !== "vent_pancake" && s.pose !== "smug" && s.pose !== "sleep" && s.pose !== "crash_recovery";
    if (armsAtSides) {
      const sway = Math.sin(time * 2.1) * 0.03;
      // (resume site) folded closer than in Reflect: on this page the wings only open in flight
      drawWing(ctx, -R * 0.72 - s.yaw * 5, R * 0.14, -1, 1.12 + sway, 0.8);
      drawWing(ctx, R * 0.72 - s.yaw * 5, R * 0.14, 1, 1.12 - sway, 0.8);
    }
    if (!gestureActive && !armsAtSides) drawWing(
      ctx,
      s.pose === "vent_pancake" ? -R * 1.04 : -R * 0.84 - s.yaw * 6,
      isRestingWing ? R * 0.02 : -R * 0.04,
      -1,
      leftFlap,
      s.pose === "vent_pancake" ? 1.02 : 0.94
    );
    if (!gestureActive && !armsAtSides && !isFrontWingInFront) {
      drawWing(
        ctx,
        frontWingX,
        frontWingY,
        1,
        frontWingFlap,
        0.94
      );
    }
    if (s.depthMode !== "behind_card" && s.pose !== "vent_pancake") {
      drawFeet(ctx, R, s, time);
    }
    drawBodyAndSpots(ctx, R, s);
    drawCurledTuft(ctx, R, s);
    if (Math.abs(s.yaw) <= 0.82) {
      drawFace(ctx, R, s, expr, effectiveExpression);
    }
    renderEquippedProp(ctx, R, s, (_e = s.equippedProp) != null ? _e : "none", time);
    if (s.holdingMirror || s.pose === "smug" && s.equippedProp !== "coffee_mug") {
      drawHandheldMirror(ctx, R, s, time);
    }
    if (gestureActive) {
      for (const w of gesture) if (w.front) drawWing(ctx, w.x, w.y, w.dir, w.angle, w.scale);
    }
    if (!gestureActive && !armsAtSides && isFrontWingInFront) {
      drawWing(
        ctx,
        frontWingX,
        frontWingY,
        1,
        frontWingFlap,
        s.pose === "vent_pancake" ? 1.02 : 0.95
      );
    }
    drawOverlays(ctx, R, s, expr, time);
    ctx.restore();
    ctx.restore();
    if (((_f = s.glassPress) != null ? _f : 0) > 0) {
      drawGlassPress(ctx, s, R, (_g = s.glassPress) != null ? _g : 0, time);
    }
    if (s.fx && ((_h = s.fxTimer) != null ? _h : 0) > 0) {
      drawBumbleFx(ctx, s, R, time);
    }
  }
  function heartPath(ctx, x, y, size) {
    const s = size / 16;
    ctx.beginPath();
    ctx.moveTo(x, y + 5 * s);
    ctx.bezierCurveTo(x - 9 * s, y - 2 * s, x - 6 * s, y - 10 * s, x, y - 5 * s);
    ctx.bezierCurveTo(x + 6 * s, y - 10 * s, x + 9 * s, y - 2 * s, x, y + 5 * s);
    ctx.closePath();
  }
  function diamondPath(ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.72, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.72, 0);
    ctx.closePath();
    ctx.restore();
  }
  function notePath(ctx, x, y, size, double) {
    const k = size / 14;
    ctx.beginPath();
    ctx.ellipse(x, y, 4.2 * k, 3.2 * k, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 3.2 * k, y - 14 * k, 2 * k, 14 * k);
    if (double) {
      ctx.beginPath();
      ctx.ellipse(x + 11 * k, y - 2 * k, 4.2 * k, 3.2 * k, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + 14.2 * k, y - 16 * k, 2 * k, 14 * k);
      ctx.fillRect(x + 3.2 * k, y - 16 * k, 13 * k, 3 * k);
    } else {
      ctx.beginPath();
      ctx.moveTo(x + 5.2 * k, y - 14 * k);
      ctx.quadraticCurveTo(x + 12 * k, y - 10 * k, x + 9 * k, y - 4 * k);
      ctx.lineWidth = 2 * k;
      ctx.stroke();
    }
  }
  function drawBumbleFx(ctx, s, R, time) {
    var _a;
    const left = Math.max(0, Math.min(1, (_a = s.fxTimer) != null ? _a : 0));
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 2.2);
    const cx = s.x;
    const top = s.y - R * 1.35;
    switch (s.fx) {
      case "hearts": {
        const spots = [
          [-R * 0.95, 0, 15, 0],
          [R * 0.9, -R * 0.25, 18, 0.6],
          [R * 0.2, -R * 0.55, 10, 1.2]
        ];
        for (const [dx, dy, size, phase] of spots) {
          const rise = (time * 0.55 + phase) % 1 * R * 0.5;
          heartPath(ctx, cx + dx + Math.sin(time * 3 + phase) * 3, top + dy - rise, size);
          ctx.fillStyle = "#F2675A";
          ctx.fill();
          ctx.strokeStyle = "rgba(84, 56, 68, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        break;
      }
      case "sparkles": {
        const pieces = [
          [-R * 1.15, -R * 0.15, 9, "#F7A6B5", 0.2],
          [R * 1.2, R * 0.05, 8, "#FFD86B", 0.9],
          [-R * 0.85, -R * 0.75, 6, "#9DD4F2", 1.5],
          [R * 0.95, -R * 0.7, 6, "#F7A6B5", 2.1]
        ];
        for (const [dx, dy, size, color, phase] of pieces) {
          const pulse = 0.8 + Math.sin(time * 6 + phase * 3) * 0.2;
          diamondPath(ctx, cx + dx, s.y + dy - R * 0.3, size * pulse, 0.3 + Math.sin(time * 2 + phase) * 0.2);
          ctx.fillStyle = color;
          ctx.fill();
        }
        break;
      }
      case "notes": {
        ctx.fillStyle = "#7FB8E8";
        ctx.strokeStyle = "#7FB8E8";
        const n = [
          [R * 0.95, -R * 0.35, 15, false, 0],
          [R * 1.35, -R * 0.85, 13, true, 0.5]
        ];
        for (const [dx, dy, size, dbl, phase] of n) {
          const bob = Math.sin(time * 4 + phase * 4) * 4;
          notePath(ctx, cx + dx, s.y + dy + bob - R * 0.2, size, dbl);
        }
        break;
      }
      case "steam": {
        ctx.strokeStyle = "rgba(160, 150, 156, 0.85)";
        ctx.lineCap = "round";
        for (let i = 0; i < 2; i++) {
          const x0 = cx + (i ? 10 : -6);
          const lift = (time * 0.8 + i * 0.5) % 1 * 10;
          ctx.lineWidth = i ? 4 : 5;
          ctx.beginPath();
          ctx.moveTo(x0, top - lift);
          ctx.bezierCurveTo(x0 - 8, top - 10 - lift, x0 + 8, top - 18 - lift, x0, top - 28 - lift);
          ctx.stroke();
        }
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }
  function drawGlassPress(ctx, s, R, k, time) {
    const r = R * 1.55 * Math.max(1, s.scaleX);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k);
    const fogR = r * (0.55 + 0.06 * Math.sin(time * 3.2));
    const fog = ctx.createRadialGradient(s.x, s.y + R * 0.35, 2, s.x, s.y + R * 0.35, fogR);
    fog.addColorStop(0, "rgba(255, 255, 255, 0.42)");
    fog.addColorStop(0.6, "rgba(255, 255, 255, 0.16)");
    fog.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = fog;
    ctx.beginPath();
    ctx.arc(s.x, s.y + R * 0.35, fogR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineCap = "round";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - r * 0.95, s.y - r * 0.55);
    ctx.lineTo(s.x - r * 0.62, s.y - r * 0.9);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(s.x - r * 0.78, s.y - r * 0.32);
    ctx.lineTo(s.x - r * 0.52, s.y - r * 0.6);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.ellipse(s.x - R * 0.55, s.y + R * 0.2, R * 0.28, R * 0.18, -0.3, 0, Math.PI * 2);
    ctx.ellipse(s.x + R * 0.55, s.y + R * 0.2, R * 0.28, R * 0.18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function drawHandheldMirror(ctx, R, s, time) {
    ctx.save();
    const side = s.yaw < -0.2 ? -1 : 1;
    const mirrorX = side * R * 0.72;
    const mirrorY = R * 0.12 + Math.sin(time * 3) * 1.5;
    const angle = side * 0.28 + Math.sin(time * 2) * 0.05;
    ctx.translate(mirrorX, mirrorY);
    ctx.rotate(angle);
    ctx.strokeStyle = "#543844";
    ctx.lineWidth = 2.4;
    ctx.fillStyle = "#FFD86B";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(-2.5, 8, 5, 22, 2.5);
    } else {
      ctx.rect(-2.5, 8, 5, 22);
    }
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 31, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const frameW = 19;
    const frameH = 25;
    ctx.fillStyle = "#FFD86B";
    ctx.beginPath();
    ctx.ellipse(0, -6, frameW, frameH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const glassGrad = ctx.createLinearGradient(-frameW * 0.7, -6 - frameH * 0.7, frameW * 0.7, -6 + frameH * 0.7);
    glassGrad.addColorStop(0, "#FFFFFF");
    glassGrad.addColorStop(0.35, "#E6F0FA");
    glassGrad.addColorStop(0.7, "#C5DCF0");
    glassGrad.addColorStop(1, "#A8C8E6");
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.ellipse(0, -6, frameW - 3.5, frameH - 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(84, 56, 68, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(84, 56, 68, 0.35)";
    ctx.beginPath();
    ctx.arc(1, -7, 4, 0, Math.PI * 2);
    ctx.fill();
    const glintPhase = (Math.sin(time * 4) + 1) * 0.5;
    if (glintPhase > 0.35) {
      const glintSize = 2.5 + glintPhase * 3;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-frameW * 0.45, -6 - frameH * 0.45, glintSize * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawBodyAndSpots(ctx, R, s) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.9);
    ctx.bezierCurveTo(R * 0.56, -R * 0.9, R * 0.92, -R * 0.48, R * 0.98, R * 0.14);
    ctx.quadraticCurveTo(R * 1.11, R * 0.22, R * 1.12, R * 0.3);
    ctx.quadraticCurveTo(R * 1.05, R * 0.33, R * 1.01, R * 0.35);
    ctx.quadraticCurveTo(R * 1.1, R * 0.43, R * 1.09, R * 0.51);
    ctx.quadraticCurveTo(R * 1.02, R * 0.53, R * 0.97, R * 0.55);
    ctx.bezierCurveTo(R * 0.94, R * 0.85, R * 0.54, R * 0.99, R * 0.06, R * 0.98);
    ctx.quadraticCurveTo(0, R * 1.03, -R * 0.06, R * 0.98);
    ctx.bezierCurveTo(-R * 0.54, R * 0.99, -R * 0.94, R * 0.85, -R * 0.97, R * 0.55);
    ctx.quadraticCurveTo(-R * 1.02, R * 0.53, -R * 1.09, R * 0.51);
    ctx.quadraticCurveTo(-R * 1.1, R * 0.43, -R * 1.01, R * 0.35);
    ctx.quadraticCurveTo(-R * 1.05, R * 0.33, -R * 1.12, R * 0.3);
    ctx.quadraticCurveTo(-R * 1.11, R * 0.22, -R * 0.98, R * 0.14);
    ctx.bezierCurveTo(-R * 0.92, -R * 0.48, -R * 0.56, -R * 0.9, 0, -R * 0.9);
    ctx.closePath();
    const bodyGrad = ctx.createLinearGradient(0, -R * 0.92, 0, R * 1.02);
    bodyGrad.addColorStop(0, BUMBLE_PALETTE.creamTop);
    bodyGrad.addColorStop(0.42, BUMBLE_PALETTE.cream);
    bodyGrad.addColorStop(0.76, BUMBLE_PALETTE.peachMid);
    bodyGrad.addColorStop(0.91, BUMBLE_PALETTE.bellyShadowLight);
    bodyGrad.addColorStop(1, BUMBLE_PALETTE.bellyShadowDeep);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const bellyGlow = ctx.createRadialGradient(0, R * 0.25, R * 0.08, 0, R * 0.32, R * 0.78);
    bellyGlow.addColorStop(0, "rgba(255, 248, 231, 0.55)");
    bellyGlow.addColorStop(0.65, "rgba(255, 232, 194, 0.32)");
    bellyGlow.addColorStop(1, "rgba(255, 232, 194, 0)");
    ctx.fillStyle = bellyGlow;
    ctx.fillRect(-R * 1.3, -R * 0.4, R * 2.6, R * 1.4);
    const rimGrad = ctx.createLinearGradient(0, R * 0.62, 0, R * 1.04);
    rimGrad.addColorStop(0, "rgba(217, 195, 201, 0)");
    rimGrad.addColorStop(0.65, "rgba(232, 213, 213, 0.45)");
    rimGrad.addColorStop(1, "rgba(205, 180, 192, 0.72)");
    ctx.fillStyle = rimGrad;
    ctx.fillRect(-R * 1.3, R * 0.55, R * 2.6, R * 0.55);
    ctx.fillStyle = BUMBLE_PALETTE.spotTaupe;
    const spotShift = -s.yaw * R * 0.42;
    const spots = [
      // Upper-left crown/forehead primary oval & tiny companion dot
      { x: -R * 0.54 + spotShift, y: -R * 0.54, rx: R * 0.16, ry: R * 0.1, rot: -0.52 },
      { x: -R * 0.3 + spotShift, y: -R * 0.68, rx: R * 0.065, ry: R * 0.042, rot: -0.32 },
      // Upper-left outer back temple spot
      { x: -R * 0.78 + spotShift, y: -R * 0.24, rx: R * 0.14, ry: R * 0.19, rot: -0.2 },
      // Upper-right / back flank primary oval & companion dot
      { x: R * 0.68 + spotShift, y: -R * 0.34, rx: R * 0.13, ry: R * 0.085, rot: 0.48 },
      { x: R * 0.8 + spotShift, y: -R * 0.16, rx: R * 0.06, ry: R * 0.045, rot: 0.28 }
    ];
    for (const sp of spots) {
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.rx, sp.ry, sp.rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  function drawCurledTuft(ctx, R, s) {
    var _a;
    ctx.save();
    ctx.translate(s.yaw * 5, -R * 0.88);
    const tuftRot = ((_a = s.tuftAngle) != null ? _a : 0) + (s.crestOffset ? s.crestOffset * 0.018 : 0) + s.rotation * 0.22;
    ctx.rotate(tuftRot);
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const tuftGrad = ctx.createLinearGradient(0, -28, 0, 5);
    tuftGrad.addColorStop(0, BUMBLE_PALETTE.creamTop);
    tuftGrad.addColorStop(0.55, BUMBLE_PALETTE.peachMid);
    tuftGrad.addColorStop(1, "#FFE0B5");
    ctx.fillStyle = tuftGrad;
    ctx.beginPath();
    ctx.moveTo(-8, 3.5);
    ctx.bezierCurveTo(-11, -10, -5, -24, 6, -26);
    ctx.bezierCurveTo(16, -27, 21, -19, 18, -11);
    ctx.bezierCurveTo(16, -7, 11, -7, 10, -11);
    ctx.bezierCurveTo(8, -15, 2, -13, 1, -5);
    ctx.bezierCurveTo(5, -10, 12, -9, 12, -3);
    ctx.bezierCurveTo(12, 0.5, 9, 2.5, 6.5, 3.5);
    ctx.lineTo(-8, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7.5, 1.2);
    ctx.bezierCurveTo(-11, -10, -5, -24, 6, -26);
    ctx.bezierCurveTo(16, -27, 21, -19, 18, -11);
    ctx.bezierCurveTo(16, -7, 11, -7, 10, -11);
    ctx.bezierCurveTo(8, -15, 2, -13, 1, -5);
    ctx.bezierCurveTo(5, -10, 12, -9, 12, -3);
    ctx.bezierCurveTo(12, 0.2, 9.5, 1.5, 7, 1.8);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.70)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.bezierCurveTo(-6, -14, -1, -22, 6, -23.5);
    ctx.stroke();
    ctx.restore();
  }
  function drawWing(ctx, x, y, dir, flapAngle, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);
    ctx.rotate(flapAngle);
    const grad = ctx.createLinearGradient(0, 0, 32, 0);
    grad.addColorStop(0, "#FFF6EC");
    grad.addColorStop(0.42, BUMBLE_PALETTE.wingPeriwinkleMid);
    grad.addColorStop(1, "#A090EA");
    ctx.fillStyle = grad;
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineWidth = 1.9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.bezierCurveTo(7, -13.5, 21, -14, 30.5, -7.5);
    ctx.quadraticCurveTo(35, -4.5, 31, -1.6);
    ctx.quadraticCurveTo(32.5, 2.6, 27, 3.4);
    ctx.quadraticCurveTo(27.5, 8, 21, 8.2);
    ctx.bezierCurveTo(14, 12.5, 5, 11.5, 0, 6.5);
    ctx.quadraticCurveTo(-3, 0.5, 0, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
    ctx.beginPath();
    ctx.ellipse(6, -1.5, 11, 7.5, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -8.5);
    ctx.bezierCurveTo(10, -12, 19, -12.2, 26, -8.4);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(92, 72, 150, 0.45)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(15, -2.5);
    ctx.quadraticCurveTo(23, -2.6, 30, -1.8);
    ctx.moveTo(13, 2.8);
    ctx.quadraticCurveTo(20, 3.4, 26.5, 3.3);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  function gestureWings(gesture, R, s, time) {
    var _a;
    const wob = Math.sin(time * 3.2) * 0.04;
    const restL = { x: -R * 0.86, y: R * 0.04, dir: -1, angle: 0.5 + wob, scale: 0.9, front: false };
    switch (gesture) {
      case "wave":
        return [restL, { x: R * 0.86, y: -R * 0.06, dir: 1, angle: -1.15 + Math.sin(time * 6) * 0.2, scale: 0.94, front: false }];
      case "point": {
        const down = ((_a = s.pointDir) != null ? _a : 1) >= 0;
        return [restL, { x: R * 0.8, y: R * 0.04, dir: 1, angle: (down ? 0.6 : -0.7) + wob, scale: 0.98, front: true }];
      }
      case "cross":
        return [
          { x: -R * 0.66, y: R * 0.5, dir: 1, angle: 0.06 + wob, scale: 0.84, front: true },
          { x: R * 0.66, y: R * 0.64, dir: -1, angle: 0.02 - wob, scale: 0.84, front: true }
        ];
      case "facepalm":
        return [restL, { x: R * 0.6, y: R * 0.02, dir: -1, angle: -0.5 + wob, scale: 0.95, front: true }];
      case "shrug": {
        const lift = Math.abs(Math.sin(time * 4)) * 0.12;
        return [
          { x: -R * 0.84, y: R * 0.06, dir: -1, angle: -0.72 - lift, scale: 0.92, front: false },
          { x: R * 0.84, y: R * 0.06, dir: 1, angle: -0.72 - lift, scale: 0.92, front: false }
        ];
      }
      case "chin":
        return [restL, { x: R * 0.66, y: R * 0.4, dir: -1, angle: -0.62 + wob, scale: 0.9, front: true }];
      case "clap": {
        const c = Math.max(0, Math.sin(time * 5)) * 0.26;
        return [
          { x: -R * 0.76, y: R * 0.4, dir: 1, angle: -0.3 + c, scale: 0.82, front: true },
          { x: R * 0.76, y: R * 0.4, dir: -1, angle: -0.3 + c, scale: 0.82, front: true }
        ];
      }
      case "hips":
        return [
          { x: -R * 0.96, y: R * 0.06, dir: -1, angle: 1.55 + wob, scale: 0.88, front: false },
          { x: R * 0.96, y: R * 0.06, dir: 1, angle: 1.55 - wob, scale: 0.88, front: false }
        ];
      case "hang": {
        const strain = Math.sin(time * 9) * 0.06;
        return [
          { x: -R * 0.55, y: -R * 0.45, dir: -1, angle: -1.38 + strain, scale: 1, front: false },
          { x: R * 0.55, y: -R * 0.45, dir: 1, angle: -1.38 - strain, scale: 1, front: false }
        ];
      }
      default:
        return [];
    }
  }
  function drawFace(ctx, R, s, expr, effectiveExpression = s.expression) {
    const isPancaked = s.pose === "crash";
    const faceX = s.yaw * R * 0.42;
    const faceY = isPancaked ? R * 0.18 : -R * 0.16;
    const scaleFactor = R / 38;
    const eyeSpacing = 13.5 * scaleFactor;
    const eyeRx = 9.5 * scaleFactor;
    const eyeRy = 10.5 * scaleFactor;
    ctx.save();
    ctx.translate(faceX, faceY);
    const blushAlpha = expr.extraBlush ? "rgba(244, 146, 128, 0.70)" : BUMBLE_PALETTE.blushPink;
    ctx.fillStyle = blushAlpha;
    ctx.beginPath();
    ctx.ellipse(-eyeSpacing - 3.2 * scaleFactor, 8.8 * scaleFactor, 6.8 * scaleFactor, 3.8 * scaleFactor, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeSpacing + 3.2 * scaleFactor, 8.8 * scaleFactor, 6.8 * scaleFactor, 3.8 * scaleFactor, 0, 0, Math.PI * 2);
    ctx.fill();
    [-1, 1].forEach((side) => {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i;
      const ex = side * eyeSpacing;
      const yawScaleX = side * s.yaw > 0 ? 1 - Math.abs(s.yaw) * 0.22 : 1;
      ctx.save();
      ctx.translate(ex, 0);
      ctx.scale(yawScaleX, 1);
      const topLid = side === -1 ? (_a = expr.leftEyelidTop) != null ? _a : expr.eyelidTop : (_b = expr.rightEyelidTop) != null ? _b : expr.eyelidTop;
      const browY = expr.browYOffset + (side === -1 ? (_c = expr.leftBrowYOffset) != null ? _c : 0 : (_d = expr.rightBrowYOffset) != null ? _d : 0);
      const isClosed = s.isBlinking || topLid >= 0.95 || s.pose === "sleep" || effectiveExpression === "happy";
      if (isClosed) {
        ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        if (effectiveExpression === "happy" || effectiveExpression === "excited" || effectiveExpression === "sleepy" || s.pose === "sleep") {
          ctx.arc(0, 2, eyeRx * 0.82, Math.PI * 1.15, Math.PI * 1.85);
        } else {
          ctx.moveTo(-eyeRx * 0.82, 0);
          ctx.lineTo(eyeRx * 0.82, 0);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeRx, eyeRy, 0, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.white;
        ctx.fill();
        ctx.save();
        ctx.clip();
        const sideBiasPx = ((_e = expr.sideEyeBias) != null ? _e : 0) * 3;
        const px = Math.max(-3.6, Math.min(3.6, ((_f = s.pupilX) != null ? _f : 0) * 0.68 + sideBiasPx));
        const py = Math.max(-2.2, Math.min(2.8, ((_g = s.pupilY) != null ? _g : 0) * 0.58 + 0.4));
        const pRad = 6.8 * scaleFactor * expr.pupilScale;
        ctx.beginPath();
        ctx.arc(px, py, pRad, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.irisEspresso;
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pRad * 0.9, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = BUMBLE_PALETTE.irisAmber;
        ctx.lineWidth = pRad * 0.42;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(px, py + pRad * 0.08, pRad * 0.68, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(px - pRad * 0.34, py - pRad * 0.34, pRad * 0.31, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.white;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + pRad * 0.28, py + pRad * 0.26, pRad * 0.11, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.white;
        ctx.fill();
        if (expr.sparkleEyes) {
          ctx.beginPath();
          ctx.ellipse(px - pRad * 0.3, py - pRad * 0.36, pRad * 0.42, pRad * 0.36, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px + pRad * 0.38, py + pRad * 0.3, pRad * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        const effectiveTopLid = Math.max(topLid, 0.08);
        const lidY = -eyeRy + effectiveTopLid * (eyeRy * 2);
        const slant = ((_h = expr.eyelidSlant) != null ? _h : 0.8) * (side === 1 ? -1 : 1);
        ctx.save();
        const lidGrad = ctx.createLinearGradient(0, -eyeRy - 2, 0, lidY + 2);
        lidGrad.addColorStop(0, BUMBLE_PALETTE.eyelidApricotLight);
        lidGrad.addColorStop(1, BUMBLE_PALETTE.eyelidApricot);
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        ctx.moveTo(-eyeRx - 3, -eyeRy - 3);
        ctx.lineTo(eyeRx + 3, -eyeRy - 3);
        const arch = (_i = expr.lidArch) != null ? _i : 0.9;
        ctx.lineTo(eyeRx + 3, lidY - slant * 0.5);
        ctx.quadraticCurveTo(0, lidY + arch, -eyeRx - 3, lidY + slant * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-eyeRx - 1.5, lidY + slant * 0.5);
        ctx.quadraticCurveTo(0, lidY + arch, eyeRx + 1.5, lidY - slant * 0.5);
        ctx.stroke();
        ctx.restore();
        if (expr.eyelidBottom > 0.02) {
          const botY = eyeRy - expr.eyelidBottom * (eyeRy * 2);
          ctx.save();
          ctx.fillStyle = BUMBLE_PALETTE.cream;
          ctx.beginPath();
          ctx.moveTo(-eyeRx - 3, eyeRy + 3);
          ctx.lineTo(eyeRx + 3, eyeRy + 3);
          ctx.lineTo(eyeRx + 3, botY);
          ctx.quadraticCurveTo(0, botY - 1, -eyeRx - 3, botY);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
        ctx.beginPath();
        ctx.ellipse(0, 0, eyeRx, eyeRy, 0, 0, Math.PI * 2);
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
        ctx.stroke();
      }
      const browAngle = (side === -1 ? expr.leftBrowAngle : expr.rightBrowAngle) * Math.PI / 180;
      ctx.save();
      ctx.translate(0, -eyeRy - 4.2 * scaleFactor + browY);
      ctx.rotate(browAngle);
      ctx.fillStyle = BUMBLE_PALETTE.outlineUmber;
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(6.8 * scaleFactor, 0.2);
        ctx.bezierCurveTo(6.2 * scaleFactor, -3.6 * scaleFactor, 0.5 * scaleFactor, -4.2 * scaleFactor, -5.8 * scaleFactor, -2.5 * scaleFactor);
        ctx.quadraticCurveTo(-8.8 * scaleFactor, -1.5 * scaleFactor, -9 * scaleFactor, 0.8 * scaleFactor);
        ctx.quadraticCurveTo(-6.8 * scaleFactor, 2.5 * scaleFactor, -1.5 * scaleFactor, 2.4 * scaleFactor);
        ctx.bezierCurveTo(3.2 * scaleFactor, 2.4 * scaleFactor, 7 * scaleFactor, 2.2 * scaleFactor, 6.8 * scaleFactor, 0.2);
      } else {
        ctx.moveTo(-6.8 * scaleFactor, 0.2);
        ctx.bezierCurveTo(-6.2 * scaleFactor, -3.6 * scaleFactor, -0.5 * scaleFactor, -4.2 * scaleFactor, 5.8 * scaleFactor, -2.5 * scaleFactor);
        ctx.quadraticCurveTo(8.8 * scaleFactor, -1.5 * scaleFactor, 9 * scaleFactor, 0.8 * scaleFactor);
        ctx.quadraticCurveTo(6.8 * scaleFactor, 2.5 * scaleFactor, 1.5 * scaleFactor, 2.4 * scaleFactor);
        ctx.bezierCurveTo(-3.2 * scaleFactor, 2.4 * scaleFactor, -7 * scaleFactor, 2.2 * scaleFactor, -6.8 * scaleFactor, 0.2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
    });
    if (effectiveExpression === "angry") {
      ctx.save();
      ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-2.2, -eyeRy - 1.5);
      ctx.lineTo(-1.6, -eyeRy + 2.2);
      ctx.moveTo(2.2, -eyeRy - 1.5);
      ctx.lineTo(1.6, -eyeRy + 2.2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(0, 4.2 * scaleFactor);
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.fillStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    switch (expr.mouth) {
      case "happy_beak": {
        ctx.beginPath();
        ctx.moveTo(-3.6, -0.6);
        ctx.quadraticCurveTo(0, -0.2, 3.6, -0.6);
        ctx.bezierCurveTo(3.8, 3.8, 1.8, 5.4, 0, 5.4);
        ctx.bezierCurveTo(-1.8, 5.4, -3.8, 3.8, -3.6, -0.6);
        ctx.closePath();
        ctx.fillStyle = BUMBLE_PALETTE.outlineUmber;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.beginPath();
        ctx.ellipse(0, 4.2, 2.8, 2.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.mouthTongue;
        ctx.fill();
        ctx.restore();
        ctx.stroke();
        break;
      }
      case "smirk": {
        ctx.fillStyle = BUMBLE_PALETTE.mouthLipTint;
        ctx.beginPath();
        ctx.ellipse(0.2, 1.1, 1.9, 1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-2.5, 0.9);
        ctx.quadraticCurveTo(-0.3, -0.8, 2.8, -0.3);
        ctx.stroke();
        break;
      }
      case "shocked_o": {
        ctx.beginPath();
        ctx.ellipse(0, 1.6, 3.2, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.outlineUmber;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.beginPath();
        ctx.ellipse(0, 4.2, 2.5, 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = BUMBLE_PALETTE.mouthTongue;
        ctx.fill();
        ctx.restore();
        ctx.stroke();
        break;
      }
      case "wavy_doubt": {
        ctx.beginPath();
        ctx.moveTo(-2.8, 0.6);
        ctx.bezierCurveTo(-1, -0.6, 1, 1.4, 2.8, 0.1);
        ctx.stroke();
        break;
      }
      case "disappointed_frown": {
        ctx.fillStyle = BUMBLE_PALETTE.mouthLipTint;
        ctx.beginPath();
        ctx.ellipse(0, 1.1, 1.8, 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-2.7, 1.2);
        ctx.quadraticCurveTo(0, -0.9, 2.7, 1.2);
        ctx.stroke();
        break;
      }
      case "cute_arch": {
        ctx.beginPath();
        ctx.moveTo(-2.8, 0.2);
        ctx.quadraticCurveTo(0, 2.4, 2.8, 0.2);
        ctx.stroke();
        break;
      }
      case "smirk_u": {
        ctx.beginPath();
        ctx.moveTo(-2.7, 0.3);
        ctx.quadraticCurveTo(0, 2.3, 3, -1);
        ctx.stroke();
        break;
      }
      case "smirk_dimple": {
        ctx.beginPath();
        ctx.moveTo(-2.7, 0.3);
        ctx.quadraticCurveTo(0, 2.3, 3, -1);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(3.2, -1.9);
        ctx.quadraticCurveTo(3.9, -1, 3.5, -0.1);
        ctx.stroke();
        break;
      }
      case "soft_smile": {
        ctx.beginPath();
        ctx.moveTo(-2.9, 0.2);
        ctx.quadraticCurveTo(0, 2, 2.9, 0.2);
        ctx.stroke();
        break;
      }
      case "tiny_smirk": {
        ctx.beginPath();
        ctx.moveTo(-1.6, 0.6);
        ctx.quadraticCurveTo(0.4, 1.7, 2.2, -0.3);
        ctx.stroke();
        break;
      }
      case "cute_w": {
        ctx.beginPath();
        ctx.moveTo(-3.2, 0.1);
        ctx.quadraticCurveTo(-1.6, 2.2, 0, 0.5);
        ctx.quadraticCurveTo(1.6, 2.2, 3.2, 0.1);
        ctx.stroke();
        break;
      }
      case "flat_pout":
      default: {
        ctx.fillStyle = BUMBLE_PALETTE.mouthLipTint;
        ctx.beginPath();
        ctx.ellipse(0, 1.1, 1.9, 1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        if (effectiveExpression === "angry") {
          ctx.moveTo(-2.7, 1.2);
          ctx.quadraticCurveTo(0, -1, 2.7, 1.2);
        } else {
          ctx.moveTo(-2.5, 0.9);
          ctx.quadraticCurveTo(0, -0.8, 2.5, 0.9);
        }
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
    ctx.restore();
  }
  function drawFeet(ctx, R, s, time) {
    if (s.pose === "sleep") return;
    ctx.save();
    ctx.fillStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const isSitting = s.pose === "sitting" || s.pose === "anticipation";
    const footY = isSitting ? R * 0.88 : R * 0.94;
    const swing = s.pose === "dragged" || s.pose === "struggling_fly" || s.pose === "flying" || s.pose === "waddling" ? Math.sin(time * 30) * 4.5 : isSitting ? 0 : Math.sin(s.wingPhase * 0.25) * 2.8;
    [-R * 0.34, R * 0.34].forEach((fx, i) => {
      ctx.save();
      ctx.translate(fx + s.yaw * 4, footY + (i === 0 ? swing : -swing));
      const rot = isSitting ? i === 0 ? 0.16 : -0.16 : i === 0 ? -0.14 : 0.14;
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-4.6, -2);
      ctx.lineTo(-5.2, 3.6);
      ctx.bezierCurveTo(-7.2, 4.8, -7, 9.2, -4.2, 9.2);
      ctx.quadraticCurveTo(-2.4, 9, -1.9, 5.2);
      ctx.quadraticCurveTo(-1.6, 8.8, 0, 11.2);
      ctx.quadraticCurveTo(1.6, 8.8, 1.9, 5.2);
      ctx.quadraticCurveTo(2.4, 9, 4.2, 9.2);
      ctx.bezierCurveTo(7, 9.2, 7.2, 4.8, 5.2, 3.6);
      ctx.lineTo(4.6, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
  function drawCrashPose(ctx, R, s) {
    const flatY = R * 0.45;
    drawWing(ctx, -R * 1.3, flatY - 4, -1, 0.45, 0.9);
    drawWing(ctx, R * 1.3, flatY - 4, 1, 0.45, 0.9);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -R * 0.35);
    ctx.bezierCurveTo(R * 0.85, -R * 0.35, R * 1.45, -R * 0.05, R * 1.45, flatY - 5);
    ctx.lineTo(R * 1.4, flatY);
    ctx.quadraticCurveTo(0, flatY + 4, -R * 1.4, flatY);
    ctx.lineTo(-R * 1.45, flatY - 5);
    ctx.bezierCurveTo(-R * 1.45, -R * 0.05, -R * 0.85, -R * 0.35, 0, -R * 0.35);
    ctx.closePath();
    const bodyGrad = ctx.createRadialGradient(0, 0, R * 0.1, 0, R * 0.2, R * 1.4);
    bodyGrad.addColorStop(0, BUMBLE_PALETTE.creamTop);
    bodyGrad.addColorStop(0.45, BUMBLE_PALETTE.cream);
    bodyGrad.addColorStop(0.85, BUMBLE_PALETTE.peachMid);
    bodyGrad.addColorStop(1, BUMBLE_PALETTE.bellyShadowDeep);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(s.yaw * 6, flatY - 14);
    [-R * 0.35, R * 0.35].forEach((ex) => {
      ctx.save();
      ctx.translate(ex, 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = BUMBLE_PALETTE.white;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = BUMBLE_PALETTE.irisEspresso;
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
      ctx.stroke();
      ctx.restore();
    });
    ctx.strokeStyle = BUMBLE_PALETTE.outlineUmber;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, 5);
    ctx.quadraticCurveTo(0, 3.5, 2.5, 5);
    ctx.stroke();
    ctx.restore();
    drawCurledTuft(ctx, R * 0.5, s);
  }
  function drawOverlays(ctx, R, s, expr, time) {
    var _a, _b, _c;
    const showSweat = s.pose === "panic" || s.pose === "struggling_fly" && ((_a = s.flightFrame12) != null ? _a : 1) >= 5 && ((_b = s.flightFrame12) != null ? _b : 1) <= 9;
    if (showSweat) {
      ctx.save();
      ctx.fillStyle = BUMBLE_PALETTE.sweatBlue;
      ctx.strokeStyle = BUMBLE_PALETTE.plum;
      ctx.lineWidth = 1.4;
      const dropOffset = time * 16 % 10;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.ellipse(
          dir * (R + 10 + dropOffset),
          -R * 0.45 + dropOffset,
          3,
          5.5,
          dir * 0.45,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }
    if (s.pose === "smug" || s.expression === "smug" || ((_c = s.celebrationSparkles) != null ? _c : 0) > 0) {
      ctx.save();
      ctx.fillStyle = BUMBLE_PALETTE.sparkleGold;
      ctx.strokeStyle = BUMBLE_PALETTE.plum;
      ctx.lineWidth = 1.3;
      const pulse = 0.75 + Math.sin(time * 6) * 0.25;
      drawFourPointStar(ctx, R * 1.05, -R * 0.55, 8.5 * pulse);
      drawFourPointStar(ctx, R * 1.25, -R * 0.22, 5.5 * pulse);
      ctx.restore();
    }
    if (expr.showQuestionMark) {
      ctx.save();
      ctx.translate(R * 0.62, -R * 0.92 + Math.sin(time * 5) * 2.5);
      ctx.fillStyle = BUMBLE_PALETTE.purple;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("?", 0, 0);
      ctx.restore();
    }
    if (s.pose === "sleep") {
      ctx.save();
      ctx.fillStyle = BUMBLE_PALETTE.purple;
      ctx.font = "bold 14px sans-serif";
      for (let i = 0; i < 3; i++) {
        const zProgress = (time * 0.7 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - zProgress;
        ctx.fillText("Z", R * 0.45 + i * 9, -R * 0.55 - zProgress * 30);
      }
      ctx.restore();
    }
  }
  function drawFourPointStar(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(Math.cos(i * Math.PI / 2) * r, Math.sin(i * Math.PI / 2) * r);
      ctx.lineTo(
        Math.cos((i + 0.5) * Math.PI / 2) * (r * 0.32),
        Math.sin((i + 0.5) * Math.PI / 2) * (r * 0.32)
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function drawFallLines(ctx, R, time) {
    ctx.save();
    ctx.strokeStyle = "rgba(142, 130, 184, 0.45)";
    ctx.lineWidth = 2;
    const shift = time * 110 % 22;
    [-R * 0.85, -R * 0.35, R * 0.35, R * 0.85].forEach((lx, idx) => {
      ctx.beginPath();
      ctx.moveTo(lx, -R * 1.1 - shift + idx * 4);
      ctx.lineTo(lx, -R * 1.75 - shift + idx * 4);
      ctx.stroke();
    });
    ctx.restore();
  }
  function drawVentWindupAura(ctx, R, time) {
    ctx.save();
    const spin = time * 14;
    const pulse = 1 + Math.sin(time * 24) * 0.08;
    const auraGrad = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.95 * pulse);
    auraGrad.addColorStop(0, "rgba(255, 216, 107, 0.42)");
    auraGrad.addColorStop(0.55, "rgba(255, 138, 117, 0.25)");
    auraGrad.addColorStop(1, "rgba(255, 138, 117, 0)");
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.95 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const startAngle = spin + i * Math.PI / 2;
      const arcRadius = R * (1.42 + i % 2 * 0.22) * pulse;
      ctx.strokeStyle = i % 2 === 0 ? "#FF8A75" : "#543844";
      ctx.lineWidth = i % 2 === 0 ? 3 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, arcRadius, startAngle, startAngle + 0.85);
      ctx.stroke();
    }
    ctx.strokeStyle = "#FFD86B";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const angle = -spin * 0.6 + i * Math.PI / 4;
      const rInner = R * 1.35;
      const rOuter = R * 1.78;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * rInner, Math.sin(angle) * rInner);
      ctx.lineTo(Math.cos(angle) * rOuter, Math.sin(angle) * rOuter);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawVentSlamLines(ctx, R, time) {
    ctx.save();
    ctx.lineCap = "round";
    const shift = time * 260 % 28;
    const xPositions = [-R * 1.15, -R * 0.72, -R * 0.28, R * 0.28, R * 0.72, R * 1.15];
    xPositions.forEach((lx, idx) => {
      const topY = -R * 1.15 - shift - idx % 3 * 14;
      const tailLen = R * (1.25 + idx % 2 * 0.55);
      ctx.strokeStyle = idx % 2 === 0 ? "#543844" : "#FF8A75";
      ctx.lineWidth = idx % 2 === 0 ? 3 : 2.4;
      ctx.beginPath();
      ctx.moveTo(lx, topY);
      ctx.lineTo(lx, topY - tailLen);
      ctx.stroke();
    });
    ctx.strokeStyle = "#FF8A75";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, R * 0.55, R * 0.95, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  function drawVentSmashShockwave(ctx, s, R) {
    var _a, _b, _c;
    const prog = ((_a = s.shockwaveProgress) != null ? _a : 0) > 0 ? s.shockwaveProgress : 0.45;
    const cx = (_b = s.shockwaveX) != null ? _b : s.x;
    const cy = (_c = s.shockwaveY) != null ? _c : s.y;
    const alpha = Math.max(0.08, 1 - prog * 0.88);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const outerRx = R * (1.05 + prog * 2.85);
    const outerRy = R * (0.42 + prog * 1.15);
    ctx.strokeStyle = "#543844";
    ctx.lineWidth = Math.max(1.5, 3.6 * (1 - prog * 0.5));
    ctx.beginPath();
    ctx.ellipse(cx, cy, outerRx, outerRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    const innerRx = R * (0.68 + prog * 2.15);
    const innerRy = R * (0.28 + prog * 0.86);
    ctx.strokeStyle = "#FF8A75";
    ctx.lineWidth = Math.max(1.2, 3 * (1 - prog * 0.5));
    ctx.beginPath();
    ctx.ellipse(cx, cy, innerRx, innerRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    const puffCount = 8;
    for (let i = 0; i < puffCount; i++) {
      const angle = i / puffCount * Math.PI * 2 + 0.18;
      const distRx = R * (0.92 + prog * 2.55);
      const distRy = R * (0.4 + prog * 1.05);
      const px = cx + Math.cos(angle) * distRx;
      const py = cy + Math.sin(angle) * distRy;
      const puffR = Math.max(3.5, (11.5 - i % 2 * 2.5) * (1 - prog * 0.55));
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = "#FFF2D6";
      ctx.strokeStyle = "#543844";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, puffR, 0, Math.PI * 2);
      ctx.arc(-puffR * 0.58, puffR * 0.18, puffR * 0.68, 0, Math.PI * 2);
      ctx.arc(puffR * 0.58, puffR * 0.18, puffR * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, puffR, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // bumble-entry.ts
  globalThis.BumbleKit = { renderBumbleWorld, EXPRESSION_MAP, BUMBLE_PALETTE };
})();
