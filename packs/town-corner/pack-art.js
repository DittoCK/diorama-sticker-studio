(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});
  var INK = '#3a2822';

  // --- Shared hand-drawn isometric vector primitives ---
  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke !== false) {
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw || 2.1;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // Draw a 2:1 isometric prism anchored at bottom-front corner (cx, cy)
  // lx = left-wing extent (goes up-left: -lx, -lx*0.5)
  // rx = right-wing extent (goes up-right: +rx, -rx*0.5)
  // h = vertical height upward
  function isoBox(ctx, cx, cy, lx, rx, h, topCol, leftCol, rightCol, lw) {
    var ldx = -lx, ldy = -lx * 0.48;
    var rdx = rx, rdy = -rx * 0.48;
    var p0 = [cx, cy];
    var pL = [cx + ldx, cy + ldy];
    var pR = [cx + rdx, cy + rdy];
    var pB = [cx + ldx + rdx, cy + ldy + rdy];

    var t0 = [p0[0], p0[1] - h];
    var tL = [pL[0], pL[1] - h];
    var tR = [pR[0], pR[1] - h];
    var tB = [pB[0], pB[1] - h];

    // Left wall
    poly(ctx, [pL, p0, t0, tL], leftCol, INK, lw || 2.1);
    // Right wall
    poly(ctx, [p0, pR, tR, t0], rightCol, INK, lw || 2.1);
    // Top face
    poly(ctx, [tL, t0, tR, tB], topCol, INK, lw || 2.1);

    return { p0: p0, pL: pL, pR: pR, pB: pB, t0: t0, tL: tL, tR: tR, tB: tB };
  }

  // Draw skewed window on left or right isometric wall
  function isoWindow(ctx, x, y, w, h, side, paneCol, frameCol) {
    var sy = side === 'left' ? 0.48 : -0.48;
    var dx = side === 'left' ? w : w;
    var pts = [
      [x, y],
      [x + dx, y + dx * sy],
      [x + dx, y + dx * sy + h],
      [x, y + h]
    ];
    poly(ctx, pts, paneCol || '#fff0b8', frameCol || INK, 1.7);
    // Cross muntin
    ctx.strokeStyle = frameCol || INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.5, y + dx * sy * 0.5);
    ctx.lineTo(x + dx * 0.5, y + dx * sy * 0.5 + h);
    ctx.moveTo(x, y + h * 0.52);
    ctx.lineTo(x + dx, y + dx * sy + h * 0.52);
    ctx.stroke();
    // Cute shine slash
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.18, y + h * 0.34);
    ctx.lineTo(x + dx * 0.42, y + h * 0.14);
    ctx.stroke();
  }

  // Striped isometric shop awning
  function isoAwning(ctx, x1, y1, x2, y2, depth, drop, colA, colB, stripes) {
    var n = stripes || 6;
    var dx = (x2 - x1) / n;
    var dy = (y2 - y1) / n;
    var outX = (y2 > y1) ? -depth : depth;
    var outY = depth * 0.52;
    for (var i = 0; i < n; i++) {
      var ax = x1 + dx * i;
      var ay = y1 + dy * i;
      var bx = ax + dx;
      var by = ay + dy;
      var col = i % 2 === 0 ? colA : colB;
      poly(ctx, [
        [ax, ay],
        [bx, by],
        [bx + outX, by + outY + drop],
        [ax + outX, ay + outY + drop]
      ], col, INK, 1.5);
      // Scallop flap
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc((ax + bx) * 0.5 + outX, (ay + by) * 0.5 + outY + drop, Math.hypot(dx, dy) * 0.46, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Skewed isometric sign plaque with crisp Chinese text
  function isoSignText(ctx, cx, cy, w, h, skewY, bg, borderCol, text, textCol, fontSize) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, skewY || 0, 0, 1, 0, 0);
    rr(ctx, -w * 0.5, -h * 0.5, w, h, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = borderCol || INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    // Inner trim
    rr(ctx, -w * 0.5 + 3, -h * 0.5 + 3, w - 6, h - 6, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (text) {
      ctx.fillStyle = textCol || '#fffdf5';
      ctx.font = '800 ' + (fontSize || 13) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 1);
    }
    ctx.restore();
  }

  function drawPottedPlant(ctx, x, y, scale, flowerCol) {
    var s = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Terracotta pot
    poly(ctx, [[-8, 0], [8, 0], [6, 11], [-6, 11]], '#cf6f4a', INK, 1.6);
    poly(ctx, [[-9, -3], [9, -3], [8.5, 1], [-8.5, 1]], '#e28862', INK, 1.5);
    // Leaves
    var leafCols = ['#5ca058', '#78ba68', '#98cf75'];
    var offs = [[-6, -7, 6], [6, -7, 6], [0, -11, 7], [-3, -15, 5], [4, -14, 5]];
    for (var i = 0; i < offs.length; i++) {
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(offs[i][0], offs[i][1], offs[i][2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (flowerCol) {
      ctx.fillStyle = flowerCol;
      ctx.beginPath();
      ctx.arc(-4, -13, 2.5, 0, Math.PI * 2);
      ctx.arc(4, -10, 2.3, 0, Math.PI * 2);
      ctx.arc(0, -16, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFoliageCluster(ctx, cx, cy, r, pal) {
    var cols = pal || ['#4b8f4e', '#6ab05a', '#8dcb69', '#b2df7d'];
    var puffs = [
      [-r * 0.55, r * 0.15, r * 0.55, cols[0]],
      [r * 0.55, r * 0.18, r * 0.52, cols[0]],
      [0, r * 0.25, r * 0.58, cols[1]],
      [-r * 0.42, -r * 0.28, r * 0.52, cols[1]],
      [r * 0.42, -r * 0.24, r * 0.50, cols[1]],
      [0, -r * 0.42, r * 0.55, cols[2]],
      [-r * 0.18, -r * 0.12, r * 0.45, cols[2]],
      [r * 0.2, -r * 0.35, r * 0.35, cols[3]]
    ];
    for (var i = 0; i < puffs.length; i++) {
      ctx.fillStyle = puffs[i][3];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(cx + puffs[i][0], cy + puffs[i][1], puffs[i][2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Crisp leaf highlight dots
    ctx.fillStyle = 'rgba(255, 255, 220, 0.45)';
    for (var d = 0; d < 6; d++) {
      var ang = d * 1.08 + 0.4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r * 0.45, cy - r * 0.22 + Math.sin(ang) * r * 0.26, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCutePerson(ctx, cx, cy, opts) {
    opts = opts || {};
    var sc = opts.scale || 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // Shadow
    ctx.fillStyle = 'rgba(58, 40, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-5, 16);
    ctx.moveTo(4, 6);
    ctx.lineTo(6, 16);
    ctx.stroke();
    ctx.strokeStyle = opts.pants || '#4b5d7a';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Torso / dress
    ctx.fillStyle = opts.shirt || '#f28b66';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    if (opts.dress) {
      poly(ctx, [[-8, -9], [8, -9], [11, 10], [-11, 10]], opts.shirt || '#f48fa8', INK, 2);
    } else {
      rr(ctx, -9, -10, 18, 18, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Arms
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(opts.leftArmX != null ? opts.leftArmX : -13, opts.leftArmY != null ? opts.leftArmY : 3);
    ctx.moveTo(9, -6);
    ctx.lineTo(opts.rightArmX != null ? opts.rightArmX : 13, opts.rightArmY != null ? opts.rightArmY : 3);
    ctx.stroke();
    ctx.strokeStyle = opts.shirt || '#f28b66';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffe2c8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -19, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair or hat
    ctx.fillStyle = opts.hair || '#4a352d';
    ctx.beginPath();
    ctx.arc(0, -21, 10.8, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (opts.bun) {
      ctx.beginPath();
      ctx.arc(0, -32, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (opts.helmet) {
      ctx.fillStyle = '#ffd146';
      ctx.beginPath();
      ctx.arc(0, -22, 11.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      rr(ctx, -13, -24, 26, 4, 2);
      ctx.fill();
      ctx.stroke();
    }
    if (opts.cap) {
      ctx.fillStyle = opts.cap;
      ctx.beginPath();
      ctx.arc(0, -22, 11, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      rr(ctx, -4, -24, 16, 4, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Face
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-3.5, -18, 1.4, 0, Math.PI * 2);
    ctx.arc(3.5, -18, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242, 125, 115, 0.55)';
    ctx.beginPath();
    ctx.arc(-6, -15.5, 2.1, 0, Math.PI * 2);
    ctx.arc(6, -15.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -15.5, 2.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Optional held item
    if (opts.bag) {
      poly(ctx, [[10, 0], [21, 0], [22, 13], [9, 13]], opts.bag, INK, 1.6);
      ctx.beginPath();
      ctx.arc(15.5, 0, 3.5, Math.PI, 0);
      ctx.stroke();
    }
    if (opts.drink) {
      poly(ctx, [[11, -10], [18, -10], [17, 1], [12, 1]], '#f6d298', INK, 1.5);
      ctx.strokeStyle = '#d95448';
      ctx.beginPath();
      ctx.moveTo(14.5, -10);
      ctx.lineTo(15.5, -15);
      ctx.stroke();
    }
    if (opts.fan) {
      ctx.fillStyle = '#f3d492';
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(16, -6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (opts.balloon) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(13, 1);
      ctx.quadraticCurveTo(16, -14, 15, -27);
      ctx.stroke();
      ctx.fillStyle = opts.balloon;
      ctx.beginPath();
      ctx.ellipse(15, -35, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(12, -39, 2.5, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawCuteCat(ctx, cx, cy, bodyCol, stripeCol, pose, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale || 1, scale || 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    if (pose === 'sprawl') {
      // Big lazy rooftop sprawled tabby!
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 14, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stripes
      ctx.strokeStyle = stripeCol || '#c96d29';
      ctx.lineWidth = 3;
      for (var s = -10; s <= 10; s += 7) {
        ctx.beginPath();
        ctx.moveTo(s, -7);
        ctx.quadraticCurveTo(s + 2, 0, s - 1, 8);
        ctx.stroke();
      }
      // Paws hanging off roof edge
      ctx.fillStyle = '#fff5e4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-18, 13, 6, 4.5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-7, 16, 6, 4.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.quadraticCurveTo(32, -8, 28, -20);
      ctx.stroke();
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 4;
      ctx.stroke();
      // Head
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-18, -3, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ears
      poly(ctx, [[-28, -11], [-25, -22], [-18, -14]], bodyCol, INK, 1.8);
      poly(ctx, [[-17, -14], [-11, -22], [-8, -11]], bodyCol, INK, 1.8);
      // Happy squinted eyes & cute muzzle
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-22, -4, 2.5, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-14, -4, 2.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#ff98a8';
      ctx.beginPath();
      ctx.arc(-18, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,140,140,0.45)';
      ctx.beginPath();
      ctx.arc(-25, 0, 2.8, 0, Math.PI * 2);
      ctx.arc(-11, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'curl') {
      // Curled sleeping kitty
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 3, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-8, -1, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      poly(ctx, [[-15, -7], [-13, -15], [-8, -9]], bodyCol, INK, 1.6);
      poly(ctx, [[-7, -9], [-2, -15], [-1, -7]], bodyCol, INK, 1.6);
      ctx.beginPath();
      ctx.arc(-11, -1, 2, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -1, 2, 0, Math.PI);
      ctx.stroke();
    } else {
      // Sitting cute cat
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 8, 10, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (stripeCol) {
        ctx.fillStyle = stripeCol;
        ctx.beginPath();
        ctx.ellipse(5, 7, 5, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.quadraticCurveTo(18, 8, 15, -3);
      ctx.stroke();
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Head
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(0, -6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      poly(ctx, [[-9, -12], [-7, -20], [-2, -14]], bodyCol, INK, 1.7);
      poly(ctx, [[2, -14], [7, -20], [9, -12]], bodyCol, INK, 1.7);
      ctx.fillStyle = bodyCol === '#2f2930' ? '#ffe066' : INK;
      ctx.beginPath();
      ctx.arc(-3.5, -6, 1.6, 0, Math.PI * 2);
      ctx.arc(3.5, -6, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9aa8';
      ctx.beginPath();
      ctx.arc(0, -3.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- Base Scene Card Renderer (Matte Paper vs Fine Shimmer) ---
  var shimmerStars = null;
  function getShimmerStars(W, H) {
    if (shimmerStars) return shimmerStars;
    shimmerStars = [];
    // Deterministic pseudo-random sparkles
    var seed = 4219;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    var cols = ['#fff6d1', '#ffd6e8', '#ccf6ff', '#e4d6ff', '#ffffff'];
    for (var i = 0; i < 240; i++) {
      shimmerStars.push({
        x: 36 + rand() * (W - 72),
        y: 36 + rand() * (H - 72),
        r: 1.1 + rand() * 2.4,
        phase: rand() * Math.PI * 2,
        speed: 1.2 + rand() * 2.5,
        col: cols[i % cols.length]
      });
    }
    return shimmerStars;
  }

  function drawBaseScene(ctx, W, H, surfaceType, timeMode, t, tiltX, tiltY, weather) {
    ctx.save();
    var isStarry = surfaceType === 'starry';
    var isGrid = surfaceType === 'grid';
    var isShimmer = surfaceType === 'shimmer';
    var isRain = weather === 'rain';
    var isNight = timeMode === 'night';
    var isDusk = timeMode === 'dusk';

    // Card exterior board (supports all 4 physical card surfaces!)
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isStarry) {
      bgGrad.addColorStop(0, '#191d3b');
      bgGrad.addColorStop(0.5, '#222146');
      bgGrad.addColorStop(1, '#181e38');
    } else if (isGrid) {
      bgGrad.addColorStop(0, '#f7f1e3');
      bgGrad.addColorStop(0.5, '#f2e8d4');
      bgGrad.addColorStop(1, '#ebe0c9');
    } else if (isShimmer) {
      bgGrad.addColorStop(0, '#fcf4ea');
      bgGrad.addColorStop(0.5, '#f6ebe0');
      bgGrad.addColorStop(1, '#f3e5ea');
    } else {
      bgGrad.addColorStop(0, '#f7ecda');
      bgGrad.addColorStop(0.5, '#f0e1c8');
      bgGrad.addColorStop(1, '#e8d5b8');
    }
    rr(ctx, 0, 0, W, H, 18);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Inner printed diorama frame
    var pad = 26;
    ctx.save();
    rr(ctx, pad, pad, W - pad * 2, H - pad * 2 - 22, 10);
    ctx.clip();

    // Base sidewalk fill
    ctx.fillStyle = isStarry ? '#282d52' : (isGrid ? '#f5eedf' : '#efe2cd');
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    // Bullet-journal dot/grid paper backdrop when surfaceType === 'grid'
    if (isGrid) {
      ctx.strokeStyle = 'rgba(136, 124, 102, 0.14)';
      ctx.lineWidth = 1;
      for (var vx = pad; vx < W - pad; vx += 24) {
        ctx.beginPath();
        ctx.moveTo(vx, pad);
        ctx.lineTo(vx, H - pad - 22);
        ctx.stroke();
      }
      for (var hy = pad; hy < H - pad - 22; hy += 24) {
        ctx.beginPath();
        ctx.moveTo(pad, hy);
        ctx.lineTo(W - pad, hy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(122, 106, 86, 0.28)';
      for (var dx = pad + 12; dx < W - pad; dx += 48) {
        for (var dy = pad + 12; dy < H - pad - 22; dy += 48) {
          ctx.fillRect(dx - 1, dy - 1, 2, 2);
        }
      }
    }

    // Subtle isometric sidewalk brick/tile joint grid
    ctx.strokeStyle = isStarry ? 'rgba(225, 200, 140, 0.11)' : 'rgba(138, 110, 86, 0.13)';
    ctx.lineWidth = 1;
    for (var gx = -H; gx < W + H; gx += 46) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + H * 2, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, H);
      ctx.lineTo(gx + H * 2, 0);
      ctx.stroke();
    }

    // Soft neighborhood block paving zones (ambient color zones, NO spoiler outlines)
    var blkStroke = isStarry ? 'rgba(224, 194, 128, 0.24)' : 'rgba(148,118,92,0.22)';
    poly(ctx, [[30, 30], [560, 30], [530, 560], [30, 810]], isStarry ? 'rgba(48, 52, 92, 0.72)' : 'rgba(244, 224, 200, 0.72)', blkStroke, 1.5);
    poly(ctx, [[430, 30], [920, 30], [740, 520], [450, 620]], isStarry ? 'rgba(54, 56, 98, 0.74)' : 'rgba(246, 231, 206, 0.76)', blkStroke, 1.5);
    poly(ctx, [[740, 30], [1174, 30], [1174, 520], [760, 540]], isStarry ? 'rgba(46, 48, 86, 0.72)' : 'rgba(239, 217, 194, 0.72)', blkStroke, 1.5);
    poly(ctx, [[750, 520], [1174, 520], [1174, 1160], [670, 960]], isStarry ? 'rgba(52, 54, 94, 0.74)' : 'rgba(245, 225, 204, 0.75)', blkStroke, 1.5);

    // Subtle sidewalk brick joint accents
    var brickCol = isStarry ? 'rgba(240, 210, 142, 0.10)' : 'rgba(154, 118, 86, 0.14)';
    ctx.fillStyle = brickCol;
    var bricks = [[140, 250], [280, 390], [510, 220], [660, 410], [870, 260], [1010, 420], [850, 740], [980, 890], [220, 690]];
    for (var bi = 0; bi < bricks.length; bi++) {
      var bx = bricks[bi][0], by = bricks[bi][1];
      poly(ctx, [[bx, by], [bx + 20, by - 10], [bx + 32, by - 4], [bx + 12, by + 6]], brickCol, false);
      poly(ctx, [[bx + 26, by + 6], [bx + 46, by - 4], [bx + 58, by + 2], [bx + 38, by + 12]], brickCol, false);
    }

    // Bottom community playground sage lawn & curved plaza
    poly(ctx, [[30, 1080], [560, 950], [1174, 1140], [1174, 1572], [30, 1572]],
      isStarry ? '#283d46' : '#d9e3bd',
      isStarry ? 'rgba(160, 208, 172, 0.32)' : 'rgba(110, 134, 86, 0.35)', 2);
    ctx.fillStyle = isStarry ? '#343c5e' : '#f1e5ce';
    ctx.strokeStyle = isStarry ? 'rgba(218, 194, 136, 0.32)' : 'rgba(145, 118, 90, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(570, 1280, 380, 195, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- Main Isometric Streets (Warm taupe / twilight indigo; wet sheen in rain) ---
    var roadCol = isStarry ? (isRain ? '#1b2038' : '#232844') : (isRain ? '#a99f93' : '#c8bcac');
    var curbStroke = isStarry ? '#8e7c58' : '#8f7d6a';
    poly(ctx, [[1180, 415], [1180, 575], [26, 1125], [26, 955]], roadCol, curbStroke, 2.4);
    poly(ctx, [[26, 460], [26, 590], [1180, 1185], [1180, 1045]], roadCol, curbStroke, 2.4);
    poly(ctx, [[540, 710], [715, 795], [560, 880], [385, 795]], roadCol, false);

    // 3D Stone Curb Bevels along street edges
    var bevelHi = isStarry ? 'rgba(255, 224, 150, 0.36)' : 'rgba(255, 250, 238, 0.62)';
    var bevelLo = isStarry ? 'rgba(12, 14, 28, 0.55)' : 'rgba(104, 84, 66, 0.32)';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = bevelHi;
    ctx.beginPath();
    ctx.moveTo(1174, 411); ctx.lineTo(30, 951);
    ctx.moveTo(1174, 578); ctx.lineTo(30, 1128);
    ctx.moveTo(30, 457); ctx.lineTo(1174, 1042);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = bevelLo;
    ctx.beginPath();
    ctx.moveTo(1174, 418); ctx.lineTo(30, 958);
    ctx.moveTo(30, 593); ctx.lineTo(1174, 1188);
    ctx.stroke();

    // Dashed street centerlines
    ctx.save();
    ctx.strokeStyle = isStarry ? 'rgba(255, 226, 152, 0.55)' : 'rgba(255, 248, 232, 0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.moveTo(1160, 495); ctx.lineTo(40, 1040);
    ctx.moveTo(40, 525); ctx.lineTo(1160, 1115);
    ctx.stroke();
    ctx.restore();

    // Isometric zebra crosswalk stripes near intersection
    var cwCol = isStarry ? 'rgba(255, 234, 176, 0.52)' : 'rgba(255, 250, 238, 0.72)';
    for (var z = 0; z < 5; z++) {
      var zx = 310 + z * 18, zy = 845 + z * 9;
      poly(ctx, [[zx, zy], [zx + 28, zy - 14], [zx + 36, zy - 10], [zx + 8, zy + 4]], cwCol, false);
      var zx2 = 720 + z * 18, zy2 = 640 + z * 9;
      poly(ctx, [[zx2, zy2], [zx2 + 28, zy2 - 14], [zx2 + 36, zy2 - 10], [zx2 + 8, zy2 + 4]], cwCol, false);
    }

    // Subtle cast-iron street manhole covers
    var manholes = [[508, 764], [786, 616], [286, 932]];
    for (var mi = 0; mi < manholes.length; mi++) {
      var mx = manholes[mi][0], my = manholes[mi][1];
      ctx.fillStyle = isStarry ? '#373e5c' : '#968b7e';
      ctx.strokeStyle = isStarry ? 'rgba(230,204,142,0.35)' : 'rgba(72,58,48,0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(mx, my, 17, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(mx, my, 12, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 9, my); ctx.lineTo(mx + 9, my);
      ctx.moveTo(mx, my - 5); ctx.lineTo(mx, my + 5);
      ctx.stroke();
    }

    // Wet-puddle reflections & raindrop ripples when weather === 'rain'
    if (isRain) {
      var puddles = [
        [528, 790, 44, 18, -0.22],
        [372, 872, 34, 14, -0.2],
        [742, 660, 38, 15, 0.18],
        [668, 898, 40, 16, 0.2],
        [558, 1255, 48, 19, 0.12]
      ];
      for (var pi = 0; pi < puddles.length; pi++) {
        var pu = puddles[pi];
        var pg = ctx.createLinearGradient(pu[0] - pu[2], pu[1] - pu[3], pu[0] + pu[2], pu[1] + pu[3]);
        if (isNight || isDusk || isStarry) {
          pg.addColorStop(0, 'rgba(255, 190, 120, 0.34)');
          pg.addColorStop(0.5, 'rgba(130, 175, 235, 0.38)');
          pg.addColorStop(1, 'rgba(255, 145, 185, 0.30)');
        } else {
          pg.addColorStop(0, 'rgba(170, 212, 236, 0.48)');
          pg.addColorStop(0.55, 'rgba(225, 242, 252, 0.36)');
          pg.addColorStop(1, 'rgba(148, 190, 216, 0.42)');
        }
        ctx.fillStyle = pg;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(pu[0], pu[1], pu[2], pu[3], pu[4], 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Expanding raindrop ripple ring
        var rp = (((t || 0) * 0.85 + pi * 0.37) % 1);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + ((1 - rp) * 0.55).toFixed(2) + ')';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(pu[0] + (pi % 2 ? 6 : -6), pu[1], pu[2] * 0.15 + rp * pu[2] * 0.55, pu[3] * 0.15 + rp * pu[3] * 0.55, pu[4], 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle architectural stone base pads (NOT sticker silhouettes)
    var pads = [
      [200, 320, 145, 72],
      [255, 655, 165, 80],
      [580, 315, 195, 92],
      [940, 290, 160, 82],
      [920, 770, 185, 88]
    ];
    ctx.fillStyle = isStarry ? 'rgba(255, 224, 150, 0.06)' : 'rgba(130, 102, 78, 0.08)';
    for (var p = 0; p < pads.length; p++) {
      ctx.beginPath();
      ctx.ellipse(pads[p][0], pads[p][1], pads[p][2], pads[p][3], 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Surface finish texture: Starry Indigo-Gold / Shimmer Glitter / Grid Craft / Matte Grain
    var stars = getShimmerStars(W, H);
    if (isStarry) {
      var stx = (tiltX || 0) * 14, sty = (tiltY || 0) * 14;
      for (var si = 0; si < stars.length; si++) {
        var ss = stars[si];
        var spulse = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin((t || 0) * ss.speed + ss.phase + (stx + sty) * 0.06), 2);
        ctx.fillStyle = si % 3 === 0 ? '#ffe394' : (si % 3 === 1 ? '#fff7d6' : '#c7d8ff');
        ctx.globalAlpha = spulse * 0.85;
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, ss.r * 0.95, 0, Math.PI * 2);
        ctx.fill();
        if (si % 9 === 0 && spulse > 0.65) {
          ctx.strokeStyle = 'rgba(255, 228, 146, 0.7)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(ss.x - ss.r * 2.6, ss.y); ctx.lineTo(ss.x + ss.r * 2.6, ss.y);
          ctx.moveTo(ss.x, ss.y - ss.r * 2.6); ctx.lineTo(ss.x, ss.y + ss.r * 2.6);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    } else if (isShimmer) {
      var tx = (tiltX || 0) * 18, ty = (tiltY || 0) * 18;
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin((t || 0) * st.speed + st.phase + (tx + ty) * 0.08), 2);
        ctx.fillStyle = st.col;
        ctx.globalAlpha = pulse * 0.78;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
        if (pulse > 0.75) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(st.x - st.r * 2.2, st.y); ctx.lineTo(st.x + st.r * 2.2, st.y);
          ctx.moveTo(st.x, st.y - st.r * 2.2); ctx.lineTo(st.x, st.y + st.r * 2.2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      var sweep = ctx.createLinearGradient(0, 0, W, H);
      sweep.addColorStop(0, 'rgba(255, 224, 240, 0.08)');
      sweep.addColorStop(0.5, 'rgba(210, 245, 255, 0.09)');
      sweep.addColorStop(1, 'rgba(255, 242, 200, 0.08)');
      ctx.fillStyle = sweep;
      ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);
    } else {
      ctx.fillStyle = isGrid ? 'rgba(116, 94, 70, 0.05)' : 'rgba(110, 86, 62, 0.06)';
      for (var g = 0; g < stars.length; g += 2) {
        ctx.fillRect(stars[g].x, stars[g].y, 2, 1.5);
      }
    }

    ctx.restore();

    // Inner decorative border frame
    rr(ctx, pad, pad, W - pad * 2, H - pad * 2 - 22, 10);
    ctx.strokeStyle = isStarry ? '#d6ae64' : (isGrid ? '#a69276' : '#9e8468');
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Printed footer stamp on physical card margin
    var surfaceLabel = isStarry ? '★ 星空暗卡金箔面' : (isGrid ? '⊞ 手账网格原纸面' : (isShimmer ? '✦ 细闪星光膜面' : '◌ 复古哑膜纸面'));
    ctx.fillStyle = isStarry ? '#e2c47e' : '#8b725a';
    ctx.font = '700 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TOWN CORNER · 小镇一角旗舰版 · 250×350mm 场景底卡', pad + 6, H - 23);
    ctx.textAlign = 'right';
    ctx.fillText(surfaceLabel, W - pad - 6, H - 23);

    // Outer rounded card border
    rr(ctx, 1, 1, W - 2, H - 2, 18);
    ctx.strokeStyle = isStarry ? 'rgba(218, 182, 108, 0.45)' : 'rgba(90, 66, 48, 0.32)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  // --- 96 Handcrafted Sticker Vector Art Library ---
  function drawStickerArt(ctx, def) {
    var k = def.renderKey;
    var w = def.w;
    var h = def.h;
    var cx = w * 0.5;
    var cy = h * 0.5;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (k) {
      // ==================== SHEET 1: 16 BIG BUILDINGS & BASES ====================
      case 'bldg_west_apt': {
        isoBox(ctx, cx + 6, h - 20, 82, 82, 126, '#e9b27a', '#f2cf9e', '#dfb07b');
        // Terraced roof trim + chimney
        isoBox(ctx, cx + 6, h - 146, 86, 86, 12, '#cf7659', '#b96045', '#d98468');
        // Windows left & right
        isoWindow(ctx, cx - 58, h - 122, 24, 28, 'left', '#fff0bc');
        isoWindow(ctx, cx - 24, h - 105, 24, 28, 'left', '#fff0bc');
        isoWindow(ctx, cx - 58, h - 76, 24, 28, 'left', '#d7eff7');
        isoWindow(ctx, cx + 22, h - 104, 24, 28, 'right', '#fff0bc');
        isoWindow(ctx, cx + 52, h - 119, 22, 28, 'right', '#ffe6b0');
        isoWindow(ctx, cx + 22, h - 60, 24, 30, 'right', '#a6d2c9');
        // Balcony ledge
        isoBox(ctx, cx + 48, h - 72, 14, 34, 16, '#87a89a', '#6f9082', '#9dbdb0', 1.6);
        drawPottedPlant(ctx, cx + 44, h - 94, 0.8, '#ff8aa5');
        break;
      }

      case 'bldg_fashion': {
        isoBox(ctx, cx + 4, h - 20, 84, 76, 118, '#e38d8c', '#f5c2be', '#e5a3a1');
        // Subtle boutique brick/stucco hatching
        ctx.strokeStyle = 'rgba(130, 62, 68, 0.2)';
        ctx.lineWidth = 1.1;
        for (var fb = 0; fb < 4; fb++) {
          ctx.beginPath();
          ctx.moveTo(cx - 72 + fb * 16, h - 108 + fb * 8);
          ctx.lineTo(cx - 60 + fb * 16, h - 102 + fb * 8);
          ctx.stroke();
        }
        // Sloped Parisian roof with shingle lines
        poly(ctx, [
          [cx - 86, h - 178],
          [cx + 4, h - 134],
          [cx + 84, h - 172],
          [cx - 6, h - 216]
        ], '#d96e75', INK, 2.2);
        // Large display window with visible clothes rack & dresses!
        isoWindow(ctx, cx - 68, h - 90, 36, 44, 'left', '#fff6dc');
        // Clothes rack bar inside window
        ctx.strokeStyle = '#735045';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 64, h - 75);
        ctx.lineTo(cx - 36, h - 62);
        ctx.stroke();
        // Hanging pastel garments on rack + chic mannequin
        var dresses = ['#f27c98', '#ffd86b', '#8ed4c4'];
        for (var dr = 0; dr < 3; dr++) {
          var dx = cx - 60 + dr * 9;
          var dy = h - 72 + dr * 4.2;
          poly(ctx, [[dx - 3, dy], [dx + 3, dy + 1.5], [dx + 4.5, dy + 14], [dx - 4.5, dy + 12.5]], dresses[dr], INK, 1.1);
        }
        // Boutique door + second-floor windows
        isoWindow(ctx, cx + 18, h - 74, 28, 46, 'right', '#ffe6be');
        ctx.fillStyle = '#eb7c94';
        ctx.beginPath();
        ctx.ellipse(cx + 32, h - 56, 4.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        isoWindow(ctx, cx + 50, h - 122, 22, 28, 'right', '#fff3c9');
        isoWindow(ctx, cx - 32, h - 126, 26, 28, 'left', '#fff3c9');
        break;
      }

      case 'bldg_cafe': {
        isoBox(ctx, cx + 6, h - 20, 92, 88, 122, '#78b09c', '#cde5d8', '#a9d0be');
        // Brick base wainscoting with subtle mortar hatching
        isoBox(ctx, cx + 6, h - 20, 94, 90, 26, '#c77c64', '#b96952', '#d2866e', 1.8);
        ctx.strokeStyle = 'rgba(78, 36, 26, 0.26)';
        ctx.lineWidth = 1.1;
        for (var cb = 0; cb < 5; cb++) {
          ctx.beginPath();
          ctx.moveTo(cx - 76 + cb * 16, h - 54 + cb * 8);
          ctx.lineTo(cx - 66 + cb * 16, h - 49 + cb * 8);
          ctx.stroke();
        }
        // Roof garden deck parapet
        isoBox(ctx, cx + 6, h - 142, 95, 91, 14, '#8ec2ae', '#70a591', '#9ed1bd', 1.8);
        // Arched French cafe entrance on right with glowing pendant lamp inside
        poly(ctx, [[cx + 22, h - 42], [cx + 66, h - 63], [cx + 66, h - 108], [cx + 22, h - 87]], '#fff2c2', INK, 2);
        ctx.strokeStyle = '#6c4936';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + 44, h - 98);
        ctx.lineTo(cx + 44, h - 84);
        ctx.stroke();
        ctx.fillStyle = '#ffd562';
        ctx.beginPath();
        ctx.arc(cx + 44, h - 82, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Warm cafe windows on left with espresso machine counter & pendant lamps
        isoWindow(ctx, cx - 72, h - 102, 28, 36, 'left', '#ffefc2');
        // Espresso counter & chrome machine silhouette inside left window
        poly(ctx, [[cx - 70, h - 72], [cx - 46, h - 60], [cx - 46, h - 52], [cx - 70, h - 64]], '#8c563a', INK, 1.1);
        ctx.fillStyle = '#c8d6df';
        ctx.fillRect(cx - 64, h - 82, 10, 10);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(cx - 64, h - 82, 10, 10);
        // Second window with pendant lamp & pastry cloche
        isoWindow(ctx, cx - 36, h - 84, 28, 36, 'left', '#ffefc2');
        ctx.fillStyle = '#ffd562';
        ctx.beginPath();
        ctx.arc(cx - 22, h - 72, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2a65a';
        ctx.beginPath();
        ctx.arc(cx - 22, h - 56, 4.5, Math.PI, 0);
        ctx.fill();
        break;
      }

      case 'bldg_supermarket': {
        // Iconic wide corner flagship supermarket!
        isoBox(ctx, cx + 8, h - 20, 108, 102, 134, '#f6d697', '#fff2d8', '#f2dfc0');
        // Second story orange accent band
        poly(ctx, [[cx - 100, h - 134], [cx + 8, h - 82], [cx + 8, h - 68], [cx - 100, h - 120]], '#f28c4b', INK, 1.8);
        poly(ctx, [[cx + 8, h - 82], [cx + 110, h - 131], [cx + 110, h - 117], [cx + 8, h - 68]], '#e47a3c', INK, 1.8);
        // Big glass storefront windows with colorful grocery shelves visible inside!
        isoWindow(ctx, cx - 54, h - 84, 48, 48, 'left', '#e2f7f9');
        var shelfCols = ['#eb635a', '#ffd152', '#6cc482', '#649ee0', '#f295b2'];
        for (var sr = 0; sr < 3; sr++) {
          var sy = h - 72 + sr * 11;
          ctx.strokeStyle = '#9c7858';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx - 50, sy);
          ctx.lineTo(cx - 10, sy + 19);
          ctx.stroke();
          for (var sc = 0; sc < 4; sc++) {
            ctx.fillStyle = shelfCols[(sr + sc) % shelfCols.length];
            ctx.fillRect(cx - 46 + sc * 9, sy - 5 + sc * 4.2, 5.5, 5.5);
          }
        }
        isoWindow(ctx, cx + 20, h - 84, 46, 46, 'right', '#fff4cc');
        for (var sr2 = 0; sr2 < 2; sr2++) {
          var sy2 = h - 68 + sr2 * 13;
          for (var sc2 = 0; sc2 < 4; sc2++) {
            ctx.fillStyle = shelfCols[(sr2 * 2 + sc2 + 1) % shelfCols.length];
            ctx.fillRect(cx + 25 + sc2 * 9, sy2 - sc2 * 4.2, 5.5, 6);
          }
        }
        // Upper windows
        isoWindow(ctx, cx - 80, h - 166, 26, 26, 'left', '#fff4c9');
        isoWindow(ctx, cx - 42, h - 148, 26, 26, 'left', '#fff4c9');
        isoWindow(ctx, cx + 22, h - 146, 28, 26, 'right', '#fff4c9');
        isoWindow(ctx, cx + 62, h - 165, 26, 26, 'right', '#fff4c9');
        // Rooftop skylight box
        isoBox(ctx, cx + 4, h - 182, 34, 30, 18, '#a7d8ea', '#89bed4', '#72aac0', 1.7);
        break;
      }

      case 'bldg_barber': {
        isoBox(ctx, cx + 4, h - 18, 66, 64, 108, '#8baad1', '#dce9f7', '#bfd4ec');
        // Retro striped parapet
        isoBox(ctx, cx + 4, h - 126, 69, 67, 13, '#5d84b8', '#4d72a4', '#6d94c8', 1.8);
        isoWindow(ctx, cx - 48, h - 78, 34, 40, 'left', '#fff3c4');
        isoWindow(ctx, cx + 16, h - 74, 30, 38, 'right', '#e4f6ff');
        isoWindow(ctx, cx - 42, h - 124, 24, 24, 'left', '#fff3c4');
        isoWindow(ctx, cx + 20, h - 122, 24, 24, 'right', '#fff3c4');
        break;
      }

      case 'bldg_tavern': {
        isoBox(ctx, cx + 4, h - 18, 72, 68, 92, '#c86f54', '#d88164', '#bc694f');
        // Brick texture marks
        ctx.fillStyle = 'rgba(92, 40, 28, 0.25)';
        for (var br = 0; br < 5; br++) {
          ctx.fillRect(cx - 52 + br * 11, h - 74 + br * 6, 8, 4);
          ctx.fillRect(cx + 16 + br * 10, h - 52 - br * 5, 8, 4);
        }
        // Cozy warm arched door & round window
        isoWindow(ctx, cx - 44, h - 66, 26, 36, 'left', '#ffd984');
        ctx.fillStyle = '#ffe599';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(cx + 38, h - 64, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'bldg_rooftop_house': {
        isoBox(ctx, cx + 4, h - 18, 90, 88, 108, '#e39660', '#f5dfc4', '#e3c7a7');
        // Slanted orange clay tile roof section
        poly(ctx, [
          [cx - 88, h - 166],
          [cx + 4, h - 122],
          [cx + 94, h - 166],
          [cx + 2, h - 210]
        ], '#e4854d', INK, 2.2);
        // Tile ridges
        ctx.strokeStyle = 'rgba(105, 48, 22, 0.4)';
        ctx.lineWidth = 1.4;
        for (var tr = 1; tr <= 4; tr++) {
          ctx.beginPath();
          ctx.moveTo(cx - 88 + tr * 18, h - 166 - tr * 9);
          ctx.lineTo(cx + 4 + tr * 18, h - 122 - tr * 9);
          ctx.stroke();
        }
        isoWindow(ctx, cx - 64, h - 98, 28, 32, 'left', '#ffe8a8');
        isoWindow(ctx, cx + 22, h - 96, 28, 32, 'right', '#ffe8a8');
        break;
      }

      case 'bldg_pizza_wall': {
        isoBox(ctx, cx, h - 18, 76, 74, 114, '#e5c199', '#f6e4ca', '#e3cca9');
        isoBox(ctx, cx, h - 132, 79, 77, 12, '#cf7654', '#b86242', '#d98463', 1.8);
        isoWindow(ctx, cx - 50, h - 102, 26, 28, 'left', '#fff0be');
        isoWindow(ctx, cx + 18, h - 102, 28, 30, 'right', '#fff0be');
        isoWindow(ctx, cx - 44, h - 62, 24, 30, 'left', '#ffd999');
        break;
      }

      case 'bldg_milktea': {
        isoBox(ctx, cx + 4, h - 18, 82, 78, 108, '#f08a7e', '#fff0e8', '#f5dcd2');
        // Red roof fascia
        isoBox(ctx, cx + 4, h - 126, 85, 81, 16, '#e25954', '#cc4743', '#ea6761', 1.9);
        // Walk-up boba order counter window with steaming boba cups visible!
        isoWindow(ctx, cx - 64, h - 82, 46, 36, 'left', '#fff6cf');
        // Two cute boba cups sitting on the counter inside window
        for (var bc = 0; bc < 2; bc++) {
          var bx = cx - 52 + bc * 15;
          var by = h - 55 + bc * 7;
          poly(ctx, [[bx - 3.5, by - 9], [bx + 3.5, by - 9], [bx + 2.8, by], [bx - 2.8, by]], bc === 0 ? '#f6cf92' : '#ffb8c8', INK, 1.2);
          ctx.fillStyle = '#3a2822';
          ctx.fillRect(bx - 2, by - 2.5, 4, 2);
          ctx.strokeStyle = '#d94d48';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(bx, by - 9);
          ctx.lineTo(bx + 1.5, by - 14);
          ctx.stroke();
        }
        // Counter shelf
        poly(ctx, [[cx - 68, h - 46], [cx - 16, h - 21], [cx - 10, h - 25], [cx - 62, h - 50]], '#f0b67d', INK, 1.7);
        // Side glass window with syrup bottles
        isoWindow(ctx, cx + 20, h - 82, 34, 42, 'right', '#ffeef2');
        ctx.fillStyle = '#f28c98';
        ctx.fillRect(cx + 28, h - 66, 5, 10);
        ctx.fillStyle = '#8ad4b8';
        ctx.fillRect(cx + 36, h - 70, 5, 10);
        break;
      }

      case 'bldg_chicken': {
        isoBox(ctx, cx + 4, h - 18, 74, 72, 100, '#f3b74f', '#fff4d8', '#f5e2b5');
        isoBox(ctx, cx + 4, h - 118, 77, 75, 14, '#e07943', '#c96532', '#ea8954', 1.8);
        // Fry window + sizzling golden fryer glow & crispy chicken basket inside!
        isoWindow(ctx, cx - 56, h - 78, 42, 34, 'left', '#ffd96e');
        // Glowing fryer vat + golden cutlet
        poly(ctx, [[cx - 50, h - 54], [cx - 22, h - 40], [cx - 22, h - 34], [cx - 50, h - 48]], '#d9692b', INK, 1.2);
        ctx.fillStyle = '#f5a631';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cx - 38, h - 52, 8, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        isoWindow(ctx, cx + 16, h - 76, 32, 36, 'right', '#ffe8a8');
        break;
      }

      case 'bldg_liji': {
        isoBox(ctx, cx + 4, h - 18, 72, 68, 96, '#d97862', '#f7e5cf', '#e8d0b5');
        isoWindow(ctx, cx - 52, h - 76, 34, 38, 'left', '#ffecc0');
        isoWindow(ctx, cx + 16, h - 72, 30, 38, 'right', '#ffecc0');
        break;
      }

      case 'bldg_south_balcony': {
        isoBox(ctx, cx + 6, h - 18, 86, 80, 108, '#e39e7a', '#f6dfd0', '#e5c8b5');
        // Wooden balcony railing on roof
        var rpts = [[cx - 76, h - 166], [cx + 6, h - 126], [cx + 82, h - 163]];
        ctx.strokeStyle = '#7e523a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(rpts[0][0], rpts[0][1] - 18);
        ctx.lineTo(rpts[1][0], rpts[1][1] - 18);
        ctx.lineTo(rpts[2][0], rpts[2][1] - 18);
        ctx.stroke();
        for (var p = 0; p <= 8; p++) {
          var t = p / 8;
          var px = rpts[0][0] + (rpts[1][0] - rpts[0][0]) * t;
          var py = rpts[0][1] + (rpts[1][1] - rpts[0][1]) * t;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py - 18);
          ctx.stroke();
        }
        isoWindow(ctx, cx - 60, h - 94, 30, 34, 'left', '#ffeec2');
        isoWindow(ctx, cx + 20, h - 92, 32, 34, 'right', '#d8f0f6');
        break;
      }

      case 'play_fence_wall': {
        // Low colorful playground boundary wall (isometric L shape)
        isoBox(ctx, cx, h - 14, 105, 95, 22, '#f9efe0', '#e97d6b', '#f2b86d', 1.9);
        // Cute pastel painted circles along the wall
        var dots = ['#fff4cf', '#7ecbb3', '#8ea8d8', '#ffd166', '#ff9db8'];
        for (var i = 0; i < 5; i++) {
          ctx.fillStyle = dots[i];
          ctx.beginPath();
          ctx.arc(cx - 82 + i * 18, h - 62 + i * 8.5, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'play_sandbox': {
        // Colorful foam playground mat & sandpit
        poly(ctx, [
          [cx, 16],
          [w - 16, cy],
          [cx, h - 16],
          [16, cy]
        ], '#f7cf86', '#d89b52', 2.4);
        poly(ctx, [
          [cx, 28],
          [w - 34, cy],
          [cx, h - 28],
          [34, cy]
        ], '#fbe3ae', '#e3b366', 1.8);
        // Tiny sand bucket & star mold
        poly(ctx, [[cx - 18, cy - 6], [cx - 6, cy - 6], [cx - 8, cy + 8], [cx - 16, cy + 8]], '#eb6f63', INK, 1.5);
        ctx.fillStyle = '#6ec6b8';
        ctx.beginPath();
        ctx.arc(cx + 22, cy + 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'road_dig_pit': {
        // Torn-up asphalt construction pit with earth mound
        ctx.fillStyle = '#8b684d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 6, w * 0.41, h * 0.31, -0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Darker excavated trench inside
        ctx.fillStyle = '#5c412f';
        ctx.beginPath();
        ctx.ellipse(cx - 4, cy + 8, w * 0.28, h * 0.19, -0.14, 0, Math.PI * 2);
        ctx.fill();
        // Dirt pile & pebbles
        ctx.fillStyle = '#b4875d';
        ctx.beginPath();
        ctx.ellipse(cx + 28, cy + 12, 22, 12, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Exposed yellow utility pipe
        ctx.strokeStyle = '#e5a93c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy + 8);
        ctx.lineTo(cx + 12, cy + 16);
        ctx.stroke();
        break;
      }

      case 'roof_terrace_deck': {
        poly(ctx, [
          [cx, 18],
          [w - 18, cy],
          [cx, h - 18],
          [18, cy]
        ], '#d9a46c', INK, 2.1);
        // Wood plank lines
        ctx.strokeStyle = 'rgba(92, 54, 28, 0.35)';
        ctx.lineWidth = 1.4;
        for (var pl = -3; pl <= 3; pl++) {
          ctx.beginPath();
          ctx.moveTo(cx + pl * 18 - 44, cy + pl * 9 - 22);
          ctx.lineTo(cx + pl * 18 + 44, cy + pl * 9 + 22);
          ctx.stroke();
        }
        break;
      }

      // ==================== SHEET 2: 20 SIGNS, AWNINGS & ROOFTOP LIFE ====================
      case 'sign_shine': {
        isoSignText(ctx, cx, cy + 8, 92, 46, -0.22, '#fce2e8', INK, '保持闪耀', '#c8425e', 16);
        // Cute mini cat peeking over top of billboard
        drawCuteCat(ctx, cx, cy - 22, '#f2a452', '#c86a24', 'sit', 0.65);
        break;
      }

      case 'sign_fashion': {
        isoAwning(ctx, 18, cy - 4, w - 18, cy + 20, 14, 10, '#ef7b95', '#fff8f2', 6);
        isoSignText(ctx, cx, cy - 16, 86, 26, 0.22, '#d95776', INK, '丽人服装店', '#fff8f0', 13);
        break;
      }

      case 'sign_cafe': {
        isoAwning(ctx, 18, cy + 18, w - 18, cy - 8, 14, 10, '#5a9b84', '#fdf7ea', 6);
        isoSignText(ctx, cx, cy - 12, 92, 26, -0.22, '#3d7d67', INK, '午后下午茶', '#ffe8a3', 13);
        break;
      }

      case 'sign_penguin': {
        isoSignText(ctx, cx, cy, 94, 42, -0.22, '#41658e', INK, '   好喝!', '#ffd972', 15);
        // Cute little penguin mascot on left of sign
        ctx.save();
        ctx.translate(cx - 24, cy + 5);
        ctx.fillStyle = '#2d3544';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(0, 2, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffb53d';
        poly(ctx, [[-3, -2], [3, -2], [0, 3]], '#ffb53d', INK, 1.2);
        ctx.restore();
        break;
      }

      case 'sign_supermarket': {
        isoAwning(ctx, 16, cy + 2, w - 16, cy + 28, 16, 11, '#f38c46', '#fff7e8', 8);
        isoSignText(ctx, cx, cy - 12, 118, 30, 0.22, '#e8673a', INK, '大明连锁超市', '#fff8df', 15);
        break;
      }

      case 'sign_barber': {
        isoSignText(ctx, cx - 10, cy - 10, 68, 28, 0.22, '#4a77b5', INK, '洗剪吹', '#fffdf5', 14);
        // Classic spinning barber pole tube
        rr(ctx, cx + 28, cy - 12, 16, 44, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        // Diagonal red/blue stripes
        ctx.save();
        rr(ctx, cx + 29, cy - 11, 14, 42, 7);
        ctx.clip();
        for (var st = -20; st < 56; st += 12) {
          ctx.fillStyle = (st / 12) % 2 === 0 ? '#e64d4d' : '#3a79d1';
          poly(ctx, [[cx + 26, cy - 12 + st], [cx + 46, cy - 22 + st], [cx + 46, cy - 16 + st], [cx + 26, cy - 6 + st]], ctx.fillStyle, false);
        }
        ctx.restore();
        // Chrome caps
        rr(ctx, cx + 26, cy - 16, 20, 6, 3);
        ctx.fillStyle = '#d7e2ec';
        ctx.fill();
        ctx.stroke();
        rr(ctx, cx + 26, cy + 30, 20, 6, 3);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'sign_tavern': {
        isoSignText(ctx, cx - 8, cy - 6, 66, 26, -0.2, '#8b3e2f', INK, '小酒馆', '#ffe39f', 14);
        // Two warm hanging red lanterns
        for (var l = 0; l < 2; l++) {
          var lx = cx - 22 + l * 46;
          var ly = cy + 16;
          ctx.fillStyle = '#e55246';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 9, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffd26b';
          ctx.fillRect(lx - 4, ly - 12, 8, 3);
          ctx.fillRect(lx - 4, ly + 10, 8, 3);
        }
        break;
      }

      case 'sign_pizza_billboard': {
        isoSignText(ctx, cx, cy, 108, 60, 0.16, '#fff3dc', '#c9503d', '', '#fff', 14);
        // Hand-drawn giant pepperoni pizza illustration inside billboard!
        ctx.save();
        ctx.translate(cx - 14, cy + 2);
        ctx.fillStyle = '#e79e49';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbd46d';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d44c3d';
        var peps = [[-7, -5], [6, -7], [-5, 7], [7, 5], [0, 0]];
        for (var pe = 0; pe < peps.length; pe++) {
          ctx.beginPath();
          ctx.arc(peps[pe][0], peps[pe][1], 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#c83f32';
        ctx.font = '900 14px sans-serif';
        ctx.fillText('PIZZA', 22, 5);
        ctx.restore();
        break;
      }

      case 'sign_milktea': {
        isoAwning(ctx, 14, cy + 4, w - 14, cy + 26, 14, 9, '#e95d5d', '#fff6ec', 6);
        isoSignText(ctx, cx, cy - 12, 92, 28, 0.2, '#e24c4b', INK, '蜜宝饮品', '#fff8dc', 15);
        break;
      }

      case 'sign_chicken': {
        isoAwning(ctx, 16, cy - 2, w - 16, cy + 16, 12, 8, '#f2a43a', '#fff9ea', 6);
        isoSignText(ctx, cx, cy - 16, 86, 26, 0.2, '#d85f33', INK, '真真鸡排', '#ffe88a', 14);
        break;
      }

      case 'sign_liji': {
        isoAwning(ctx, 16, cy + 2, w - 16, cy + 22, 13, 8, '#cf5246', '#fff6e8', 6);
        isoSignText(ctx, cx + 12, cy - 16, 48, 30, -0.18, '#c6463a', INK, '李记', '#ffe7a3', 15);
        break;
      }

      case 'roof_quilt': {
        // Iconic billowing red-blue-white plaid quilt drying over rooftop rail!
        ctx.strokeStyle = '#735846';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(12, cy + 6);
        ctx.lineTo(w - 12, cy - 18);
        ctx.stroke();
        // Billowing quilt sheet
        var qPts = [[22, cy], [w - 22, cy - 22], [w - 14, cy + 16], [cx + 8, cy + 28], [16, cy + 22]];
        poly(ctx, qPts, '#f8f2e4', INK, 2.2);
        // Bold retro red & navy stripes
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(qPts[0][0], qPts[0][1]);
        for (var qi = 1; qi < qPts.length; qi++) ctx.lineTo(qPts[qi][0], qPts[qi][1]);
        ctx.closePath();
        ctx.clip();
        for (var qs = 0; qs < 8; qs++) {
          ctx.fillStyle = qs % 2 === 0 ? '#d84f48' : '#3a6298';
          ctx.fillRect(14 + qs * 15, cy - 28, 7, 72);
        }
        ctx.restore();
        poly(ctx, qPts, null, INK, 2.2);
        break;
      }

      case 'roof_laundry_west':
      case 'roof_laundry_south': {
        ctx.strokeStyle = '#6f5c52';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(10, cy - 12);
        ctx.lineTo(10, cy + 18);
        ctx.moveTo(w - 10, cy - 24);
        ctx.lineTo(w - 10, cy + 8);
        ctx.moveTo(10, cy - 10);
        ctx.quadraticCurveTo(cx, cy - 8, w - 10, cy - 22);
        ctx.stroke();
        var shirts = k === 'roof_laundry_west'
          ? ['#ff9bb3', '#8ed4e8', '#ffe07d', '#a2d99d']
          : ['#87b4e8', '#fff5e4', '#f29a72'];
        for (var sh = 0; sh < shirts.length; sh++) {
          var sx = 22 + sh * 22;
          var sy = cy - 10 - sh * 3;
          poly(ctx, [[sx - 8, sy], [sx + 8, sy], [sx + 10, sy + 20], [sx - 10, sy + 20]], shirts[sh], INK, 1.6);
        }
        break;
      }

      case 'balcony_flowers_1':
      case 'balcony_flowers_2': {
        // Hanging iron balcony railing packed with flowers & vines
        var colRail = k === 'balcony_flowers_1' ? '#56859b' : '#5e967c';
        poly(ctx, [[12, cy + 2], [w - 12, cy + 26], [w - 12, cy + 10], [12, cy - 14]], colRail, INK, 1.8);
        var flCols = ['#ff7d99', '#ffd45e', '#ff9f68', '#ffffff', '#e07bd4'];
        for (var fl = 0; fl < 5; fl++) {
          drawPottedPlant(ctx, 22 + fl * 18, cy + fl * 4.5, 0.72, flCols[fl]);
        }
        break;
      }

      case 'roof_ac_unit_1': {
        isoBox(ctx, cx - 14, cy + 12, 18, 22, 22, '#eef2f5', '#dce4eb', '#c8d4de', 1.7);
        ctx.fillStyle = '#536270';
        ctx.beginPath();
        ctx.arc(cx - 22, cy - 2, 7, 0, Math.PI * 2);
        ctx.fill();
        isoBox(ctx, cx + 18, cy + 20, 18, 22, 22, '#eef2f5', '#dce4eb', '#c8d4de', 1.7);
        ctx.fillStyle = '#536270';
        ctx.beginPath();
        ctx.arc(cx + 10, cy + 6, 7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'roof_ac_unit_2': {
        // Metal rooftop chimney & vent pipe
        isoBox(ctx, cx - 8, h - 14, 16, 16, 38, '#c87c66', '#b86852', '#a65a46', 1.8);
        isoBox(ctx, cx - 8, h - 52, 20, 20, 7, '#6d5d58', '#5e4f4b', '#7b6a65', 1.7);
        // Silver bent duct
        ctx.strokeStyle = INK;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx + 18, h - 18);
        ctx.lineTo(cx + 18, h - 42);
        ctx.lineTo(cx + 30, h - 42);
        ctx.stroke();
        ctx.strokeStyle = '#c5d0d9';
        ctx.lineWidth = 6.5;
        ctx.stroke();
        break;
      }

      case 'sign_cat_paw': {
        // Iconic cute glowing cat paw rooftop sign from the reference image!
        ctx.fillStyle = '#ffe5b4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, 24, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        var toes = [[-18, -10], [-6, -16], [8, -16], [20, -9]];
        for (var ti = 0; ti < toes.length; ti++) {
          ctx.fillStyle = '#ffe5b4';
          ctx.beginPath();
          ctx.ellipse(cx + toes[ti][0], cy + toes[ti][1], 8, 10, (ti - 1.5) * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ff9bb3';
          ctx.beginPath();
          ctx.ellipse(cx + toes[ti][0], cy + toes[ti][1] + 1, 4.5, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ff9bb3';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 10, 13, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'sign_banner_street': {
        isoSignText(ctx, cx, cy, 114, 22, -0.34, '#d94545', INK, '文明施工 · 安全出行', '#ffe999', 11.5);
        break;
      }

      // ==================== SHEET 3: 20 CORE PROPS, EXCAVATOR & PLAYGROUND ====================
      case 'const_excavator': {
        // HERO CENTERPIECE: Yellow Excavator!
        // Dark rubber caterpillar tracks
        poly(ctx, [[cx - 28, h - 24], [cx + 28, h - 48], [cx + 48, h - 38], [cx - 8, h - 14]], '#474342', INK, 2.2);
        poly(ctx, [[cx - 42, h - 32], [cx + 12, h - 56], [cx + 24, h - 49], [cx - 30, h - 25]], '#5e5856', INK, 2.0);
        // Track roller wheels
        ctx.fillStyle = '#8b837f';
        for (var rw = 0; rw < 4; rw++) {
          ctx.beginPath();
          ctx.arc(cx - 12 + rw * 14, h - 22 - rw * 6.5, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Main yellow turret body & counterweight
        isoBox(ctx, cx + 10, h - 36, 30, 34, 24, '#ffd146', '#f2b129', '#df9b1f', 2.2);
        // Operator glass cabin
        isoBox(ctx, cx + 14, h - 58, 22, 22, 32, '#ffd85c', '#9be2f5', '#7bc9e3', 2.1);
        // Rear black exhaust stripe
        ctx.fillStyle = '#3d3632';
        ctx.fillRect(cx + 34, h - 78, 5, 16);
        // Articulated hydraulic boom + stick + bucket (default static pose; live overlay animates!)
        ctx.strokeStyle = INK;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(cx - 8, h - 62);
        ctx.lineTo(cx - 42, h - 102);
        ctx.lineTo(cx - 64, h - 56);
        ctx.stroke();
        ctx.strokeStyle = '#f7be31';
        ctx.lineWidth = 9.5;
        ctx.stroke();
        // Hydraulic silver piston
        ctx.strokeStyle = '#dce6ed';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 14, h - 74);
        ctx.lineTo(cx - 36, h - 94);
        ctx.stroke();
        // Steel toothed bucket
        poly(ctx, [
          [cx - 66, h - 58],
          [cx - 84, h - 46],
          [cx - 72, h - 32],
          [cx - 56, h - 44]
        ], '#5a5552', INK, 2.1);
        break;
      }

      case 'const_barrier_left':
      case 'const_barrier_right': {
        var slope = k === 'const_barrier_left' ? 0.36 : -0.36;
        // Metal legs
        ctx.strokeStyle = '#5c5552';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, cy + 12);
        ctx.lineTo(20, cy - 10);
        ctx.moveTo(w - 20, cy + 12 + slope * 30);
        ctx.lineTo(w - 20, cy - 10 + slope * 30);
        ctx.stroke();
        // Striped board
        ctx.save();
        ctx.translate(cx, cy);
        ctx.transform(1, slope, 0, 1, 0, 0);
        rr(ctx, -36, -12, 72, 18, 3);
        ctx.fillStyle = '#fff9ee';
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#e54f44';
        for (var bs = -40; bs < 42; bs += 18) {
          poly(ctx, [[bs, -14], [bs + 9, -14], [bs + 2, 10], [bs - 7, 10]], '#e54f44', false);
        }
        ctx.restore();
        rr(ctx, -36, -12, 72, 18, 3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Beacon lamp on right barrier
        if (k === 'const_barrier_right') {
          ctx.fillStyle = '#ffb830';
          ctx.beginPath();
          ctx.arc(26, -18, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case 'const_sign_30': {
        // Pole
        ctx.strokeStyle = '#6e6b68';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx, h - 10);
        ctx.lineTo(cx, 16);
        ctx.stroke();
        // Speed limit 30 red-rimmed circle
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#dc3f38';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, 24, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = '900 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('30', cx, 25);
        // Yellow construction triangle below
        poly(ctx, [[cx, 44], [cx + 15, 68], [cx - 15, 68]], '#ffd242', INK, 2.2);
        ctx.fillStyle = INK;
        ctx.fillRect(cx - 2, 53, 4, 8);
        ctx.fillRect(cx - 2, 63, 4, 3);
        break;
      }

      case 'const_truck_green': {
        // Cute green neighborhood utility/produce mini-truck
        // Wheels
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.ellipse(cx - 20, h - 16, 9, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 18, h - 30, 9, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cargo bed
        isoBox(ctx, cx + 10, h - 28, 34, 26, 22, '#78b872', '#4c8e56', '#3d7947', 2.1);
        // Produce baskets inside bed
        ctx.fillStyle = '#f2a14a';
        ctx.beginPath();
        ctx.arc(cx + 8, h - 54, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#80cc60';
        ctx.beginPath();
        ctx.arc(cx + 22, h - 58, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cab
        isoBox(ctx, cx - 22, h - 16, 20, 24, 32, '#64ab6b', '#4d9257', '#bce8f5', 2.1);
        // Headlight
        ctx.fillStyle = '#fff099';
        ctx.beginPath();
        ctx.arc(cx - 34, h - 22, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'const_trash_station': {
        // 4-bin Chinese recycling shed 「垃圾分类投放站」
        // Roof canopy
        isoBox(ctx, cx, h - 52, 52, 26, 10, '#5ea18c', '#498572', '#6eb29d', 2);
        // Support posts
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 46, h - 72);
        ctx.lineTo(cx - 46, h - 26);
        ctx.moveTo(cx + 20, h - 58);
        ctx.lineTo(cx + 20, h - 14);
        ctx.stroke();
        // 4 color-coded sorting bins (blue, green, red, grey)
        var binCols = ['#4b8cd6', '#5aa864', '#de574f', '#7d7a78'];
        for (var b = 0; b < 4; b++) {
          isoBox(ctx, cx - 34 + b * 17, h - 28 + b * 7.5, 8, 9, 20, binCols[b], binCols[b], '#524b47', 1.5);
        }
        isoSignText(ctx, cx - 12, h - 76, 86, 20, 0.34, '#3d7d67', INK, '垃圾分类投放站', '#fff', 10);
        break;
      }

      case 'const_scooter_mint':
      case 'const_scooter_yellow': {
        var scCol = k === 'const_scooter_mint' ? '#7fd1be' : '#ffca3a';
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx - 16, h - 14, 8, 0, Math.PI * 2);
        ctx.arc(cx + 16, h - 22, 8, 0, Math.PI * 2);
        ctx.fill();
        poly(ctx, [[cx - 22, h - 20], [cx + 22, h - 30], [cx + 16, h - 42], [cx - 14, h - 34]], scCol, INK, 2);
        // Handlebar
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 14, h - 34);
        ctx.lineTo(cx - 18, h - 52);
        ctx.lineTo(cx - 10, h - 54);
        ctx.stroke();
        // Yellow insulated delivery box
        if (k === 'const_scooter_yellow') {
          isoBox(ctx, cx + 14, h - 34, 13, 13, 18, '#ffd954', '#f2b824', '#e09f14', 1.8);
        }
        break;
      }

      case 'play_mushroom_slide': {
        // Adorable Red Polka-Dot Mushroom Pavilion Slide!
        // Wooden stem house
        isoBox(ctx, cx - 10, h - 18, 28, 28, 48, '#f6dfb8', '#f3d4a0', '#e3bf86', 2.1);
        // Cute arched door
        poly(ctx, [[cx - 28, h - 28], [cx - 12, h - 20], [cx - 12, h - 44], [cx - 28, h - 52]], '#9f6948', INK, 1.8);
        // Curved yellow slide chute coming off right side
        poly(ctx, [
          [cx + 12, h - 52],
          [cx + 28, h - 58],
          [cx + 66, h - 24],
          [cx + 46, h - 16]
        ], '#ffd152', INK, 2.2);
        // Giant red mushroom cap roof
        ctx.fillStyle = '#e6584f';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx - 10, h - 78, 52, 34, 0, Math.PI, 0);
        ctx.quadraticCurveTo(cx - 10, h - 62, cx - 62, h - 78);
        ctx.fill();
        ctx.stroke();
        // Cream polka dots on mushroom cap
        ctx.fillStyle = '#fff5e4';
        var mdots = [[-36, -86, 8], [-12, -98, 9], [16, -90, 8.5], [-2, -79, 6.5], [30, -80, 6]];
        for (var md = 0; md < mdots.length; md++) {
          ctx.beginPath();
          ctx.arc(cx + mdots[md][0], h + mdots[md][1], mdots[md][2], 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'play_cat_climb': {
        // Giant Cat-Head Pegboard Climbing Wall from the reference image!
        // Wooden base support
        poly(ctx, [[cx - 42, h - 14], [cx + 42, h - 14], [cx + 34, h - 26], [cx - 34, h - 26]], '#d59a62', INK, 2);
        // Main orange-cream cat-shaped climbing board
        ctx.fillStyle = '#f6c270';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, h - 66, 44, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cute cat ears on top
        poly(ctx, [[cx - 34, h - 102], [cx - 28, h - 126], [cx - 10, h - 114]], '#4d474a', INK, 2.1);
        poly(ctx, [[cx + 10, h - 114], [cx + 28, h - 126], [cx + 34, h - 102]], '#4d474a', INK, 2.1);
        // Smiling cat face header
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.ellipse(cx, h - 102, 26, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx - 8, h - 103, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 8, h - 103, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Colorful climbing grip holds
        var grips = [
          [-18, -78, '#eb635a'], [12, -80, '#5ec2b3'], [-4, -66, '#5c8ee0'],
          [-22, -52, '#86c963'], [18, -56, '#f282a8'], [2, -44, '#eb635a'],
          [-14, -32, '#5c8ee0'], [16, -34, '#86c963']
        ];
        for (var gr = 0; gr < grips.length; gr++) {
          ctx.fillStyle = grips[gr][2];
          ctx.beginPath();
          ctx.arc(cx + grips[gr][0], h + grips[gr][1], 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'play_twist_slide': {
        // S-curved colorful ribbon slide
        ctx.strokeStyle = INK;
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(24, 24);
        ctx.bezierCurveTo(w - 18, 22, 18, h - 22, w - 22, h - 24);
        ctx.stroke();
        ctx.strokeStyle = '#ef7c63';
        ctx.lineWidth = 17;
        ctx.stroke();
        ctx.strokeStyle = '#ffd978';
        ctx.lineWidth = 7;
        ctx.stroke();
        break;
      }

      case 'play_tunnel_crawl': {
        var segCols = ['#ef6f6c', '#f5b851', '#7ecbb3', '#7ea8e0', '#d88fd4'];
        for (var sg = 0; sg < 5; sg++) {
          ctx.fillStyle = segCols[sg];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.ellipse(26 + sg * 17, cy + 10 - sg * 5, 16, 19, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Dark tunnel entry hole
        ctx.fillStyle = '#473632';
        ctx.beginPath();
        ctx.ellipse(24, cy + 11, 10, 13, 0.25, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'play_seesaw': {
        // Fulcrum triangle
        poly(ctx, [[cx, cy + 2], [cx + 12, cy + 20], [cx - 12, cy + 20]], '#5e88b8', INK, 2);
        // Plank
        ctx.save();
        ctx.translate(cx, cy + 2);
        ctx.rotate(-0.2);
        rr(ctx, -40, -6, 80, 10, 4);
        ctx.fillStyle = '#f2a84b';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Handles
        ctx.fillStyle = '#e55c54';
        ctx.fillRect(-34, -14, 12, 8);
        ctx.strokeRect(-34, -14, 12, 8);
        ctx.fillRect(22, -14, 12, 8);
        ctx.strokeRect(22, -14, 12, 8);
        ctx.restore();
        break;
      }

      case 'play_balloon_cart': {
        // Wooden mini cart
        isoBox(ctx, cx, h - 18, 22, 18, 16, '#f2ca8a', '#e3b06b', '#cf9a54', 1.9);
        // Floating bunch of pastel balloons
        var bCols = ['#ff7d95', '#ffd454', '#7fd8c8', '#98b4f5', '#dda0f2'];
        var bPos = [[-16, -54], [0, -66], [16, -56], [-8, -44], [10, -42]];
        for (var bl = 0; bl < bCols.length; bl++) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, h - 34);
          ctx.lineTo(cx + bPos[bl][0], h + bPos[bl][1]);
          ctx.stroke();
          ctx.fillStyle = bCols[bl];
          ctx.beginPath();
          ctx.ellipse(cx + bPos[bl][0], h + bPos[bl][1] - 8, 9, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'play_bench_1': {
        // Park bench + pastel striped sun umbrella
        isoBox(ctx, cx - 10, h - 14, 28, 12, 10, '#cf8b54', '#b57442', '#9e6234', 1.8);
        // Umbrella pole + dome
        ctx.strokeStyle = '#6f5848';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + 8, h - 18);
        ctx.lineTo(cx + 8, 24);
        ctx.stroke();
        ctx.fillStyle = '#7ecbb3';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + 8, 36, 30, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        poly(ctx, [[cx + 8, 6], [cx - 4, 36], [cx + 20, 36]], '#fff7e6', INK, 1.5);
        break;
      }

      case 'play_bench_2': {
        // Cafe/plaza round table + 2 chairs
        ctx.fillStyle = '#fff5e4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#735846';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 12);
        ctx.lineTo(cx, cy + 26);
        ctx.stroke();
        // Two stools
        ctx.fillStyle = '#e88b68';
        ctx.beginPath();
        ctx.ellipse(cx - 26, cy + 10, 9, 6, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 26, cy + 8, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'street_pole_1':
      case 'street_pole_2': {
        // Tall cozy neighborhood streetlamp pole
        ctx.strokeStyle = '#565c62';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, h - 10);
        ctx.lineTo(cx, 24);
        ctx.stroke();
        // Curved arm + warm lamp head
        var dir = k === 'street_pole_1' ? 1 : -1;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx, 28);
        ctx.quadraticCurveTo(cx + dir * 16, 14, cx + dir * 24, 24);
        ctx.stroke();
        ctx.fillStyle = '#ffe999';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx + dir * 24, 28, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cute small blue street sign plaque
        rr(ctx, cx - 14, 52, 28, 12, 3);
        ctx.fillStyle = '#4272b0';
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'shop_supermarket_rack': {
        // Colorful fruit & veggie display rack outside Daming Supermarket
        isoBox(ctx, cx, h - 14, 34, 18, 22, '#f2c885', '#d9a45f', '#c48d49', 1.9);
        var fruits = ['#eb5e55', '#ffa63b', '#87c954', '#ffe154', '#c96dd8'];
        for (var fr = 0; fr < 5; fr++) {
          ctx.fillStyle = fruits[fr];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(cx - 24 + fr * 11, h - 38 + fr * 3, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'shop_cafe_tables': {
        // Outdoor bistro table with pastel pink parasol
        ctx.strokeStyle = '#6f5848';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx, h - 14);
        ctx.lineTo(cx, 26);
        ctx.stroke();
        ctx.fillStyle = '#fff4df';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, h - 28, 20, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Parasol
        ctx.fillStyle = '#f295a8';
        ctx.beginPath();
        ctx.arc(cx, 38, 30, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        poly(ctx, [[cx, 8], [cx - 12, 38], [cx + 12, 38]], '#fff8ec', INK, 1.4);
        break;
      }

      // ==================== SHEET 4: 20 TREES, STALLS & PROPS ====================
      case 'tree_big_plaza': {
        // Lush iconic giant banyan tree at bottom right!
        ctx.fillStyle = '#8b5e3c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        poly(ctx, [[cx - 14, h - 12], [cx + 14, h - 12], [cx + 8, cy + 16], [cx - 8, cy + 16]], '#8b5e3c', INK, 2.2);
        drawFoliageCluster(ctx, cx, cy - 10, 56, ['#4e8f48', '#73b353', '#9fd164', '#cde67c']);
        // Tiny golden blossoms
        ctx.fillStyle = '#ffe578';
        for (var bf = 0; bf < 7; bf++) {
          ctx.beginPath();
          ctx.arc(cx - 32 + bf * 11, cy - 20 + (bf % 3) * 14, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'tree_street_1':
      case 'tree_street_2':
      case 'tree_play_left': {
        poly(ctx, [[cx - 7, h - 12], [cx + 7, h - 12], [cx + 4, cy + 12], [cx - 4, cy + 12]], '#8c6042', INK, 2);
        var tpal = k === 'tree_street_2'
          ? ['#5a9952', '#82bd5f', '#acd96e', '#d6ec86']
          : ['#4a8a55', '#68ab65', '#8ec776', '#b7e08e'];
        drawFoliageCluster(ctx, cx, cy - 6, 36, tpal);
        break;
      }

      case 'tree_street_3': {
        // Golden yellow ginkgo street tree!
        poly(ctx, [[cx - 7, h - 12], [cx + 7, h - 12], [cx + 4, cy + 12], [cx - 4, cy + 12]], '#84593c', INK, 2);
        drawFoliageCluster(ctx, cx, cy - 6, 36, ['#d99630', '#f0b63e', '#ffd35c', '#ffea8a']);
        break;
      }

      case 'tree_roof_potted': {
        isoBox(ctx, cx, h - 10, 14, 14, 16, '#d97a54', '#c26542', '#ab5636', 1.8);
        poly(ctx, [[cx - 4, h - 26], [cx + 4, h - 26], [cx + 3, cy + 4], [cx - 3, cy + 4]], '#7c553b', INK, 1.7);
        drawFoliageCluster(ctx, cx, cy - 8, 24, ['#4f914c', '#72b35a', '#99cf6b', '#bce382']);
        // Mini tangerines!
        ctx.fillStyle = '#ff8a2b';
        var or = [[-10, -8], [8, -14], [2, -2], [-4, -18]];
        for (var o = 0; o < or.length; o++) {
          ctx.beginPath();
          ctx.arc(cx + or[o][0], cy + or[o][1], 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'bush_flower_1':
      case 'bush_flower_2':
      case 'bush_flower_3': {
        drawFoliageCluster(ctx, cx, cy + 4, 24, ['#4c9253', '#70b363', '#99cf76', '#bfe68d']);
        var fcol = k === 'bush_flower_1' ? '#ff7a99' : (k === 'bush_flower_2' ? '#ffd24d' : '#ff9866');
        ctx.fillStyle = fcol;
        var fps = [[-12, 2], [0, -6], [12, 3], [-5, 9], [8, -4]];
        for (var f = 0; f < fps.length; f++) {
          ctx.beginPath();
          ctx.arc(cx + fps[f][0], cy + fps[f][1], 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'stall_drinks': {
        // Iced jelly / boba pushcart
        isoBox(ctx, cx, h - 16, 26, 20, 22, '#99dcd0', '#70bfb2', '#5ea89c', 2);
        isoAwning(ctx, cx - 28, h - 56, cx + 24, h - 46, 10, 7, '#64b8c8', '#fffaf0', 5);
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx - 10, h - 12, 6.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'stall_flowers': {
        isoBox(ctx, cx, h - 14, 28, 18, 18, '#e3b078', '#cf965c', '#ba814a', 1.9);
        var bq = ['#ff7d9e', '#ffd454', '#c592f2', '#ff9468'];
        for (var q = 0; q < 4; q++) {
          drawPottedPlant(ctx, cx - 18 + q * 12, h - 34 + q * 2, 0.72, bq[q]);
        }
        break;
      }

      case 'stall_snacks': {
        // Tanghulu & sizzling sausage street cart
        isoBox(ctx, cx, h - 14, 26, 20, 22, '#f2a463', '#df7649', '#c96238', 2);
        // Glass case + sausages
        isoBox(ctx, cx - 2, h - 36, 18, 14, 14, '#e6f7fa', '#d1eff5', '#bce4ed', 1.6);
        // Tanghulu red candied hawthorn skewers on stick!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + 16, h - 34);
        ctx.lineTo(cx + 22, h - 60);
        ctx.stroke();
        ctx.fillStyle = '#e03e38';
        for (var th = 0; th < 3; th++) {
          ctx.beginPath();
          ctx.arc(cx + 18 + th * 1.6, h - 46 - th * 5.5, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'prop_vending_machine': {
        isoBox(ctx, cx, h - 12, 18, 22, 46, '#64a2d9', '#eef5fc', '#4e8cc4', 2);
        // Glass drink shelves
        isoWindow(ctx, cx - 14, h - 52, 14, 24, 'left', '#d8f4ff');
        // Colored drink cans
        var cans = ['#ef6f6c', '#ffd166', '#7ecbb3'];
        for (var cn = 0; cn < 3; cn++) {
          ctx.fillStyle = cans[cn];
          ctx.fillRect(cx - 11 + cn * 4, h - 44 + cn * 1.5, 3, 6);
        }
        break;
      }

      case 'prop_mailbox': {
        // Classic vintage Chinese green cylindrical postbox!
        ctx.fillStyle = '#3a8c5c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        rr(ctx, cx - 12, 20, 24, 42, 8);
        ctx.fill();
        ctx.stroke();
        // Top cap
        ctx.fillStyle = '#4aa670';
        ctx.beginPath();
        ctx.ellipse(cx, 22, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Yellow mail slot
        rr(ctx, cx - 7, 30, 14, 4, 2);
        ctx.fillStyle = '#ffd452';
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'prop_fire_hydrant': {
        ctx.fillStyle = '#df4c44';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        rr(ctx, cx - 9, 24, 18, 30, 5);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, 24, 10, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(cx - 14, 30, 5, 7);
        ctx.strokeRect(cx - 14, 30, 5, 7);
        ctx.fillRect(cx + 9, 30, 5, 7);
        ctx.strokeRect(cx + 9, 30, 5, 7);
        break;
      }

      case 'prop_boxes_stack': {
        isoBox(ctx, cx - 12, h - 12, 16, 16, 16, '#e3b57d', '#cf9d63', '#ba8952', 1.8);
        isoBox(ctx, cx + 12, h - 18, 14, 14, 14, '#79b8d9', '#5fa2c7', '#4d8db0', 1.8);
        isoBox(ctx, cx - 4, h - 28, 13, 13, 13, '#edd09e', '#d9b57c', '#c7a065', 1.7);
        break;
      }

      case 'prop_cones_pile': {
        var cpos = [[-16, 8], [2, 14], [18, 4]];
        for (var cp = 0; cp < cpos.length; cp++) {
          var ox = cx + cpos[cp][0];
          var oy = cy + cpos[cp][1];
          poly(ctx, [[ox - 9, oy + 6], [ox + 9, oy + 6], [ox, oy - 14]], '#f2782e', INK, 1.8);
          poly(ctx, [[ox - 5, oy - 1], [ox + 5, oy - 1], [ox + 3, oy - 6], [ox - 3, oy - 6]], '#fff', false);
        }
        break;
      }

      case 'prop_bike_rack': {
        var bcols = ['#f2b830', '#58b89b'];
        for (var bk = 0; bk < 2; bk++) {
          var bx = cx - 14 + bk * 26;
          var by = cy + 6 - bk * 8;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(bx - 12, by + 10, 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx + 12, by + 4, 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = bcols[bk];
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(bx - 12, by + 10);
          ctx.lineTo(bx, by - 4);
          ctx.lineTo(bx + 12, by + 4);
          ctx.moveTo(bx + 12, by + 4);
          ctx.lineTo(bx + 10, by - 10);
          ctx.stroke();
        }
        break;
      }

      case 'prop_guitar_window': {
        isoSignText(ctx, cx, cy, 56, 48, 0.2, '#ffefc8', '#8a593c', '', '#fff', 12);
        // Cute mini acoustic guitar displayed inside!
        ctx.save();
        ctx.translate(cx, cy + 2);
        ctx.rotate(0.25);
        ctx.fillStyle = '#df8d44';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 7, 9, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -3, 6.5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c3822';
        ctx.fillRect(-2, -20, 4, 18);
        ctx.beginPath();
        ctx.arc(0, 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'prop_pigeons_roof': {
        for (var pg = 0; pg < 2; pg++) {
          var px = cx - 12 + pg * 24;
          var py = cy + 6 - pg * 6;
          ctx.fillStyle = pg === 0 ? '#f7f5f0' : '#cfd7df';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.ellipse(px, py, 10, 7, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(px - 8, py - 6, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f2a43a';
          poly(ctx, [[px - 13, py - 6], [px - 17, py - 4], [px - 13, py - 2]], '#f2a43a', INK, 1.1);
        }
        break;
      }

      // ==================== SHEET 5: 20 LIVING RESIDENTS & PETS ====================
      case 'char_big_orange_cat': {
        drawCuteCat(ctx, cx + 6, cy + 2, '#f5a54a', '#c96722', 'sprawl', 1.15);
        break;
      }

      case 'char_cat_quilt': {
        drawCuteCat(ctx, cx, cy + 2, '#fffaf2', '#ead9c5', 'curl', 1.05);
        break;
      }

      case 'char_cat_milktea': {
        drawCuteCat(ctx, cx, cy + 2, '#fff7ed', '#e88b43', 'sit', 0.95);
        break;
      }

      case 'char_cat_play': {
        drawCuteCat(ctx, cx, cy + 2, '#2f2930', null, 'sit', 0.95);
        break;
      }

      case 'char_dog_corgi': {
        ctx.save();
        ctx.translate(cx, cy + 4);
        ctx.fillStyle = '#e99a4c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(2, 4, 15, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cute fluffy white butt & legs
        ctx.fillStyle = '#fff9f0';
        ctx.beginPath();
        ctx.arc(14, 3, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Head
        ctx.fillStyle = '#e99a4c';
        ctx.beginPath();
        ctx.arc(-11, -4, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Big perky corgi ears
        poly(ctx, [[-18, -10], [-20, -22], [-11, -13]], '#e99a4c', INK, 1.8);
        poly(ctx, [[-10, -13], [-3, -22], [-2, -10]], '#e99a4c', INK, 1.8);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(-14, -4, 1.6, 0, Math.PI * 2);
        ctx.arc(-8, -4, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff859d';
        ctx.beginPath();
        ctx.arc(-11, 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'char_worker_1': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#f28735', pants: '#415572', helmet: true, rightArmX: 16, rightArmY: -12 });
        // Red command flag in raised hand
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + 16, cy);
        ctx.lineTo(cx + 18, cy - 18);
        ctx.stroke();
        poly(ctx, [[cx + 18, cy - 18], [cx + 30, cy - 14], [cx + 18, cy - 9]], '#e64d45', INK, 1.5);
        break;
      }

      case 'char_worker_2': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#5685b8', pants: '#3b4a62', helmet: true });
        // Red toolbox
        rr(ctx, cx + 10, cy + 12, 14, 10, 2);
        ctx.fillStyle = '#d94d45';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }

      case 'char_delivery': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#ffd038', pants: '#3d4654', cap: '#ffd038', bag: '#ff8a5b' });
        break;
      }

      case 'char_shopper_mom': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#e87f8e', dress: true, bun: true, bag: '#f5a649' });
        break;
      }

      case 'char_couple_cafe': {
        drawCutePerson(ctx, cx - 14, cy + 12, { shirt: '#7ca8d6', pants: '#495668', scale: 0.92, drink: true });
        drawCutePerson(ctx, cx + 14, cy + 12, { shirt: '#f5a4b8', dress: true, bun: true, scale: 0.9 });
        break;
      }

      case 'char_barber_guest': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#6ec4ad', pants: '#3d4959', hair: '#d97c3c' });
        break;
      }

      case 'char_milktea_girl': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#ffa6be', dress: true, hair: '#5a3a2e', drink: true });
        break;
      }

      case 'char_chicken_boy': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#f2a449', pants: '#4d607a', cap: '#e65b4f', bag: '#ffe299' });
        break;
      }

      case 'char_grandpa_tea': {
        drawCutePerson(ctx, cx, cy + 12, { shirt: '#f0eadb', pants: '#6d6257', hair: '#d4d0cc', fan: true });
        break;
      }

      case 'char_kid_slide': {
        drawCutePerson(ctx, cx, cy + 10, { shirt: '#ff8278', pants: '#5c8ed6', scale: 0.78, leftArmX: -14, leftArmY: -12, rightArmX: 14, rightArmY: -12 });
        break;
      }

      case 'char_kid_climb': {
        drawCutePerson(ctx, cx, cy + 10, { shirt: '#7ecbb3', pants: '#e39a4b', scale: 0.78, leftArmX: -12, leftArmY: -14, rightArmX: 12, rightArmY: -10 });
        break;
      }

      case 'char_kid_balloon': {
        drawCutePerson(ctx, cx - 4, cy + 14, { shirt: '#ffd25c', dress: true, scale: 0.78, balloon: '#ff7d9d' });
        break;
      }

      case 'char_mom_stroller': {
        drawCutePerson(ctx, cx - 12, cy + 10, { shirt: '#99b8e6', dress: true, bun: true, scale: 0.92 });
        // Cute baby stroller
        ctx.fillStyle = '#f59ab3';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx + 16, cy + 8, 12, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        rr(ctx, cx + 6, cy + 8, 22, 10, 4);
        ctx.fillStyle = '#fff5e8';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx + 10, cy + 21, 4, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy + 21, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'char_cyclist': {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(cx - 14, cy + 18, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 16, cy + 14, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e56852';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy + 18);
        ctx.lineTo(cx, cy + 4);
        ctx.lineTo(cx + 16, cy + 14);
        ctx.stroke();
        drawCutePerson(ctx, cx, cy + 4, { shirt: '#6ba892', pants: '#455060', cap: '#527eb5', scale: 0.8 });
        break;
      }

      case 'char_balcony_girl': {
        drawCutePerson(ctx, cx - 4, cy + 12, { shirt: '#a8d69a', dress: true, bun: true, scale: 0.88 });
        // Tiny watering can
        rr(ctx, cx + 10, cy + 4, 11, 9, 3);
        ctx.fillStyle = '#6ec6d9';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        break;
      }

      // ==================== FLAGSHIP ADDITIONS: 24 NEW STORYTELLING STICKERS ====================
      case 'bldg_newsstand': {
        isoBox(ctx, cx + 4, h - 18, 58, 56, 78, '#4e9673', '#f5ebd8', '#e5d5bc', 2.1);
        isoBox(ctx, cx + 4, h - 96, 63, 61, 14, '#3a7e5e', '#2e6b4f', '#4a9270', 2);
        isoWindow(ctx, cx - 44, h - 78, 38, 34, 'left', '#fff3c8');
        // Colorful magazines displayed on counter rack
        var mags = ['#eb635a', '#ffd24d', '#5c9be0', '#84c973'];
        for (var mg = 0; mg < 4; mg++) {
          ctx.fillStyle = mags[mg];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.1;
          ctx.fillRect(cx - 42 + mg * 9, h - 54 + mg * 4, 7, 10);
          ctx.strokeRect(cx - 42 + mg * 9, h - 54 + mg * 4, 7, 10);
        }
        isoSignText(ctx, cx + 4, h - 114, 68, 22, -0.2, '#2e6b4f', INK, '老街报刊亭', '#ffe89e', 11.5);
        break;
      }

      case 'roof_greenhouse': {
        isoBox(ctx, cx, h - 18, 66, 62, 54, '#d9f4f2', '#c8ecee', '#b2e0e4', 2);
        // Glasshouse pitched translucent roof
        poly(ctx, [[cx - 66, h - 104], [cx, h - 72], [cx + 62, h - 102], [cx - 4, h - 134]], '#e4f9f7', '#5a9488', 2);
        // Greenhouse mullions
        ctx.strokeStyle = '#5a9488';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 33, h - 88); ctx.lineTo(cx - 33, h - 36);
        ctx.moveTo(cx + 31, h - 87); ctx.lineTo(cx + 31, h - 35);
        ctx.stroke();
        // Lush potted plants visible inside greenhouse!
        drawPottedPlant(ctx, cx - 34, h - 50, 0.72, '#ff8aa5');
        drawPottedPlant(ctx, cx - 4, h - 38, 0.78, '#ffd452');
        drawPottedPlant(ctx, cx + 28, h - 52, 0.72, '#c592f2');
        break;
      }

      case 'deco_string_lights': {
        // Hanging catenary string of colorful fairy lights across street
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(14, 18);
        ctx.quadraticCurveTo(cx, h - 14, w - 14, 16);
        ctx.stroke();
        var lCols = ['#ffe066', '#ff8fa8', '#8ce0cf', '#ffb866', '#b8a6ff', '#ffe066', '#ff8fa8'];
        for (var li = 0; li < lCols.length; li++) {
          var u = (li + 1) / (lCols.length + 1);
          var lx = 14 + (w - 28) * u;
          var ly = (1 - u) * (1 - u) * 18 + 2 * (1 - u) * u * (h - 14) + u * u * 16;
          ctx.fillStyle = lCols[li];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(lx, ly + 7, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'sign_notice_board': {
        // Two wooden support posts + pitched mini roof + corkboard flyers
        ctx.strokeStyle = '#6f4b34';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(24, h - 12); ctx.lineTo(24, 24);
        ctx.moveTo(w - 24, h - 12); ctx.lineTo(w - 24, 24);
        ctx.stroke();
        rr(ctx, 18, 22, w - 36, 48, 5);
        ctx.fillStyle = '#d9a973';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Pinned notes & lost-cat flyer
        var notes = [[26, 30, 18, 16, '#fff8dc'], [50, 28, 20, 18, '#ffd6e0'], [74, 32, 14, 15, '#d6f0ff'], [30, 50, 22, 14, '#e6f5cc']];
        for (var ni = 0; ni < notes.length; ni++) {
          ctx.fillStyle = notes[ni][4];
          ctx.fillRect(notes[ni][0], notes[ni][1], notes[ni][2], notes[ni][3]);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.1;
          ctx.strokeRect(notes[ni][0], notes[ni][1], notes[ni][2], notes[ni][3]);
        }
        poly(ctx, [[12, 24], [cx, 10], [w - 12, 24]], '#5a9478', INK, 2);
        break;
      }

      case 'sign_boba_mascot': {
        // Giant smiling bubble-tea cup mascot standee!
        poly(ctx, [[cx - 24, 34], [cx + 24, 34], [cx + 18, h - 14], [cx - 18, h - 14]], '#f7d59c', INK, 2.2);
        // Straw
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(cx + 4, 34); ctx.lineTo(cx + 12, 12);
        ctx.stroke();
        ctx.strokeStyle = '#eb635a';
        ctx.lineWidth = 5;
        ctx.stroke();
        // Lid dome
        ctx.fillStyle = '#fff7e8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, 34, 26, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tapioca pearls at bottom
        ctx.fillStyle = '#3a2822';
        for (var bp = 0; bp < 5; bp++) {
          ctx.beginPath();
          ctx.arc(cx - 12 + bp * 6, h - 22 + (bp % 2) * 3, 3.3, 0, Math.PI * 2);
          ctx.fill();
        }
        // Cute kawaii face
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx - 7, 58, 2.3, 0, Math.PI * 2);
        ctx.arc(cx + 7, 58, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,130,150,0.55)';
        ctx.beginPath();
        ctx.arc(cx - 12, 62, 3, 0, Math.PI * 2);
        ctx.arc(cx + 12, 62, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, 62, 4, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        break;
      }

      case 'roof_water_tower': {
        // Steel tripod legs
        ctx.strokeStyle = '#5e6670';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 20, h - 12); ctx.lineTo(cx - 12, 62);
        ctx.moveTo(cx + 20, h - 12); ctx.lineTo(cx + 12, 62);
        ctx.moveTo(cx, h - 10); ctx.lineTo(cx, 64);
        ctx.stroke();
        // Sky-blue cylindrical tank
        rr(ctx, cx - 22, 26, 44, 42, 8);
        ctx.fillStyle = '#7ec0e6';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
        // Conical lid
        poly(ctx, [[cx - 25, 28], [cx, 12], [cx + 25, 28]], '#5a9ec9', INK, 2);
        // Horizontal metal bands
        ctx.strokeStyle = '#487ea3';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 22, 40); ctx.lineTo(cx + 22, 40);
        ctx.moveTo(cx - 22, 54); ctx.lineTo(cx + 22, 54);
        ctx.stroke();
        break;
      }

      case 'roof_antenna_tv': {
        ctx.strokeStyle = '#5c6068';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 18);
        ctx.moveTo(cx - 22, 32); ctx.lineTo(cx + 22, 22);
        ctx.moveTo(cx - 16, 46); ctx.lineTo(cx + 16, 38);
        ctx.moveTo(cx - 14, h - 12); ctx.lineTo(cx + 14, h - 12);
        ctx.stroke();
        // Cute weathervane rooster silhouette + red blinking beacon tip
        ctx.fillStyle = '#e55c4d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'sign_arcade_neon': {
        isoSignText(ctx, cx, cy, 94, 42, -0.18, '#3d3066', '#ff8fd0', '电玩城', '#7ef7ff', 16);
        // Tiny neon star accents
        ctx.fillStyle = '#ffe566';
        ctx.beginPath();
        ctx.arc(cx - 34, cy - 10, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 34, cy + 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'prop_claw_machine': {
        // Pastel pink neon arcade claw machine!
        isoBox(ctx, cx, h - 14, 24, 24, 68, '#ff9ec4', '#ffb8d4', '#e882ad', 2);
        // Glass plushie showcase window
        isoWindow(ctx, cx - 20, h - 76, 18, 32, 'left', '#e8fbff');
        isoWindow(ctx, cx + 4, h - 76, 18, 32, 'right', '#fff5fc');
        // Tiny colorful plushies piled inside
        var plCols = ['#ffd25c', '#7fd8c8', '#ff8aa5', '#b8a6ff'];
        for (var pl = 0; pl < 4; pl++) {
          ctx.fillStyle = plCols[pl];
          ctx.beginPath();
          ctx.arc(cx - 14 + pl * 5, h - 48 + (pl % 2) * 3, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // Joystick & prize chute
        ctx.fillStyle = '#ffd152';
        ctx.beginPath();
        ctx.arc(cx - 10, h - 34, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'const_road_roller': {
        // Heavy front steel roller drum
        ctx.fillStyle = '#737a82';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(cx - 26, h - 24, 22, 16, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rear rubber tire
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx + 26, h - 32, 12, 0, Math.PI * 2);
        ctx.fill();
        // Orange body & canopy
        isoBox(ctx, cx + 10, h - 34, 28, 24, 24, '#f5983b', '#e87e2c', '#cf6b20', 2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + 2, h - 58); ctx.lineTo(cx + 2, h - 80);
        ctx.moveTo(cx + 22, h - 66); ctx.lineTo(cx + 22, h - 86);
        ctx.stroke();
        poly(ctx, [[cx - 6, h - 78], [cx + 12, h - 72], [cx + 30, h - 84], [cx + 12, h - 92]], '#ffd046', INK, 2);
        break;
      }

      case 'play_carousel': {
        // Circular wooden deck base
        ctx.fillStyle = '#f2c882';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(cx, h - 22, 54, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Brass poles + mini pastel horses
        var hCols = ['#fff8ee', '#ff9bb8', '#8ad4e8'];
        for (var hi = 0; hi < 3; hi++) {
          var hx = cx - 28 + hi * 28;
          ctx.strokeStyle = '#d4a23a';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(hx, h - 22); ctx.lineTo(hx, 44);
          ctx.stroke();
          ctx.fillStyle = hCols[hi];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(hx, h - 46 - (hi % 2) * 8, 11, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Rainbow striped tent canopy
        poly(ctx, [[cx - 56, 48], [cx, 12], [cx + 56, 48]], '#ef6c64', INK, 2.2);
        poly(ctx, [[cx - 26, 48], [cx, 12], [cx + 26, 48]], '#ffd866', INK, 1.8);
        poly(ctx, [[cx - 10, 48], [cx, 12], [cx + 10, 48]], '#7ecbb3', INK, 1.6);
        break;
      }

      case 'prop_stone_lions': {
        // Pair of cute miniature carved stone lion bollards
        for (var sl = 0; sl < 2; sl++) {
          var sx = cx - 22 + sl * 44;
          var sy = cy + 6 - sl * 8;
          isoBox(ctx, sx, sy + 20, 14, 14, 12, '#d4cdc2', '#bfb7aa', '#aba396', 1.7);
          ctx.fillStyle = '#ddd6ca';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(sx, sy - 4, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(sx - 3.5, sy - 5, 1.5, 0, Math.PI * 2);
          ctx.arc(sx + 3.5, sy - 5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'stall_cotton_candy': {
        isoBox(ctx, cx, h - 18, 24, 18, 20, '#ffcce0', '#f5a3c4', '#e38ab0', 1.9);
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx - 12, h - 14, 7, 0, Math.PI * 2);
        ctx.fill();
        // Three pastel fluffy cotton candy clouds on sticks
        var ccCols = ['#ffb3cc', '#a8e6ff', '#ffe68a'];
        var ccPos = [[-16, -54], [0, -64], [16, -52]];
        for (var cc = 0; cc < 3; cc++) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx + ccPos[cc][0], h - 38);
          ctx.lineTo(cx + ccPos[cc][0], h + ccPos[cc][1]);
          ctx.stroke();
          ctx.fillStyle = ccCols[cc];
          ctx.beginPath();
          ctx.arc(cx + ccPos[cc][0], h + ccPos[cc][1] - 6, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'stall_sweet_potato': {
        // Classic roasted sweet-potato iron barrel stove!
        rr(ctx, cx - 22, 32, 44, 52, 8);
        ctx.fillStyle = '#5a5554';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
        // Glowing coal vent at bottom
        rr(ctx, cx - 10, 66, 20, 12, 4);
        ctx.fillStyle = '#ff7b2e';
        ctx.fill();
        ctx.stroke();
        // Top rim with roasted golden-purple sweet potatoes!
        ctx.fillStyle = '#736d6b';
        ctx.beginPath();
        ctx.ellipse(cx, 32, 23, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        var yams = [[-10, 28, -0.3], [6, 26, 0.25], [12, 32, -0.1]];
        for (var ym = 0; ym < 3; ym++) {
          ctx.fillStyle = ym === 1 ? '#f2a449' : '#9c4b5a';
          ctx.beginPath();
          ctx.ellipse(cx + yams[ym][0], yams[ym][1], 9, 5, yams[ym][2], 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'stall_jianbing': {
        // Breakfast jianbing tricycle cart
        isoBox(ctx, cx + 6, h - 18, 28, 20, 22, '#f5d28c', '#e6a856', '#d19242', 2);
        // Round black cast-iron griddle pan on top with golden crepe!
        ctx.fillStyle = '#3d3836';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx + 4, h - 46, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.ellipse(cx + 4, h - 46, 11, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wheels
        ctx.fillStyle = '#3d3735';
        ctx.beginPath();
        ctx.arc(cx - 24, h - 16, 8, 0, Math.PI * 2);
        ctx.arc(cx + 18, h - 16, 8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'tree_sakura': {
        poly(ctx, [[cx - 7, h - 12], [cx + 7, h - 12], [cx + 4, cy + 12], [cx - 4, cy + 12]], '#7a5244', INK, 2);
        drawFoliageCluster(ctx, cx, cy - 8, 37, ['#e688a4', '#f7a8c0', '#ffc4d6', '#ffe3ec']);
        break;
      }

      case 'bush_hydrangea': {
        drawFoliageCluster(ctx, cx, cy + 4, 24, ['#4b8e60', '#69ad74', '#8cc98c', '#b4e0a8']);
        var hyCols = ['#7ea8f5', '#a68ef5', '#9cc8ff', '#c5a8f7'];
        var hyPos = [[-13, 0], [0, -7], [13, 1], [-4, 8]];
        for (var hy = 0; hy < 4; hy++) {
          ctx.fillStyle = hyCols[hy];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx + hyPos[hy][0], cy + hyPos[hy][1], 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'prop_bus_stop': {
        // Retro community bus stop shelter + green bench + timetable sign
        ctx.strokeStyle = '#4e756a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(22, h - 14); ctx.lineTo(22, 26);
        ctx.moveTo(w - 22, h - 14); ctx.lineTo(w - 22, 26);
        ctx.stroke();
        // Translucent back glass & route map
        rr(ctx, 26, 30, w - 52, 46, 4);
        ctx.fillStyle = 'rgba(215, 242, 248, 0.85)';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Bench inside shelter
        rr(ctx, 32, h - 30, w - 64, 10, 3);
        ctx.fillStyle = '#cf8c54';
        ctx.fill();
        ctx.stroke();
        // Slanted roof + round bus sign
        poly(ctx, [[12, 28], [w - 12, 28], [w - 18, 16], [18, 16]], '#4a8c74', INK, 2);
        ctx.fillStyle = '#ffd152';
        ctx.beginPath();
        ctx.arc(w - 18, 42, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'char_cat_calico_ac': {
        // Sleeping calico cat curled on AC unit!
        drawCuteCat(ctx, cx + 2, cy + 4, '#fff8ef', '#e88b43', 'curl', 0.96);
        // Cute calico dark patch
        ctx.fillStyle = '#3d3430';
        ctx.beginPath();
        ctx.ellipse(cx + 8, cy + 4, 5, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'char_kitten_box': {
        // Cute cardboard box with curious orange kitten peeking out!
        isoBox(ctx, cx, h - 10, 22, 22, 22, '#d49e66', '#e3b078', '#c79058', 1.9);
        drawCuteCat(ctx, cx, cy - 2, '#f5a54a', '#c96722', 'sit', 0.78);
        break;
      }

      case 'char_cat_flowerpot': {
        // Terracotta flower pot with striped tabby cat nestled inside!
        poly(ctx, [[cx - 18, cy + 4], [cx + 18, cy + 4], [cx + 13, h - 10], [cx - 13, h - 10]], '#cf6f4a', INK, 2);
        poly(ctx, [[cx - 21, cy - 2], [cx + 21, cy - 2], [cx + 19, cy + 5], [cx - 19, cy + 5]], '#e28862', INK, 1.8);
        drawCuteCat(ctx, cx, cy - 6, '#c29b74', '#6e523a', 'sit', 0.78);
        break;
      }

      case 'char_cat_tuxedo': {
        // Black-and-white tuxedo cat perched on cafe awning!
        drawCuteCat(ctx, cx, cy + 4, '#2f2930', '#ffffff', 'curl', 0.95);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx - 8, cy + 6, 4.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'char_grandma_poodle': {
        drawCutePerson(ctx, cx - 14, cy + 12, { shirt: '#b68cd9', dress: true, hair: '#dcdad6', bun: true, scale: 0.92 });
        // Leash line
        ctx.strokeStyle = '#e56862';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 2, cy + 14);
        ctx.quadraticCurveTo(cx + 8, cy + 20, cx + 16, cy + 14);
        ctx.stroke();
        // Fluffy white poodle!
        ctx.fillStyle = '#fffbf4';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx + 22, cy + 16, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 16, cy + 8, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(cx + 14, cy + 8, 1.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'char_street_musician': {
        drawCutePerson(ctx, cx - 2, cy + 12, { shirt: '#e88b54', pants: '#45546b', cap: '#6c5244', scale: 0.94 });
        // Acoustic guitar held across chest!
        ctx.save();
        ctx.translate(cx + 4, cy + 10);
        ctx.rotate(-0.45);
        ctx.fillStyle = '#df8d44';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 4, 8, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c3822';
        ctx.fillRect(-1.8, -14, 3.6, 14);
        ctx.restore();
        break;
      }

      default: {
        rr(ctx, 8, 8, w - 16, h - 16, 10);
        ctx.fillStyle = '#f5d29c';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // --- Live Animated Overlay Effects when a Zone Wakes Up! ---
  function drawStickerLiveOverlay(ctx, def, placed, t, timeMode, weather) {
    var anim = def.animType;
    var isNight = timeMode === 'night';
    var isDusk = timeMode === 'dusk';
    if (!anim && !((isNight || isDusk) && def.nightGlow)) return;
    var x = placed.x;
    var y = placed.y;

    ctx.save();
    ctx.translate(x, y);

    if (anim === 'excavator') {
      // True articulated animated yellow excavator boom + stick + toothed bucket scooping dirt & tossing arc dirt clods!
      var cycle = (t * 1.45) % (Math.PI * 2);
      var boomAng = -2.28 + Math.sin(cycle) * 0.24;
      var stickAng = 1.98 + Math.sin(cycle - 0.6) * 0.34;
      var bucketAng = 1.15 + Math.sin(cycle - 1.1) * 0.55;

      var sx = -8, sy = 14;
      var jx = sx + Math.cos(boomAng) * 48;
      var jy = sy + Math.sin(boomAng) * 48;
      var bx = jx + Math.cos(stickAng) * 44;
      var by = jy + Math.sin(stickAng) * 44;

      // Glowing amber roof strobe beacon
      var blink = 0.4 + 0.6 * Math.abs(Math.sin(t * 7));
      ctx.fillStyle = 'rgba(255, 198, 56, ' + blink.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(14, -44, 6 + blink * 5, 0, Math.PI * 2);
      ctx.fill();

      // Articulated yellow boom + stick
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(jx, jy); ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = '#ffd146';
      ctx.lineWidth = 9.5;
      ctx.stroke();

      // Telescoping silver hydraulic piston
      ctx.strokeStyle = '#e4eef5';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - 10);
      ctx.lineTo((sx + jx) * 0.52, (sy + jy) * 0.52 + 4);
      ctx.stroke();

      // Joint pins
      ctx.fillStyle = '#474342';
      ctx.beginPath();
      ctx.arc(jx, jy, 4, 0, Math.PI * 2);
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Articulated steel toothed bucket scooping dirt
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(bucketAng);
      poly(ctx, [[0, 0], [-18, 8], [-12, 22], [6, 14]], '#5a5552', INK, 2);
      // Bucket steel teeth
      ctx.strokeStyle = '#d9dfe6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 10); ctx.lineTo(-22, 13);
      ctx.moveTo(-14, 15); ctx.lineTo(-20, 18);
      ctx.moveTo(-12, 20); ctx.lineTo(-17, 23);
      ctx.stroke();
      // Scooped dirt mound inside bucket during lift phase
      if (Math.sin(cycle) < 0.3) {
        ctx.fillStyle = '#8b623f';
        ctx.beginPath();
        ctx.arc(-8, 12, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Tossed parabolic arc dirt clods + rising dust puffs!
      for (var d = 0; d < 4; d++) {
        var ph = (t * 0.95 + d * 0.25) % 1;
        var cx2 = bx - 8 - ph * (24 + d * 7);
        var cy2 = by + 10 - Math.sin(ph * Math.PI) * (26 + d * 6) + ph * 14;
        ctx.fillStyle = d % 2 === 0 ? '#7a5232' : '#a87d52';
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.92;
        ctx.beginPath();
        ctx.arc(cx2, cy2, 2.8 + (d % 2) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'barber_pole') {
      // Live continuously scrolling red-white-blue stripes on the barber pole
      ctx.save();
      rr(ctx, 29, -11, 14, 42, 7);
      ctx.clip();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(29, -11, 14, 42);
      var shift = (t * 28) % 24;
      for (var s = -28; s < 64; s += 12) {
        ctx.fillStyle = (Math.floor(s / 12) % 2 === 0) ? '#e64d4d' : '#3a79d1';
        poly(ctx, [[26, -12 + s + shift], [46, -22 + s + shift], [46, -16 + s + shift], [26, -6 + s + shift]], ctx.fillStyle, false);
      }
      ctx.restore();
    } else if (anim === 'beacon' || anim === 'roof_blink') {
      var bx2 = anim === 'roof_blink' ? 0 : 26;
      var by2 = anim === 'roof_blink' ? -def.h * 0.42 : -26;
      var a = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 6.2), 2);
      var rg = ctx.createRadialGradient(bx2, by2, 2, bx2, by2, 18);
      rg.addColorStop(0, anim === 'roof_blink' ? ('rgba(255, 110, 96, ' + a.toFixed(2) + ')') : ('rgba(255, 224, 96, ' + a.toFixed(2) + ')'));
      rg.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(bx2, by2, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (anim === 'fryer') {
      // Sizzling golden oil bubbles + fragrant rising steam curls!
      for (var ob = 0; ob < 5; ob++) {
        var bp = (t * 2.2 + ob * 0.21) % 1;
        var ox = -46 + ob * 7 + Math.sin(t * 6 + ob) * 2;
        var oy = 32 + ob * 3 - bp * 16;
        ctx.fillStyle = 'rgba(255, 224, 96, ' + ((1 - bp) * 0.85).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(ox, oy, 2.4 + (1 - bp) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (var sm0 = 0; sm0 < 3; sm0++) {
        var sp0 = (t * 0.6 + sm0 * 0.33) % 1;
        ctx.strokeStyle = 'rgba(255, 250, 236, ' + ((1 - sp0) * 0.68).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-34 + sm0 * 10 + Math.sin(t * 2.5 + sm0) * 4, 16 - sp0 * 30, 4 + sp0 * 5, 0.2, Math.PI * 1.4);
        ctx.stroke();
      }
    } else if (anim === 'steam') {
      for (var sm = 0; sm < 3; sm++) {
        var sp = (t * 0.55 + sm * 0.33) % 1;
        var sx3 = -10 + sm * 10 + Math.sin(t * 2.4 + sm * 2) * 5;
        var sy3 = -10 - sp * 30;
        ctx.strokeStyle = 'rgba(255, 252, 244, ' + ((1 - sp) * 0.7).toFixed(2) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx3, sy3, 4 + sp * 5, 0.2, Math.PI * 1.4);
        ctx.stroke();
      }
    } else if (anim === 'fairy_lights') {
      // Twinkling string fairy lights across street (extra radiant at dusk/night!)
      var flCols = ['#ffe066', '#ff8fa8', '#8ce0cf', '#ffb866', '#b8a6ff', '#ffe066', '#ff8fa8'];
      var glowBase = isNight ? 0.72 : (isDusk ? 0.52 : 0.25);
      for (var fi = 0; fi < flCols.length; fi++) {
        var u = (fi + 1) / (flCols.length + 1);
        var flx = -def.w * 0.5 + 14 + (def.w - 28) * u;
        var fly = -def.h * 0.5 + ((1 - u) * (1 - u) * 18 + 2 * (1 - u) * u * (def.h - 14) + u * u * 16) + 7;
        var tw = 0.45 + 0.55 * Math.sin(t * 4.2 + fi * 1.3);
        var fg = ctx.createRadialGradient(flx, fly, 2, flx, fly, 16 + tw * 10);
        fg.addColorStop(0, flCols[fi]);
        fg.addColorStop(1, 'rgba(255, 224, 140, 0)');
        ctx.globalAlpha = glowBase * tw;
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(flx, fly, 16 + tw * 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'cat_tail') {
      // Gently wagging cat tail arc + floating musical purr note
      var wag = Math.sin(t * 3.8 + x * 0.05) * 8;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12, 8);
      ctx.quadraticCurveTo(22 + wag * 0.5, 2, 18 + wag, -8);
      ctx.stroke();
      ctx.strokeStyle = '#f5a54a';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      var hp = (t * 0.45) % 1;
      if (hp < 0.7) {
        ctx.globalAlpha = Math.sin((hp / 0.7) * Math.PI) * 0.85;
        ctx.fillStyle = '#ff859d';
        ctx.font = '700 13px sans-serif';
        ctx.fillText('♪', 24 + Math.sin(t * 3) * 4, -22 - hp * 20);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'cat_zzz') {
      for (var z = 0; z < 2; z++) {
        var zp = (t * 0.4 + z * 0.5) % 1;
        ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.85;
        ctx.fillStyle = '#5c4b6e';
        ctx.font = '800 ' + (10 + z * 3) + 'px sans-serif';
        ctx.fillText('Z', 6 + zp * 14, -10 - zp * 22);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'neon_glow' || anim === 'claw_machine' || anim === 'carousel' || anim === 'boba_bounce') {
      var glowAlpha = isNight ? 0.44 : (isDusk ? 0.26 : 0.14);
      var pulse = glowAlpha * (0.8 + 0.2 * Math.sin(t * 3.5));
      var ng = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
      ng.addColorStop(0, 'rgba(255, 195, 215, ' + pulse.toFixed(2) + ')');
      ng.addColorStop(1, 'rgba(255, 195, 215, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
      if (anim === 'claw_machine') {
        var clawX = -12 + Math.sin(t * 1.8) * 6;
        ctx.strokeStyle = '#5a6674';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(clawX, -18);
        ctx.lineTo(clawX, -6 + Math.abs(Math.sin(t * 1.8)) * 8);
        ctx.stroke();
      }
    } else if (anim === 'slide_sparkle') {
      // Animated happy child sliding down the mushroom slide chute in a joyful loop!
      var sl = (t * 0.62) % 1;
      var kx = 14 + sl * 42;
      var ky = 6 + sl * 34 - Math.sin(sl * Math.PI) * 4;
      ctx.globalAlpha = Math.sin(Math.min(1, sl * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - sl) * 5) * Math.PI * 0.5);
      // Tiny sliding child
      ctx.fillStyle = '#ff7d74';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(kx, ky, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe2c8';
      ctx.beginPath();
      ctx.arc(kx - 2, ky - 7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Trailing golden sparkle
      ctx.fillStyle = '#ffe878';
      ctx.beginPath();
      ctx.arc(kx - 8, ky - 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (anim === 'balloon_bob') {
      var bp2 = (t * 0.6) % 1;
      ctx.fillStyle = 'rgba(255, 232, 165, ' + (Math.sin(bp2 * Math.PI) * 0.8).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(Math.sin(t * 2) * 14, -36 - bp2 * 18, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (anim === 'music_notes') {
      for (var mn = 0; mn < 2; mn++) {
        var mp = (t * 0.55 + mn * 0.5) % 1;
        ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.9;
        ctx.fillStyle = mn === 0 ? '#f28c54' : '#7ea8e0';
        ctx.font = '800 13px sans-serif';
        ctx.fillText(mn === 0 ? '♪' : '♫', 12 + Math.sin(t * 3 + mn) * 7, -14 - mp * 26);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'leaf_fall') {
      for (var lf = 0; lf < 3; lf++) {
        var lp = (t * 0.35 + lf * 0.33) % 1;
        ctx.fillStyle = def.id === 'tree_sakura' ? '#ffb8ce' : (lf % 2 === 0 ? '#a8d968' : '#ffd866');
        ctx.globalAlpha = Math.sin(lp * Math.PI) * 0.8;
        ctx.beginPath();
        ctx.ellipse(-28 + lf * 26 + Math.sin(t * 2 + lf) * 10, -10 + lp * 58, 4, 2.2, t + lf, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Extra warm nighttime shop/lamp glow for buildings & streetlamps (with misty rain reflection)
    if ((isNight || isDusk) && def.nightGlow) {
      var na = isNight ? 0.36 : 0.18;
      var rad = (def.nightGlow.r || 78) * (weather === 'rain' ? 1.12 : 1);
      var lg = ctx.createRadialGradient(0, def.nightGlow.oy || 0, 6, 0, def.nightGlow.oy || 0, rad);
      lg.addColorStop(0, def.nightGlow.col || ('rgba(255, 220, 130, ' + na + ')'));
      lg.addColorStop(1, 'rgba(255, 200, 100, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, def.nightGlow.oy || 0, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  SP.TownCornerArt = {
    drawBaseScene: drawBaseScene,
    drawStickerArt: drawStickerArt,
    drawStickerLiveOverlay: drawStickerLiveOverlay
  };
})(window);
