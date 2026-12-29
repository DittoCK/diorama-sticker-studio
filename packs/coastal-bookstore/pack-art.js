(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});
  var INK = '#2a3342';

  // --- Handcrafted Coastal Isometric Vector Primitives ---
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
      ctx.lineWidth = lw || 2.0;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // 2:1 isometric box anchored at bottom-front corner (cx, cy)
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
    poly(ctx, [pL, p0, t0, tL], leftCol, INK, lw || 2.0);
    poly(ctx, [p0, pR, tR, t0], rightCol, INK, lw || 2.0);
    poly(ctx, [tL, t0, tR, tB], topCol, INK, lw || 2.0);
    return { p0: p0, pL: pL, pR: pR, pB: pB, t0: t0, tL: tL, tR: tR, tB: tB };
  }

  function isoWindow(ctx, x, y, w, h, side, paneCol, frameCol) {
    var sy = side === 'left' ? 0.48 : -0.48;
    var pts = [
      [x, y],
      [x + w, y + w * sy],
      [x + w, y + w * sy + h],
      [x, y + h]
    ];
    poly(ctx, pts, paneCol || '#d8f2fc', frameCol || INK, 1.6);
    ctx.strokeStyle = frameCol || INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + w * sy * 0.5);
    ctx.lineTo(x + w * 0.5, y + w * sy * 0.5 + h);
    ctx.moveTo(x, y + h * 0.52);
    ctx.lineTo(x + w, y + w * sy + h * 0.52);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + h * 0.34);
    ctx.lineTo(x + w * 0.44, y + h * 0.14);
    ctx.stroke();
  }

  function isoAwning(ctx, x1, y1, x2, y2, depth, drop, colA, colB, stripes) {
    var n = stripes || 6;
    var dx = (x2 - x1) / n;
    var dy = (y2 - y1) / n;
    var outX = (y2 > y1) ? -depth : depth;
    var outY = depth * 0.5;
    for (var i = 0; i < n; i++) {
      var ax = x1 + dx * i, ay = y1 + dy * i;
      var bx = ax + dx, by = ay + dy;
      var col = i % 2 === 0 ? colA : colB;
      poly(ctx, [[ax, ay], [bx, by], [bx + outX, by + outY + drop], [ax + outX, ay + outY + drop]], col, INK, 1.4);
    }
  }

  function isoSignText(ctx, cx, cy, w, h, skewY, bg, borderCol, text, textCol, fontSize) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, skewY || 0, 0, 1, 0, 0);
    rr(ctx, -w * 0.5, -h * 0.5, w, h, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = borderCol || INK;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    rr(ctx, -w * 0.5 + 3, -h * 0.5 + 3, w - 6, h - 6, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    if (text) {
      ctx.fillStyle = textCol || '#fffdf8';
      ctx.font = '800 ' + (fontSize || 12) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 1);
    }
    ctx.restore();
  }

  function drawHydrangeaBush(ctx, cx, cy, r, bloomCols) {
    var leaves = ['#458a66', '#5aa678', '#74be89'];
    var offs = [[-r * 0.5, r * 0.18, r * 0.44], [r * 0.5, r * 0.18, r * 0.44], [0, r * 0.22, r * 0.5], [-r * 0.28, -r * 0.16, r * 0.42], [r * 0.28, -r * 0.14, r * 0.42]];
    for (var i = 0; i < offs.length; i++) {
      ctx.fillStyle = leaves[i % leaves.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + offs[i][0], cy + offs[i][1], offs[i][2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    var cols = bloomCols || ['#78b7f0', '#96ccf8', '#a8a6f2'];
    var blooms = [[-r * 0.36, -r * 0.12, r * 0.28], [r * 0.32, -r * 0.08, r * 0.26], [0, -r * 0.32, r * 0.3], [-r * 0.1, r * 0.12, r * 0.24]];
    for (var b = 0; b < blooms.length; b++) {
      ctx.fillStyle = cols[b % cols.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx + blooms[b][0], cy + blooms[b][1], blooms[b][2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(cx + blooms[b][0] - 2, cy + blooms[b][1] - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCoastalPerson(ctx, cx, cy, opts) {
    opts = opts || {};
    var sc = opts.scale || 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    // Ground shadow
    ctx.fillStyle = 'rgba(42, 51, 66, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 6); ctx.lineTo(-5, 16);
    ctx.moveTo(4, 6); ctx.lineTo(5, 16);
    ctx.stroke();
    ctx.strokeStyle = opts.pants || '#3e6288';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Torso / dress
    if (opts.dress) {
      poly(ctx, [[-8, -9], [8, -9], [11, 10], [-11, 10]], opts.shirt || '#7ac2e6', INK, 1.9);
    } else {
      rr(ctx, -8.5, -10, 17, 18, 6);
      ctx.fillStyle = opts.shirt || '#f5f8fc';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      if (opts.stripes) {
        ctx.strokeStyle = '#3c85c4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, -4); ctx.lineTo(7, -4);
        ctx.moveTo(-7, 1); ctx.lineTo(7, 1);
        ctx.stroke();
      }
    }
    // Arms
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-8.5, -6); ctx.lineTo(opts.lx != null ? opts.lx : -12, opts.ly != null ? opts.ly : 3);
    ctx.moveTo(8.5, -6); ctx.lineTo(opts.rx != null ? opts.rx : 12, opts.ry != null ? opts.ry : 3);
    ctx.stroke();
    ctx.strokeStyle = opts.shirt || '#f5f8fc';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    // Head
    ctx.fillStyle = '#ffe5cc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hair
    ctx.fillStyle = opts.hair || '#4a3a34';
    ctx.beginPath();
    ctx.arc(0, -20, 10.3, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (opts.strawHat) {
      ctx.fillStyle = '#f5dc8e';
      ctx.beginPath();
      ctx.ellipse(0, -23, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -24, 8.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = opts.hatRibbon || '#3e84c4';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, -24); ctx.lineTo(8, -24);
      ctx.stroke();
    }
    if (opts.beret) {
      ctx.fillStyle = opts.beret;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1, -26, 11, 5.5, -0.18, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    if (opts.cap) {
      ctx.fillStyle = opts.cap;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -21, 10.4, Math.PI, 0);
      ctx.fill(); ctx.stroke();
      rr(ctx, -3, -23, 14, 3.6, 1.8);
      ctx.fill(); ctx.stroke();
    }
    // Face
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-3.2, -17, 1.3, 0, Math.PI * 2);
    ctx.arc(3.2, -17, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(242, 130, 120, 0.5)';
    ctx.beginPath();
    ctx.arc(-5.6, -14.8, 1.9, 0, Math.PI * 2);
    ctx.arc(5.6, -14.8, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -14.8, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawCoastalCat(ctx, cx, cy, bodyCol, patchCol, pose, opts) {
    opts = opts || {};
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(opts.scale || 1, opts.scale || 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    if (pose === 'lounging' || pose === 'sleep') {
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(2, 4, 18, 10, -0.06, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (patchCol) {
        ctx.fillStyle = patchCol;
        ctx.beginPath();
        ctx.ellipse(6, 2, 8, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tail
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(18, 2); ctx.quadraticCurveTo(26, -5, 22, -13); ctx.stroke();
      ctx.strokeStyle = patchCol || bodyCol; ctx.lineWidth = 2.6; ctx.stroke();
      // Head
      ctx.fillStyle = bodyCol; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(-13, -1, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      poly(ctx, [[-21, -8], [-19, -17], [-13, -10]], patchCol || bodyCol, INK, 1.5);
      poly(ctx, [[-12, -10], [-7, -17], [-5, -8]], bodyCol, INK, 1.5);
      if (opts.sunglasses) {
        rr(ctx, -20, -4, 7, 5, 2); ctx.fillStyle = '#223142'; ctx.fill();
        rr(ctx, -12, -4, 7, 5, 2); ctx.fill();
        ctx.strokeStyle = '#ffda66'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(-12, -2); ctx.stroke();
      } else {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(-16, -2, 2, 0, Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(-10, -2, 2, 0, Math.PI); ctx.stroke();
      }
      ctx.fillStyle = '#ff98a8';
      ctx.beginPath(); ctx.arc(-13, 1.5, 1.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Sitting coastal cat
      ctx.fillStyle = bodyCol;
      ctx.beginPath(); ctx.ellipse(0, 7, 10, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (patchCol) {
        ctx.fillStyle = patchCol;
        ctx.beginPath(); ctx.ellipse(4, 7, 5, 6, 0.2, 0, Math.PI * 2); ctx.fill();
      }
      if (opts.calico) {
        ctx.fillStyle = '#3a343b';
        ctx.beginPath(); ctx.ellipse(-5, 9, 4, 4.5, -0.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(8, 12); ctx.quadraticCurveTo(17, 7, 14, -4); ctx.stroke();
      ctx.strokeStyle = patchCol || bodyCol; ctx.lineWidth = 2.4; ctx.stroke();
      // Head
      ctx.fillStyle = bodyCol; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, -6, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      poly(ctx, [[-8, -12], [-6, -20], [-2, -14]], patchCol || bodyCol, INK, 1.6);
      poly(ctx, [[2, -14], [6, -20], [8, -12]], bodyCol, INK, 1.6);
      ctx.fillStyle = bodyCol === '#292e3a' ? '#ffe066' : INK;
      ctx.beginPath(); ctx.arc(-3.2, -6, 1.5, 0, Math.PI * 2); ctx.arc(3.2, -6, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9aa8';
      ctx.beginPath(); ctx.arc(0, -3.5, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Deterministic sparkle cache for shimmer & starry cards
  var coastalStars = null;
  function getCoastalStars(W, H) {
    if (coastalStars) return coastalStars;
    coastalStars = [];
    var seed = 2309;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    var cols = ['#fff6cc', '#ccf5ff', '#b8f2e6', '#ffffff', '#ffdce8'];
    for (var i = 0; i < 230; i++) {
      coastalStars.push({
        x: 34 + rand() * (W - 68),
        y: 34 + rand() * (H - 68),
        r: 1.0 + rand() * 2.2,
        phase: rand() * Math.PI * 2,
        speed: 1.1 + rand() * 2.2,
        col: cols[i % cols.length]
      });
    }
    return coastalStars;
  }

  // --- Base Scene Card Renderer (Matte / Shimmer / Starry / Grid + Animated Turquoise Bay & Rain Ripples) ---
  function drawBaseScene(ctx, W, H, surfaceType, timeMode, t, tiltX, tiltY, weather) {
    var time = t || 0;
    var isStarry = surfaceType === 'starry';
    var isGrid = surfaceType === 'grid';
    var isShimmer = surfaceType === 'shimmer';
    var isRain = weather === 'rain';
    var isDusk = timeMode === 'dusk';
    var isNight = timeMode === 'night';

    ctx.save();

    // Card exterior frame board
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isStarry) {
      bgGrad.addColorStop(0, '#182644');
      bgGrad.addColorStop(0.5, '#1f3358');
      bgGrad.addColorStop(1, '#14233d');
    } else if (isGrid) {
      bgGrad.addColorStop(0, '#fbf8ef');
      bgGrad.addColorStop(1, '#f0ead9');
    } else if (isShimmer) {
      bgGrad.addColorStop(0, '#f4fbff');
      bgGrad.addColorStop(0.5, '#eef8fa');
      bgGrad.addColorStop(1, '#f7f2eb');
    } else {
      bgGrad.addColorStop(0, '#faf4e8');
      bgGrad.addColorStop(0.5, '#f4ecdc');
      bgGrad.addColorStop(1, '#eae0cc');
    }
    rr(ctx, 0, 0, W, H, 18);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    var pad = 26;
    ctx.save();
    rr(ctx, pad, pad, W - pad * 2, H - pad * 2 - 22, 10);
    ctx.clip();

    // 1. Upper-left & upper-center warm white-stone stepped village & bookstore plaza
    ctx.fillStyle = isStarry ? '#2b3e5e' : '#f5efe2';
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    // Subtle limestone isometric tile pattern on upper town plaza
    ctx.strokeStyle = isStarry ? 'rgba(180, 215, 255, 0.12)' : 'rgba(128, 142, 158, 0.14)';
    ctx.lineWidth = 1;
    for (var gx = -H; gx < W + H; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0); ctx.lineTo(gx + H * 2, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, H); ctx.lineTo(gx + H * 2, 0);
      ctx.stroke();
    }

    // Stepped stone terrace shading in upper-left village & cafe garden
    poly(ctx, [[26, 26], [480, 26], [420, 440], [26, 650]], isStarry ? 'rgba(54, 78, 114, 0.55)' : 'rgba(255, 252, 244, 0.78)', 'rgba(130, 150, 170, 0.25)', 1.5);
    poly(ctx, [[450, 26], [830, 26], [760, 560], [390, 740]], isStarry ? 'rgba(48, 72, 108, 0.45)' : 'rgba(247, 239, 224, 0.75)', 'rgba(145, 130, 110, 0.2)', 1.4);
    poly(ctx, [[790, 26], [1174, 26], [1174, 520], [740, 560]], isStarry ? 'rgba(44, 82, 106, 0.45)' : 'rgba(235, 245, 234, 0.65)', 'rgba(110, 148, 128, 0.22)', 1.4);

    // Mediterranean cobalt-tile decorative courtyard circle in bookstore plaza
    ctx.save();
    ctx.translate(580, 480);
    ctx.scale(1, 0.48);
    ctx.fillStyle = isStarry ? 'rgba(92, 165, 220, 0.22)' : 'rgba(96, 174, 224, 0.16)';
    ctx.strokeStyle = isStarry ? 'rgba(140, 200, 250, 0.32)' : 'rgba(72, 142, 196, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 125, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 2. Animated Shimmering Turquoise Ocean Bay (Lower-Right & Bottom!)
    var seaGrad = ctx.createLinearGradient(220, 960, W, H);
    if (isNight || isStarry) {
      seaGrad.addColorStop(0, '#2a6f92');
      seaGrad.addColorStop(0.45, '#1d527a');
      seaGrad.addColorStop(1, '#112f54');
    } else if (isDusk) {
      seaGrad.addColorStop(0, '#58b4c4');
      seaGrad.addColorStop(0.45, '#3b8ab5');
      seaGrad.addColorStop(1, '#265c8c');
    } else if (isRain) {
      seaGrad.addColorStop(0, '#5ca8b8');
      seaGrad.addColorStop(0.5, '#3d829c');
      seaGrad.addColorStop(1, '#285e7a');
    } else {
      seaGrad.addColorStop(0, '#72dfd6');
      seaGrad.addColorStop(0.38, '#46bfd0');
      seaGrad.addColorStop(0.75, '#2b94c4');
      seaGrad.addColorStop(1, '#1f6ea8');
    }
    poly(ctx, [[26, 1140], [1174, 575], [1174, 1575], [26, 1575]], seaGrad, false);

    // Golden sandy beach cove on lower-left shore!
    var sandCol = isStarry ? '#8e7e68' : (isRain ? '#d6c29c' : '#f5e1b6');
    ctx.fillStyle = sandCol;
    ctx.beginPath();
    ctx.moveTo(26, 1125);
    ctx.lineTo(540, 875);
    ctx.quadraticCurveTo(610, 1080, 495, 1365);
    ctx.quadraticCurveTo(445, 1525, 490, 1575);
    ctx.lineTo(26, 1575);
    ctx.closePath();
    ctx.fill();

    // Wet sand shore edge
    ctx.strokeStyle = isStarry ? 'rgba(130, 200, 220, 0.35)' : 'rgba(214, 184, 134, 0.72)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(540, 885);
    ctx.quadraticCurveTo(612, 1085, 498, 1368);
    ctx.quadraticCurveTo(450, 1525, 492, 1575);
    ctx.stroke();

    // Gentle animated white foam surf waves lapping the beach
    var waveOff = Math.sin(time * 1.9) * 8;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(548 + waveOff, 895);
    ctx.quadraticCurveTo(622 + waveOff, 1088, 506 + waveOff, 1372);
    ctx.quadraticCurveTo(460 + waveOff, 1522, 504 + waveOff, 1572);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(574 - waveOff * 0.7, 912);
    ctx.quadraticCurveTo(646 - waveOff * 0.7, 1094, 532 - waveOff * 0.7, 1380);
    ctx.quadraticCurveTo(486 - waveOff * 0.7, 1520, 530 - waveOff * 0.7, 1570);
    ctx.stroke();

    // Rocky headland reef base jutting out on right-center (under lighthouse)
    ctx.fillStyle = isStarry ? '#4a5568' : '#a8a095';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(860, 745);
    ctx.lineTo(1174, 590);
    ctx.lineTo(1174, 1145);
    ctx.quadraticCurveTo(960, 1215, 860, 1125);
    ctx.quadraticCurveTo(815, 1035, 865, 925);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Foaming white surf ring around rocky headland reef
    var reefFoam = Math.sin(time * 2.2 + 1.1) * 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(852 - reefFoam, 935);
    ctx.quadraticCurveTo(806 - reefFoam, 1042, 855 - reefFoam, 1136);
    ctx.quadraticCurveTo(960, 1228 + reefFoam, 1170, 1156);
    ctx.stroke();

    // Shimmering ocean wave glints across the turquoise bay
    var glintCols = isDusk ? 'rgba(255, 224, 160, 0.58)' : 'rgba(255, 255, 255, 0.52)';
    ctx.strokeStyle = glintCols;
    ctx.lineCap = 'round';
    var glints = [
      [640, 1210, 44], [760, 1250, 52], [900, 1290, 48], [620, 1370, 56],
      [780, 1410, 62], [960, 1390, 50], [1080, 1340, 46], [580, 1495, 58],
      [740, 1515, 66], [920, 1485, 54], [1065, 1455, 50], [840, 1335, 42]
    ];
    for (var gl = 0; gl < glints.length; gl++) {
      var g = glints[gl];
      var drift = Math.sin(time * 1.6 + gl * 0.9 + (tiltX || 0) * 2) * 10;
      ctx.lineWidth = 2.2 + (gl % 2);
      ctx.beginPath();
      ctx.moveTo(g[0] + drift, g[1]);
      ctx.lineTo(g[0] + g[2] + drift, g[1] - g[2] * 0.14);
      ctx.stroke();
    }

    // Rain-rippled sea surface when weather === 'rain'!
    if (isRain) {
      ctx.save();
      for (var rp = 0; rp < 18; rp++) {
        var rPhase = (time * 0.85 + rp * 0.17) % 1;
        var rx = 560 + ((rp * 137) % 580);
        var ry = 1180 + ((rp * 97) % 360);
        var rrRad = 5 + rPhase * 28;
        ctx.strokeStyle = 'rgba(220, 245, 255, ' + ((1 - rPhase) * 0.58).toFixed(2) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rrRad, rrRad * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Diagonal Coastal Cycling Lane + Wooden Seaside Boardwalk (2:1 isometric!)
    // Cycling lane (coastal sky-blue asphalt band)
    poly(ctx, [[26, 985], [1174, 420], [1174, 490], [26, 1055]], isStarry ? '#375a7d' : '#85bfd4', '#4d7c96', 2.0);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 252, 244, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    ctx.moveTo(40, 1013);
    ctx.lineTo(1160, 462);
    ctx.stroke();
    ctx.restore();

    // Wooden seaside boardwalk promenade (warm honey cedar planks)
    poly(ctx, [[26, 1055], [1174, 490], [1174, 575], [26, 1140]], isStarry ? '#6f5c4a' : '#e4c396', '#8a6844', 2.2);
    // Plank seams perpendicular along boardwalk
    ctx.strokeStyle = isStarry ? 'rgba(42, 34, 28, 0.38)' : 'rgba(138, 104, 68, 0.34)';
    ctx.lineWidth = 1.3;
    for (var px = 50; px < 1160; px += 34) {
      var pyTop = 1055 - (px - 26) * 0.492;
      ctx.beginPath();
      ctx.moveTo(px, pyTop);
      ctx.lineTo(px + 28, pyTop + 72);
      ctx.stroke();
    }

    // Stone seawall drop edge along boardwalk
    poly(ctx, [[26, 1140], [1174, 575], [1174, 598], [26, 1163]], isStarry ? '#4a5568' : '#c7bda8', '#7d7262', 1.8);

    // 4. Card Surface Overlays (Grid / Shimmer / Starry / Matte)
    if (isGrid) {
      ctx.strokeStyle = 'rgba(68, 130, 158, 0.14)';
      ctx.lineWidth = 1;
      for (var gx2 = pad; gx2 < W - pad; gx2 += 28) {
        ctx.beginPath(); ctx.moveTo(gx2, pad); ctx.lineTo(gx2, H - pad); ctx.stroke();
      }
      for (var gy2 = pad; gy2 < H - pad; gy2 += 28) {
        ctx.beginPath(); ctx.moveTo(pad, gy2); ctx.lineTo(W - pad, gy2); ctx.stroke();
      }
    } else if (isShimmer || isStarry) {
      var stars = getCoastalStars(W, H);
      var tx = (tiltX || 0) * 16;
      var ty = (tiltY || 0) * 16;
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * st.speed + st.phase + (tx + ty) * 0.08), 2);
        ctx.fillStyle = st.col;
        ctx.globalAlpha = pulse * (isStarry ? 0.85 : 0.72);
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Matte cotton paper subtle grain
      ctx.fillStyle = 'rgba(72, 92, 112, 0.05)';
      var grain = getCoastalStars(W, H);
      for (var g2 = 0; g2 < grain.length; g2 += 2) {
        ctx.fillRect(grain[g2].x, grain[g2].y, 2, 1.5);
      }
    }

    ctx.restore();

    // Inner border & printed physical card margin footer
    rr(ctx, pad, pad, W - pad * 2, H - pad * 2 - 22, 10);
    ctx.strokeStyle = isStarry ? '#4e6c96' : '#7b98ad';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = isStarry ? '#a8c6e8' : '#537085';
    ctx.font = '700 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('COASTAL BOOKSTORE · 蔚蓝灯塔与海边书店 · 250×350mm 场景底卡', pad + 6, H - 23);
    ctx.textAlign = 'right';
    var surfLabel = isStarry ? '🌌 星空暗卡面' : (isGrid ? '📐 手账网格面' : (isShimmer ? '✦ 细闪星光膜面' : '◌ 复古哑膜纸面'));
    ctx.fillText(surfLabel, W - pad - 6, H - 23);

    rr(ctx, 1, 1, W - 2, H - 2, 18);
    ctx.strokeStyle = isStarry ? 'rgba(130, 175, 230, 0.35)' : 'rgba(66, 98, 124, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  // --- 100 Handcrafted Coastal Isometric Stickers ---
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
      // ==================== SHEET 1 (20): LANDMARKS & BUILDINGS ====================
      case 'bldg_bookstore': {
        // Glass sunlit seaside bookstore 「海风书屋」 with visible bookshelves & reading loft!
        isoBox(ctx, cx + 4, h - 18, 108, 108, 128, '#d9f0fa', '#fbf6ea', '#ebe2cf');
        // Stone base plinth
        isoBox(ctx, cx + 4, h - 18, 110, 110, 18, '#b5c9d6', '#c9d7e0', '#9eb5c4', 1.6);
        // Large left glass window showing wooden bookshelves & colorful books!
        poly(ctx, [[cx - 90, h - 122], [cx - 8, h - 82], [cx - 8, h - 30], [cx - 90, h - 70]], '#fff4d4', INK, 2.0);
        // Wooden bookshelf rows inside window
        for (var r = 0; r < 3; r++) {
          var sy = h - 104 + r * 16;
          ctx.strokeStyle = '#9c683d';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(cx - 86, sy); ctx.lineTo(cx - 12, sy + 36); ctx.stroke();
          // Tiny colorful book spines along each shelf
          var bCols = ['#d95a4c', '#4b92c8', '#64b582', '#f0b646', '#9b74c4'];
          for (var bk = 0; bk < 6; bk++) {
            var bx = cx - 80 + bk * 11;
            var by = sy + bk * 5.2 - 7;
            ctx.fillStyle = bCols[(bk + r) % bCols.length];
            ctx.fillRect(bx, by, 6, 8);
          }
        }
        // Right wall panoramic glass reading window + wooden door
        poly(ctx, [[cx + 16, h - 82], [cx + 96, h - 120], [cx + 96, h - 68], [cx + 16, h - 30]], '#e0f5ff', INK, 2.0);
        // Warm reading loft visible on upper right glass
        poly(ctx, [[cx + 22, h - 98], [cx + 88, h - 130], [cx + 88, h - 110], [cx + 22, h - 78]], '#f5d9a6', INK, 1.5);
        // Wooden skylight conservatory roof (sloped glass & cedar ribs!)
        poly(ctx, [[cx - 108, h - 196], [cx + 4, h - 142], [cx + 114, h - 194], [cx + 2, h - 252]], '#9edcf2', INK, 2.2);
        // Glass roof sunlit ribs & sparkle beams
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        for (var g = 1; g <= 4; g++) {
          ctx.beginPath();
          ctx.moveTo(cx - 108 + g * 22, h - 196 - g * 11);
          ctx.lineTo(cx + 4 + g * 22, h - 142 - g * 11);
          ctx.stroke();
        }
        // Cedar ridge beam
        ctx.strokeStyle = '#8f5e38';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 52, h - 224);
        ctx.lineTo(cx + 60, h - 168);
        ctx.stroke();
        break;
      }

      case 'bldg_lighthouse': {
        // HERO CENTERPIECE: Tall red-and-white striped reef lighthouse (150 x 340)!
        // Octagonal stone base
        isoBox(ctx, cx, h - 16, 48, 48, 36, '#d8d2c6', '#e6e0d5', '#c4bcb0', 2.0);
        // Tapered striped tower body (5 bands: white, red, white, red, white)
        var bands = [
          [h - 46, h - 96, 38, 33, '#faf8f2'],
          [h - 96, h - 146, 33, 28, '#e35346'],
          [h - 146, h - 196, 28, 24, '#faf8f2'],
          [h - 196, h - 242, 24, 21, '#e35346'],
          [h - 242, h - 266, 21, 19, '#faf8f2']
        ];
        for (var b = 0; b < bands.length; b++) {
          var bn = bands[b];
          poly(ctx, [[cx - bn[2], bn[0]], [cx + bn[2], bn[0]], [cx + bn[3], bn[1]], [cx - bn[3], bn[1]]], bn[4], INK, 1.9);
        }
        // Small arched lighthouse door & porthole windows
        rr(ctx, cx - 9, h - 72, 18, 26, 8);
        ctx.fillStyle = '#3b7bb8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#2d455e';
        ctx.beginPath(); ctx.arc(cx, h - 122, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, h - 172, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Gallery balcony deck & iron railing
        rr(ctx, cx - 30, h - 274, 60, 10, 4);
        ctx.fillStyle = '#3c4a5c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        // Glass lantern room with glowing golden Fresnel lens!
        rr(ctx, cx - 18, h - 308, 36, 34, 4);
        ctx.fillStyle = '#fff1a8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#ffd046';
        ctx.beginPath(); ctx.arc(cx, h - 291, 9, 0, Math.PI * 2); ctx.fill();
        // Lantern mullions
        ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 7, h - 308); ctx.lineTo(cx - 7, h - 274);
        ctx.moveTo(cx + 7, h - 308); ctx.lineTo(cx + 7, h - 274);
        ctx.stroke();
        // Crimson dome roof & finial spire
        ctx.fillStyle = '#d9453b';
        ctx.beginPath(); ctx.arc(cx, h - 308, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, h - 327); ctx.lineTo(cx, h - 336); ctx.stroke();
        break;
      }

      case 'bldg_cafe_dome': {
        // Santorini Blue-and-White Domed Seaside Cafe 「蓝鲸咖啡」
        isoBox(ctx, cx + 4, h - 18, 94, 92, 110, '#f4f8fc', '#ffffff', '#e4edf5', 2.0);
        // Cobalt blue roof parapet trim
        isoBox(ctx, cx + 4, h - 128, 97, 95, 12, '#3d8ad1', '#2f74b5', '#4c9ce0', 1.8);
        // Iconic blue Santorini dome on top!
        ctx.fillStyle = '#3a88cf';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(cx + 2, h - 178, 52, 46, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Dome highlight arc
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx - 6, h - 184, 34, Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
        // Little white finial on dome
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx + 2, h - 228, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Arched coffee windows & wooden counter
        isoWindow(ctx, cx - 72, h - 98, 32, 42, 'left', '#ffeec2');
        isoWindow(ctx, cx - 32, h - 78, 28, 42, 'left', '#c9ecfa');
        isoWindow(ctx, cx + 22, h - 92, 40, 44, 'right', '#fff2c8');
        break;
      }

      case 'bldg_house_blue_1': {
        isoBox(ctx, cx + 4, h - 18, 76, 74, 108, '#f0f5fa', '#ffffff', '#e5edf4');
        isoBox(ctx, cx + 4, h - 126, 79, 77, 11, '#4b92cf', '#397bb5', '#5aa2de', 1.8);
        // Blue door & shuttered windows
        isoWindow(ctx, cx - 54, h - 94, 24, 30, 'left', '#ffeeb8');
        isoWindow(ctx, cx - 22, h - 76, 22, 42, 'left', '#3f84c4');
        isoWindow(ctx, cx + 22, h - 96, 26, 30, 'right', '#d2f0fc');
        break;
      }

      case 'bldg_house_blue_2': {
        isoBox(ctx, cx + 4, h - 18, 72, 70, 98, '#edf3f8', '#fcfaf5', '#e4e8ee');
        // Terracotta coastal pitched roof
        poly(ctx, [[cx - 72, h - 150], [cx + 4, h - 112], [cx + 76, h - 148], [cx, h - 184]], '#e08660', INK, 2.1);
        isoWindow(ctx, cx - 50, h - 86, 24, 28, 'left', '#ffefc4');
        isoWindow(ctx, cx + 20, h - 84, 24, 38, 'right', '#4287c7');
        break;
      }

      case 'bldg_house_arch': {
        isoBox(ctx, cx + 4, h - 14, 72, 70, 90, '#f4f7fa', '#ffffff', '#e5ecf2');
        isoBox(ctx, cx + 4, h - 104, 75, 73, 10, '#5aa2d8', '#4287c2', '#6db3e6', 1.7);
        // Mediterranean arched doorway
        poly(ctx, [[cx - 52, h - 42], [cx - 22, h - 27], [cx - 22, h - 65], [cx - 52, h - 80]], '#4288c9', INK, 1.8);
        isoWindow(ctx, cx + 18, h - 84, 24, 26, 'right', '#fff2c4');
        isoWindow(ctx, cx + 46, h - 98, 20, 24, 'right', '#d4f2fc');
        break;
      }

      case 'bldg_greenhouse': {
        // Glass seaside conservatory flowerhouse
        isoBox(ctx, cx + 4, h - 18, 82, 78, 88, '#d4f4f0', '#e3f9f6', '#c5ede8', 1.9);
        // Stone planter foundation
        isoBox(ctx, cx + 4, h - 18, 84, 80, 24, '#e6dfd1', '#f2ece0', '#d6cebe', 1.8);
        // Glass roof prism
        poly(ctx, [[cx - 80, h - 144], [cx + 4, h - 104], [cx + 84, h - 142], [cx, h - 178]], '#b6eef5', INK, 2.0);
        // Visible colorful flowers inside glasshouse!
        drawHydrangeaBush(ctx, cx - 34, h - 68, 18, ['#85c2f5', '#a6a4f5']);
        drawHydrangeaBush(ctx, cx + 28, h - 72, 18, ['#ff9db8', '#ffd27a']);
        // White greenhouse frame mullions
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 42, h - 124); ctx.lineTo(cx - 42, h - 42);
        ctx.moveTo(cx + 42, h - 124); ctx.lineTo(cx + 42, h - 42);
        ctx.stroke();
        break;
      }

      case 'bldg_shell_shop': {
        isoBox(ctx, cx + 4, h - 18, 68, 66, 92, '#f5d29c', '#fff7e8', '#eedec4');
        poly(ctx, [[cx - 68, h - 142], [cx + 4, h - 106], [cx + 72, h - 140], [cx, h - 168]], '#5ea8d6', INK, 2.0);
        isoWindow(ctx, cx - 50, h - 82, 34, 34, 'left', '#d6f2fa');
        isoWindow(ctx, cx + 18, h - 82, 30, 36, 'right', '#ffeec2');
        // Cute scallop shell emblem on roof gable
        ctx.fillStyle = '#ffe5e0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, h - 128, 11, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }

      case 'bldg_surf_hut': {
        // Timber beach surfboard rental shack
        isoBox(ctx, cx + 4, h - 18, 72, 68, 86, '#e6b87a', '#f2cf9a', '#d9ae72');
        // Turquoise corrugated surf roof
        poly(ctx, [[cx - 74, h - 138], [cx + 4, h - 100], [cx + 76, h - 134], [cx - 2, h - 168]], '#46b5c4', INK, 2.0);
        // Open wooden service counter
        isoWindow(ctx, cx - 54, h - 82, 42, 30, 'left', '#ffe8b8');
        // Colorful leaning surfboards beside hut
        ctx.fillStyle = '#ff7d6b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(cx + 34, h - 54, 7, 24, 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd452';
        ctx.beginPath(); ctx.ellipse(cx + 50, h - 62, 7, 24, 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'bldg_bus_stop': {
        // Retro Kamakura coastal bus shelter
        isoBox(ctx, cx, h - 16, 62, 56, 12, '#d9d3c7', '#c7c0b2', '#b5ae9f', 1.6);
        // Blue-and-white metal canopy supported by 3 slim posts
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 46, h - 42); ctx.lineTo(cx - 46, h - 108);
        ctx.moveTo(cx + 42, h - 44); ctx.lineTo(cx + 42, h - 110);
        ctx.moveTo(cx, h - 66); ctx.lineTo(cx, h - 128);
        ctx.stroke();
        // Sloped retro sea-blue roof
        poly(ctx, [[cx - 62, h - 114], [cx + 4, h - 84], [cx + 64, h - 114], [cx - 2, h - 140]], '#569cd6', INK, 2.0);
        // Wooden waiting bench inside
        isoBox(ctx, cx - 2, h - 36, 36, 14, 14, '#e6b87a', '#cfa064', '#b88a50', 1.5);
        break;
      }

      case 'pier_main': {
        // Wooden jetty pier stretching into turquoise bay (280 x 170)
        // Underwater timber pilings
        ctx.fillStyle = '#8c623d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.7;
        var posts = [[-96, -24], [-42, 4], [14, 30], [72, 2], [116, -20]];
        for (var p = 0; p < posts.length; p++) {
          rr(ctx, cx + posts[p][0] - 5, cy + posts[p][1], 10, 34, 3);
          ctx.fill(); ctx.stroke();
        }
        // Main isometric cedar deck
        poly(ctx, [[cx - 126, cy - 12], [cx + 12, cy + 56], [cx + 128, cy - 2], [cx - 10, cy - 70]], '#e5c18e', INK, 2.2);
        // Plank lines
        ctx.strokeStyle = 'rgba(110, 72, 40, 0.45)'; ctx.lineWidth = 1.3;
        for (var pl = -4; pl <= 4; pl++) {
          ctx.beginPath();
          ctx.moveTo(cx - 60 + pl * 15, cy - 42 + pl * 7.5);
          ctx.lineTo(cx + 68 + pl * 15, cy + 22 + pl * 7.5);
          ctx.stroke();
        }
        break;
      }

      case 'rock_reef': {
        // Layered rocky headland reef boulders (260 x 150)
        var rocks = [
          [cx - 68, cy + 12, 46, 26, '#9fa8b0'],
          [cx + 58, cy + 16, 48, 28, '#8d97a0'],
          [cx - 10, cy + 26, 56, 30, '#b5bdb8'],
          [cx + 18, cy - 12, 52, 28, '#96a0a8'],
          [cx - 38, cy - 18, 42, 24, '#acb4b8']
        ];
        for (var rk = 0; rk < rocks.length; rk++) {
          ctx.fillStyle = rocks[rk][4]; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.ellipse(rocks[rk][0], rocks[rk][1], rocks[rk][2], rocks[rk][3], 0, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        // White surf foam accent at bottom edge
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(cx, cy + 32, 74, 24, 0, 0.08 * Math.PI, 0.92 * Math.PI); ctx.stroke();
        break;
      }

      case 'deck_viewpoint': {
        // Wooden coastal viewpoint deck with white nautical railing
        poly(ctx, [[cx - 88, cy + 8], [cx, cy + 50], [cx + 88, cy + 8], [cx, cy - 36]], '#e6c391', INK, 2.1);
        // White railing posts along lower-left and lower-right edges
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 86, cy - 10); ctx.lineTo(cx, cy + 32); ctx.lineTo(cx + 86, cy - 10);
        ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 86, cy + 8); ctx.lineTo(cx - 86, cy - 12);
        ctx.moveTo(cx, cy + 50); ctx.lineTo(cx, cy + 30);
        ctx.moveTo(cx + 86, cy + 8); ctx.lineTo(cx + 86, cy - 12);
        ctx.stroke();
        break;
      }

      case 'kiosk_dessert': {
        // Sea-salt pastel dessert kiosk
        isoBox(ctx, cx, h - 18, 52, 50, 76, '#ffe5ec', '#fff6f8', '#f5dce4', 2.0);
        isoAwning(ctx, cx - 50, h - 94, cx, h - 68, 14, 8, '#74c6e6', '#ffffff', 6);
        isoWindow(ctx, cx + 10, h - 72, 32, 30, 'right', '#fff2cc');
        break;
      }

      case 'van_icecream': {
        // Pastel cream-and-mint artisan gelato van!
        isoBox(ctx, cx + 6, h - 22, 64, 48, 54, '#fff8e8', '#a6e3d8', '#8ad2c6', 2.0);
        // Serving window
        isoWindow(ctx, cx - 44, h - 68, 38, 22, 'left', '#fff0c4');
        // Wheels
        ctx.fillStyle = '#364152'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx - 32, h - 24, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 22, h - 22, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Cute roof ice-cream cone topper!
        poly(ctx, [[cx - 10, h - 92], [cx + 10, h - 92], [cx, h - 74]], '#e5a967', INK, 1.5);
        ctx.fillStyle = '#ff9eb8'; ctx.beginPath(); ctx.arc(cx, h - 96, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'plaza_steps': {
        // Stepped Mediterranean white-stone village plaza platform
        for (var st = 0; st < 3; st++) {
          var sh = st * 12;
          poly(ctx, [[cx - 98 + st * 14, cy + 40 - sh], [cx + 10, cy + 52 - sh], [cx + 104 - st * 10, cy + 4 - sh], [cx - 4, cy - 38 - sh]], st % 2 === 0 ? '#f7f3eb' : '#ece5d8', INK, 1.8);
        }
        break;
      }

      case 'bldg_windmill': {
        // White Mediterranean coastal windmill (130 x 200)
        poly(ctx, [[cx - 36, h - 18], [cx + 36, h - 18], [cx + 24, h - 126], [cx - 24, h - 126]], '#fcfaf5', INK, 2.0);
        // Blue conical cap
        poly(ctx, [[cx - 28, h - 126], [cx + 28, h - 126], [cx, h - 160]], '#4289cc', INK, 2.0);
        // Blue arched door
        rr(ctx, cx - 10, h - 52, 20, 34, 8);
        ctx.fillStyle = '#4289cc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
        // 4 Wooden lattice sails
        ctx.save();
        ctx.translate(cx, h - 122);
        for (var sa = 0; sa < 4; sa++) {
          ctx.rotate(Math.PI * 0.5);
          ctx.strokeStyle = '#8a5d3b'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -50); ctx.stroke();
          rr(ctx, 2, -48, 12, 34, 2);
          ctx.fillStyle = 'rgba(255,250,238,0.88)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
        }
        ctx.fillStyle = '#e8b44c'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }

      case 'bldg_boathouse': {
        isoBox(ctx, cx + 4, h - 18, 66, 64, 78, '#78b8de', '#edf4f8', '#d7e6f0', 2.0);
        poly(ctx, [[cx - 68, h - 126], [cx + 4, h - 92], [cx + 70, h - 124], [cx - 2, h - 152]], '#3b82c4', INK, 2.0);
        // Wide boathouse double doors
        isoWindow(ctx, cx - 48, h - 68, 38, 38, 'left', '#5c97c9');
        break;
      }

      case 'bldg_bell_tower': {
        // White-stone Mediterranean bell tower (120 x 230)
        isoBox(ctx, cx, h - 18, 42, 42, 134, '#f5f7fa', '#ffffff', '#e4ebf2', 2.0);
        // Open belfry arch + golden bell
        rr(ctx, cx - 14, h - 178, 28, 34, 12);
        ctx.fillStyle = '#89c4eb'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#f2c34e';
        ctx.beginPath(); ctx.arc(cx, h - 158, 8, Math.PI, 0); ctx.lineTo(cx + 10, h - 148); ctx.lineTo(cx - 10, h - 148); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Blue dome topper
        ctx.fillStyle = '#4088cc';
        ctx.beginPath(); ctx.arc(cx, h - 184, 24, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }

      case 'boardwalk_arch': {
        // Wooden coastal entrance arch 「海风栈道」
        ctx.fillStyle = '#b5804e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        rr(ctx, cx - 54, h - 118, 14, 102, 4); ctx.fill(); ctx.stroke();
        rr(ctx, cx + 40, h - 118, 14, 102, 4); ctx.fill(); ctx.stroke();
        isoSignText(ctx, cx, h - 116, 126, 36, -0.06, '#4899d4', INK, '海风栈道', '#fffdf8', 15);
        break;
      }

      // ==================== SHEET 2 (20): SIGNS, PENNANTS & TERRACES ====================
      case 'sign_bookstore': {
        isoSignText(ctx, cx, cy, 118, 42, -0.14, '#8f5d38', INK, '海风书屋', '#fff7e0', 15);
        break;
      }

      case 'sign_cafe': {
        isoSignText(ctx, cx, cy + 4, 112, 42, -0.14, '#3b88c9', INK, '蓝鲸咖啡', '#ffffff', 14);
        // Cute tiny blue whale silhouette above sign
        ctx.fillStyle = '#5eb2eb'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(cx, cy - 22, 18, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        poly(ctx, [[cx + 14, cy - 22], [cx + 26, cy - 28], [cx + 24, cy - 16]], '#5eb2eb', INK, 1.4);
        break;
      }

      case 'loft_reading': {
        // Rooftop wooden reading terrace deck with books & parasol cushion
        poly(ctx, [[cx - 56, cy + 8], [cx, cy + 36], [cx + 56, cy + 8], [cx, cy - 20]], '#e8c48e', INK, 1.9);
        // Cozy beanbag & little round reading table
        ctx.fillStyle = '#6db6e6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(cx - 18, cy + 6, 14, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff5dc';
        ctx.beginPath(); ctx.ellipse(cx + 16, cy + 4, 13, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'terrace_piano': {
        // Seaside grand piano terrace!
        poly(ctx, [[cx - 56, cy + 20], [cx, cy + 46], [cx + 56, cy + 20], [cx, cy - 8]], '#efe7d8', INK, 1.9);
        // White-and-ebony upright/grand coastal piano
        isoBox(ctx, cx, cy + 16, 28, 22, 26, '#ffffff', '#edf3f8', '#dbe5ef', 1.8);
        // Keyboard strip
        poly(ctx, [[cx - 24, cy + 4], [cx, cy + 16], [cx, cy + 10], [cx - 24, cy - 2]], '#2a3342', INK, 1.3);
        // Open lid
        poly(ctx, [[cx - 24, cy - 12], [cx, cy - 26], [cx + 20, cy - 14], [cx - 4, cy - 2]], '#f4f8fc', INK, 1.6);
        break;
      }

      case 'cafe_tables': {
        // Blue-and-white striped seaside parasol + round bistro table & chairs
        ctx.fillStyle = 'rgba(42, 51, 66, 0.16)';
        ctx.beginPath(); ctx.ellipse(cx, h - 18, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
        // Table & 2 chairs
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.ellipse(cx, h - 32, 22, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, h - 22); ctx.lineTo(cx, h - 78); ctx.stroke();
        // Striped coastal parasol canopy
        for (var sp = 0; sp < 6; sp++) {
          var xA = cx - 48 + sp * 16;
          poly(ctx, [[cx, h - 98], [xA, h - 66], [xA + 16, h - 66]], sp % 2 === 0 ? '#4495d6' : '#ffffff', INK, 1.5);
        }
        break;
      }

      case 'awning_shell': {
        isoAwning(ctx, 14, cy - 14, w - 14, cy + 12, 14, 12, '#4c99d4', '#fffaf0', 6);
        break;
      }

      case 'balcony_bougainvillea': {
        // White Mediterranean railing + vibrant pink bougainvillea vines
        rr(ctx, 14, cy - 6, w - 28, 30, 5);
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        drawHydrangeaBush(ctx, cx - 22, cy - 8, 18, ['#e8588a', '#f582a8', '#ff9ec0']);
        drawHydrangeaBush(ctx, cx + 18, cy - 6, 18, ['#e8588a', '#f582a8', '#ffd1e0']);
        break;
      }

      case 'balcony_laundry': {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(14, 22); ctx.quadraticCurveTo(cx, 32, w - 14, 22); ctx.stroke();
        var cloths = [['#ffffff', 22], ['#56a2db', 46], ['#ffe084', 68]];
        for (var cl = 0; cl < cloths.length; cl++) {
          rr(ctx, cloths[cl][1], 24, 18, 32, 4);
          ctx.fillStyle = cloths[cl][0]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
        }
        break;
      }

      case 'sign_surf': {
        // Surfboard shaped sign 「SURF」
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = '#ffd559'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(0, 0, 50, 18, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2a3342';
        ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SURF', 0, 1);
        ctx.restore();
        break;
      }

      case 'sign_bus': {
        // Coastal retro bus stop post
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 36); ctx.stroke();
        ctx.fillStyle = '#438fd4'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(cx, 28, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = '800 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('23', cx, 29);
        break;
      }

      case 'pennants_boardwalk': {
        // Festive coastal triangle pennants string (200 x 80)
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(10, 24); ctx.quadraticCurveTo(cx, 48, w - 10, 20); ctx.stroke();
        var pCols = ['#ff786b', '#ffd552', '#52b8d6', '#72cfa6', '#ff9eb8'];
        for (var pf = 0; pf < 8; pf++) {
          var px = 18 + pf * 21;
          var py = 26 + Math.sin((pf / 7) * Math.PI) * 14;
          poly(ctx, [[px, py], [px + 17, py], [px + 8.5, py + 22]], pCols[pf % pCols.length], INK, 1.4);
        }
        break;
      }

      case 'pennants_pier': {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(10, 20); ctx.quadraticCurveTo(cx, 42, w - 10, 22); ctx.stroke();
        var pCols2 = ['#4b9cd8', '#ffffff', '#ff7b6b', '#ffe070'];
        for (var pf2 = 0; pf2 < 7; pf2++) {
          var px2 = 18 + pf2 * 21;
          var py2 = 22 + Math.sin((pf2 / 6) * Math.PI) * 12;
          poly(ctx, [[px2, py2], [px2 + 16, py2], [px2 + 8, py2 + 19]], pCols2[pf2 % pCols2.length], INK, 1.4);
        }
        break;
      }

      case 'sign_icecream': {
        // Giant pastel gelato cone standee
        poly(ctx, [[cx - 14, cy + 2], [cx + 14, cy + 2], [cx, h - 12]], '#e5ac6e', INK, 1.8);
        ctx.fillStyle = '#ff9eb8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx, cy - 6, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#96e6d6';
        ctx.beginPath(); ctx.arc(cx, cy - 22, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'menu_board': {
        // Wooden A-frame chalkboard coffee menu
        poly(ctx, [[cx - 18, h - 12], [cx - 14, 18], [cx + 16, 18], [cx + 20, h - 12]], '#9e6b40', INK, 1.9);
        rr(ctx, cx - 12, 24, 24, 36, 3);
        ctx.fillStyle = '#2d4048'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx - 7, 34); ctx.lineTo(cx + 7, 34); ctx.moveTo(cx - 7, 42); ctx.lineTo(cx + 5, 42); ctx.stroke();
        break;
      }

      case 'flowerbox_window': {
        // Blue shuttered window box with red geraniums
        rr(ctx, 14, cy, w - 28, 18, 4);
        ctx.fillStyle = '#4a92cf'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        drawHydrangeaBush(ctx, cx, cy - 4, 18, ['#ee6560', '#ff8c7a', '#ffd27a']);
        break;
      }

      case 'lighthouse_keeper_hut': {
        isoBox(ctx, cx, h - 16, 46, 44, 52, '#f5f7fa', '#ffffff', '#e4ecf2', 1.9);
        poly(ctx, [[cx - 48, h - 90], [cx, h - 66], [cx + 48, h - 88], [cx, h - 106]], '#d95448', INK, 1.9);
        isoWindow(ctx, cx - 32, h - 54, 18, 22, 'left', '#ffeaa8');
        isoWindow(ctx, cx + 14, h - 54, 18, 22, 'right', '#4287c4');
        break;
      }

      case 'sign_postcard': {
        // Rotating postcard rack
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 18); ctx.stroke();
        var pcCols = ['#85ccf5', '#ffd68a', '#ffa8bc', '#98e2c6'];
        for (var pc = 0; pc < 4; pc++) {
          rr(ctx, cx - 18 + (pc % 2) * 20, 22 + Math.floor(pc / 2) * 26, 16, 20, 2);
          ctx.fillStyle = pcCols[pc]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        }
        break;
      }

      case 'roof_weathervane': {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 20, 34); ctx.lineTo(cx + 20, 34); ctx.stroke();
        // Little seagull perched on weathervane arrow
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(cx, 26, 10, 6, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'sign_harbor': {
        ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 38); ctx.stroke();
        isoSignText(ctx, cx, 32, 56, 28, -0.06, '#e6be86', INK, 'NO.23', '#2a3342', 12);
        break;
      }

      case 'stair_rail_flowers': {
        // Diagonal white railing with 3 blue flowerpots
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(14, h - 22); ctx.lineTo(w - 14, 24); ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(14, h - 22); ctx.lineTo(w - 14, 24); ctx.stroke();
        for (var fp = 0; fp < 3; fp++) {
          var fx = 28 + fp * 30;
          var fy = h - 28 - fp * 14;
          poly(ctx, [[fx - 8, fy], [fx + 8, fy], [fx + 6, fy + 12], [fx - 6, fy + 12]], '#4a94d1', INK, 1.5);
          ctx.fillStyle = '#ff98b4'; ctx.beginPath(); ctx.arc(fx, fy - 5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      // ==================== SHEET 3 (20): SEASIDE FACILITIES & BOATS ====================
      case 'prop_anchor': {
        // Iron ship anchor + red-and-white lifebuoy ring!
        ctx.strokeStyle = '#3d4f66'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 12, 22); ctx.lineTo(cx - 12, h - 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 26, 34); ctx.lineTo(cx + 2, 34); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx - 12, h - 26, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        // Lifebuoy ring
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(cx + 16, cy + 8, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e64d45'; ctx.lineWidth = 10;
        for (var lb = 0; lb < 4; lb++) {
          ctx.beginPath(); ctx.arc(cx + 16, cy + 8, 17, lb * Math.PI * 0.5, lb * Math.PI * 0.5 + 0.45); ctx.stroke();
        }
        ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx + 16, cy + 8, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 16, cy + 8, 12, 0, Math.PI * 2); ctx.stroke();
        break;
      }

      case 'prop_lifeguard_tower': {
        // Tall red-and-white beach lifeguard lookout chair (110 x 160)
        ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(cx - 28, h - 14); ctx.lineTo(cx - 18, 66);
        ctx.moveTo(cx + 28, h - 14); ctx.lineTo(cx + 18, 66);
        ctx.moveTo(cx - 24, h - 48); ctx.lineTo(cx + 24, h - 48);
        ctx.stroke();
        isoBox(ctx, cx, 74, 30, 28, 36, '#ffffff', '#e8584d', '#d4483e', 1.8);
        poly(ctx, [[cx - 34, 36], [cx, 16], [cx + 34, 36], [cx, 50]], '#e8584d', INK, 1.9);
        break;
      }

      case 'prop_beach_chairs': {
        // Pair of blue-and-coral striped beach loungers (150 x 100)
        var chCols = [['#4898d6', cx - 34, cy + 12], ['#f28466', cx + 28, cy + 2]];
        for (var ch = 0; ch < chCols.length; ch++) {
          var bx = chCols[ch][1], by = chCols[ch][2];
          poly(ctx, [[bx - 28, by + 10], [bx + 8, by + 24], [bx + 32, by - 4], [bx - 4, by - 16]], chCols[ch][0], INK, 1.8);
          poly(ctx, [[bx - 28, by + 10], [bx - 36, by - 14], [bx - 12, by - 26], [bx - 4, by - 16]], '#ffffff', INK, 1.8);
        }
        break;
      }

      case 'prop_parasol': {
        // Striped coastal beach umbrella (110 x 130)
        ctx.strokeStyle = '#8f623d'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 38); ctx.stroke();
        for (var um = 0; um < 6; um++) {
          var ux = cx - 45 + um * 15;
          poly(ctx, [[cx, 18], [ux, 56], [ux + 15, 56]], um % 2 === 0 ? '#4ca0dc' : '#fffdf8', INK, 1.5);
        }
        break;
      }

      case 'prop_telescope': {
        // Coin-operated brass coastal telescope (60 x 90)
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 38); ctx.stroke();
        rr(ctx, cx - 10, h - 20, 20, 10, 4);
        ctx.fillStyle = '#5c6b7a'; ctx.fill(); ctx.stroke();
        // Brass scope barrel
        ctx.save();
        ctx.translate(cx, 32);
        ctx.rotate(-0.22);
        rr(ctx, -20, -8, 38, 15, 6);
        ctx.fillStyle = '#e5b94c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#a8e6ff';
        ctx.beginPath(); ctx.ellipse(18, -0.5, 4, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }

      case 'prop_postbox': {
        // Classic vintage red coastal cylindrical postbox (60 x 90)
        rr(ctx, cx - 14, 24, 28, 52, 8);
        ctx.fillStyle = '#e04c44'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.stroke();
        ctx.fillStyle = '#ee5d54';
        ctx.beginPath(); ctx.ellipse(cx, 26, 17, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        rr(ctx, cx - 8, 36, 16, 4.5, 2);
        ctx.fillStyle = '#2a3342'; ctx.fill();
        break;
      }

      case 'prop_bollards': {
        // Wooden sailboat mooring bollards & coiled rope (90 x 64)
        var bp = [cx - 22, cx + 18];
        for (var bi = 0; bi < bp.length; bi++) {
          rr(ctx, bp[bi] - 8, 16 + bi * 6, 16, 30, 4);
          ctx.fillStyle = '#8c623d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.strokeStyle = '#e5c88c'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(bp[bi], 26 + bi * 6, 9, 0.1, Math.PI - 0.1); ctx.stroke();
        }
        break;
      }

      case 'prop_bottle_crate': {
        // Wooden crate with glass message-in-a-bottle flasks (76 x 64)
        isoBox(ctx, cx, h - 10, 26, 24, 22, '#cfa064', '#e3b87e', '#ba8c52', 1.8);
        var botCols = ['#84e0d8', '#92ccf5', '#a6e8b8'];
        for (var bt = 0; bt < 3; bt++) {
          rr(ctx, cx - 16 + bt * 12, 12, 8, 22, 3);
          ctx.fillStyle = botCols[bt]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        }
        break;
      }

      case 'prop_book_stall': {
        // Stacked secondhand wooden book stall (120 x 90)
        isoBox(ctx, cx, h - 14, 46, 42, 26, '#e5bd82', '#cfa266', '#b88b50', 1.9);
        var sCols = ['#e35f52', '#4c94d4', '#f2c34e', '#6cc28e', '#9b74c9'];
        for (var sb = 0; sb < 5; sb++) {
          rr(ctx, cx - 34 + sb * 13, h - 58 + (sb % 2) * 4, 11, 22, 2);
          ctx.fillStyle = sCols[sb]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        }
        break;
      }

      case 'prop_bike_rack': {
        // Seaside coastal bicycles parked in rack (110 x 80)
        var bkCols = ['#52bfd1', '#f5b842'];
        for (var bki = 0; bki < 2; bki++) {
          var bkx = cx - 16 + bki * 30;
          var bky = cy + 6 - bki * 6;
          ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(bkx - 13, bky + 12, 8.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(bkx + 13, bky + 8, 8.5, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = bkCols[bki]; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.moveTo(bkx - 13, bky + 12); ctx.lineTo(bkx, bky - 4); ctx.lineTo(bkx + 13, bky + 8); ctx.stroke();
        }
        break;
      }

      case 'boat_sailboat': {
        // Moored white-sail wooden sailboat (150 x 170)
        // Water reflection ripple
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(cx, h - 22, 54, 14, 0, 0, Math.PI * 2); ctx.stroke();
        // Hull
        poly(ctx, [[cx - 50, h - 42], [cx + 50, h - 42], [cx + 34, h - 18], [cx - 38, h - 18]], '#ffffff', INK, 2.0);
        poly(ctx, [[cx - 46, h - 32], [cx + 46, h - 32], [cx + 40, h - 24], [cx - 42, h - 24]], '#3f88c9', false);
        // Mast & billowing white triangular sails!
        ctx.strokeStyle = '#8c5e3a'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(cx, h - 42); ctx.lineTo(cx, 16); ctx.stroke();
        poly(ctx, [[cx + 2, 20], [cx + 48, h - 52], [cx + 2, h - 52]], '#fffdf8', INK, 1.9);
        poly(ctx, [[cx - 2, 32], [cx - 38, h - 54], [cx - 2, h - 54]], '#e8f5fc', INK, 1.8);
        // Cute coral pennant flag at masthead
        poly(ctx, [[cx, 16], [cx + 18, 21], [cx, 26]], '#ff7466', INK, 1.3);
        break;
      }

      case 'boat_rowboat': {
        // Mint wooden rowboat with oars (120 x 70)
        ctx.fillStyle = '#7cd6c4'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(cx, cy + 4, 46, 18, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e6c08a';
        ctx.fillRect(cx - 16, cy - 8, 8, 22);
        ctx.fillRect(cx + 8, cy - 10, 8, 22);
        break;
      }

      case 'prop_surfboard_rack': {
        // Vertical colorful surfboard rack (100 x 110)
        var sfc = ['#ff7d6b', '#52c2d6', '#ffd652'];
        for (var sf = 0; sf < 3; sf++) {
          ctx.fillStyle = sfc[sf]; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(cx - 24 + sf * 24, cy, 10, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        rr(ctx, 14, h - 22, w - 28, 10, 3);
        ctx.fillStyle = '#a87646'; ctx.fill(); ctx.stroke();
        break;
      }

      case 'prop_bench_sea': {
        // Sea-view wooden boardwalk bench (110 x 80)
        isoBox(ctx, cx, h - 16, 42, 22, 16, '#e3ba82', '#cca168', '#b58a52', 1.8);
        poly(ctx, [[cx - 42, h - 32], [cx, h - 12], [cx, h - 30], [cx - 42, h - 50]], '#d6aa70', INK, 1.7);
        break;
      }

      case 'prop_streetlamp':
      case 'prop_streetlamp_2': {
        // Coastal wrought-iron / marine lantern post (60 x 150)
        ctx.strokeStyle = k === 'prop_streetlamp' ? '#364a60' : '#3a78ad';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(cx, h - 12); ctx.lineTo(cx, 32); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 8, 32, 8, Math.PI, 0); ctx.stroke();
        // Glowing warm lantern globe
        ctx.fillStyle = '#fff0a8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx + 16, 40, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        rr(ctx, cx - 10, h - 20, 20, 10, 4);
        ctx.fillStyle = '#364a60'; ctx.fill(); ctx.stroke();
        break;
      }

      case 'prop_buoy': {
        // Floating red-and-white maritime buoy (60 x 84)
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, h - 16, 20, 8, 0, 0, Math.PI * 2); ctx.stroke();
        poly(ctx, [[cx - 16, h - 18], [cx + 16, h - 18], [cx + 10, 34], [cx - 10, 34]], '#e34e44', INK, 1.8);
        poly(ctx, [[cx - 13, h - 32], [cx + 13, h - 32], [cx + 11, h - 44], [cx - 11, h - 44]], '#ffffff', false);
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(cx, 24, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'prop_fishing_net': {
        // Wooden drying rack with draped aqua fishing net (120 x 100)
        ctx.strokeStyle = '#8c603c'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(18, h - 14); ctx.lineTo(18, 22);
        ctx.moveTo(w - 18, h - 14); ctx.lineTo(w - 18, 22);
        ctx.moveTo(14, 24); ctx.lineTo(w - 14, 24);
        ctx.stroke();
        poly(ctx, [[22, 26], [w - 22, 26], [w - 26, h - 24], [26, h - 24]], 'rgba(130, 204, 212, 0.58)', INK, 1.5);
        // Net mesh crosshatch
        ctx.strokeStyle = 'rgba(42, 51, 66, 0.45)'; ctx.lineWidth = 1.1;
        for (var nm = 28; nm < w - 26; nm += 14) {
          ctx.beginPath(); ctx.moveTo(nm, 26); ctx.lineTo(nm, h - 24); ctx.stroke();
        }
        break;
      }

      case 'prop_crab_bucket': {
        // Beach sand bucket, shovel & cute tiny red crab (76 x 62)
        poly(ctx, [[cx - 18, 20], [cx + 6, 20], [cx + 3, h - 12], [cx - 15, h - 12]], '#ffd046', INK, 1.7);
        // Cute tiny red crab beside bucket
        ctx.fillStyle = '#eb584c'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(cx + 18, h - 18, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'prop_sandcastle': {
        // Golden sandcastle with tiny coral pennant flag (90 x 74)
        rr(ctx, cx - 26, cy + 2, 52, 22, 4);
        ctx.fillStyle = '#f2d08c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        rr(ctx, cx - 22, cy - 14, 16, 22, 3); ctx.fill(); ctx.stroke();
        rr(ctx, cx + 6, cy - 14, 16, 22, 3); ctx.fill(); ctx.stroke();
        rr(ctx, cx - 8, cy - 22, 16, 30, 3); ctx.fill(); ctx.stroke();
        poly(ctx, [[cx, cy - 22], [cx, cy - 32], [cx + 12, cy - 27], [cx, cy - 22]], '#ff7466', INK, 1.2);
        break;
      }

      // ==================== SHEET 4 (20): GREENERY & SEASIDE BOTANICALS ====================
      case 'tree_palm_1':
      case 'tree_palm_2':
      case 'tree_palm_3': {
        // Curved swaying Mediterranean/Kamakura palm tree (120 x 170)
        var lean = k === 'tree_palm_2' ? -10 : (k === 'tree_palm_3' ? 12 : 6);
        ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - lean * 0.5, h - 14); ctx.quadraticCurveTo(cx + lean, cy + 12, cx + lean * 0.4, 52); ctx.stroke();
        ctx.strokeStyle = '#c49664'; ctx.lineWidth = 9; ctx.stroke();
        // Palm fronds fanning from crown
        var fx = cx + lean * 0.4, fy = 52;
        var fronds = [[-42, -8, '#4ba86a'], [42, -8, '#4ba86a'], [-38, 18, '#5ec278'], [38, 18, '#5ec278'], [-18, -32, '#76d488'], [20, -30, '#76d488']];
        for (var fr = 0; fr < fronds.length; fr++) {
          var f = fronds[fr];
          ctx.fillStyle = f[2]; ctx.strokeStyle = INK; ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.quadraticCurveTo(fx + f[0] * 0.55, fy + f[1] - 14, fx + f[0], fy + f[1]);
          ctx.quadraticCurveTo(fx + f[0] * 0.45, fy + f[1] + 6, fx, fy);
          ctx.fill(); ctx.stroke();
        }
        // Coconuts
        ctx.fillStyle = '#8a5934'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(fx - 4, fy + 6, 4.5, 0, Math.PI * 2); ctx.arc(fx + 5, fy + 5, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'tree_lemon_1':
      case 'tree_lemon_2': {
        // Lush Mediterranean lemon tree loaded with bright yellow lemons (110 x 130)
        ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, h - 14); ctx.lineTo(cx, cy + 4); ctx.stroke();
        ctx.strokeStyle = '#996a42'; ctx.lineWidth = 6; ctx.stroke();
        drawHydrangeaBush(ctx, cx, cy - 12, 34, ['#5cb568', '#78cc78', '#469c56']);
        // Bright sunlit yellow lemons!
        var lms = [[-16, -22], [14, -20], [0, -30], [-12, -2], [16, -2], [2, -10]];
        ctx.fillStyle = '#ffe046'; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
        for (var lm = 0; lm < lms.length; lm++) {
          ctx.beginPath(); ctx.ellipse(cx + lms[lm][0], cy + lms[lm][1], 5, 3.8, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      case 'bush_hydrangea_1':
      case 'bush_hydrangea_2':
      case 'bush_hydrangea_3': {
        var hCols = k === 'bush_hydrangea_3' ? ['#c48ef0', '#f0a6d4', '#a6a4f5'] : ['#6db8f2', '#8fd0fa', '#9ba8f5'];
        drawHydrangeaBush(ctx, cx, cy + 4, 28, hCols);
        break;
      }

      case 'tree_olive': {
        // Silver-green Mediterranean olive tree (110 x 130)
        ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, h - 14); ctx.lineTo(cx, cy + 6); ctx.stroke();
        ctx.strokeStyle = '#8f7d68'; ctx.lineWidth = 6; ctx.stroke();
        drawHydrangeaBush(ctx, cx, cy - 12, 34, ['#8eb596', '#a8ccad', '#789e82']);
        break;
      }

      case 'tree_pine_sea': {
        // Windswept coastal black pine (Kamakura headland style, 110 x 130)
        ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 8, h - 14); ctx.quadraticCurveTo(cx + 8, cy + 10, cx - 2, cy - 14); ctx.stroke();
        ctx.strokeStyle = '#7d5a42'; ctx.lineWidth = 6; ctx.stroke();
        var tiers = [[cx - 12, cy - 22, 30, 14], [cx + 10, cy - 8, 28, 13], [cx - 4, cy - 36, 22, 11]];
        ctx.fillStyle = '#38785a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        for (var ti = 0; ti < tiers.length; ti++) {
          ctx.beginPath(); ctx.ellipse(tiers[ti][0], tiers[ti][1], tiers[ti][2], tiers[ti][3], -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      case 'bush_lavender': {
        // Terracotta planter box overflowing with purple coastal lavender (120 x 60)
        rr(ctx, 14, cy + 2, w - 28, 20, 4);
        ctx.fillStyle = '#d47c56'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        for (var lv = 22; lv <= w - 22; lv += 10) {
          ctx.strokeStyle = '#5da36a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(lv, cy + 2); ctx.lineTo(lv, 14); ctx.stroke();
          ctx.fillStyle = '#9c7ce0'; ctx.beginPath(); ctx.ellipse(lv, 14, 3.5, 7, 0, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'pot_cactus': {
        poly(ctx, [[cx - 14, cy + 6], [cx + 14, cy + 6], [cx + 10, h - 10], [cx - 10, h - 10]], '#d67c54', INK, 1.7);
        rr(ctx, cx - 8, 14, 16, 28, 8);
        ctx.fillStyle = '#5eb572'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
        ctx.fillStyle = '#ff88a8'; ctx.beginPath(); ctx.arc(cx, 13, 4, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'flower_cart': {
        // Wooden wheeled coastal flower cart (100 x 90)
        isoBox(ctx, cx, h - 22, 34, 28, 20, '#e3ba82', '#cfa064', '#b88a50', 1.8);
        drawHydrangeaBush(ctx, cx - 10, cy - 4, 18, ['#7cc0f5', '#ff9eb8', '#ffe070']);
        drawHydrangeaBush(ctx, cx + 14, cy - 2, 16, ['#ff9eb8', '#b5a0f5', '#7cc0f5']);
        ctx.fillStyle = '#8f5e38'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx - 16, h - 16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 16, h - 16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'grass_dune':
      case 'grass_dune_2': {
        // Swaying seaside pampas/dune grass tuft
        ctx.strokeStyle = '#6db578'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        for (var gr = -24; gr <= 24; gr += 8) {
          ctx.beginPath(); ctx.moveTo(cx + gr * 0.4, h - 10); ctx.quadraticCurveTo(cx + gr * 0.7, cy, cx + gr, 14 + Math.abs(gr) * 0.3); ctx.stroke();
        }
        break;
      }

      case 'rock_small': {
        var pebs = [[cx - 18, cy + 6, 18, 11, '#b0b8bd'], [cx + 16, cy + 8, 16, 10, '#9aa4ab'], [cx, cy - 2, 15, 9, '#c6cdd1']];
        for (var pb = 0; pb < pebs.length; pb++) {
          ctx.fillStyle = pebs[pb][4]; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(pebs[pb][0], pebs[pb][1], pebs[pb][2], pebs[pb][3], 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      case 'shell_cluster': {
        // Sea shells & orange starfish (90 x 52)
        ctx.fillStyle = '#ffe5dc'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx - 16, cy + 6, 12, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Cute 5-point starfish
        ctx.fillStyle = '#ff8a66';
        ctx.beginPath();
        for (var stp = 0; stp < 10; stp++) {
          var rad = stp % 2 === 0 ? 13 : 5.5;
          var ang = (stp * Math.PI) / 5 - Math.PI * 0.5;
          var sx = cx + 16 + Math.cos(ang) * rad;
          var sy = cy + 2 + Math.sin(ang) * rad;
          if (stp === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }

      case 'seagull_post': {
        // Wooden pier post with perched white seagull (60 x 90)
        rr(ctx, cx - 8, 38, 16, 40, 3);
        ctx.fillStyle = '#996c44'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(cx, 32, 12, 8, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx - 9, 23, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        poly(ctx, [[cx - 15, 22], [cx - 21, 24], [cx - 15, 26]], '#f2a83b', INK, 1.1);
        break;
      }

      case 'tree_cypress': {
        // Tall slender Mediterranean cypress (70 x 140)
        ctx.strokeStyle = '#7d5a3c'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(cx, h - 10); ctx.lineTo(cx, h - 32); ctx.stroke();
        ctx.fillStyle = '#3f8058'; ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.ellipse(cx, cy - 8, 18, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'pot_succulent_stairs': {
        var spx = [cx - 18, cx + 14];
        for (var si = 0; si < 2; si++) {
          poly(ctx, [[spx[si] - 10, cy + 4], [spx[si] + 10, cy + 4], [spx[si] + 7, h - 10], [spx[si] - 7, h - 10]], si === 0 ? '#d9825c' : '#5ca4d6', INK, 1.5);
          ctx.fillStyle = '#70c48a'; ctx.beginPath(); ctx.arc(spx[si], cy - 2, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      // ==================== SHEET 5 (20): 8 COASTAL CATS & 12 RESIDENTS ====================
      case 'cat_cow_window': {
        drawCoastalCat(ctx, cx, cy + 4, '#ffffff', '#2c323d', 'lounging', { scale: 1.0 });
        break;
      }

      case 'cat_orange_steps': {
        drawCoastalCat(ctx, cx, cy + 4, '#f5a64c', '#d97629', 'sleep', { scale: 0.96 });
        break;
      }

      case 'cat_grey_pier': {
        drawCoastalCat(ctx, cx, cy + 4, '#9ea8b4', '#636d78', 'sit', { scale: 0.95 });
        break;
      }

      case 'cat_white_cafe': {
        drawCoastalCat(ctx, cx, cy + 4, '#fffdf9', '#e8eef5', 'sit', { scale: 0.95 });
        break;
      }

      case 'cat_calico_lemon': {
        drawCoastalCat(ctx, cx, cy + 4, '#fffaf2', '#e88b3f', 'sit', { scale: 0.95, calico: true });
        break;
      }

      case 'cat_siamese_chair': {
        drawCoastalCat(ctx, cx, cy + 4, '#f2e2c8', '#5e493d', 'lounging', { scale: 0.96, sunglasses: true });
        break;
      }

      case 'cat_black_postbox': {
        drawCoastalCat(ctx, cx, cy + 4, '#292e3a', null, 'sit', { scale: 0.9 });
        break;
      }

      case 'cat_yellow_boat': {
        drawCoastalCat(ctx, cx, cy + 4, '#ffd25c', '#e6a832', 'sit', { scale: 0.9 });
        break;
      }

      case 'char_girl_book': {
        drawCoastalPerson(ctx, cx, cy + 12, { shirt: '#ffffff', dress: true, hair: '#4a3832', strawHat: true, hatRibbon: '#4a95d4' });
        // Open blue book in hands
        rr(ctx, cx - 10, cy + 6, 20, 12, 2);
        ctx.fillStyle = '#4e96d4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        break;
      }

      case 'char_painter': {
        // Wooden easel with miniature lighthouse painting!
        ctx.strokeStyle = '#8c5e3a'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 26, h - 12); ctx.lineTo(cx - 16, 20);
        ctx.moveTo(cx - 6, h - 12); ctx.lineTo(cx - 16, 20);
        ctx.stroke();
        rr(ctx, cx - 30, 26, 28, 24, 2);
        ctx.fillStyle = '#d9f3fc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#e04f44'; ctx.fillRect(cx - 18, 30, 5, 16);
        // Painter with beret
        drawCoastalPerson(ctx, cx + 16, cy + 12, { shirt: '#fff6e0', stripes: true, pants: '#465d78', beret: '#d95448', scale: 0.9 });
        break;
      }

      case 'char_surfer_boy': {
        // Vertical striped surfboard behind surfer boy
        ctx.fillStyle = '#52c2d6'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(cx + 16, cy, 10, 36, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawCoastalPerson(ctx, cx - 8, cy + 14, { shirt: '#ffd652', pants: '#3b82c4', hair: '#543c2c', scale: 0.92 });
        break;
      }

      case 'char_gelato_lady': {
        drawCoastalPerson(ctx, cx - 4, cy + 12, { shirt: '#ffa6bc', dress: true, hair: '#5c4238', strawHat: true, hatRibbon: '#ff7d9d' });
        // Ice cream cone in hand
        poly(ctx, [[cx + 10, cy + 4], [cx + 20, cy + 4], [cx + 15, cy + 16]], '#e6ac6e', INK, 1.3);
        ctx.fillStyle = '#98e6d8'; ctx.beginPath(); ctx.arc(cx + 15, cy + 1, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case 'char_grandpa_fishing': {
        drawCoastalPerson(ctx, cx - 14, cy + 14, { shirt: '#f0ead8', pants: '#5c6a7a', hair: '#d8d6d2', strawHat: true, hatRibbon: '#6e5c4a', scale: 0.92 });
        // Fishing rod & dangling line
        ctx.strokeStyle = '#7d5232'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx - 2, cy + 8); ctx.lineTo(cx + 34, 18); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(cx + 34, 18); ctx.lineTo(cx + 34, h - 18); ctx.stroke();
        break;
      }

      case 'char_couple_bike': {
        // Retro mint coastal bicycle between strolling couple (116 x 92)
        ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(cx - 14, h - 18, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 14, h - 18, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#58c4b8'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 14, h - 18); ctx.lineTo(cx, h - 32); ctx.lineTo(cx + 14, h - 18); ctx.stroke();
        drawCoastalPerson(ctx, cx - 32, cy + 12, { shirt: '#ffffff', stripes: true, pants: '#3e648c', scale: 0.88 });
        drawCoastalPerson(ctx, cx + 32, cy + 12, { shirt: '#ffe082', dress: true, strawHat: true, hatRibbon: '#e66c5c', scale: 0.86 });
        break;
      }

      case 'char_kid_waves': {
        drawCoastalPerson(ctx, cx, cy + 10, { shirt: '#6ec8e8', pants: '#ff8a6b', scale: 0.78, lx: -14, ly: -10, rx: 14, ry: -10 });
        break;
      }

      case 'char_bookseller': {
        drawCoastalPerson(ctx, cx - 4, cy + 12, { shirt: '#7ab58e', pants: '#4d5d6e', hair: '#4a3830', scale: 0.94 });
        rr(ctx, cx + 8, cy + 4, 14, 10, 2);
        ctx.fillStyle = '#e36456'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        break;
      }

      case 'char_barista': {
        drawCoastalPerson(ctx, cx, cy + 12, { shirt: '#3e84c4', pants: '#2f3d4d', cap: '#3e84c4', scale: 0.92 });
        break;
      }

      case 'char_postman': {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(cx - 14, h - 16, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 16, h - 18, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e04e46'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 14, h - 16); ctx.lineTo(cx, h - 30); ctx.lineTo(cx + 16, h - 18); ctx.stroke();
        drawCoastalPerson(ctx, cx, cy + 4, { shirt: '#4c94d4', pants: '#2d445c', cap: '#4c94d4', scale: 0.82 });
        break;
      }

      case 'char_lighthouse_keeper': {
        drawCoastalPerson(ctx, cx - 4, cy + 12, { shirt: '#3c5a78', pants: '#2e3c4c', hair: '#dedbd6', cap: '#3c5a78', scale: 0.94 });
        // Glowing brass lantern in hand
        rr(ctx, cx + 10, cy + 6, 10, 14, 3);
        ctx.fillStyle = '#ffe47a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        break;
      }

      case 'char_dog_beach': {
        // Happy golden retriever puppy running on beach (84 x 66)
        ctx.save();
        ctx.translate(cx, cy + 4);
        ctx.fillStyle = '#f2be6b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.ellipse(2, 4, 17, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-13, -4, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Floppy golden ears
        ctx.fillStyle = '#d99e48';
        ctx.beginPath(); ctx.ellipse(-19, -2, 4, 7, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(-15, -5, 1.5, 0, Math.PI * 2); ctx.arc(-9, -5, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff859d';
        ctx.beginPath(); ctx.arc(-12, 0, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }

      default: {
        rr(ctx, 8, 8, w - 16, h - 16, 10);
        ctx.fillStyle = '#9edcf2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
    }

    ctx.restore();
  }

  // --- Live Animated Overlay Effects when Coastal Zones Wake Up! ---
  function drawStickerLiveOverlay(ctx, def, placed, t, timeMode, weather) {
    var anim = def.animType;
    var isNight = timeMode === 'night';
    var isDusk = timeMode === 'dusk';
    var time = t || 0;

    ctx.save();
    ctx.translate(placed.x, placed.y);

    if (anim === 'lighthouse_beam') {
      // Rotating sweeping golden lighthouse beam at dusk/night (+ subtle sunlit glint in daytime!)
      var ly = -def.h * 0.5 + 48;
      var angle = time * 0.85;
      var beamAlpha = isNight ? 0.44 : (isDusk ? 0.30 : 0.12);
      ctx.save();
      ctx.translate(0, ly);
      for (var b = 0; b < 2; b++) {
        ctx.save();
        ctx.rotate(angle + b * Math.PI);
        var grad = ctx.createLinearGradient(0, 0, 230, 0);
        grad.addColorStop(0, 'rgba(255, 236, 140, ' + beamAlpha.toFixed(2) + ')');
        grad.addColorStop(1, 'rgba(255, 224, 110, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(230, -38);
        ctx.lineTo(230, 38);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Bright Fresnel core glow
      var coreR = 26 + Math.sin(time * 4) * 4;
      var cg = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR);
      cg.addColorStop(0, 'rgba(255, 250, 200, 0.85)');
      cg.addColorStop(1, 'rgba(255, 220, 110, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, coreR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (anim === 'glass_sparkle') {
      // Shimmering sunlight sparkles dancing on glass bookstore & greenhouse roof!
      for (var sp = 0; sp < 4; sp++) {
        var ph = (time * 0.9 + sp * 0.25) % 1;
        var a = Math.sin(ph * Math.PI) * 0.85;
        var sx = -45 + sp * 30;
        var sy = -def.h * 0.26 + Math.sin(sp * 2.1) * 16;
        ctx.strokeStyle = 'rgba(255, 255, 240, ' + a.toFixed(2) + ')';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy); ctx.lineTo(sx + 6, sy);
        ctx.moveTo(sx, sy - 6); ctx.lineTo(sx, sy + 6);
        ctx.stroke();
      }
    } else if (anim === 'steam') {
      // Rising fragrant coastal coffee aroma curls
      for (var sm = 0; sm < 3; sm++) {
        var sp2 = (time * 0.52 + sm * 0.33) % 1;
        ctx.strokeStyle = 'rgba(255, 252, 245, ' + ((1 - sp2) * 0.72).toFixed(2) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-8 + sm * 9 + Math.sin(time * 2.2 + sm) * 4, -14 - sp2 * 28, 4 + sp2 * 5, 0.2, Math.PI * 1.4);
        ctx.stroke();
      }
    } else if (anim === 'boat_bob') {
      // Gentle water bobbing foam ring around moored sailboat / rowboat / buoy
      var bob = Math.sin(time * 2.2) * 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.42 + 0.25 * Math.sin(time * 2.2)).toFixed(2) + ')';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, def.h * 0.36 + bob * 0.4, def.w * 0.36 + bob, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (anim === 'music_notes') {
      // Floating musical notes drifting from the seaside piano terrace
      var notes = ['♪', '♫'];
      for (var mn = 0; mn < 2; mn++) {
        var mp = (time * 0.45 + mn * 0.5) % 1;
        ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.85;
        ctx.fillStyle = '#4895d6';
        ctx.font = '700 14px sans-serif';
        ctx.fillText(notes[mn], -6 + mn * 14 + Math.sin(time * 3 + mn) * 5, -18 - mp * 32);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'windmill') {
      // Gentle breeze arc around coastal windmill sails
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -def.h * 0.12, 34, time * 1.5, time * 1.5 + 1.2);
      ctx.stroke();
    } else if (anim === 'palm_sway' || anim === 'leaf_sway' || anim === 'pennant') {
      // Sunlit breeze sparkle drifting past leaves / pennants
      var bp = (time * 0.48) % 1;
      ctx.fillStyle = anim === 'leaf_sway' ? 'rgba(255, 232, 110, ' + (Math.sin(bp * Math.PI) * 0.7).toFixed(2) + ')' : 'rgba(255, 255, 255, ' + (Math.sin(bp * Math.PI) * 0.65).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(-18 + bp * 42, -16 + Math.sin(time * 2.5) * 6, 4, 2.2, time, 0, Math.PI * 2);
      ctx.fill();
    } else if (anim === 'wave_splash') {
      var wp = (time * 0.85) % 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + ((1 - wp) * 0.72).toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, def.h * 0.2, 40 + wp * 26, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (anim === 'cat_tail') {
      // Wagging coastal cat purr note
      var hp = (time * 0.45) % 1;
      if (hp < 0.7) {
        ctx.globalAlpha = Math.sin((hp / 0.7) * Math.PI) * 0.85;
        ctx.fillStyle = '#ff859d';
        ctx.font = '700 13px sans-serif';
        ctx.fillText('♪', 18 + Math.sin(time * 3) * 4, -18 - hp * 18);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'cat_zzz') {
      for (var z = 0; z < 2; z++) {
        var zp = (time * 0.4 + z * 0.5) % 1;
        ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.85;
        ctx.fillStyle = '#4e6380';
        ctx.font = '800 ' + (10 + z * 3) + 'px sans-serif';
        ctx.fillText('Z', 6 + zp * 14, -10 - zp * 20);
      }
      ctx.globalAlpha = 1;
    }

    // Warm nighttime & dusk glow for coastal shops, lamps, and lighthouse
    if ((isNight || isDusk) && def.nightGlow) {
      var na = isNight ? 0.36 : 0.18;
      var rad = def.nightGlow.r || 78;
      var oy = def.nightGlow.oy || 0;
      var lg = ctx.createRadialGradient(0, oy, 6, 0, oy, rad);
      lg.addColorStop(0, def.nightGlow.col || ('rgba(255, 224, 145, ' + na + ')'));
      lg.addColorStop(1, 'rgba(255, 200, 100, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(0, oy, rad, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  SP.CoastalBookstoreArt = {
    drawBaseScene: drawBaseScene,
    drawStickerArt: drawStickerArt,
    drawStickerLiveOverlay: drawStickerLiveOverlay
  };
})(window);
