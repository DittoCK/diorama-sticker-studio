(function (global) {
  'use strict';

  // 《深夜千灯美食街》 night-market-22 — Handcrafted isometric lantern-lit vector art
  var SP = (global.StickerPlatform = global.StickerPlatform || {});
  var INK = '#2f2128';
  var FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  var TAU = Math.PI * 2;

  // ---------------- Shared hand-drawn isometric vector primitives ----------------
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

  function rrFill(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || 1.8; ctx.stroke(); }
  }

  function pathPoly(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  function poly(ctx, pts, fill, stroke, lw) {
    pathPoly(ctx, pts);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) {
      ctx.strokeStyle = stroke || INK;
      ctx.lineWidth = lw || 2.1;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function line(ctx, x1, y1, x2, y2, col, lw) {
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circ(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || 1.8; ctx.stroke(); }
  }

  function ell(ctx, x, y, rx, ry, rot, fill, stroke, lw) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || 1.8; ctx.stroke(); }
  }

  function shadow(ctx, x, y, rx, ry, a) {
    ctx.fillStyle = 'rgba(47, 33, 40, ' + (a || 0.2) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }

  function txt(ctx, s, x, y, size, col, weight, align) {
    ctx.fillStyle = col || INK;
    ctx.font = (weight || '800') + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  function hexA(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function lerp(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }

  // 2:1 isometric prism anchored at bottom-front corner (cx, cy)
  function isoBox(ctx, cx, cy, lx, rx, h, topCol, leftCol, rightCol, lw) {
    var p0 = [cx, cy];
    var pL = [cx - lx, cy - lx * 0.48];
    var pR = [cx + rx, cy - rx * 0.48];
    var pB = [cx - lx + rx, cy - lx * 0.48 - rx * 0.48];
    var t0 = [p0[0], p0[1] - h];
    var tL = [pL[0], pL[1] - h];
    var tR = [pR[0], pR[1] - h];
    var tB = [pB[0], pB[1] - h];
    poly(ctx, [pL, p0, t0, tL], leftCol, INK, lw || 2.1);
    poly(ctx, [p0, pR, tR, t0], rightCol, INK, lw || 2.1);
    poly(ctx, [tL, t0, tR, tB], topCol, INK, lw || 2.1);
    return { p0: p0, pL: pL, pR: pR, pB: pB, t0: t0, tL: tL, tR: tR, tB: tB, lx: lx, rx: rx, h: h };
  }

  // Point on an iso wall: u = distance along the wall from its left end, v = height above ground
  function wallPt(b, side, u, v) {
    if (side === 'left') return [b.pL[0] + u, b.pL[1] + u * 0.48 - v];
    return [b.p0[0] + u, b.p0[1] - u * 0.48 - v];
  }

  function wallQuad(ctx, b, side, u0, u1, v0, v1, fill, stroke, lw) {
    poly(ctx, [wallPt(b, side, u0, v0), wallPt(b, side, u1, v0), wallPt(b, side, u1, v1), wallPt(b, side, u0, v1)], fill, stroke, lw || 1.6);
  }

  function isoWindow(ctx, x, y, w, h, side, paneCol, frameCol) {
    var sy = side === 'left' ? 0.48 : -0.48;
    poly(ctx, [[x, y], [x + w, y + w * sy], [x + w, y + w * sy + h], [x, y + h]], paneCol || '#ffe7a8', frameCol || INK, 1.7);
    ctx.strokeStyle = frameCol || INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + w * sy * 0.5);
    ctx.lineTo(x + w * 0.5, y + w * sy * 0.5 + h);
    ctx.moveTo(x, y + h * 0.5);
    ctx.lineTo(x + w, y + w * sy + h * 0.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.18, y + w * sy * 0.18 + h * 0.36);
    ctx.lineTo(x + w * 0.4, y + w * sy * 0.4 + h * 0.14);
    ctx.stroke();
  }

  // Shoji-style lit window on a wall (warm paper grid)
  function wallWin(ctx, b, side, u, v, ww, wh, pane, shoji) {
    var p = wallPt(b, side, u, v + wh);
    if (!shoji) { isoWindow(ctx, p[0], p[1], ww, wh, side, pane); return; }
    var sy = side === 'left' ? 0.48 : -0.48;
    poly(ctx, [[p[0], p[1]], [p[0] + ww, p[1] + ww * sy], [p[0] + ww, p[1] + ww * sy + wh], [p[0], p[1] + wh]], pane || '#ffe3a0', INK, 1.7);
    ctx.strokeStyle = 'rgba(122, 78, 52, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 1; i < 3; i++) {
      var fx = ww * i / 3;
      ctx.moveTo(p[0] + fx, p[1] + fx * sy);
      ctx.lineTo(p[0] + fx, p[1] + fx * sy + wh);
    }
    for (var j = 1; j < 3; j++) {
      var fy = wh * j / 3;
      ctx.moveTo(p[0], p[1] + fy);
      ctx.lineTo(p[0] + ww, p[1] + ww * sy + fy);
    }
    ctx.stroke();
  }

  // Japanese gable roof sitting on an isoBox top (ridge parallel to the left wing)
  function isoGable(ctx, b, rise, cFront, cBack, cGable, ov, lw) {
    ov = ov == null ? 0.1 : ov;
    var mx = (b.tL[0] + b.tR[0]) * 0.5;
    var my = (b.tL[1] + b.tR[1]) * 0.5;
    function ex(p) { return [mx + (p[0] - mx) * (1 + ov), my + (p[1] - my) * (1 + ov) + 3]; }
    var t0 = ex(b.t0), tL = ex(b.tL), tR = ex(b.tR), tB = ex(b.tB);
    var rA = [(t0[0] + tR[0]) * 0.5, (t0[1] + tR[1]) * 0.5 - rise];
    var rB = [(tL[0] + tB[0]) * 0.5, (tL[1] + tB[1]) * 0.5 - rise];
    poly(ctx, [rA, rB, tB, tR], cBack, INK, lw || 2);
    poly(ctx, [t0, tL, rB, rA], cFront, INK, lw || 2);
    poly(ctx, [t0, tR, rA], cGable, INK, lw || 2);
    ctx.strokeStyle = 'rgba(47, 33, 40, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (var i = 1; i < 7; i++) {
      var a = lerp(t0, tL, i / 7);
      var c = lerp(rA, rB, i / 7);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(c[0], c[1]);
    }
    ctx.stroke();
    line(ctx, rA[0], rA[1], rB[0], rB[1], INK, 3.4);
    return { rA: rA, rB: rB, t0: t0, tL: tL, tR: tR, tB: tB };
  }

  function isoSignText(ctx, cx, cy, w, h, skewY, bg, borderCol, text, textCol, fontSize, vertical) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, skewY || 0, 0, 1, 0, 0);
    rr(ctx, -w * 0.5, -h * 0.5, w, h, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = borderCol || INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, -w * 0.5 + 3, -h * 0.5 + 3, w - 6, h - 6, 3);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (text) {
      ctx.fillStyle = textCol || '#fffdf5';
      ctx.font = '800 ' + (fontSize || 13) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (vertical) {
        var n = text.length;
        for (var i = 0; i < n; i++) ctx.fillText(text[i], 0, (i - (n - 1) / 2) * (fontSize || 13) * 1.08);
      } else {
        ctx.fillText(text, 0, 1);
      }
    }
    ctx.restore();
  }

  function wallSign(ctx, b, side, uc, vc, sw, sh, bg, border, text, tc, fs, vertical) {
    var p = wallPt(b, side, uc, vc);
    isoSignText(ctx, p[0], p[1], sw, sh, side === 'left' ? 0.48 : -0.48, bg, border, text, tc, fs, vertical);
  }

  function isoAwning(ctx, x1, y1, x2, y2, depth, drop, colA, colB, stripes) {
    var n = stripes || 6;
    var dx = (x2 - x1) / n;
    var dy = (y2 - y1) / n;
    var outX = (y2 > y1) ? -depth : depth;
    var outY = depth * 0.52;
    for (var i = 0; i < n; i++) {
      var ax = x1 + dx * i, ay = y1 + dy * i;
      var bx = ax + dx, by = ay + dy;
      var col = i % 2 === 0 ? colA : colB;
      poly(ctx, [[ax, ay], [bx, by], [bx + outX, by + outY + drop], [ax + outX, ay + outY + drop]], col, INK, 1.5);
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc((ax + bx) * 0.5 + outX, (ay + by) * 0.5 + outY + drop, Math.hypot(dx, dy) * 0.46, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }

  // ---------------- Lanterns, noren & food props ----------------
  // Red paper chochin lantern centered at (x, y); bounds ≈ x±0.8r, y-r-cord .. y+r+9
  function drawLantern(ctx, x, y, r, col, label, opts) {
    opts = opts || {};
    var rx = r * 0.78;
    var cord = opts.cord == null ? 5 : opts.cord;
    if (cord > 0) line(ctx, x, y - r - cord, x, y - r, INK, 1.3);
    ell(ctx, x, y, rx, r, 0, col, INK, 1.7);
    ctx.strokeStyle = 'rgba(47, 33, 40, 0.38)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (var j = -2; j <= 2; j++) {
      var yy = y + r * j / 3;
      var half = rx * Math.sqrt(Math.max(0, 1 - (j / 3) * (j / 3)));
      ctx.moveTo(x - half, yy);
      ctx.lineTo(x + half, yy);
    }
    ctx.stroke();
    ell(ctx, x - rx * 0.36, y - r * 0.3, rx * 0.2, r * 0.42, 0.15, 'rgba(255, 255, 236, 0.38)', false);
    if (label) txt(ctx, label, x, y + 0.5, Math.max(6, r * 0.82), opts.labelCol || INK, '900');
    rrFill(ctx, x - rx * 0.56, y - r - 1.5, rx * 1.12, 4, 1.5, '#3b2a2c', INK, 1.1);
    rrFill(ctx, x - rx * 0.56, y + r - 2.5, rx * 1.12, 4, 1.5, '#3b2a2c', INK, 1.1);
    if (opts.tassel !== false) line(ctx, x, y + r + 1.5, x, y + r + 8, opts.tasselCol || '#e8b04a', 2);
  }

  // Rope of lanterns: quadratic sag; each lantern hangs r+4 below the rope point
  function drawLanternString(ctx, x1, y1, x2, y2, sag, n, r, cols, labels) {
    var mx = (x1 + x2) * 0.5;
    var my = (y1 + y2) * 0.5 + sag;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    for (var i = 0; i < n; i++) {
      var tt = (i + 1) / (n + 1);
      var px = (1 - tt) * (1 - tt) * x1 + 2 * (1 - tt) * tt * mx + tt * tt * x2;
      var py = (1 - tt) * (1 - tt) * y1 + 2 * (1 - tt) * tt * my + tt * tt * y2;
      drawLantern(ctx, px, py + r + 4, r, cols[i % cols.length], labels ? labels[i % labels.length] : '', { cord: 4 });
    }
    circ(ctx, x1, y1, 2.6, '#6b4a33', INK, 1.2);
    circ(ctx, x2, y2, 2.6, '#6b4a33', INK, 1.2);
  }

  // Split noren curtain hanging from a rod at (x, y), optional iso skew
  function drawNoren(ctx, x, y, w, h, col, text, skew, textCol) {
    ctx.save();
    ctx.translate(x, y);
    if (skew) ctx.transform(1, skew, 0, 1, 0, 0);
    var n = text ? Math.max(2, text.length) : 3;
    var pw = w / n;
    for (var i = 0; i < n; i++) {
      var px = i * pw;
      var hh = h - (i % 2 ? 3 : 0);
      ctx.beginPath();
      ctx.moveTo(px + 1, 2);
      ctx.lineTo(px + pw - 1, 2);
      ctx.lineTo(px + pw - 1, hh);
      ctx.quadraticCurveTo(px + pw * 0.5, hh + 3, px + 1, hh);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 4, hh - 6);
      ctx.lineTo(px + pw - 4, hh - 6);
      ctx.stroke();
      if (text && text[i]) txt(ctx, text[i], px + pw * 0.5, h * 0.5, Math.min(pw * 0.68, h * 0.5), textCol || '#fff8ea', '900');
    }
    line(ctx, -3, 1, w + 3, 1, '#6b4a33', 3.4);
    ctx.restore();
  }

  function drawBowl(ctx, x, y, s, soup) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(-13, 13, 0, 14);
    ctx.quadraticCurveTo(13, 13, 14, 0);
    ctx.closePath();
    ctx.fillStyle = '#d6453b';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#fff3e0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-2, 6);
    ctx.lineTo(2, 4);
    ctx.lineTo(6, 6);
    ctx.lineTo(10, 4);
    ctx.stroke();
    ell(ctx, 0, 0, 14, 4.6, 0, soup || '#f3c77a', INK, 1.5);
    ctx.strokeStyle = '#fff1b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(-5, -2.5, -1, 0);
    ctx.quadraticCurveTo(3, 2.5, 7, 0);
    ctx.stroke();
    circ(ctx, 5, -0.5, 2.6, '#ffffff', INK, 0.9);
    circ(ctx, 5, -0.5, 1.2, '#f6b42c', false);
    poly(ctx, [[-10, -1.5], [-6, -3.5], [-5, 1], [-9, 2]], '#2e4a32', INK, 0.8);
    line(ctx, 4, -3, 16, -12, '#c99360', 1.6);
    line(ctx, 7, -2, 18, -9, '#c99360', 1.6);
    ctx.restore();
  }

  function drawFoliage(ctx, cx, cy, r, pal) {
    var cols = pal || ['#4b8f4e', '#6ab05a', '#8dcb69', '#b2df7d'];
    var puffs = [
      [-r * 0.55, r * 0.15, r * 0.5, 0], [r * 0.55, r * 0.18, r * 0.48, 0], [0, r * 0.25, r * 0.55, 1],
      [-r * 0.42, -r * 0.28, r * 0.5, 1], [r * 0.42, -r * 0.24, r * 0.48, 1], [0, -r * 0.42, r * 0.52, 2],
      [-r * 0.18, -r * 0.12, r * 0.42, 2], [r * 0.2, -r * 0.35, r * 0.32, 3]
    ];
    for (var i = 0; i < puffs.length; i++) circ(ctx, cx + puffs[i][0], cy + puffs[i][1], puffs[i][2], cols[puffs[i][3]], INK, 1.8);
    ctx.fillStyle = 'rgba(255, 246, 210, 0.42)';
    for (var d = 0; d < 6; d++) {
      var ang = d * 1.08 + 0.4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r * 0.45, cy - r * 0.22 + Math.sin(ang) * r * 0.26, 2.2, 0, TAU);
      ctx.fill();
    }
  }

  function drawMapleLeaf(ctx, x, y, s, col, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 === 0 ? s : s * 0.45;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  function drawMapleTree(ctx, cx, baseY, r, pal) {
    shadow(ctx, cx, baseY - 2, r * 0.75, r * 0.2, 0.22);
    poly(ctx, [[cx - 6, baseY], [cx + 6, baseY], [cx + 4, baseY - r * 0.9], [cx - 4, baseY - r * 0.9]], '#6e4433', INK, 1.8);
    line(ctx, cx, baseY - r * 0.6, cx - r * 0.35, baseY - r * 1.0, '#6e4433', 3);
    line(ctx, cx + 1, baseY - r * 0.7, cx + r * 0.32, baseY - r * 1.05, '#6e4433', 3);
    drawFoliage(ctx, cx, baseY - r * 1.35, r * 0.82, pal || ['#a8303a', '#d1453e', '#ec7444', '#f7b057']);
    var lc = ['#f7c15a', '#ff8a4a', '#e5483f'];
    for (var i = 0; i < 6; i++) {
      var a = i * 1.05 + 0.3;
      drawMapleLeaf(ctx, cx + Math.cos(a) * r * 0.55, baseY - r * 1.35 + Math.sin(a) * r * 0.42, 4.2, lc[i % 3], a);
    }
  }

  function drawBambooClump(ctx, cx, baseY, hgt, n, spread) {
    shadow(ctx, cx, baseY - 2, spread * 0.7, 6, 0.2);
    for (var i = 0; i < n; i++) {
      var bx = cx - spread * 0.5 + (spread * i) / Math.max(1, n - 1);
      var top = baseY - hgt + (i % 2) * 14 + (i % 3) * 5;
      var lean = (i - (n - 1) / 2) * 2.2;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.4;
      ctx.beginPath();
      ctx.moveTo(bx, baseY - 3);
      ctx.lineTo(bx + lean, top);
      ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#7fb35a' : '#9ccc68';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      for (var k = 1; k < 5; k++) {
        var f = k / 5;
        var nx = bx + lean * f, ny = baseY - 3 + (top - baseY + 3) * f;
        line(ctx, nx - 2.6, ny, nx + 2.6, ny, INK, 1.1);
      }
      for (var l = 0; l < 2; l++) {
        var lf = 0.55 + l * 0.3;
        var lx = bx + lean * lf, ly = baseY + (top - baseY) * lf;
        var dir = (i + l) % 2 ? 1 : -1;
        ell(ctx, lx + dir * 8, ly - 2, 8, 2.8, dir * 0.45, '#6aa84f', INK, 1);
      }
    }
  }

  function drawWheel(ctx, x, y, r) {
    circ(ctx, x, y, r, '#5a3b2a', INK, 1.8);
    circ(ctx, x, y, r * 0.66, '#8a5d3b', INK, 1.1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 4;
      ctx.moveTo(x - Math.cos(a) * r * 0.64, y - Math.sin(a) * r * 0.64);
      ctx.lineTo(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64);
    }
    ctx.stroke();
    circ(ctx, x, y, 2, '#e8c06a', INK, 0.9);
  }

  function drawStool(ctx, x, y, col) {
    line(ctx, x - 5, y, x - 6, y + 9, INK, 1.8);
    line(ctx, x + 5, y, x + 6, y + 9, INK, 1.8);
    ell(ctx, x, y, 8, 3.4, 0, col || '#d6453b', INK, 1.5);
  }

  function drawSkewer(ctx, x, y, ang, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang || 0);
    line(ctx, 0, 0, 0, -20, '#d9b27c', 1.6);
    for (var i = 0; i < 3; i++) ell(ctx, 0, -7 - i * 4.6, 3.2, 2.4, 0, col || '#b86a36', INK, 1);
    ctx.restore();
  }

  // ---------------- Residents ----------------
  // Origin = torso center; bounds at scale 1 ≈ x -14..+14 (+items), y -33..+23
  function drawPerson(ctx, cx, cy, o) {
    o = o || {};
    var sc = o.scale || 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    shadow(ctx, 0, 18, 12, 4.5, 0.22);
    var lh = [o.lx != null ? o.lx : -13, o.ly != null ? o.ly : 3];
    var rh = [o.rx != null ? o.rx : 13, o.ry != null ? o.ry : 3];
    var robe = o.yukata || o.dress;

    if (!robe) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 6); ctx.lineTo(-5, 16);
      ctx.moveTo(4, 6); ctx.lineTo(5, 16);
      ctx.stroke();
      ctx.strokeStyle = o.pants || '#3f4a66';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else {
      line(ctx, -4, 12, -4, 16.5, INK, 3);
      line(ctx, 4, 12, 4, 16.5, INK, 3);
    }

    // Arms (behind torso)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -6); ctx.lineTo(lh[0], lh[1]);
    ctx.moveTo(8, -6); ctx.lineTo(rh[0], rh[1]);
    ctx.stroke();
    ctx.strokeStyle = o.shirt || '#e9805f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    circ(ctx, lh[0], lh[1], 2.2, '#ffe0c4', INK, 1);
    circ(ctx, rh[0], rh[1], 2.2, '#ffe0c4', INK, 1);

    // Torso
    if (o.yukata) {
      poly(ctx, [[-8, -10], [8, -10], [10, 14], [-10, 14]], o.yukata, INK, 2);
      ctx.fillStyle = o.pattern || 'rgba(255,255,255,0.75)';
      var dots = [[-5, -4], [4, 0], [-3, 9], [6, 9], [0, -7]];
      for (var d = 0; d < dots.length; d++) {
        ctx.beginPath();
        ctx.arc(dots[d][0], dots[d][1], 1.5, 0, TAU);
        ctx.fill();
      }
      line(ctx, -3, -10, 3, 0, INK, 1.4);
      poly(ctx, [[-9, -1], [9, -1], [9.4, 4], [-9.4, 4]], o.obi || '#f2c14e', INK, 1.4);
      if (o.bow) {
        ell(ctx, 10, 1.5, 3.6, 2.6, 0.4, o.obi || '#f2c14e', INK, 1);
      }
    } else if (o.dress) {
      poly(ctx, [[-8, -9], [8, -9], [11, 11], [-11, 11]], o.shirt || '#f48fa8', INK, 2);
    } else {
      rrFill(ctx, -9, -10, 18, 18, 6, o.shirt || '#e9805f', INK, 2);
    }
    if (o.apron) poly(ctx, [[-6, -6], [6, -6], [7, 10], [-7, 10]], o.apron, INK, 1.4);
    if (o.tie) poly(ctx, [[0, -9], [2, -6], [0.6, 2], [-0.6, 2], [-2, -6]], o.tie, INK, 1);
    if (o.happi) {
      line(ctx, -7, -10, -2, 8, o.happi, 2.4);
      line(ctx, 7, -10, 2, 8, o.happi, 2.4);
    }

    // Head
    circ(ctx, 0, -19, 10.5, '#ffe0c4', INK, 2);
    ctx.fillStyle = o.hair || '#4a352d';
    ctx.beginPath();
    ctx.arc(0, -21, 10.8, Math.PI * 1.02, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (o.bun) circ(ctx, 0, -31.5, 4.2, o.hair || '#4a352d', INK, 1.8);
    if (o.twin) {
      circ(ctx, -10, -24, 3.6, o.hair || '#4a352d', INK, 1.5);
      circ(ctx, 10, -24, 3.6, o.hair || '#4a352d', INK, 1.5);
    }
    if (o.flower) circ(ctx, 7, -28, 3, o.flower, INK, 1.1);
    if (o.headband) {
      poly(ctx, [[-10.5, -24], [10.5, -24], [10.5, -20.5], [-10.5, -20.5]], o.headband, INK, 1.3);
      line(ctx, 10, -22, 14, -18, o.headband, 2);
    }
    if (o.towel) {
      poly(ctx, [[-9, -27], [9, -27], [7, -32], [-7, -32]], '#ffffff', INK, 1.4);
      line(ctx, -5, -29.5, 5, -29.5, '#7fb2d9', 1.2);
    }
    if (o.cap) {
      ctx.fillStyle = o.cap;
      ctx.beginPath();
      ctx.arc(0, -22, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      rrFill(ctx, -12, -24, 24, 4, 2, o.capBrim || o.cap, INK, 1.6);
      if (o.badge) circ(ctx, 0, -27, 2, o.badge, INK, 0.8);
    }

    // Face
    var eyeY = -18;
    if (o.closedEyes) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-3.6, eyeY, 1.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.moveTo(5.4, eyeY);
      ctx.arc(3.6, eyeY, 1.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      circ(ctx, -3.6, eyeY, 1.4, INK, false);
      circ(ctx, 3.6, eyeY, 1.4, INK, false);
    }
    if (o.glasses) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-3.6, eyeY, 3, 0, TAU);
      ctx.moveTo(6.6, eyeY);
      ctx.arc(3.6, eyeY, 3, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(242, 120, 112, 0.55)';
    ctx.beginPath();
    ctx.arc(-6.2, -15.2, 2, 0, TAU);
    ctx.arc(6.2, -15.2, 2, 0, TAU);
    ctx.fill();
    if (o.mouth === 'open') {
      circ(ctx, 0, -14.5, 2, '#b8403a', INK, 1);
    } else if (o.mouth === 'blow') {
      circ(ctx, 0, -14.5, 1.3, false, INK, 1.1);
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -15.5, 2.4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    if (o.mustache) poly(ctx, [[-4, -13.5], [0, -14.8], [4, -13.5], [0, -12.6]], o.hair || INK, INK, 0.8);

    // Held items
    if (o.beer) {
      rrFill(ctx, rh[0] - 3, rh[1] - 12, 8, 11, 1.5, '#f6c445', INK, 1.3);
      rrFill(ctx, rh[0] - 3.5, rh[1] - 15, 9, 4, 2, '#ffffff', INK, 1);
    }
    if (o.skewer) drawSkewer(ctx, lh[0], lh[1], -0.3, '#c0703a');
    if (o.lantern) drawLantern(ctx, rh[0] + 1, rh[1] + 12, 6.5, o.lantern, '', { cord: 5, tassel: false });
    if (o.camera) {
      rrFill(ctx, -7, -21, 14, 9, 2, '#3a3440', INK, 1.3);
      circ(ctx, 0, -16.5, 3.4, '#8fc4e8', INK, 1.1);
      rrFill(ctx, 3, -23.5, 4, 2.5, 1, '#e8e2ea', INK, 0.8);
    }
    if (o.ladle) {
      line(ctx, rh[0], rh[1], rh[0] + 6, rh[1] - 14, '#a77a4f', 1.8);
      ell(ctx, rh[0] + 7, rh[1] - 15, 3.6, 2.2, 0, '#d9d2c8', INK, 1);
    }
    if (o.tray) {
      ell(ctx, rh[0] + 2, rh[1] - 2, 9, 3.2, 0, '#8a5a3a', INK, 1.3);
      circ(ctx, rh[0] + 2, rh[1] - 6, 3.4, o.tray, INK, 1);
    }
    if (o.whistle) {
      rrFill(ctx, 1, -14.5, 7, 3, 1.2, '#e8c34a', INK, 0.9);
    }
    if (o.boat) {
      poly(ctx, [[-7, -2], [7, -2], [5, 3], [-5, 3]], '#e8c78f', INK, 1.2);
      circ(ctx, -3, -3.5, 2.4, '#c9813e', INK, 0.8);
      circ(ctx, 2, -3.5, 2.4, '#c9813e', INK, 0.8);
    }
    if (o.fan) {
      line(ctx, lh[0], lh[1], lh[0] - 4, lh[1] - 7, '#a77a4f', 1.4);
      circ(ctx, lh[0] - 6, lh[1] - 11, 5.5, o.fan, INK, 1.2);
    }
    ctx.restore();
  }

  // ---------------- Cats ----------------
  // o: { body, patch, patch2, stripes, points, eye, pose, scale, closed }
  function catEars(ctx, x, y, r, body, inner) {
    poly(ctx, [[x - r * 0.9, y - r * 0.55], [x - r * 0.72, y - r * 1.38], [x - r * 0.2, y - r * 0.85]], body, INK, 1.6);
    poly(ctx, [[x + r * 0.2, y - r * 0.85], [x + r * 0.72, y - r * 1.38], [x + r * 0.9, y - r * 0.55]], body, INK, 1.6);
    if (inner) {
      poly(ctx, [[x - r * 0.75, y - r * 0.68], [x - r * 0.68, y - r * 1.12], [x - r * 0.38, y - r * 0.84]], inner, false);
      poly(ctx, [[x + r * 0.38, y - r * 0.84], [x + r * 0.68, y - r * 1.12], [x + r * 0.75, y - r * 0.68]], inner, false);
    }
  }

  function catFace(ctx, x, y, r, o) {
    if (o.closed) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x - r * 0.36, y, r * 0.22, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.moveTo(x + r * 0.58, y);
      ctx.arc(x + r * 0.36, y, r * 0.22, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (o.happy) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x - r * 0.36, y + 1, r * 0.22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.moveTo(x + r * 0.58, y + 1);
      ctx.arc(x + r * 0.36, y + 1, r * 0.22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      circ(ctx, x - r * 0.36, y, r * 0.17, o.eye || INK, false);
      circ(ctx, x + r * 0.36, y, r * 0.17, o.eye || INK, false);
      if (o.eye && o.eye !== INK) {
        circ(ctx, x - r * 0.36, y, r * 0.07, INK, false);
        circ(ctx, x + r * 0.36, y, r * 0.07, INK, false);
      }
    }
    circ(ctx, x, y + r * 0.26, r * 0.12, '#ff98a8', false);
    ctx.fillStyle = 'rgba(255, 130, 140, 0.42)';
    ctx.beginPath();
    ctx.arc(x - r * 0.62, y + r * 0.3, r * 0.2, 0, TAU);
    ctx.arc(x + r * 0.62, y + r * 0.3, r * 0.2, 0, TAU);
    ctx.fill();
  }

  function drawCat(ctx, cx, cy, o) {
    o = o || {};
    var body = o.body || '#f5a54a';
    var inner = o.inner || '#ffb8c4';
    var pose = o.pose || 'sit';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(o.scale || 1, o.scale || 1);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    function tail(x1, y1, qx, qy, x2, y2, col) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(qx, qy, x2, y2);
      ctx.stroke();
      ctx.strokeStyle = col || o.points || body;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    if (pose === 'sit' || pose === 'beckon') {
      shadow(ctx, 0, 18, 13, 3.6, 0.2);
      tail(8, 13, 19, 9, 16, -2);
      ell(ctx, 0, 8, 10.5, 11, 0, body, INK, 1.9);
      if (o.patch) ell(ctx, 5, 6, 5, 6, 0.2, o.patch, false);
      if (o.patch2) ell(ctx, -5, 11, 4, 4, 0, o.patch2, false);
      if (o.stripes) {
        ctx.strokeStyle = o.stripes;
        ctx.lineWidth = 2;
        for (var s = 0; s < 3; s++) { ctx.beginPath(); ctx.moveTo(4 + s * 2, 1 + s * 4); ctx.lineTo(9, 3 + s * 4); ctx.stroke(); }
      }
      ell(ctx, -4, 17, 3.4, 2.2, 0, o.paw || '#fff7ec', INK, 1.2);
      if (pose !== 'beckon') ell(ctx, 4, 17, 3.4, 2.2, 0, o.paw || '#fff7ec', INK, 1.2);
      if (o.bib) {
        ell(ctx, 0, 1.5, 6, 3, 0, o.bib, INK, 1.2);
        circ(ctx, 0, 4.2, 2.2, '#f4c542', INK, 1);
      }
      if (pose === 'beckon') {
        ell(ctx, 4, 13, 5.5, 4.4, 0, '#f4c542', INK, 1.2);
        txt(ctx, '千', 4, 13.3, 5, '#a3412e', '900');
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-12, -6); ctx.stroke();
        ctx.strokeStyle = body;
        ctx.lineWidth = 3;
        ctx.stroke();
        circ(ctx, -12.5, -7.5, 3.4, o.paw || '#fff7ec', INK, 1.2);
      }
      circ(ctx, 0, -6, 10, o.points ? body : body, INK, 1.9);
      if (o.points) ell(ctx, 0, -4.5, 6.5, 4.6, 0, o.points, false);
      if (o.patch) ell(ctx, -4.5, -10, 4.6, 3.6, -0.3, o.patch, false);
      if (o.patch2) ell(ctx, 5, -9.5, 3.6, 3.2, 0.3, o.patch2, false);
      if (o.stripes) { line(ctx, -2, -15, -2, -11, o.stripes, 1.6); line(ctx, 2, -15, 2, -11, o.stripes, 1.6); }
      catEars(ctx, 0, -6, 10, o.points || body, inner);
      catFace(ctx, 0, -6, 10, o);
    } else if (pose === 'loaf' || pose === 'curl') {
      shadow(ctx, 0, 14, 18, 3.6, 0.2);
      tail(14, 8, 18, 15, 2, 15);
      ell(ctx, 2, 6, 16, 9.5, 0, body, INK, 1.9);
      if (o.patch) ell(ctx, 7, 3, 6, 4, 0.2, o.patch, false);
      if (o.patch2) ell(ctx, -2, 9, 4, 3, 0, o.patch2, false);
      if (o.stripes) {
        ctx.strokeStyle = o.stripes;
        ctx.lineWidth = 2;
        for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(k * 5, -2); ctx.lineTo(k * 5 + 1, 5); ctx.stroke(); }
      }
      circ(ctx, -11, -2, 9, body, INK, 1.9);
      if (o.patch) ell(ctx, -14, -5, 3.6, 3, -0.3, o.patch, false);
      catEars(ctx, -11, -2, 9, o.points || body, inner);
      catFace(ctx, -11, -2, 9, { closed: pose === 'curl' || o.closed, eye: o.eye, happy: o.happy });
    } else if (pose === 'lie') {
      shadow(ctx, 0, 12, 24, 3.6, 0.2);
      tail(20, 4, 30, 8, 27, 20);
      ell(ctx, 2, 4, 22, 8.5, 0, body, INK, 1.9);
      if (o.stripes) {
        ctx.strokeStyle = o.stripes;
        ctx.lineWidth = 2.4;
        for (var q = -2; q < 4; q++) { ctx.beginPath(); ctx.moveTo(q * 6, -4); ctx.quadraticCurveTo(q * 6 + 2, 1, q * 6 - 1, 6); ctx.stroke(); }
      }
      ell(ctx, -14, 11, 4, 2.4, 0, '#fff7ec', INK, 1.1);
      ell(ctx, -6, 12, 4, 2.4, 0, '#fff7ec', INK, 1.1);
      circ(ctx, -19, -2, 9.5, body, INK, 1.9);
      if (o.stripes) { line(ctx, -21, -10, -21, -6.5, o.stripes, 1.6); line(ctx, -17, -10, -17, -6.5, o.stripes, 1.6); }
      catEars(ctx, -19, -2, 9.5, body, inner);
      catFace(ctx, -19, -2, 9.5, { happy: true });
    } else if (pose === 'bath') {
      circ(ctx, 0, 0, 11, body, INK, 1.9);
      if (o.stripes) { line(ctx, -3, -9, -3, -5, o.stripes, 1.8); line(ctx, 3, -9, 3, -5, o.stripes, 1.8); }
      catEars(ctx, 0, 0, 11, body, inner);
      catFace(ctx, 0, 0, 11, { closed: true });
      poly(ctx, [[-8, -9], [8, -9], [6, -15], [-6, -15]], '#ffffff', INK, 1.4);
      line(ctx, -4, -12, 4, -12, '#7fb2d9', 1.3);
      ell(ctx, -12, 9, 4, 2.6, 0, '#fff7ec', INK, 1.1);
      ell(ctx, 12, 9, 4, 2.6, 0, '#fff7ec', INK, 1.1);
    } else if (pose === 'peek') {
      circ(ctx, 0, 0, 11, body, INK, 1.9);
      if (o.patch) ell(ctx, 4, -4, 4.4, 3.6, 0.3, o.patch, false);
      catEars(ctx, 0, 0, 11, body, inner);
      catFace(ctx, 0, 0, 11, { eye: o.eye });
      ell(ctx, -7, 10, 4, 2.8, 0, '#fff7ec', INK, 1.1);
      ell(ctx, 7, 10, 4, 2.8, 0, '#fff7ec', INK, 1.1);
    }
    ctx.restore();
  }

  // ---------------- Base Scene: twilight lantern alley, canal & diagonal railway ----------------
  var GEO = {
    alley: function (x) { return 1000 - 0.5 * x; },
    canal: function (x) { return 380 + 0.5 * x; },
    lane: function (x) { return 700 + 0.5 * x; },
    rail: function (x) { return 1470 - 0.33 * x; },
    alleyHalf: 75, canalHalf: 55, laneHalf: 42, railHalf: 38,
    crossX: 927.7, crossY: 1163.9
  };

  function band(f, half, xa, xb) {
    return [[xa, f(xa) - half], [xb, f(xb) - half], [xb, f(xb) + half], [xa, f(xa) + half]];
  }

  function makeRand(seed) {
    var s = seed;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  var _fields = null;
  function getFields(W, H) {
    if (_fields && _fields.W === W && _fields.H === H) return _fields;
    var rand = makeRand(9127);
    var cols = ['#fff6d1', '#ffd6e8', '#ccf6ff', '#e4d6ff', '#ffffff', '#ffe08a'];
    var stars = [], skyStars = [], skyline = [], gravel = [];
    for (var i = 0; i < 280; i++) stars.push({ x: 36 + rand() * (W - 72), y: 36 + rand() * (H - 90), r: 0.9 + rand() * 2.2, ph: rand() * TAU, sp: 1 + rand() * 2.6, col: cols[i % cols.length] });
    for (var j = 0; j < 70; j++) skyStars.push({ x: 30 + rand() * (W - 60), y: 32 + rand() * 120, r: 0.6 + rand() * 1.6, ph: rand() * TAU });
    var x = 30;
    while (x < W - 30) {
      var bw = 34 + rand() * 52;
      skyline.push({ x: x, w: bw, h: 18 + rand() * 40, roof: rand() > 0.45, lit: Math.floor(rand() * 4), seed: rand() });
      x += bw + 2 + rand() * 10;
    }
    for (var g = 0; g < 520; g++) gravel.push({ u: rand(), v: rand() * 2 - 1, r: 0.8 + rand() * 1.6, c: rand() });
    _fields = { W: W, H: H, stars: stars, skyStars: skyStars, skyline: skyline, gravel: gravel };
    return _fields;
  }

  function scenePalette(surface, timeMode) {
    var p = {
      card0: '#3b2a4b', card1: '#271d36', frame: '#c9a46a', footer: '#ecd7ae',
      ground: '#a8929f', tile: 'rgba(58, 36, 52, 0.15)',
      qTop: 'rgba(206, 170, 126, 0.30)', qLeft: 'rgba(176, 116, 82, 0.30)', qRight: 'rgba(174, 78, 70, 0.24)',
      qBottom: 'rgba(236, 208, 172, 0.32)', qRail: 'rgba(96, 124, 88, 0.32)',
      alley: '#c9ad98', alleyEdge: '#6e5157', cobble: 'rgba(88, 56, 58, 0.24)', lane: '#bea493',
      water0: '#4a82a0', water1: '#284a70', bank: '#86737c', bankTop: '#d2c0b8',
      ballast: '#776a7b', sleeper: '#7a5038', rail: '#e4dfe8',
      skyTop: '#1f1d45', skyBot: '#6d4475', skyline: '#2c2140', moon: '#fff1c4', hill: '#3c2c55'
    };
    if (timeMode === 'day') {
      p.skyTop = '#8ab6df'; p.skyBot = '#f6dcc6'; p.skyline = '#7d6a8e'; p.moon = '#ffffff'; p.hill = '#9c8fb3';
    } else if (timeMode === 'dusk') {
      p.skyTop = '#4f4688'; p.skyBot = '#f29e7c'; p.skyline = '#4a3358'; p.hill = '#6a4c7a';
    }
    if (surface === 'starry') {
      p.card0 = '#1c1838'; p.card1 = '#110e24'; p.frame = '#e8c46a'; p.ground = '#6f6188'; p.tile = 'rgba(255, 230, 170, 0.08)';
      p.alley = '#9e88a3'; p.lane = '#94809c'; p.water0 = '#2f5690'; p.water1 = '#1b2f5c'; p.ballast = '#5c5270';
      p.qTop = 'rgba(120, 100, 170, 0.25)'; p.qBottom = 'rgba(140, 120, 180, 0.22)';
    } else if (surface === 'grid') {
      p.card0 = '#efe3cc'; p.card1 = '#e0cfae'; p.frame = '#9b7b58'; p.footer = '#6e5640'; p.ground = '#d9c7b0';
      p.tile = 'rgba(120, 92, 70, 0.10)'; p.alley = '#e8d5bd'; p.lane = '#e3cfb5'; p.water0 = '#86bad0'; p.water1 = '#5f95b5';
      p.ballast = '#a99b9e'; p.bank = '#b9a596'; p.bankTop = '#ecdfcf';
    } else if (surface === 'shimmer') {
      p.card0 = '#42305a'; p.card1 = '#2b2142'; p.ground = '#ae98aa';
    }
    return p;
  }

  function drawSky(ctx, W, top, P, t, timeMode, F) {
    var skyH = 178;
    var sg = ctx.createLinearGradient(0, top, 0, top + skyH);
    sg.addColorStop(0, P.skyTop);
    sg.addColorStop(1, P.skyBot);
    ctx.fillStyle = sg;
    ctx.fillRect(0, top, W, skyH);
    if (timeMode !== 'day') {
      for (var i = 0; i < F.skyStars.length; i++) {
        var s = F.skyStars[i];
        ctx.fillStyle = 'rgba(255, 246, 214, ' + (0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph))).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }
    }
    // Moon with soft halo + craters
    var mg = ctx.createRadialGradient(1050, 90, 10, 1050, 90, 80);
    mg.addColorStop(0, hexA(P.moon, 0.55));
    mg.addColorStop(1, hexA(P.moon, 0));
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(1050, 90, 80, 0, TAU);
    ctx.fill();
    circ(ctx, 1050, 90, 30, P.moon, 'rgba(120, 90, 60, 0.35)', 1.5);
    circ(ctx, 1040, 82, 5, 'rgba(210, 180, 130, 0.35)', false);
    circ(ctx, 1061, 99, 7, 'rgba(210, 180, 130, 0.3)', false);
    circ(ctx, 1058, 76, 3, 'rgba(210, 180, 130, 0.3)', false);
    // Distant hills
    ctx.fillStyle = P.hill;
    ctx.beginPath();
    ctx.moveTo(0, top + skyH);
    var hp = [[0, 150], [120, 118], [260, 140], [400, 104], [560, 136], [700, 112], [860, 142], [1000, 120], [1120, 138], [1200, 126]];
    for (var h = 0; h < hp.length; h++) ctx.lineTo(hp[h][0], top + hp[h][1]);
    ctx.lineTo(W, top + skyH);
    ctx.closePath();
    ctx.fill();
    // Distant rooftop silhouettes with warm lit windows + pagoda
    for (var b = 0; b < F.skyline.length; b++) {
      var bl = F.skyline[b];
      var by = top + skyH - bl.h;
      ctx.fillStyle = P.skyline;
      ctx.fillRect(bl.x, by, bl.w, bl.h + 4);
      if (bl.roof) poly(ctx, [[bl.x - 4, by], [bl.x + bl.w * 0.5, by - 12], [bl.x + bl.w + 4, by]], P.skyline, false);
      for (var wi = 0; wi < bl.lit; wi++) {
        var on = timeMode === 'day' ? 0.25 : (0.6 + 0.4 * Math.sin(t * 0.8 + bl.seed * 20 + wi));
        ctx.fillStyle = 'rgba(255, 206, 120, ' + on.toFixed(2) + ')';
        ctx.fillRect(bl.x + 6 + wi * 10, by + 8 + (wi % 2) * 9, 5, 5);
      }
    }
    var px = 168, py = top + skyH;
    for (var tier = 0; tier < 4; tier++) {
      var tw = 50 - tier * 10, ty = py - 22 - tier * 20;
      ctx.fillStyle = P.skyline;
      ctx.fillRect(px - tw * 0.32, ty, tw * 0.64, 22);
      poly(ctx, [[px - tw * 0.6, ty + 2], [px, ty - 8], [px + tw * 0.6, ty + 2]], P.skyline, false);
    }
    line(ctx, px, py - 108, px, py - 126, P.skyline, 2.4);
    // Bottom fade into the paved board
    var fg = ctx.createLinearGradient(0, top + skyH - 26, 0, top + skyH + 10);
    fg.addColorStop(0, hexA(P.ground, 0));
    fg.addColorStop(1, hexA(P.ground, 1));
    ctx.fillStyle = fg;
    ctx.fillRect(0, top + skyH - 26, W, 36);
  }

  function drawQuadrants(ctx, x0, x1, yTop, yBot, P) {
    var A = GEO.alley, C = GEO.canal, R = GEO.rail;
    var qL = [[x0, C(x0) + 55], [490, 680], [x0, A(x0) - 75]];
    var qR = [[750, 700], [x1, A(x1) + 75], [x1, C(x1) - 55]];
    var qB = [[x0, A(x0) + 75], [640, 755], [x1, C(x1) + 55], [x1, R(x1) - 38], [x0, R(x0) - 38]];
    var qRail = [[x0, R(x0) - 38], [x1, R(x1) - 38], [x1, yBot], [x0, yBot]];
    poly(ctx, [[x0, yTop + 150], [x1, yTop + 150], [x1, A(x1) - 75], [600, 625], [x0, C(x0) - 55]], P.qTop, false);
    poly(ctx, qL, P.qLeft, false);
    poly(ctx, qR, P.qRight, false);
    poly(ctx, qB, P.qBottom, false);
    poly(ctx, qRail, P.qRail, false);
    // Yokocho boardwalk planks (left quadrant)
    ctx.save();
    pathPoly(ctx, qL);
    ctx.clip();
    ctx.strokeStyle = 'rgba(92, 56, 40, 0.22)';
    ctx.lineWidth = 1.2;
    for (var k = -800; k < 800; k += 14) { ctx.beginPath(); ctx.moveTo(0, 700 + k); ctx.lineTo(600, 400 + k); ctx.stroke(); }
    ctx.restore();
    // Red-brick herringbone hint (right quadrant)
    ctx.save();
    pathPoly(ctx, qR);
    ctx.clip();
    ctx.strokeStyle = 'rgba(120, 40, 36, 0.2)';
    ctx.lineWidth = 1.1;
    for (var r = 300; r < 1100; r += 12) {
      ctx.setLineDash([16, 6]);
      ctx.lineDashOffset = (r % 24) ? 0 : 11;
      ctx.beginPath(); ctx.moveTo(700, r); ctx.lineTo(1200, r + 250); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    // Round river cobbles (bottom plaza)
    ctx.save();
    pathPoly(ctx, qB);
    ctx.clip();
    ctx.fillStyle = 'rgba(120, 92, 80, 0.14)';
    for (var cy = 760; cy < 1420; cy += 22) {
      for (var cx = 30 + ((cy / 22) % 2) * 11; cx < 1180; cx += 22) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 7, 4, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawCanal(ctx, x0, x1, P, t, glowK) {
    var C = GEO.canal;
    poly(ctx, band(C, 64, x0 - 20, x1 + 20), P.bank, 'rgba(47,33,40,0.55)', 2);
    var wpts = band(C, 55, x0 - 20, x1 + 20);
    var wg = ctx.createLinearGradient(622, 646, 578, 734);
    wg.addColorStop(0, P.water0);
    wg.addColorStop(0.5, P.water1);
    wg.addColorStop(1, P.water0);
    poly(ctx, wpts, wg, 'rgba(47,33,40,0.6)', 2);
    // Stone coping joints along both banks
    ctx.strokeStyle = P.bankTop;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 - 20, C(x0 - 20) - 59); ctx.lineTo(x1 + 20, C(x1 + 20) - 59);
    ctx.moveTo(x0 - 20, C(x0 - 20) + 59); ctx.lineTo(x1 + 20, C(x1 + 20) + 59);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(47,33,40,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var jx = x0; jx < x1; jx += 26) {
      ctx.moveTo(jx, C(jx) - 64); ctx.lineTo(jx + 3, C(jx) - 56);
      ctx.moveTo(jx + 13, C(jx + 13) + 56); ctx.lineTo(jx + 16, C(jx + 13) + 64);
    }
    ctx.stroke();
    ctx.save();
    pathPoly(ctx, wpts);
    ctx.clip();
    // Gentle ripples
    ctx.strokeStyle = 'rgba(200, 230, 255, 0.22)';
    ctx.lineWidth = 1.4;
    for (var i = 0; i < 46; i++) {
      var rx = x0 + ((i * 97 + t * 14) % (x1 - x0));
      var ry = C(rx) + ((i * 37) % 80) - 40;
      ctx.beginPath();
      ctx.moveTo(rx - 10, ry);
      ctx.quadraticCurveTo(rx, ry - 3, rx + 10, ry);
      ctx.stroke();
    }
    // Warm golden lantern reflections shimmering on the water
    var refl = [70, 150, 240, 330, 420, 520, 700, 790, 880, 960, 1050, 1130];
    for (var r = 0; r < refl.length; r++) {
      var bx = refl[r];
      var side = r % 2 ? 1 : -1;
      var by = C(bx) + side * 30;
      for (var k = 0; k < 5; k++) {
        var a = (0.18 + 0.22 * glowK) * (0.55 + 0.45 * Math.sin(t * 2.4 + r * 1.7 + k)) * (1 - k * 0.16);
        ctx.fillStyle = (r % 3 === 0 ? 'rgba(255, 120, 90, ' : 'rgba(255, 210, 120, ') + a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(bx + Math.sin(t * 3 + k + r) * 3, by - side * k * 6, 10 - k * 1.4, 1.8, 0, 0, TAU);
        ctx.fill();
      }
    }
    // Lily pads
    var pads = [[120, 430], [990, 870], [1080, 925], [300, 540]];
    for (var p = 0; p < pads.length; p++) {
      ell(ctx, pads[p][0], pads[p][1] + 22, 9, 4.5, 0, '#5f9a64', 'rgba(47,33,40,0.5)', 1);
    }
    ctx.restore();
  }

  function drawStreetBand(ctx, pts, f, half, xa, xb, fill, edge, P) {
    poly(ctx, pts, fill, edge, 2.4);
    ctx.save();
    pathPoly(ctx, pts);
    ctx.clip();
    ctx.strokeStyle = P.cobble;
    ctx.lineWidth = 1.2;
    for (var k = -half + 8, row = 0; k < half; k += 13, row++) {
      ctx.setLineDash([18, 5]);
      ctx.lineDashOffset = row % 2 ? 11 : 0;
      ctx.beginPath();
      ctx.moveTo(xa, f(xa) + k);
      ctx.lineTo(xb, f(xb) + k);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 246, 230, 0.4)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xa, f(xa) - half + 3); ctx.lineTo(xb, f(xb) - half + 3);
    ctx.moveTo(xa, f(xa) + half - 3); ctx.lineTo(xb, f(xb) + half - 3);
    ctx.stroke();
    ctx.restore();
  }

  function drawRailway(ctx, x0, x1, P, F) {
    var R = GEO.rail, L = GEO.lane;
    var d = [0.9497, -0.3134], n = [0.3134, 0.9497];
    var bpts = band(R, 38, x0 - 20, x1 + 20);
    poly(ctx, bpts, P.ballast, 'rgba(47,33,40,0.6)', 2);
    ctx.save();
    pathPoly(ctx, bpts);
    ctx.clip();
    for (var g = 0; g < F.gravel.length; g++) {
      var gr = F.gravel[g];
      var gx = x0 - 20 + gr.u * (x1 - x0 + 40);
      ctx.fillStyle = gr.c > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(30,20,30,0.18)';
      ctx.beginPath();
      ctx.arc(gx, R(gx) + gr.v * 34, gr.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    for (var sx = x0 - 10; sx < x1 + 20; sx += 19) {
      var c = [sx, R(sx)];
      poly(ctx, [
        [c[0] - n[0] * 22 - d[0] * 4, c[1] - n[1] * 22 - d[1] * 4], [c[0] - n[0] * 22 + d[0] * 4, c[1] - n[1] * 22 + d[1] * 4],
        [c[0] + n[0] * 22 + d[0] * 4, c[1] + n[1] * 22 + d[1] * 4], [c[0] + n[0] * 22 - d[0] * 4, c[1] + n[1] * 22 - d[1] * 4]
      ], P.sleeper, 'rgba(47,33,40,0.6)', 1);
    }
    // Lane passes over the track: wooden crossing planks
    var lpts = band(L, 42, 300, x1 + 20);
    ctx.save();
    pathPoly(ctx, lpts);
    ctx.clip();
    poly(ctx, band(R, 30, x0, x1 + 20), '#8e7466', false);
    ctx.strokeStyle = 'rgba(47,33,40,0.35)';
    ctx.lineWidth = 1;
    for (var pk = -24; pk <= 24; pk += 8) {
      ctx.beginPath();
      ctx.moveTo(800, R(800) + pk); ctx.lineTo(1060, R(1060) + pk);
      ctx.stroke();
    }
    ctx.restore();
    // Steel rails
    for (var side = -1; side <= 1; side += 2) {
      var ox = n[0] * 12 * side, oy = n[1] * 12 * side;
      line(ctx, x0 - 20 + ox, R(x0 - 20) + oy, x1 + 20 + ox, R(x1 + 20) + oy, '#3a3040', 4.6);
      line(ctx, x0 - 20 + ox, R(x0 - 20) + oy - 1, x1 + 20 + ox, R(x1 + 20) + oy - 1, P.rail, 2.2);
    }
    // Yellow-black stop lines on the lane either side of the crossing
    var u = [0.894, 0.447], m = [-0.447, 0.894];
    for (var s2 = -1; s2 <= 1; s2 += 2) {
      var pc = [GEO.crossX + u[0] * 62 * s2, GEO.crossY + u[1] * 62 * s2];
      line(ctx, pc[0] - m[0] * 36, pc[1] - m[1] * 36, pc[0] + m[0] * 36, pc[1] + m[1] * 36, '#f2c84b', 5);
      ctx.setLineDash([6, 6]);
      line(ctx, pc[0] - m[0] * 36, pc[1] - m[1] * 36, pc[0] + m[0] * 36, pc[1] + m[1] * 36, '#2f2128', 5);
      ctx.setLineDash([]);
    }
  }

  function drawBridgeDeck(ctx, P) {
    // The alley crosses the canal on a stone footbridge: shadows + balustrades
    var A = GEO.alley;
    ctx.fillStyle = 'rgba(20, 16, 40, 0.28)';
    poly(ctx, [[490, A(490) + 75], [600, A(600) + 75], [640, A(640) + 82], [530, A(530) + 82]], 'rgba(20,16,40,0.25)', false);
    var rails = [[490, 600, -75], [640, 750, 75]];
    for (var i = 0; i < rails.length; i++) {
      var xa = rails[i][0], xb = rails[i][1], off = rails[i][2];
      var ya = A(xa) + off, yb = A(xb) + off;
      poly(ctx, [[xa, ya], [xb, yb], [xb, yb - 12], [xa, ya - 12]], '#cdbdb4', INK, 1.8);
      for (var pp = 0; pp <= 4; pp++) {
        var px = xa + (xb - xa) * pp / 4, py = ya + (yb - ya) * pp / 4;
        rrFill(ctx, px - 4, py - 18, 8, 18, 2, '#e0d2c8', INK, 1.4);
        circ(ctx, px, py - 19, 3.6, '#e0d2c8', INK, 1.2);
      }
    }
  }

  function drawLightPools(ctx, glowK, t) {
    var A = GEO.alley, L = GEO.lane;
    var spots = [[90, 0], [250, 22], [410, -18], [760, 16], [920, -20], [1080, 18]];
    for (var i = 0; i < spots.length; i++) {
      var x = spots[i][0], y = A(x) + spots[i][1];
      var a = (0.12 + 0.24 * glowK) * (0.92 + 0.08 * Math.sin(t * 2 + i));
      var g = ctx.createRadialGradient(x, y, 4, x, y, 78);
      g.addColorStop(0, 'rgba(255, 198, 112, ' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 170, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 78, 0, TAU);
      ctx.fill();
    }
    var lane = [480, 700, 1100];
    for (var j = 0; j < lane.length; j++) {
      var lg = ctx.createRadialGradient(lane[j], L(lane[j]), 4, lane[j], L(lane[j]), 60);
      lg.addColorStop(0, 'rgba(255, 220, 140, ' + (0.1 + 0.2 * glowK).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lane[j], L(lane[j]), 60, 0, TAU);
      ctx.fill();
    }
    // Printed festoon wires zig-zagging over the alley with tiny bulbs
    var cols = ['#ffd36a', '#ff8a6a', '#ffe9b0'];
    for (var x = 60; x < 1150; x += 120) {
      if (x > 470 && x < 760) continue;
      var a1 = [x, A(x) - 74], a2 = [x + 60, A(x + 60) + 74];
      ctx.strokeStyle = 'rgba(47, 33, 40, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a1[0], a1[1]);
      ctx.quadraticCurveTo((a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2 + 16, a2[0], a2[1]);
      ctx.stroke();
      for (var b = 1; b < 6; b++) {
        var f = b / 6;
        var bx = a1[0] + (a2[0] - a1[0]) * f;
        var by = a1[1] + (a2[1] - a1[1]) * f + 16 * 2 * f * (1 - f);
        var on = 0.45 + 0.55 * glowK * (0.7 + 0.3 * Math.sin(t * 3 + b + x));
        ctx.fillStyle = hexA(cols[b % 3], on.toFixed(2));
        ctx.beginPath();
        ctx.arc(bx, by + 2, 2.4, 0, TAU);
        ctx.fill();
      }
    }
  }

  function drawWetStreets(ctx, x0, yTop, W, innerH, t) {
    ctx.fillStyle = 'rgba(30, 40, 86, 0.14)';
    ctx.fillRect(x0, yTop, W, innerH);
    var A = GEO.alley, L = GEO.lane;
    var puddles = [[140, A(140) + 18, 46, 13], [330, A(330) - 22, 38, 11], [880, A(880) + 24, 52, 14], [1060, A(1060) - 16, 40, 11],
      [520, L(520) + 8, 40, 11], [780, L(780) - 10, 46, 12], [1120, L(1120) + 6, 36, 10], [300, 1290, 42, 12], [700, 1440, 50, 13], [980, 1370, 40, 11]];
    var neon = ['rgba(255, 110, 175, ', 'rgba(95, 224, 255, ', 'rgba(255, 211, 106, ', 'rgba(255, 130, 90, '];
    for (var i = 0; i < puddles.length; i++) {
      var p = puddles[i];
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, TAU);
      ctx.fillStyle = 'rgba(38, 44, 92, 0.42)';
      ctx.fill();
      ctx.clip();
      for (var k = 0; k < 3; k++) {
        var sx = p[0] - p[2] * 0.6 + k * p[2] * 0.6 + Math.sin(t * 1.6 + i + k) * 3;
        var a = 0.35 + 0.25 * Math.sin(t * 2.2 + i * 1.3 + k);
        ctx.fillStyle = neon[(i + k) % neon.length] + a.toFixed(2) + ')';
        ctx.fillRect(sx - 3, p[1] - p[3], 6, p[3] * 2);
      }
      var rp = (t * 0.7 + i * 0.37) % 1;
      ctx.strokeStyle = 'rgba(230, 240, 255, ' + (0.6 * (1 - rp)).toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(p[0] + ((i * 13) % 20) - 10, p[1], p[2] * 0.7 * rp + 2, p[3] * 0.7 * rp + 1, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(220, 230, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], p[2], p[3], 0, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
  }

  function drawSnowDust(ctx, x0, yTop, W, innerH, F) {
    ctx.fillStyle = 'rgba(244, 246, 255, 0.1)';
    ctx.fillRect(x0, yTop, W, innerH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (var i = 0; i < F.stars.length; i++) {
      var s = F.stars[i];
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.9, 0, TAU);
      ctx.fill();
    }
  }

  function drawSurfaceFinish(ctx, surfaceType, x0, yTop, W, innerH, t, tiltX, tiltY, F) {
    var stars = F.stars;
    if (surfaceType === 'shimmer' || surfaceType === 'starry') {
      var tx = (tiltX || 0) * 18, ty = (tiltY || 0) * 18;
      var strong = surfaceType === 'starry';
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * st.sp + st.ph + (tx + ty) * 0.08), 2);
        ctx.globalAlpha = pulse * (strong ? 0.9 : 0.7);
        ctx.fillStyle = strong ? (s % 4 === 0 ? '#ffe08a' : '#fff8e6') : st.col;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r * (strong ? 0.8 : 1), 0, TAU);
        ctx.fill();
        if (pulse > 0.78) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(st.x - st.r * 2.4, st.y); ctx.lineTo(st.x + st.r * 2.4, st.y);
          ctx.moveTo(st.x, st.y - st.r * 2.4); ctx.lineTo(st.x, st.y + st.r * 2.4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (strong) {
        // Gold-foil constellations across the twilight sky
        var cons = [[[90, 60], [140, 82], [196, 64], [240, 96]], [[560, 52], [610, 74], [660, 58], [690, 98], [740, 84]], [[880, 120], [930, 96], [968, 132]]];
        ctx.strokeStyle = 'rgba(240, 200, 110, 0.55)';
        ctx.lineWidth = 1;
        for (var c = 0; c < cons.length; c++) {
          ctx.beginPath();
          for (var q = 0; q < cons[c].length; q++) ctx.lineTo(cons[c][q][0], cons[c][q][1]);
          ctx.stroke();
          for (var q2 = 0; q2 < cons[c].length; q2++) circ(ctx, cons[c][q2][0], cons[c][q2][1], 2.4, '#ffe08a', false);
        }
        var vg = ctx.createRadialGradient(600, 800, 300, 600, 800, 1000);
        vg.addColorStop(0, 'rgba(10, 8, 30, 0)');
        vg.addColorStop(1, 'rgba(10, 8, 30, 0.32)');
        ctx.fillStyle = vg;
        ctx.fillRect(x0, yTop, W, innerH);
      } else {
        var sweep = ctx.createLinearGradient(tx * 4, ty * 4, 1200 + tx * 4, 1620 + ty * 4);
        sweep.addColorStop(0, 'rgba(255, 210, 236, 0.09)');
        sweep.addColorStop(0.5, 'rgba(200, 240, 255, 0.1)');
        sweep.addColorStop(1, 'rgba(255, 236, 190, 0.09)');
        ctx.fillStyle = sweep;
        ctx.fillRect(x0, yTop, W, innerH);
      }
    } else if (surfaceType === 'grid') {
      ctx.fillStyle = 'rgba(110, 86, 62, 0.24)';
      for (var gy = yTop + 12; gy < yTop + innerH; gy += 24) {
        for (var gx = x0 + 12; gx < x0 + W; gx += 24) ctx.fillRect(gx - 1, gy - 1, 2.2, 2.2);
      }
      ctx.strokeStyle = 'rgba(110, 86, 62, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var lx = x0 + 120; lx < x0 + W; lx += 120) { ctx.moveTo(lx, yTop); ctx.lineTo(lx, yTop + innerH); }
      for (var ly = yTop + 120; ly < yTop + innerH; ly += 120) { ctx.moveTo(x0, ly); ctx.lineTo(x0 + W, ly); }
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(60, 40, 50, 0.07)';
      for (var g = 0; g < stars.length; g += 2) ctx.fillRect(stars[g].x, stars[g].y, 2, 1.5);
    }
  }

  function drawBaseScene(ctx, W, H, surfaceType, timeMode, t, tiltX, tiltY, weather) {
    surfaceType = surfaceType || 'matte';
    timeMode = timeMode || 'night';
    t = t || 0;
    var P = scenePalette(surfaceType, timeMode);
    var F = getFields(W, H);
    var glowK = timeMode === 'night' ? 1 : (timeMode === 'dusk' ? 0.7 : 0.3);
    var pad = 26;
    var innerW = W - pad * 2;
    var innerH = H - pad * 2 - 22;
    var x0 = pad, x1 = W - pad, yTop = pad, yBot = pad + innerH;

    ctx.save();
    var cg = ctx.createLinearGradient(0, 0, W, H);
    cg.addColorStop(0, P.card0);
    cg.addColorStop(1, P.card1);
    rr(ctx, 0, 0, W, H, 18);
    ctx.fillStyle = cg;
    ctx.fill();

    ctx.save();
    rr(ctx, x0, yTop, innerW, innerH, 10);
    ctx.clip();
    ctx.fillStyle = P.ground;
    ctx.fillRect(x0, yTop, innerW, innerH);
    ctx.strokeStyle = P.tile;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var gx = -H; gx < W + H; gx += 40) {
      ctx.moveTo(gx, 0); ctx.lineTo(gx + H * 2, H);
      ctx.moveTo(gx, H); ctx.lineTo(gx + H * 2, 0);
    }
    ctx.stroke();

    drawQuadrants(ctx, x0, x1, yTop, yBot, P);
    drawSky(ctx, W, yTop, P, t, timeMode, F);
    drawCanal(ctx, x0, x1, P, t, glowK);
    drawStreetBand(ctx, band(GEO.lane, 42, 300, x1 + 20), GEO.lane, 42, 300, x1 + 20, P.lane, P.alleyEdge, P);
    drawRailway(ctx, x0, x1, P, F);
    drawStreetBand(ctx, band(GEO.alley, 75, x0 - 20, x1 + 20), GEO.alley, 75, x0 - 20, x1 + 20, P.alley, P.alleyEdge, P);
    drawBridgeDeck(ctx, P);
    drawLightPools(ctx, glowK, t);
    if (weather === 'rain') drawWetStreets(ctx, x0, yTop, innerW, innerH, t);
    else if (weather === 'snow') drawSnowDust(ctx, x0, yTop, innerW, innerH, F);
    drawSurfaceFinish(ctx, surfaceType, x0, yTop, innerW, innerH, t, tiltX, tiltY, F);
    ctx.restore();

    // Frame & printed card margin
    rr(ctx, x0, yTop, innerW, innerH, 10);
    ctx.strokeStyle = P.frame;
    ctx.lineWidth = surfaceType === 'starry' ? 3.2 : 2.4;
    ctx.stroke();
    if (surfaceType === 'starry') {
      rr(ctx, x0 - 6, yTop - 6, innerW + 12, innerH + 12, 13);
      ctx.strokeStyle = 'rgba(232, 196, 106, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (surfaceType === 'grid') {
      var tapes = [[x0 - 8, yTop + 18, -0.6], [x1 - 44, yTop + 6, 0.6], [x0 - 6, yBot - 30, 0.6], [x1 - 46, yBot - 14, -0.6]];
      for (var tp = 0; tp < tapes.length; tp++) {
        ctx.save();
        ctx.translate(tapes[tp][0] + 26, tapes[tp][1]);
        ctx.rotate(tapes[tp][2]);
        ctx.fillStyle = tp % 2 ? 'rgba(217, 91, 74, 0.55)' : 'rgba(255, 217, 132, 0.65)';
        ctx.fillRect(-30, -9, 60, 18);
        ctx.restore();
      }
    }
    ctx.fillStyle = P.footer;
    ctx.font = '700 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NIGHT MARKET · 深夜千灯美食街 · 250×350mm 场景底卡', pad + 6, H - 23);
    ctx.textAlign = 'right';
    var label = { matte: '◌ 复古哑膜纸面', shimmer: '✦ 细闪星光膜面', starry: '★ 星空暗卡', grid: '▦ 手账网格卡' }[surfaceType] || '◌ 复古哑膜纸面';
    ctx.fillText(label, W - pad - 6, H - 23);
    rr(ctx, 1, 1, W - 2, H - 2, 18);
    ctx.strokeStyle = 'rgba(20, 12, 30, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // ---------------- 100 Handcrafted Sticker Vector Art Library ----------------
  function drawStickerArt(ctx, def) {
    var k = def.renderKey;
    var w = def.w, h = def.h;
    var cx = w * 0.5, cy = h * 0.5;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (k) {
      // ==================== SHEET 1 · 16 BUILDINGS & BASES ====================
      case 'bldg_onsen': {
        shadow(ctx, cx, h - 16, 98, 13, 0.22);
        var b = isoBox(ctx, cx, h - 16, 90, 90, 104, '#8a624a', '#e8d4b8', '#cfb494');
        // Dark timber wainscoting & beams
        wallQuad(ctx, b, 'left', 0, 90, 0, 30, '#6e4736');
        wallQuad(ctx, b, 'right', 0, 90, 0, 30, '#5a392b');
        wallWin(ctx, b, 'left', 14, 44, 28, 36, '#ffe39e', true);
        wallWin(ctx, b, 'left', 52, 44, 26, 36, '#ffe39e', true);
        wallQuad(ctx, b, 'right', 26, 62, 0, 56, '#4a2f26');
        wallWin(ctx, b, 'right', 30, 8, 28, 44, '#ffd98a', true);
        wallWin(ctx, b, 'right', 12, 66, 24, 28, '#ffe7ad', true);
        wallWin(ctx, b, 'right', 54, 66, 24, 28, '#ffe7ad', true);
        // Rooftop cedar parapet & open-air hot spring pool
        var deck = isoBox(ctx, cx, h - 120, 93, 93, 14, '#b88b64', '#7a523c', '#654230', 1.9);
        var poolY = (deck.t0[1] + deck.tB[1]) * 0.5;
        ell(ctx, cx, poolY + 2, 54, 26, 0, '#7c6e68', INK, 1.8);
        ell(ctx, cx, poolY + 2, 46, 21, 0, '#64c6c8', INK, 1.5);
        ell(ctx, cx - 8, poolY, 24, 9, -0.1, 'rgba(220,255,252,0.45)', false);
        var rocks = [[-44, 6, 8], [-32, -12, 9], [-12, -20, 8], [16, -19, 9], [38, -10, 8], [44, 6, 7], [24, 18, 8], [-22, 18, 7]];
        for (var r = 0; r < rocks.length; r++) ell(ctx, cx + rocks[r][0], poolY + rocks[r][1], rocks[r][2], rocks[r][2] * 0.65, 0, r % 2 ? '#8f847e' : '#736a65', INK, 1.3);
        // Bamboo privacy screen along back-left roof edge
        for (var bm = 0; bm < 6; bm++) {
          var bp = lerp(deck.tL, deck.tB, bm / 5);
          rrFill(ctx, bp[0] - 3, bp[1] - 20, 6, 20, 2, bm % 2 ? '#98c368' : '#7fa954', INK, 1.2);
        }
        wallSign(ctx, b, 'right', 44, 64, 42, 18, '#384c70', '#f0c76e', '汤屋', '#fff7e2', 11);
        drawLantern(ctx, cx - 72, h - 88, 9, '#e04f3e', '汤', { cord: 4 });
        drawLantern(ctx, cx + 74, h - 88, 9, '#e04f3e', '泉', { cord: 4 });
        break;
      }

      case 'bldg_cat_teahouse': {
        shadow(ctx, cx, h - 16, 82, 13, 0.22);
        var b2 = isoBox(ctx, cx, h - 18, 74, 74, 106, '#6e493a', '#f2dfc4', '#dcc3a2');
        wallQuad(ctx, b2, 'left', 0, 74, 52, 58, '#6e493a');
        wallQuad(ctx, b2, 'right', 0, 74, 52, 58, '#5a3a2d');
        wallWin(ctx, b2, 'left', 12, 12, 48, 34, '#ffe6a3', true);
        wallWin(ctx, b2, 'left', 12, 66, 22, 28, '#ffe094', true);
        wallWin(ctx, b2, 'left', 40, 66, 22, 28, '#ffe094', true);
        wallQuad(ctx, b2, 'right', 22, 52, 0, 46, '#5c3b2e');
        wallWin(ctx, b2, 'right', 14, 64, 46, 30, '#ffe8a8', true);
        // Cute cat silhouette inside 2F window
        var cp = wallPt(b2, 'right', 36, 72);
        circ(ctx, cp[0], cp[1], 5.5, '#4a332d', false);
        poly(ctx, [[cp[0] - 5, cp[1] - 3], [cp[0] - 4, cp[1] - 9], [cp[0] - 1, cp[1] - 5]], '#4a332d', false);
        poly(ctx, [[cp[0] + 1, cp[1] - 5], [cp[0] + 4, cp[1] - 9], [cp[0] + 5, cp[1] - 3]], '#4a332d', false);
        var rf2 = isoGable(ctx, b2, 24, '#464159', '#353145', '#6e493a', 0.08);
        // Cute golden cat-ear roof finial
        circ(ctx, rf2.rA[0], rf2.rA[1] - 4, 5.5, '#f0c05a', INK, 1.4);
        drawLantern(ctx, cx - 58, h - 78, 8, '#f29b4b', '茶', { cord: 4 });
        break;
      }

      case 'bldg_lantern_shop': {
        shadow(ctx, cx, h - 16, 76, 12, 0.22);
        var b3 = isoBox(ctx, cx, h - 18, 70, 70, 88, '#6b4435', '#ecd2b0', '#d4b58e');
        wallQuad(ctx, b3, 'left', 10, 62, 4, 54, '#523328');
        wallQuad(ctx, b3, 'left', 12, 60, 6, 50, '#ffdfa0');
        wallWin(ctx, b3, 'right', 14, 34, 42, 34, '#ffe5a4', true);
        isoGable(ctx, b3, 22, '#8c3b35', '#6d2b27', '#6b4435', 0.08);
        var lcols = ['#e84d3d', '#ffb84d', '#ff7b9c', '#74c7b8'];
        for (var li = 0; li < 4; li++) {
          var lp = wallPt(b3, 'left', 18 + li * 13, 44);
          drawLantern(ctx, lp[0], lp[1] + 6, 6.5, lcols[li], '', { cord: 3, tassel: false });
        }
        drawLantern(ctx, cx + 56, h - 74, 8.5, '#e84d3d', '灯', { cord: 4 });
        break;
      }

      case 'bldg_ramen_yatai': {
        shadow(ctx, cx, h - 16, 80, 12, 0.24);
        var y1 = isoBox(ctx, cx, h - 22, 70, 72, 42, '#c98b56', '#9e6238', '#844f2c');
        // Timber corner pillars up to yatai roof
        var posts = [y1.t0, y1.tL, y1.tR, y1.tB];
        for (var pi = 0; pi < 4; pi++) line(ctx, posts[pi][0], posts[pi][1], posts[pi][0], posts[pi][1] - 46, '#5c3824', 4.5);
        var rbox = { t0: [y1.t0[0], y1.t0[1] - 46], tL: [y1.tL[0], y1.tL[1] - 46], tR: [y1.tR[0], y1.tR[1] - 46], tB: [y1.tB[0], y1.tB[1] - 46] };
        isoGable(ctx, rbox, 20, '#9e3c34', '#7a2b25', '#6b432b', 0.1);
        // Broth cauldron & ramen bowls on counter
        ell(ctx, cx - 10, y1.t0[1] - 26, 16, 8, 0, '#c8c4c0', INK, 1.6);
        ell(ctx, cx - 10, y1.t0[1] - 27, 13, 6, 0, '#f4cf86', INK, 1.2);
        drawBowl(ctx, cx + 18, y1.t0[1] - 22, 0.82, '#f2be68');
        drawBowl(ctx, cx - 32, y1.t0[1] - 18, 0.72, '#e9a952');
        // Hanging lanterns & wheels & stools
        drawLantern(ctx, cx - 54, y1.t0[1] - 32, 8.5, '#e6473a', '拉', { cord: 4 });
        drawLantern(ctx, cx + 56, y1.t0[1] - 32, 8.5, '#ffd166', '面', { cord: 4 });
        drawWheel(ctx, cx - 42, h - 22, 13);
        drawStool(ctx, cx + 30, h - 18, '#d9483b');
        drawStool(ctx, cx + 52, h - 29, '#d9483b');
        break;
      }

      case 'bldg_takoyaki': {
        shadow(ctx, cx, h - 16, 72, 12, 0.22);
        var tk = isoBox(ctx, cx, h - 18, 64, 64, 80, '#c7493a', '#f5dec0', '#dfc29e');
        wallQuad(ctx, tk, 'left', 0, 64, 0, 34, '#b84034');
        wallQuad(ctx, tk, 'right', 0, 64, 0, 34, '#9c3329');
        // Cast-iron takoyaki griddle in open counter
        wallQuad(ctx, tk, 'right', 10, 56, 34, 66, '#ffe5a8');
        var gp = wallPt(tk, 'right', 20, 36);
        poly(ctx, [[gp[0], gp[1]], [gp[0] + 28, gp[1] - 13], [gp[0] + 20, gp[1] - 18], [gp[0] - 8, gp[1] - 5]], '#3a3338', INK, 1.4);
        for (var tb = 0; tb < 5; tb++) circ(ctx, gp[0] + 3 + tb * 4.5, gp[1] - 3 - tb * 2.1, 2.6, '#e8a44a', INK, 0.9);
        var trf = isoGable(ctx, tk, 18, '#d94f3d', '#ab382b', '#7a4834', 0.08);
        isoAwning(ctx, tk.tL[0], tk.tL[1] + 10, tk.t0[0], tk.t0[1] + 10, 12, 8, '#d9483b', '#fff5e4', 5);
        // Cute mini octopus mascot on ridge
        circ(ctx, trf.rA[0] - 4, trf.rA[1] - 4, 8, '#e84a4a', INK, 1.6);
        circ(ctx, trf.rA[0] - 7, trf.rA[1] - 5, 1.3, '#fff', false);
        circ(ctx, trf.rA[0] - 1, trf.rA[1] - 5, 1.3, '#fff', false);
        break;
      }

      case 'bldg_oden_cart': {
        shadow(ctx, cx, h - 14, 66, 11, 0.22);
        var od = isoBox(ctx, cx, h - 18, 52, 54, 34, '#d49a62', '#8f5a38', '#78492c');
        // Push handles
        line(ctx, od.pL[0], od.pL[1] - 22, od.pL[0] - 12, od.pL[1] - 28, '#5c3824', 3.6);
        // Stainless partitioned oden vat with skewers
        var vx = cx, vy = od.t0[1] - 24;
        poly(ctx, [[vx - 32, vy], [vx, vy - 15], [vx + 32, vy], [vx, vy + 15]], '#d9d6d2', INK, 1.6);
        poly(ctx, [[vx - 26, vy], [vx, vy - 12], [vx + 26, vy], [vx, vy + 12]], '#e8bd6a', INK, 1.2);
        line(ctx, vx - 13, vy - 6, vx + 13, vy + 6, '#7a6855', 1.3);
        line(ctx, vx - 13, vy + 6, vx + 13, vy - 6, '#7a6855', 1.3);
        drawSkewer(ctx, vx - 8, vy + 2, -0.2, '#f5e8c8');
        drawSkewer(ctx, vx + 8, vy - 1, 0.22, '#c8834b');
        // 4 canopy posts + warm roof
        var op = [od.t0, od.tL, od.tR, od.tB];
        for (var oi = 0; oi < 4; oi++) line(ctx, op[oi][0], op[oi][1], op[oi][0], op[oi][1] - 35, '#6b432b', 3.4);
        var otop = { t0: [od.t0[0], od.t0[1] - 35], tL: [od.tL[0], od.tL[1] - 35], tR: [od.tR[0], od.tR[1] - 35], tB: [od.tB[0], od.tB[1] - 35] };
        isoGable(ctx, otop, 12, '#7a4b34', '#5e3826', '#8f5a38', 0.06);
        drawLantern(ctx, otop.t0[0] - 18, otop.t0[1] + 12, 7.5, '#ffb84d', '煮', { cord: 3, tassel: false });
        drawWheel(ctx, cx - 26, h - 18, 12);
        drawWheel(ctx, cx + 30, h - 18, 12);
        break;
      }

      case 'bldg_izakaya': {
        shadow(ctx, cx, h - 16, 94, 13, 0.24);
        var iz = isoBox(ctx, cx, h - 18, 86, 86, 114, '#5a3a2e', '#b87a52', '#9e6542');
        wallQuad(ctx, iz, 'left', 0, 86, 0, 48, '#694131');
        wallQuad(ctx, iz, 'right', 0, 86, 0, 48, '#573427');
        // Open yakitori grill counter on left + entrance on right
        wallQuad(ctx, iz, 'left', 12, 72, 16, 46, '#ffcf7c');
        wallWin(ctx, iz, 'left', 14, 62, 26, 34, '#ffe39c', true);
        wallWin(ctx, iz, 'left', 48, 62, 26, 34, '#ffe39c', true);
        wallQuad(ctx, iz, 'right', 24, 60, 0, 48, '#3d241d');
        wallWin(ctx, iz, 'right', 28, 6, 28, 38, '#ffd480', true);
        wallWin(ctx, iz, 'right', 16, 62, 52, 34, '#ffe5a3', true);
        isoGable(ctx, iz, 26, '#3b374d', '#2b283a', '#5a3a2e', 0.08);
        // Eave lantern row
        for (var il = 0; il < 4; il++) {
          var ep = wallPt(iz, 'left', 14 + il * 20, 52);
          drawLantern(ctx, ep[0], ep[1] + 8, 7, il % 2 ? '#ffd166' : '#e04838', il % 2 ? '串' : '酒', { cord: 3, tassel: false });
        }
        wallSign(ctx, iz, 'right', 43, 102, 54, 18, '#2f2128', '#f0c362', '千灯酒场', '#ffe6a3', 10);
        break;
      }

      case 'bldg_video_hall': {
        shadow(ctx, cx, h - 16, 76, 12, 0.22);
        var vh = isoBox(ctx, cx, h - 16, 70, 68, 96, '#484266', '#695e8c', '#554b75');
        var vp = isoBox(ctx, cx, h - 112, 73, 71, 14, '#363052', '#ff6f9c', '#5ad2f4', 1.8);
        // Retro poster boxes & glowing ticket booth
        wallWin(ctx, vh, 'left', 12, 18, 22, 34, '#ff9ec4', false);
        wallWin(ctx, vh, 'left', 40, 18, 22, 34, '#8ce8ff', false);
        wallQuad(ctx, vh, 'right', 20, 50, 0, 48, '#2b233d');
        wallWin(ctx, vh, 'right', 24, 12, 22, 30, '#ffe89e', false);
        wallSign(ctx, vh, 'left', 36, 72, 54, 18, '#241c38', '#5ef0ff', '复古录像', '#ff8ec6', 10);
        // Film reel icon on roof
        circ(ctx, cx, vp.t0[1] - 24, 13, '#e8e4f0', INK, 1.8);
        for (var fh = 0; fh < 5; fh++) {
          var fa = fh * TAU / 5;
          circ(ctx, cx + Math.cos(fa) * 6.5, vp.t0[1] - 24 + Math.sin(fa) * 6.5, 2.3, '#484266', false);
        }
        break;
      }

      case 'gate_torii': {
        shadow(ctx, 56, 178, 16, 6, 0.22);
        shadow(ctx, 174, 140, 16, 6, 0.22);
        // Stone pedestals
        isoBox(ctx, 56, 182, 12, 12, 14, '#7d757c', '#696168', '#554e54', 1.7);
        isoBox(ctx, 174, 144, 12, 12, 14, '#7d757c', '#696168', '#554e54', 1.7);
        // Vermilion pillars
        poly(ctx, [[49, 172], [63, 172], [61, 64], [51, 64]], '#d94536', INK, 2);
        poly(ctx, [[167, 134], [181, 134], [179, 26], [169, 26]], '#c73a2c', INK, 2);
        // Lower tie beam (nuki)
        poly(ctx, [[36, 94], [194, 44], [194, 54], [36, 104]], '#d94536', INK, 2);
        // Upper curved kasagi beam + dark slate cap
        poly(ctx, [[24, 72], [206, 14], [202, 26], [28, 84]], '#e34e3e', INK, 2.1);
        poly(ctx, [[20, 68], [210, 8], [206, 15], [24, 74]], '#2f2736', INK, 1.9);
        // Center strut & gold plaque
        poly(ctx, [[110, 48], [120, 45], [120, 76], [110, 79]], '#b83226', INK, 1.6);
        isoSignText(ctx, 115, 62, 42, 24, -0.31, '#2a1f2c', '#f0c45e', '千灯', '#ffe69e', 11);
        // 5 glowing lanterns hanging under nuki beam
        for (var tl = 0; tl < 5; tl++) {
          var tf = (tl + 0.6) / 5.2;
          var lx = 44 + 142 * tf, ly = 98 - 45 * tf;
          drawLantern(ctx, lx, ly + 12, 8.5, tl % 2 ? '#ffd166' : '#e84838', '', { cord: 4 });
        }
        break;
      }

      case 'bridge_stone': {
        shadow(ctx, cx, h - 18, 106, 20, 0.25);
        // Stone arch span & dark water arch reflection cutout
        poly(ctx, [[18, 118], [86, 68], [164, 56], [232, 92], [232, 126], [18, 134]], '#b8a9a0', INK, 2.1);
        ctx.fillStyle = '#2d4a6e';
        ctx.beginPath();
        ctx.moveTo(64, 130);
        ctx.quadraticCurveTo(126, 82, 190, 122);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Wooden arched deck
        poly(ctx, [[22, 110], [92, 62], [162, 50], [228, 84], [202, 98], [140, 68], [82, 80], [46, 124]], '#b87b52', INK, 1.9);
        // Back & front crimson wooden railings
        var backPts = [[24, 108], [92, 60], [162, 48], [226, 82]];
        var frontPts = [[46, 124], [98, 82], [156, 72], [204, 98]];
        var railsB = [backPts, frontPts];
        for (var rb = 0; rb < 2; rb++) {
          var rp = railsB[rb];
          ctx.strokeStyle = '#d44436';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(rp[0][0], rp[0][1] - 18);
          ctx.quadraticCurveTo(rp[1][0], rp[1][1] - 24, rp[2][0], rp[2][1] - 22);
          ctx.lineTo(rp[3][0], rp[3][1] - 18);
          ctx.stroke();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          for (var np = 0; np < 4; np++) {
            var px = rp[np][0], py = rp[np][1];
            rrFill(ctx, px - 3.5, py - 24, 7, 24, 2, '#c73a2d', INK, 1.5);
            circ(ctx, px, py - 26, 3.6, '#f0c35a', INK, 1.2);
          }
        }
        drawLantern(ctx, 48, 86, 7.5, '#ff9f4a', '', { cord: 3, tassel: false });
        drawLantern(ctx, 204, 62, 7.5, '#ff9f4a', '', { cord: 3, tassel: false });
        break;
      }

      case 'canal_dock': {
        shadow(ctx, cx, h - 14, 84, 16, 0.2);
        isoBox(ctx, cx - 10, h - 16, 68, 72, 16, '#c7b8ae', '#9c8c82', '#82736a', 1.9);
        // Stepped stone landing stairs descending to water
        isoBox(ctx, cx + 28, h - 12, 26, 28, 10, '#d8cac0', '#a9998f', '#8e7f76', 1.6);
        // Mooring bollards & coiled rope + wooden lantern post
        rrFill(ctx, cx - 52, h - 42, 10, 16, 3, '#6b4532', INK, 1.6);
        ell(ctx, cx - 47, h - 28, 9, 4, 0, '#d6b27c', INK, 1.2);
        rrFill(ctx, cx + 44, h - 38, 10, 16, 3, '#6b4532', INK, 1.6);
        line(ctx, cx - 18, h - 34, cx - 18, 22, '#5c3a28', 4);
        line(ctx, cx - 18, 24, cx - 2, 24, '#5c3a28', 3.2);
        drawLantern(ctx, cx - 2, 38, 8.5, '#ffb84d', '岸', { cord: 4 });
        break;
      }

      case 'bldg_yatai_row': {
        shadow(ctx, cx, h - 14, 92, 11, 0.22);
        // Left stall: Grilled squid; Right stall: Candy apple
        var sL = isoBox(ctx, cx - 38, h - 16, 42, 44, 35, '#d99b62', '#9e5d38', '#844b2c', 1.8);
        var sR = isoBox(ctx, cx + 40, h - 20, 40, 42, 35, '#f0b884', '#c94c42', '#a83a32', 1.8);
        var boxes = [[sL, '#d9483b', '#fff4e0', '烤鱿鱼'], [sR, '#ff7b9c', '#fff6ea', '苹果糖']];
        for (var bi = 0; bi < 2; bi++) {
          var sb = boxes[bi][0];
          var pts = [sb.t0, sb.tL, sb.tR, sb.tB];
          for (var pj = 0; pj < 4; pj++) line(ctx, pts[pj][0], pts[pj][1], pts[pj][0], pts[pj][1] - 40, '#5e3a26', 3.2);
          var rt = { t0: [sb.t0[0], sb.t0[1] - 40], tL: [sb.tL[0], sb.tL[1] - 40], tR: [sb.tR[0], sb.tR[1] - 40], tB: [sb.tB[0], sb.tB[1] - 40] };
          isoGable(ctx, rt, 14, boxes[bi][1], '#7a2e2a', '#6b432b', 0.08);
          isoSignText(ctx, (rt.t0[0] + rt.tR[0]) * 0.5, rt.t0[1] + 2, 42, 15, -0.45, boxes[bi][2], INK, boxes[bi][3], INK, 9);
        }
        // Squid skewers & candy apples on counters
        drawSkewer(ctx, cx - 44, sL.t0[1] - 12, -0.15, '#e8905a');
        drawSkewer(ctx, cx - 30, sL.t0[1] - 14, 0.15, '#e8905a');
        for (var ca = 0; ca < 3; ca++) {
          line(ctx, cx + 30 + ca * 10, sR.t0[1] - 14, cx + 30 + ca * 10, sR.t0[1] - 26, '#d9b482', 1.4);
          circ(ctx, cx + 30 + ca * 10, sR.t0[1] - 26, 4.2, '#e63b35', INK, 1.1);
        }
        break;
      }

      case 'bldg_dorayaki': {
        shadow(ctx, cx, h - 16, 80, 12, 0.22);
        var dr = isoBox(ctx, cx, h - 18, 72, 72, 88, '#c98850', '#faebd2', '#e6cfa8');
        wallQuad(ctx, dr, 'left', 10, 62, 16, 54, '#ffe7a8');
        // Golden dorayaki pancake stacks in display case
        for (var ds = 0; ds < 3; ds++) {
          var dp = wallPt(dr, 'left', 20 + ds * 16, 22);
          ell(ctx, dp[0], dp[1], 6, 3.2, 0, '#c97b36', INK, 1.1);
          ell(ctx, dp[0], dp[1] - 3, 6, 3.2, 0, '#df8f43', INK, 1.1);
        }
        wallQuad(ctx, dr, 'right', 22, 52, 0, 48, '#7a4b32');
        wallWin(ctx, dr, 'right', 25, 8, 24, 34, '#ffe5a0', false);
        isoGable(ctx, dr, 22, '#b86838', '#965028', '#7a462a', 0.08);
        isoAwning(ctx, dr.tL[0], dr.tL[1] + 16, dr.t0[0], dr.t0[1] + 16, 12, 8, '#f0a848', '#fff7e6', 6);
        wallSign(ctx, dr, 'right', 36, 70, 50, 17, '#7a4228', '#f6cf7a', '铜锣烧', '#fff6e0', 10);
        break;
      }

      case 'bldg_tongsui': {
        shadow(ctx, cx, h - 16, 76, 12, 0.22);
        var ts = isoBox(ctx, cx, h - 18, 68, 68, 84, '#6e493a', '#f4dfe2', '#dec2c7');
        wallQuad(ctx, ts, 'right', 12, 58, 12, 52, '#ffe5a8');
        // Round moon window on left wall
        var mp = wallPt(ts, 'left', 34, 46);
        circ(ctx, mp[0], mp[1], 15, '#ffe39c', INK, 2);
        line(ctx, mp[0] - 10, mp[1] - 4, mp[0] + 10, mp[1] + 4, '#6e493a', 1.4);
        line(ctx, mp[0], mp[1] - 14, mp[0], mp[1] + 14, '#6e493a', 1.4);
        // Porcelain soup pots on right counter
        var sp1 = wallPt(ts, 'right', 24, 18), sp2 = wallPt(ts, 'right', 44, 18);
        circ(ctx, sp1[0], sp1[1], 6.5, '#fff6ec', INK, 1.3);
        circ(ctx, sp2[0], sp2[1], 6.5, '#f2b6c2', INK, 1.3);
        isoGable(ctx, ts, 20, '#5d4966', '#46364f', '#6e493a', 0.08);
        drawLantern(ctx, cx + 56, h - 70, 8, '#ff8fa8', '甜', { cord: 4 });
        break;
      }

      case 'platform_station': {
        shadow(ctx, cx, h - 14, 104, 11, 0.22);
        var pf = isoBox(ctx, cx, h - 10, 88, 90, 12, '#c7beb8', '#8c8088', '#736870', 1.9);
        // Yellow tactile safety line along upper-left track edge
        var yA = lerp(pf.tL, pf.tB, 0.08), yB = lerp(pf.tL, pf.tB, 0.92);
        line(ctx, yA[0] + 8, yA[1] + 4, yB[0] + 8, yB[1] + 4, '#f2c644', 4);
        // Wooden canopy shed over center of platform
        var c1 = [cx - 42, pf.t0[1] - 14], c2 = [cx + 38, pf.t0[1] - 32];
        line(ctx, c1[0], c1[1], c1[0], c1[1] - 20, '#5c3c2e', 3.6);
        line(ctx, c2[0], c2[1], c2[0], c2[1] - 20, '#5c3c2e', 3.6);
        poly(ctx, [[c1[0] - 18, c1[1] - 18], [c2[0] + 10, c2[1] - 26], [c2[0] + 22, c2[1] - 18], [c1[0] - 6, c1[1] - 10]], '#4c546e', INK, 1.8);
        break;
      }

      case 'bldg_rail_booth': {
        shadow(ctx, cx, h - 12, 58, 16, 0.22);
        var rb2 = isoBox(ctx, cx, h - 14, 48, 48, 76, '#64758c', '#e6dfd2', '#cfc5b4');
        // Hazard yellow-black stripe band at base
        wallQuad(ctx, rb2, 'left', 0, 48, 0, 12, '#f2c444');
        wallQuad(ctx, rb2, 'right', 0, 48, 0, 12, '#dba92c');
        wallWin(ctx, rb2, 'left', 8, 36, 32, 28, '#ffe79e', false);
        wallWin(ctx, rb2, 'right', 8, 36, 32, 28, '#ffe79e', false);
        var rrf = isoGable(ctx, rb2, 18, '#465870', '#354357', '#6b5344', 0.08);
        // Red warning beacon on ridge
        rrFill(ctx, rrf.rA[0] - 5, rrf.rA[1] - 10, 10, 8, 3, '#ff4d45', INK, 1.4);
        break;
      }

      // ==================== SHEET 2 · 22 LANTERNS, NOREN & SIGNS ====================
      case 'sign_ramen': {
        isoSignText(ctx, cx, cy + 2, 96, 38, -0.2, '#6b3e28', '#f2c15a', '一碗拉面', '#fff7e4', 14);
        drawBowl(ctx, 22, cy + 12, 0.65, '#f2be68');
        drawLantern(ctx, w - 20, cy + 6, 7.5, '#e64538', '', { cord: 6, tassel: false });
        break;
      }

      case 'noren_ramen': {
        drawNoren(ctx, 16, 20, 78, 44, '#2c4368', '拉面', -0.18, '#fff7e8');
        break;
      }

      case 'sign_takoyaki': {
        isoSignText(ctx, cx, cy + 8, 88, 34, -0.18, '#c93e32', '#ffd36e', '现烤章鱼烧', '#fff8eb', 12);
        circ(ctx, cx, 22, 11, '#e84a48', INK, 1.8);
        circ(ctx, cx - 4, 21, 1.6, '#fff', false);
        circ(ctx, cx + 4, 21, 1.6, '#fff', false);
        circ(ctx, cx, 25, 2.4, '#b82525', INK, 1);
        break;
      }

      case 'sign_oden': {
        shadow(ctx, 24, h - 10, 12, 4, 0.2);
        rrFill(ctx, 18, h - 18, 12, 10, 2, '#7d7478', INK, 1.5);
        line(ctx, 24, h - 18, 24, 10, '#8c6239', 3.4);
        line(ctx, 24, 12, 64, 12, '#8c6239', 2.8);
        rrFill(ctx, 28, 15, 36, 68, 3, '#fff5df', INK, 1.7);
        rrFill(ctx, 28, 15, 36, 16, 3, '#d9483b', INK, 1.5);
        txt(ctx, '热', 46, 23, 10, '#fff8ea', '900');
        txt(ctx, '关', 46, 40, 12, INK, '900');
        txt(ctx, '东', 46, 55, 12, INK, '900');
        txt(ctx, '煮', 46, 70, 12, '#c93e32', '900');
        break;
      }

      case 'lantern_string_alley': {
        drawLanternString(ctx, 14, 14, w - 14, 18, 16, 6, 10.5, ['#e64538', '#ffb84d', '#e64538', '#ffd166'], ['千', '灯', '拉', '面', '夜', '市']);
        break;
      }

      case 'sign_izakaya': {
        isoSignText(ctx, cx, cy, 112, 44, -0.18, '#2b1e28', '#f2be54', '千灯酒场', '#ffe394', 16);
        drawLantern(ctx, 20, cy + 16, 7.5, '#e34536', '酒', { cord: 4, tassel: false });
        drawLantern(ctx, w - 20, cy - 4, 7.5, '#ffb84d', '串', { cord: 4, tassel: false });
        break;
      }

      case 'noren_sake': {
        drawNoren(ctx, 16, 20, 78, 44, '#c73e32', ' 酒 ', -0.18, '#fff7e8');
        break;
      }

      case 'noren_kushi': {
        drawNoren(ctx, 16, 12, 78, 44, '#8f4733', ' 串 ', 0.16, '#fff6e4');
        break;
      }

      case 'sign_lucky_cat_neon': {
        rrFill(ctx, 17, 12, 76, 94, 14, '#241a33', '#ff70a6', 2.6);
        rr(ctx, 22, 17, 66, 84, 10);
        ctx.strokeStyle = '#62e8ff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        drawCat(ctx, cx + 2, 58, { body: '#fff6ea', bib: '#ff5c8a', pose: 'beckon', scale: 1.05 });
        txt(ctx, '招财纳福', cx, 94, 10, '#ffd96a', '800');
        break;
      }

      case 'sign_video': {
        rrFill(ctx, 14, 18, 102, 52, 10, '#231b3a', '#5ce6ff', 2.4);
        rr(ctx, 19, 23, 92, 42, 7);
        ctx.strokeStyle = '#ff6ea8';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        for (var vb = 0; vb < 5; vb++) circ(ctx, 27 + vb * 19, 18, 2.4, vb % 2 ? '#ffd166' : '#ff6ea8', INK, 0.9);
        txt(ctx, '午夜录像厅', cx, 39, 13, '#ffe37e', '900');
        txt(ctx, 'RETRO CINEMA', cx, 55, 8, '#7af0ff', '800');
        break;
      }

      case 'lantern_big_red': {
        line(ctx, 18, 14, 72, 14, '#5c3a28', 4.5);
        drawLantern(ctx, cx, 62, 30, '#e34234', '千', { cord: 14, labelCol: '#fff4d6' });
        break;
      }

      case 'noren_yu': {
        drawNoren(ctx, 16, 20, 78, 44, '#35547d', ' 汤 ', -0.16, '#fff8ec');
        break;
      }

      case 'sign_onsen_chimney': {
        shadow(ctx, cx, h - 10, 22, 6, 0.22);
        poly(ctx, [[22, h - 12], [58, h - 12], [51, 18], [29, 18]], '#b85c48', INK, 2);
        rrFill(ctx, 25, 12, 30, 8, 2, '#6e453b', INK, 1.7);
        line(ctx, 27, 46, 53, 46, '#4a3538', 2.4);
        line(ctx, 25, 82, 55, 82, '#4a3538', 2.4);
        txt(ctx, '汤', cx, 62, 13, '#fff6e4', '900');
        txt(ctx, '屋', cx, 98, 13, '#fff6e4', '900');
        break;
      }

      case 'lantern_tower': {
        shadow(ctx, cx, h - 10, 24, 7, 0.22);
        isoBox(ctx, cx, h - 10, 18, 18, 14, '#8a6245', '#6e4b34', '#593b28', 1.7);
        line(ctx, cx - 12, h - 22, cx - 10, 20, '#5c3a28', 3.2);
        line(ctx, cx + 12, h - 22, cx + 10, 20, '#5c3a28', 3.2);
        poly(ctx, [[14, 24], [cx, 12], [76, 24]], '#3f3a52', INK, 1.9);
        for (var tr = 0; tr < 3; tr++) {
          var ty2 = 42 + tr * 28;
          line(ctx, 20, ty2 - 12, 70, ty2 - 12, '#6e4b34', 2.2);
          drawLantern(ctx, 32, ty2, 8.5, tr % 2 ? '#ffd166' : '#e6473a', '', { cord: 3, tassel: false });
          drawLantern(ctx, 58, ty2, 8.5, tr % 2 ? '#e6473a' : '#ffd166', '', { cord: 3, tassel: false });
        }
        break;
      }

      case 'sign_cat_teahouse': {
        line(ctx, 16, 16, 94, 16, '#4a3538', 3.6);
        line(ctx, 34, 16, 34, 28, INK, 1.8);
        line(ctx, 76, 16, 76, 28, INK, 1.8);
        // Cat-head shaped timber hanging sign
        poly(ctx, [[26, 32], [32, 19], [44, 28]], '#d99b56', INK, 1.8);
        poly(ctx, [[66, 28], [78, 19], [84, 32]], '#d99b56', INK, 1.8);
        rrFill(ctx, 22, 27, 66, 44, 12, '#f5dfb8', '#6b432b', 2.2);
        txt(ctx, '猫猫茶室', cx, 49, 12, '#5c3624', '900');
        break;
      }

      case 'lantern_string_canal': {
        drawLanternString(ctx, 14, 14, w - 14, 20, 16, 6, 10, ['#ffb84d', '#ff756b', '#ffe082'], ['河', '桥', '灯', '影', '千', '秋']);
        break;
      }

      case 'lantern_string_lane': {
        drawLanternString(ctx, 14, 14, w - 14, 18, 15, 5, 10.5, ['#ffd166', '#ff9a5a', '#fff0b8'], ['甜', '品', '小', '路', '香']);
        break;
      }

      case 'lantern_string_station': {
        drawLanternString(ctx, 14, 14, w - 14, 16, 14, 6, 9.5, ['#ffd984', '#9be2f5'], ['千', '灯', '町', '驿', '夜', '风']);
        break;
      }

      case 'sign_dorayaki': {
        isoSignText(ctx, cx + 10, cy + 2, 86, 36, -0.15, '#8c4c28', '#f7cf78', '铜锣烧屋', '#fff7e6', 13);
        ell(ctx, 26, cy + 6, 15, 9, -0.1, '#c97834', INK, 1.8);
        ell(ctx, 26, cy + 3, 14, 7, -0.1, '#f7e5b8', INK, 1.2);
        ell(ctx, 26, cy, 15, 8.5, -0.1, '#df8f43', INK, 1.8);
        break;
      }

      case 'sign_tongsui': {
        line(ctx, 16, 20, 56, 20, '#5c3a28', 3.4);
        rrFill(ctx, 18, 22, 34, 86, 6, '#fff0f3', '#8c3b4a', 2.2);
        txt(ctx, '糖', 35, 42, 14, '#a83246', '900');
        txt(ctx, '水', 35, 62, 14, '#a83246', '900');
        txt(ctx, '铺', 35, 82, 14, '#a83246', '900');
        drawLantern(ctx, 35, 104, 7, '#ff7b9c', '', { cord: 2, tassel: false });
        break;
      }

      case 'sign_railway_cross': {
        shadow(ctx, cx, h - 10, 14, 5, 0.2);
        for (var sp = 0; sp < 6; sp++) rrFill(ctx, cx - 4, 42 + sp * 12, 8, 12, 1, sp % 2 ? '#2f2128' : '#f4c644', INK, 1.3);
        // Crossbuck X blades
        ctx.save();
        ctx.translate(cx, 32);
        for (var xb = -1; xb <= 1; xb += 2) {
          ctx.save();
          ctx.rotate(xb * 0.62);
          rrFill(ctx, -24, -5, 48, 10, 2, '#f4c644', INK, 1.7);
          ctx.restore();
        }
        circ(ctx, 0, 0, 3.5, '#e6473a', INK, 1.2);
        ctx.restore();
        break;
      }

      case 'sign_station': {
        shadow(ctx, 28, h - 10, 10, 4, 0.2);
        shadow(ctx, w - 28, h - 10, 10, 4, 0.2);
        line(ctx, 28, h - 12, 28, 18, '#5a4334', 4.2);
        line(ctx, w - 28, h - 12, w - 28, 18, '#5a4334', 4.2);
        rrFill(ctx, 18, 16, w - 36, 42, 5, '#fffdf5', '#2c4166', 2.4);
        rrFill(ctx, 20, 44, w - 40, 12, 2, '#2c4166', false);
        txt(ctx, '千 灯 町', cx, 31, 14, '#2c4166', '900');
        txt(ctx, '◄ 汤屋前   运河口 ►', cx, 50, 8, '#fff8ea', '700');
        break;
      }

      // ==================== SHEET 3 · 20 RAILWAY, RIVER & NIGHT-MARKET PROPS ====================
      case 'rail_gate_left':
      case 'rail_gate_right': {
        shadow(ctx, 26, h - 12, 18, 6, 0.22);
        // Yellow-black mechanism pedestal
        isoBox(ctx, 26, h - 12, 12, 12, 34, '#f4c644', '#e0b030', '#352a32', 1.8);
        circ(ctx, 26, 62, 8, '#3f3844', INK, 1.8);
        // Counterweight left + striped red-white barrier boom right
        rrFill(ctx, 10, 58, 14, 10, 2, '#4a4350', INK, 1.6);
        ctx.save();
        ctx.translate(26, 62);
        ctx.rotate(-0.18);
        for (var seg = 0; seg < 7; seg++) {
          rrFill(ctx, 6 + seg * 15, -4, 15, 8, 1, seg % 2 ? '#ffffff' : '#e64238', INK, 1.3);
        }
        circ(ctx, 56, -8, 4, '#ff4d45', INK, 1.1);
        circ(ctx, 96, -8, 4, '#ff4d45', INK, 1.1);
        ctx.restore();
        break;
      }

      case 'rail_signal': {
        shadow(ctx, cx, h - 10, 18, 6, 0.22);
        isoBox(ctx, cx, h - 10, 12, 12, 12, '#8a8288', '#6e676c', '#575156', 1.6);
        for (var sm = 0; sm < 8; sm++) rrFill(ctx, cx - 4, 30 + sm * 12, 8, 12, 1, sm % 2 ? '#2f2128' : '#f4c644', INK, 1.2);
        // Twin red blinker hood & crossbuck
        rrFill(ctx, 16, 36, 48, 18, 8, '#2b2430', INK, 1.8);
        circ(ctx, 27, 45, 6.5, '#ff4238', INK, 1.3);
        circ(ctx, 53, 45, 6.5, '#8a2422', INK, 1.3);
        // Silver alarm bell on top
        circ(ctx, cx, 20, 7.5, '#d8dce2', INK, 1.6);
        break;
      }

      case 'prop_vending':
      case 'prop_vending_red': {
        var isRed = k === 'prop_vending_red';
        shadow(ctx, cx, h - 8, 28, 8, 0.22);
        var vm = isoBox(ctx, cx, h - 10, 22, 24, 58, isRed ? '#f06254' : '#6cb4e8', isRed ? '#d9483b' : '#4a94cc', isRed ? '#b8372c' : '#3978ab', 1.9);
        wallQuad(ctx, vm, 'right', 3, 21, 22, 52, '#fff7dc');
        var dcols = ['#ff6b6b', '#ffd166', '#6bcf9b', '#74b9ff'];
        for (var dr2 = 0; dr2 < 4; dr2++) {
          var cp2 = wallPt(vm, 'right', 6 + dr2 * 3.8, 38);
          rrFill(ctx, cp2[0] - 1.5, cp2[1] - 6, 3.2, 6, 1, dcols[dr2], INK, 0.8);
          rrFill(ctx, cp2[0] - 1.5, cp2[1] + 4, 3.2, 6, 1, dcols[(dr2 + 2) % 4], INK, 0.8);
        }
        wallQuad(ctx, vm, 'right', 4, 20, 5, 14, '#2f2834');
        break;
      }

      case 'prop_onsen_barrel': {
        shadow(ctx, cx, h - 12, 34, 12, 0.22);
        poly(ctx, [[20, 40], [80, 40], [74, 84], [26, 84]], '#c98e58', INK, 2);
        line(ctx, 22, 54, 78, 54, '#8a5d36', 3);
        line(ctx, 24, 70, 76, 70, '#8a5d36', 3);
        ell(ctx, cx, 40, 30, 14, 0, '#a8703e', INK, 2);
        ell(ctx, cx, 41, 25, 11, 0, '#6cd0cf', INK, 1.4);
        // Floating wooden sake tray & cup + yuzu citrus
        ell(ctx, cx + 8, 41, 8, 4, 0, '#d9a468', INK, 1.1);
        circ(ctx, cx + 8, 38, 2.5, '#fff8ec', INK, 0.9);
        circ(ctx, cx - 10, 42, 3.2, '#ffd046', INK, 0.9);
        break;
      }

      case 'prop_onsen_bucket': {
        shadow(ctx, cx, h - 12, 32, 9, 0.2);
        isoBox(ctx, cx - 10, h - 16, 16, 18, 12, '#d8a06a', '#b87e49', '#9c6638', 1.6);
        // Cedar wash bucket on top + folded white towels
        poly(ctx, [[cx - 20, 30], [cx - 2, 30], [cx - 4, 44], [cx - 18, 44]], '#e2ad74', INK, 1.6);
        ell(ctx, cx - 11, 30, 9, 4, 0, '#72cfd0', INK, 1.4);
        isoBox(ctx, cx + 18, h - 14, 12, 14, 9, '#fff9f0', '#eae2d6', '#72a8d8', 1.5);
        break;
      }

      case 'prop_beer_crates': {
        shadow(ctx, cx, h - 10, 36, 10, 0.22);
        var cr1 = isoBox(ctx, cx - 12, h - 12, 20, 22, 18, '#4a89c7', '#3872ab', '#2c5c8c', 1.7);
        var cr2 = isoBox(ctx, cx + 16, h - 16, 18, 20, 18, '#f0be3d', '#d9a429', '#b8891e', 1.7);
        var cr3 = isoBox(ctx, cx - 10, h - 30, 19, 21, 18, '#f0be3d', '#d9a429', '#b8891e', 1.7);
        var tops = [cr2.t0, cr3.t0];
        for (var bt = 0; bt < 2; bt++) {
          for (var bi2 = -1; bi2 <= 1; bi2++) {
            rrFill(ctx, tops[bt][0] + bi2 * 7 - 2, tops[bt][1] - 20, 4.2, 11, 1.5, '#3b8c52', INK, 1);
          }
        }
        void cr1;
        break;
      }

      case 'prop_sake_barrels': {
        shadow(ctx, cx, h - 10, 42, 11, 0.22);
        var sbPos = [[cx - 18, 56], [cx + 18, 56], [cx, 32]];
        for (var sk = 0; sk < 3; sk++) {
          var sx = sbPos[sk][0], sy = sbPos[sk][1];
          rrFill(ctx, sx - 16, sy - 14, 32, 28, 8, '#e6d2a4', INK, 1.8);
          // Woven straw rope cross-binding + calligraphy label
          line(ctx, sx - 15, sy - 6, sx + 15, sy - 6, '#8c683e', 1.8);
          line(ctx, sx - 15, sy + 6, sx + 15, sy + 6, '#8c683e', 1.8);
          rrFill(ctx, sx - 8, sy - 8, 16, 16, 2, '#fff9ed', INK, 1.1);
          txt(ctx, sk === 2 ? '千' : '酒', sx, sy + 0.5, 9, INK, '900');
        }
        break;
      }

      case 'prop_folding_tables':
      case 'prop_folding_tables_2': {
        var isIz = k === 'prop_folding_tables';
        shadow(ctx, cx, h - 12, 42, 12, 0.2);
        // X-folding timber legs
        line(ctx, cx - 22, h - 16, cx - 8, 42, '#6b452e', 3);
        line(ctx, cx - 8, h - 16, cx - 22, 42, '#6b452e', 3);
        line(ctx, cx + 8, h - 16, cx + 22, 42, '#6b452e', 3);
        line(ctx, cx + 22, h - 16, cx + 8, 42, '#6b452e', 3);
        poly(ctx, [[cx - 34, 42], [cx, 26], [cx + 34, 42], [cx, 58]], isIz ? '#c98a52' : '#b87644', INK, 1.9);
        if (isIz) {
          rrFill(ctx, cx - 12, 30, 7, 10, 1.5, '#f6c445', INK, 1.2);
          rrFill(ctx, cx - 12.5, 27, 8, 4, 1.5, '#fff', INK, 0.9);
          ell(ctx, cx + 10, 42, 9, 4.5, 0, '#fff5e4', INK, 1.2);
          line(ctx, cx + 5, 42, cx + 16, 40, '#b86234', 2.2);
        } else {
          drawBowl(ctx, cx - 4, 38, 0.68, '#f0be68');
        }
        drawStool(ctx, cx - 36, h - 24, isIz ? '#d9483b' : '#8c5a38');
        drawStool(ctx, cx + 36, h - 24, isIz ? '#d9483b' : '#8c5a38');
        break;
      }

      case 'prop_yakitori_grill': {
        shadow(ctx, cx, h - 10, 40, 11, 0.22);
        var yg = isoBox(ctx, cx, h - 12, 32, 34, 34, '#4a4348', '#b85a46', '#994636', 1.9);
        // Glowing charcoal trough + skewers across grill bars
        poly(ctx, [[cx - 24, yg.t0[1] - 16], [cx + 2, yg.t0[1] - 28], [cx + 24, yg.t0[1] - 17], [cx - 2, yg.t0[1] - 5]], '#ff6e38', INK, 1.4);
        for (var yk = 0; yk < 4; yk++) {
          drawSkewer(ctx, cx - 12 + yk * 8, yg.t0[1] - 10 - yk * 2.5, 0.55, '#c97438');
        }
        break;
      }

      case 'prop_ema_rack': {
        shadow(ctx, cx, h - 10, 44, 10, 0.2);
        line(ctx, 22, h - 12, 22, 20, '#c73e32', 4.5);
        line(ctx, w - 22, h - 12, w - 22, 20, '#c73e32', 4.5);
        poly(ctx, [[12, 24], [cx, 12], [w - 12, 24]], '#463f54', INK, 2);
        line(ctx, 22, 42, w - 22, 42, '#8a5d3b', 2.4);
        line(ctx, 22, 66, w - 22, 66, '#8a5d3b', 2.4);
        for (var er = 0; er < 2; er++) {
          for (var ec = 0; ec < 4; ec++) {
            var ex2 = 33 + ec * 18, ey2 = 46 + er * 24;
            poly(ctx, [[ex2 - 6, ey2 + 3], [ex2, ey2 - 2], [ex2 + 6, ey2 + 3], [ex2 + 6, ey2 + 12], [ex2 - 6, ey2 + 12]], '#f2d39b', INK, 1.2);
            circ(ctx, ex2, ey2 + 7, 1.8, '#e04838', false);
          }
        }
        break;
      }

      case 'prop_river_lantern_1': {
        ell(ctx, cx, cy + 8, 28, 10, 0, 'rgba(255, 214, 130, 0.35)', 'rgba(255, 236, 180, 0.6)', 1.2);
        // Pink lotus petals + glowing warm core
        var pcols = ['#ff85a8', '#ffa8c2'];
        for (var lp2 = 0; lp2 < 7; lp2++) {
          var la = -Math.PI + (lp2 / 6) * Math.PI;
          ell(ctx, cx + Math.cos(la) * 12, cy + 4 + Math.sin(la) * 5, 8, 4.5, la * 0.3, pcols[lp2 % 2], INK, 1.3);
        }
        circ(ctx, cx, cy - 2, 7.5, '#ffe688', INK, 1.4);
        break;
      }

      case 'prop_river_lantern_2': {
        ell(ctx, cx, cy + 10, 28, 9, 0, 'rgba(255, 210, 120, 0.34)', 'rgba(255, 236, 180, 0.6)', 1.2);
        poly(ctx, [[16, cy + 8], [w - 16, cy + 8], [w - 22, cy + 16], [22, cy + 16]], '#8c5c38', INK, 1.5);
        isoBox(ctx, cx, cy + 10, 11, 11, 18, '#fff6dc', '#ffe29a', '#ffd074', 1.5);
        break;
      }

      case 'prop_river_lantern_3': {
        ell(ctx, cx, cy + 10, 27, 9, 0, 'rgba(255, 175, 115, 0.36)', 'rgba(255, 224, 170, 0.6)', 1.2);
        ell(ctx, cx - 2, cy + 2, 16, 10, 0, '#ff704d', INK, 1.6);
        poly(ctx, [[cx + 12, cy + 2], [cx + 24, cy - 7], [cx + 22, cy + 11]], '#ffa366', INK, 1.4);
        circ(ctx, cx - 10, cy, 2.2, '#fff9e6', INK, 1);
        break;
      }

      case 'prop_boat': {
        ell(ctx, cx, cy + 16, 62, 16, 0, 'rgba(180, 225, 255, 0.25)', false);
        poly(ctx, [[14, cy + 6], [42, cy - 8], [116, cy - 6], [136, cy + 10], [108, cy + 22], [36, cy + 20]], '#7a4d33', INK, 2);
        poly(ctx, [[26, cy + 6], [46, cy - 3], [108, cy - 2], [122, cy + 8], [102, cy + 15], [40, cy + 14]], '#b88256', INK, 1.5);
        // Woven arched awning & glowing bow lantern
        poly(ctx, [[52, cy + 4], [58, cy - 16], [94, cy - 15], [98, cy + 6]], '#d6b480', INK, 1.7);
        line(ctx, 22, cy + 4, 22, cy - 16, '#5c3824', 2.6);
        drawLantern(ctx, 28, cy - 6, 6.5, '#ffb84d', '', { cord: 3, tassel: false });
        break;
      }

      case 'prop_heater': {
        shadow(ctx, cx, h - 10, 22, 7, 0.22);
        poly(ctx, [[22, 42], [58, 42], [52, 76], [28, 76]], '#4a3f46', INK, 2);
        ell(ctx, cx, 42, 18, 8, 0, '#362d33', INK, 1.8);
        ell(ctx, cx, 42, 13, 5.5, 0, '#ff6a38', false);
        // Cute copper kettle warming on grill grate
        circ(ctx, cx, 30, 8.5, '#cf7d46', INK, 1.6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, 24, 6, Math.PI, 0);
        ctx.stroke();
        break;
      }

      case 'prop_bicycle': {
        shadow(ctx, cx, h - 10, 36, 7, 0.2);
        circ(ctx, 28, 54, 13, false, INK, 2.2);
        circ(ctx, 72, 50, 13, false, INK, 2.2);
        ctx.strokeStyle = '#58a894';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(28, 54);
        ctx.lineTo(46, 36);
        ctx.lineTo(72, 50);
        ctx.moveTo(46, 36);
        ctx.lineTo(42, 52);
        ctx.lineTo(28, 54);
        ctx.moveTo(68, 26);
        ctx.lineTo(72, 50);
        ctx.stroke();
        rrFill(ctx, 38, 29, 11, 5, 2, '#6b452e', INK, 1.3);
        rrFill(ctx, 68, 26, 12, 10, 2, '#d4a66a', INK, 1.4);
        break;
      }

      case 'prop_mailbox_red': {
        shadow(ctx, cx, h - 8, 16, 5, 0.22);
        rrFill(ctx, 18, 24, 24, 54, 6, '#d93d34', INK, 2);
        ell(ctx, cx, 24, 13, 6, 0, '#e84d42', INK, 1.8);
        rrFill(ctx, 22, 34, 16, 5, 1.5, '#2b1e24', INK, 1.2);
        txt(ctx, '〒', cx, 52, 12, '#fff8ea', '900');
        break;
      }

      // ==================== SHEET 4 · 20 MAPLES, BAMBOO & STREET DETAILS ====================
      case 'tree_maple_1': {
        drawMapleTree(ctx, cx, h - 14, 48, ['#a32938', '#d43f3a', '#eb6c3e', '#f7ad52']);
        break;
      }

      case 'tree_maple_2': {
        drawMapleTree(ctx, cx, h - 14, 48, ['#b53234', '#df523c', '#f28743', '#ffd066']);
        break;
      }

      case 'tree_maple_3': {
        drawMapleTree(ctx, cx, h - 14, 48, ['#c23b32', '#e86838', '#f5a246', '#ffe078']);
        break;
      }

      case 'bamboo_1': {
        drawBambooClump(ctx, cx, h - 12, 92, 5, 34);
        break;
      }

      case 'bamboo_2': {
        drawBambooClump(ctx, cx, h - 12, 82, 5, 42);
        line(ctx, 18, h - 38, w - 18, h - 38, '#a6824c', 3);
        line(ctx, 18, h - 22, w - 18, h - 22, '#a6824c', 3);
        break;
      }

      case 'bamboo_3': {
        drawBambooClump(ctx, cx, h - 12, 82, 5, 34);
        break;
      }

      case 'willow_canal': {
        shadow(ctx, cx, h - 12, 36, 9, 0.22);
        poly(ctx, [[cx - 7, h - 12], [cx + 7, h - 12], [cx + 3, 56], [cx - 5, 56]], '#6b4735', INK, 1.9);
        drawFoliage(ctx, cx, 46, 30, ['#4d8a5a', '#68ab6c', '#88c77e', '#b4e098']);
        ctx.strokeStyle = '#68ab6c';
        ctx.lineWidth = 2.2;
        for (var wf = -3; wf <= 3; wf++) {
          ctx.beginPath();
          ctx.moveTo(cx + wf * 10, 44);
          ctx.quadraticCurveTo(cx + wf * 13, 82, cx + wf * 11, 118);
          ctx.stroke();
        }
        break;
      }

      case 'tree_pine_bonsai': {
        shadow(ctx, cx, h - 10, 26, 8, 0.2);
        poly(ctx, [[22, 58], [68, 58], [62, 76], [28, 76]], '#3f5f7a', INK, 1.8);
        rrFill(ctx, 19, 54, 52, 6, 2, '#517694', INK, 1.6);
        ctx.strokeStyle = '#6b4530';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, 54);
        ctx.quadraticCurveTo(cx - 12, 38, cx + 6, 26);
        ctx.stroke();
        ell(ctx, cx - 14, 38, 15, 7, 0, '#3e784c', INK, 1.6);
        ell(ctx, cx + 14, 34, 14, 6.5, 0, '#4e8f5b', INK, 1.6);
        ell(ctx, cx + 2, 22, 16, 7.5, 0, '#66ab6e', INK, 1.6);
        break;
      }

      case 'plant_pots_ramen': {
        shadow(ctx, cx, h - 10, 30, 8, 0.2);
        var pxList = [[22, 46, '#c96846', '#ff9f4a'], [42, 48, '#4d7a9c', '#ffd166'], [60, 45, '#d67a54', '#ff7b9c']];
        for (var pp2 = 0; pp2 < 3; pp2++) {
          var p0 = pxList[pp2];
          poly(ctx, [[p0[0] - 8, p0[1]], [p0[0] + 8, p0[1]], [p0[0] + 6, p0[1] + 12], [p0[0] - 6, p0[1] + 12]], p0[2], INK, 1.5);
          circ(ctx, p0[0] - 4, p0[1] - 6, 6, '#5ca35a', INK, 1.4);
          circ(ctx, p0[0] + 4, p0[1] - 6, 6, '#76bd6c', INK, 1.4);
          circ(ctx, p0[0], p0[1] - 11, 6.5, '#8fcf7c', INK, 1.4);
          circ(ctx, p0[0], p0[1] - 12, 2.5, p0[3], false);
        }
        break;
      }

      case 'plant_hydrangea': {
        shadow(ctx, cx, h - 10, 32, 8, 0.2);
        drawFoliage(ctx, cx, 42, 22, ['#3d7a4c', '#53965e', '#6cb072', '#86c786']);
        var hbuds = [[28, 36, '#89b6f5'], [44, 28, '#b59bf5'], [58, 36, '#78ccf5'], [36, 44, '#ffa8d2']];
        for (var hb = 0; hb < 4; hb++) {
          circ(ctx, hbuds[hb][0], hbuds[hb][1], 8.5, hbuds[hb][2], INK, 1.5);
          circ(ctx, hbuds[hb][0] - 2, hbuds[hb][1] - 2, 2, 'rgba(255,255,255,0.55)', false);
        }
        break;
      }

      case 'prop_umbrella_stand': {
        shadow(ctx, cx, h - 10, 22, 7, 0.22);
        var ucols = [['#d9483b', -0.18, 28], ['#3a5b8c', 0, 40], ['#e8a838', 0.18, 52]];
        for (var ui = 0; ui < 3; ui++) {
          ctx.save();
          ctx.translate(ucols[ui][2], 60);
          ctx.rotate(ucols[ui][1]);
          poly(ctx, [[-6, 0], [6, 0], [2, -38], [-2, -38]], ucols[ui][0], INK, 1.5);
          line(ctx, 0, -38, 0, -44, '#5c3a28', 2.2);
          ctx.restore();
        }
        isoBox(ctx, cx, h - 10, 16, 16, 26, '#8c5e3c', '#734b2f', '#5c3a24', 1.7);
        break;
      }

      case 'prop_stone_lantern': {
        shadow(ctx, cx, h - 8, 20, 6, 0.22);
        isoBox(ctx, cx, h - 8, 13, 13, 10, '#a8a09c', '#8f8783', '#756e6b', 1.6);
        rrFill(ctx, cx - 5, 48, 10, 32, 2, '#9c9490', INK, 1.7);
        isoBox(ctx, cx, 50, 14, 14, 6, '#b5ada8', '#99918d', '#807975', 1.6);
        rrFill(ctx, cx - 9, 28, 18, 16, 2, '#ffe082', INK, 1.7);
        poly(ctx, [[12, 30], [cx, 14], [w - 12, 30]], '#8f8783', INK, 1.9);
        circ(ctx, cx, 13, 3.2, '#b5ada8', INK, 1.3);
        break;
      }

      case 'prop_wind_chime': {
        shadow(ctx, 22, h - 8, 14, 5, 0.2);
        line(ctx, 22, h - 10, 22, 16, '#7a5234', 3.6);
        line(ctx, 20, 18, 56, 18, '#7a5234', 3.2);
        var wcX = [36, 52];
        for (var wi2 = 0; wi2 < 2; wi2++) {
          var wx = wcX[wi2], wy = 34 + wi2 * 6;
          line(ctx, wx, 18, wx, wy - 7, INK, 1.2);
          circ(ctx, wx, wy, 7.5, 'rgba(180, 236, 255, 0.78)', INK, 1.5);
          circ(ctx, wx + 1, wy + 1, 2.2, '#ff6454', false);
          line(ctx, wx, wy + 7, wx, wy + 14, INK, 1.1);
          rrFill(ctx, wx - 3.5, wy + 14, 7, 18, 1, wi2 ? '#ffd166' : '#ff8fab', INK, 1.1);
        }
        break;
      }

      case 'prop_lantern_pile': {
        poly(ctx, [[12, 46], [52, 28], [88, 44], [48, 62]], '#d9be8a', INK, 1.6);
        var lpList = [[34, 38, 9, '#e6473a'], [50, 32, 10, '#ffd166'], [66, 39, 8.5, '#ff7b9c'], [46, 46, 8.5, '#72cfbf']];
        for (var li2 = 0; li2 < 4; li2++) {
          var l0 = lpList[li2];
          drawLantern(ctx, l0[0], l0[1], l0[2], l0[3], '', { cord: 0, tassel: false });
        }
        break;
      }

      case 'prop_goldfish_tub': {
        shadow(ctx, cx, h - 10, 42, 11, 0.22);
        var gt = isoBox(ctx, cx, h - 12, 34, 36, 22, '#7ad7e0', '#b87e4a', '#9c6738', 1.8);
        var gy2 = gt.t0[1] - 16;
        poly(ctx, [[cx - 28, gy2], [cx + 2, gy2 - 14], [cx + 30, gy2], [cx, gy2 + 14]], '#6fd4e2', INK, 1.4);
        var gf = [[-10, -2, '#ff5447'], [6, 3, '#ff5447'], [12, -4, '#ffa93a'], [-2, 6, '#ff5447']];
        for (var gi = 0; gi < 4; gi++) ell(ctx, cx + gf[gi][0], gy2 + gf[gi][1], 4, 2, gi, gf[gi][2], false);
        circ(ctx, cx + 22, gy2 + 8, 5.5, '#fffdf6', INK, 1.2);
        break;
      }

      case 'prop_candy_apple': {
        shadow(ctx, cx, h - 10, 20, 6, 0.22);
        rrFill(ctx, 22, 42, 26, 44, 4, '#d9b074', INK, 1.8);
        var caPos = [[-10, 22], [0, 16], [10, 22], [-5, 30], [6, 30]];
        for (var ci = 0; ci < 5; ci++) {
          var ax = cx + caPos[ci][0], ay = caPos[ci][1];
          line(ctx, ax, 44, ax, ay, '#a87d4c', 1.6);
          circ(ctx, ax, ay, 6, ci % 2 ? '#ff4d6d' : '#e0352e', INK, 1.4);
          circ(ctx, ax - 2, ay - 2, 1.6, 'rgba(255,255,255,0.7)', false);
        }
        break;
      }

      case 'prop_ticket_machine': {
        shadow(ctx, cx, h - 8, 22, 7, 0.22);
        var tm = isoBox(ctx, cx, h - 10, 18, 20, 54, '#88c9be', '#66ad9f', '#4e9184', 1.8);
        wallQuad(ctx, tm, 'right', 3, 17, 28, 48, '#fff7dc');
        wallQuad(ctx, tm, 'right', 4, 16, 12, 22, '#343b4a');
        break;
      }

      case 'prop_bench_station': {
        shadow(ctx, cx, h - 10, 40, 10, 0.2);
        line(ctx, 26, h - 12, 26, 44, '#3d3944', 3.4);
        line(ctx, w - 26, h - 12, w - 26, 44, '#3d3944', 3.4);
        poly(ctx, [[18, 48], [w - 24, 34], [w - 14, 42], [28, 56]], '#c98e58', INK, 1.8);
        poly(ctx, [[18, 32], [w - 24, 18], [w - 24, 32], [18, 46]], '#b57945', INK, 1.8);
        break;
      }

      case 'prop_puddle_neon': {
        ell(ctx, cx, cy + 2, 46, 16, -0.06, 'rgba(48, 62, 115, 0.65)', INK, 1.6);
        ell(ctx, cx - 12, cy, 18, 5, -0.06, 'rgba(255, 130, 185, 0.55)', false);
        ell(ctx, cx + 14, cy + 4, 16, 4.5, -0.06, 'rgba(255, 214, 115, 0.6)', false);
        ell(ctx, cx + 4, cy - 4, 12, 3.5, 0, 'rgba(120, 232, 255, 0.55)', false);
        ell(ctx, cx - 8, cy + 4, 12, 3.5, 0, false, 'rgba(235, 245, 255, 0.7)', 1.1);
        ell(ctx, cx + 18, cy - 1, 8, 2.5, 0, false, 'rgba(235, 245, 255, 0.65)', 1);
        drawMapleLeaf(ctx, cx - 22, cy + 5, 3.6, '#ff7b47', 0.4);
        break;
      }

      case 'prop_noodle_crates': {
        shadow(ctx, cx, h - 10, 32, 9, 0.22);
        isoBox(ctx, cx - 8, h - 12, 18, 20, 16, '#dfc08e', '#c7a26b', '#ad8954', 1.7);
        isoBox(ctx, cx - 8, h - 28, 18, 20, 16, '#e8cb9a', '#cfa972', '#b58f5a', 1.7);
        // Ceramic soy-sauce tare jug beside crates
        circ(ctx, cx + 22, h - 22, 9.5, '#6e4534', INK, 1.7);
        rrFill(ctx, cx + 18, h - 35, 8, 6, 2, '#dfc08e', INK, 1.3);
        break;
      }

      // ==================== SHEET 5 · 22 RESIDENTS & 8 HIDE-AND-SEEK CATS ====================
      case 'char_onsen_cat': {
        ell(ctx, cx, cy + 14, 28, 12, 0, '#66c9ca', INK, 1.6);
        ell(ctx, cx, cy + 14, 22, 8, 0, 'rgba(220, 255, 252, 0.45)', false);
        drawCat(ctx, cx, cy + 4, { body: '#f59e42', stripes: '#c96520', pose: 'bath', scale: 1.12 });
        circ(ctx, cx + 19, cy + 15, 3.6, '#ffd046', INK, 1);
        break;
      }

      case 'char_onsen_grandpa': {
        ell(ctx, cx, cy + 16, 28, 11, 0, '#66c9ca', INK, 1.6);
        rrFill(ctx, cx - 12, cy + 4, 24, 12, 6, '#ffe0c4', INK, 1.7);
        circ(ctx, cx, cy - 8, 11, '#ffe0c4', INK, 1.9);
        poly(ctx, [[cx - 9, cy - 16], [cx + 9, cy - 16], [cx + 7, cy - 22], [cx - 7, cy - 22]], '#ffffff', INK, 1.4);
        line(ctx, cx - 4, cy - 8, cx - 1.5, cy - 8, INK, 1.5);
        line(ctx, cx + 1.5, cy - 8, cx + 4, cy - 8, INK, 1.5);
        poly(ctx, [[cx - 4, cy - 3], [cx, cy - 4.5], [cx + 4, cy - 3], [cx, cy - 2]], '#d8d4d0', INK, 0.9);
        break;
      }

      case 'char_tea_girl': {
        drawPerson(ctx, cx - 2, cy + 12, { yukata: '#6ca67e', obi: '#f2c14e', hair: '#4a322c', bun: true, flower: '#ff8aa8', rx: 13, ry: 0, tray: '#88c978' });
        break;
      }

      case 'char_cat_calico_ramen': {
        drawCat(ctx, cx - 4, cy + 4, { body: '#fff7ec', patch: '#e8833a', patch2: '#382e34', pose: 'sit', scale: 1.04 });
        ell(ctx, cx + 16, cy + 20, 7, 3.2, 0, '#e8e0d5', INK, 1.1);
        ell(ctx, cx + 16, cy + 19, 4.5, 1.8, -0.1, '#8aa8c7', INK, 0.9);
        break;
      }

      case 'char_ramen_chef': {
        drawPerson(ctx, cx - 2, cy + 12, { shirt: '#2e3d59', apron: '#fff7eb', pants: '#273042', headband: '#fff7eb', hair: '#3b2d2a', rx: 13, ry: -1, ladle: true });
        break;
      }

      case 'char_oden_uncle': {
        drawPerson(ctx, cx - 2, cy + 12, { shirt: '#8c583a', apron: '#f2dfc2', pants: '#454e63', cap: '#5c4638', mustache: true, rx: 13, ry: 0, ladle: true });
        break;
      }

      case 'char_takoyaki_boy': {
        drawPerson(ctx, cx, cy + 11, { shirt: '#f29f4b', pants: '#4a6282', cap: '#d9483b', mouth: 'blow', scale: 0.9, rx: 11, ry: -2 });
        poly(ctx, [[cx + 5, cy + 7], [cx + 19, cy + 7], [cx + 17, cy + 12], [cx + 7, cy + 12]], '#ead09c', INK, 1.1);
        circ(ctx, cx + 10, cy + 5.5, 2.3, '#c97d3a', INK, 0.8);
        circ(ctx, cx + 15, cy + 5.5, 2.3, '#c97d3a', INK, 0.8);
        break;
      }

      case 'char_salaryman_cheers': {
        drawPerson(ctx, cx - 17, cy + 12, { shirt: '#eef2f7', pants: '#384152', tie: '#d9483b', scale: 0.86, rx: 13, ry: -6, beer: true });
        drawPerson(ctx, cx + 19, cy + 12, { shirt: '#dce6f2', pants: '#2f3747', tie: '#3a78c9', glasses: true, closedEyes: true, scale: 0.86, lx: -13, ly: -6, skewer: true });
        break;
      }

      case 'char_izakaya_owner': {
        drawPerson(ctx, cx + 2, cy + 12, { yukata: '#b84840', obi: '#f2c968', apron: '#fff5e4', bun: true, closedEyes: true, lx: -12, ly: 0, fan: '#ffe08a' });
        break;
      }

      case 'char_cat_tabby_eave': {
        drawCat(ctx, cx - 2, cy + 2, { body: '#e89d4f', stripes: '#8f4d22', pose: 'lie', scale: 0.96 });
        break;
      }

      case 'char_video_fan': {
        drawPerson(ctx, cx, cy + 12, { shirt: '#6c5ce7', pants: '#353b48', glasses: true, hair: '#2f2626', happi: '#5ef0ff' });
        rrFill(ctx, cx + 9, cy + 10, 9, 12, 1.5, '#ff6ea8', INK, 1.2);
        break;
      }

      case 'char_couple_bridge': {
        drawPerson(ctx, cx - 16, cy + 12, { yukata: '#3c5378', obi: '#c9a050', hair: '#332624', scale: 0.86 });
        drawPerson(ctx, cx + 16, cy + 12, { yukata: '#f08ca2', obi: '#ffd166', bun: true, flower: '#fff2c2', scale: 0.86, lx: -13, ly: 2 });
        circ(ctx, cx, cy + 13, 4.5, '#ffe082', INK, 1.2);
        break;
      }

      case 'char_cat_lucky_bridge': {
        ell(ctx, cx, h - 14, 22, 7, 0, '#c7b8ae', INK, 1.6);
        drawCat(ctx, cx, cy, { body: '#fff6ea', patch: '#f0943e', bib: '#e04238', pose: 'beckon', happy: true, scale: 1.08 });
        break;
      }

      case 'char_yukata_girl': {
        drawPerson(ctx, cx - 2, cy + 10, { yukata: '#eb6b8a', obi: '#ffd166', bow: true, bun: true, flower: '#fff0b8', rx: 12, ry: 2, lantern: '#ff9466' });
        break;
      }

      case 'char_lantern_kid': {
        drawPerson(ctx, cx - 3, cy + 10, { yukata: '#5aa9d6', obi: '#f2c14e', scale: 0.84, rx: 12, ry: 1, lantern: '#ff5e4d' });
        break;
      }

      case 'char_cat_kitten_box': {
        shadow(ctx, cx, h - 10, 26, 8, 0.22);
        drawCat(ctx, cx, 30, { body: '#ffd084', patch: '#e68638', pose: 'peek', scale: 0.96 });
        var kb = isoBox(ctx, cx, h - 10, 20, 22, 22, '#cfa46e', '#dfc08e', '#c7a068', 1.7);
        wallSign(ctx, kb, 'right', 11, 11, 16, 10, '#fff7e6', '#c94c3e', '柑', '#c94c3e', 7);
        break;
      }

      case 'char_cat_ragdoll_dorayaki': {
        drawCat(ctx, cx - 2, cy + 4, { body: '#faf3e8', points: '#7a5c4d', eye: '#4da3ff', pose: 'sit', scale: 1.04 });
        ell(ctx, cx + 15, cy + 20, 6, 3.2, 0, '#cf7e38', INK, 1.1);
        break;
      }

      case 'char_cat_white_heater': {
        ell(ctx, cx, cy + 12, 26, 10, 0, '#d94f48', INK, 1.6);
        drawCat(ctx, cx, cy + 1, { body: '#fffaf4', inner: '#ffb8c6', pose: 'curl', scale: 1.0 });
        break;
      }

      case 'char_tongsui_auntie': {
        drawPerson(ctx, cx - 2, cy + 12, { shirt: '#b85d6f', apron: '#fff4e6', hair: '#c4bdb8', bun: true, closedEyes: true, rx: 12, ry: 0, ladle: true });
        break;
      }

      case 'char_cat_black_rail': {
        drawCat(ctx, cx - 2, cy + 4, { body: '#2c2733', inner: '#d97a8c', paw: '#3f384a', eye: '#ffd54f', pose: 'sit', scale: 1.04 });
        break;
      }

      case 'char_photo_boy': {
        drawPerson(ctx, cx, cy + 12, { shirt: '#5b8c7a', pants: '#3b485e', cap: '#e08b46', lx: -8, ly: -14, rx: 8, ry: -14, camera: true });
        break;
      }

      case 'char_station_master': {
        drawPerson(ctx, cx - 2, cy + 12, { shirt: '#2b3a59', pants: '#232f47', cap: '#2b3a59', capBrim: '#1a2233', badge: '#f4c644', tie: '#d9483b', whistle: true, rx: 13, ry: -10 });
        line(ctx, cx + 11, cy + 2, cx + 18, cy - 12, '#ff5247', 3.2);
        break;
      }

      default: {
        rrFill(ctx, 8, 8, w - 16, h - 16, 10, '#f5d29c', INK, 2);
      }
    }

    ctx.restore();
  }

  // ---------------- Live Animated Overlay Effects (Awake Zones) ----------------
  function drawStickerLiveOverlay(ctx, def, placed, t, timeMode, weather) {
    var anim = def.animType;
    var isNight = timeMode === 'night', isDusk = timeMode === 'dusk';
    if (!anim && !((isNight || isDusk) && def.nightGlow)) return;

    var sc = placed.scale || 1;
    var rot = placed.rotation ? (placed.rotation * Math.PI) / 180 : 0;
    var fxOffX = def.fx ? (def.fx.x - def.w * 0.5) : 0;
    var fxOffY = def.fx ? (def.fx.y - def.h * 0.5) : 0;

    ctx.save();
    ctx.translate(placed.x, placed.y);
    if (rot) ctx.rotate(rot);
    if (placed.flipX || sc !== 1) ctx.scale(placed.flipX ? -sc : sc, sc);

    if (anim === 'steam' || anim === 'onsen_steam') {
      var big = anim === 'onsen_steam';
      var cnt = big ? 4 : 3;
      for (var sm = 0; sm < cnt; sm++) {
        var sp = (t * (big ? 0.45 : 0.6) + sm / cnt) % 1;
        var sx = fxOffX + (sm - 1.2) * (big ? 10 : 7) + Math.sin(t * 2.3 + sm * 2) * 5;
        var sy = fxOffY - sp * (big ? 36 : 26);
        ctx.strokeStyle = 'rgba(255, 250, 240, ' + ((1 - sp) * (big ? 0.72 : 0.62)).toFixed(2) + ')';
        ctx.lineWidth = big ? 2.8 : 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, (big ? 5 : 3.5) + sp * 6, 0.2, Math.PI * 1.35);
        ctx.stroke();
      }
    } else if (anim === 'lantern_sway') {
      var swayX = fxOffX + Math.sin(t * 2.6 + placed.x * 0.03) * 5;
      var pulse = 0.26 + 0.16 * Math.sin(t * 3.4 + placed.y * 0.02);
      var lg = ctx.createRadialGradient(swayX, fxOffY, 2, swayX, fxOffY, 34);
      lg.addColorStop(0, 'rgba(255, 214, 120, ' + pulse.toFixed(2) + ')');
      lg.addColorStop(1, 'rgba(255, 140, 80, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(swayX, fxOffY, 34, 0, TAU);
      ctx.fill();
    } else if (anim === 'signal_blink') {
      var leftOn = Math.floor(t * 3.2) % 2 === 0;
      var bx = (leftOn ? -13 : 13);
      var by = fxOffY;
      var sg = ctx.createRadialGradient(bx, by, 2, bx, by, 22);
      sg.addColorStop(0, 'rgba(255, 72, 60, 0.9)');
      sg.addColorStop(1, 'rgba(255, 50, 40, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, TAU);
      ctx.fill();
      circ(ctx, bx, by, 5, '#ff6b5e', false);
    } else if (anim === 'crossing_gate') {
      // Periodic rising & lowering railway barrier gate + blinking boom LEDs
      var cyc = (t * 0.18) % 1;
      var lift = cyc < 0.35 ? Math.sin((cyc / 0.35) * Math.PI) * 0.55 : 0;
      ctx.save();
      ctx.translate(fxOffX, fxOffY);
      ctx.rotate(-0.18 - lift);
      var blink = Math.floor(t * 3.6) % 2 === 0;
      ctx.fillStyle = blink ? 'rgba(255, 80, 68, 0.85)' : 'rgba(255, 190, 90, 0.55)';
      ctx.beginPath();
      ctx.arc(56, -8, 7, 0, TAU);
      ctx.arc(96, -8, 7, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (anim === 'water_twinkle') {
      for (var wt = 0; wt < 4; wt++) {
        var wp = (t * 0.8 + wt * 0.25) % 1;
        var wx2 = fxOffX + (wt - 1.5) * 16 + Math.sin(t * 2 + wt) * 4;
        var wy2 = fxOffY + Math.cos(t * 1.7 + wt) * 4;
        ctx.fillStyle = 'rgba(255, 228, 138, ' + (Math.sin(wp * Math.PI) * 0.85).toFixed(2) + ')';
        ctx.beginPath();
        ctx.ellipse(wx2, wy2, 5 + wp * 4, 1.8, 0, 0, TAU);
        ctx.fill();
      }
    } else if (anim === 'sparks') {
      for (var sk2 = 0; sk2 < 4; sk2++) {
        var kp = (t * 1.15 + sk2 * 0.25) % 1;
        var kx = fxOffX + Math.sin(t * 5 + sk2 * 2.1) * 9;
        var ky = fxOffY - kp * 26;
        ctx.fillStyle = sk2 % 2 ? 'rgba(255, 214, 102, ' + (1 - kp).toFixed(2) + ')' : 'rgba(255, 120, 64, ' + (1 - kp).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(kx, ky, 2.2 * (1 - kp * 0.5), 0, TAU);
        ctx.fill();
      }
    } else if (anim === 'cat_tail' || anim === 'cat_beckon') {
      // Wagging cat tail / beckoning sparkle + purr note
      var wag = Math.sin(t * 4.5 + placed.x) * 6;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(fxOffX - 4, fxOffY + 4);
      ctx.quadraticCurveTo(fxOffX + 6, fxOffY - 4, fxOffX + 3 + wag, fxOffY - 12);
      ctx.stroke();
      var hp = (t * 0.45) % 1;
      if (hp < 0.72) {
        ctx.globalAlpha = Math.sin((hp / 0.72) * Math.PI) * 0.85;
        ctx.fillStyle = anim === 'cat_beckon' ? '#ffd166' : '#ff8fab';
        ctx.font = '700 13px sans-serif';
        ctx.fillText(anim === 'cat_beckon' ? '✦' : '♪', fxOffX + 6, fxOffY - 12 - hp * 18);
        ctx.globalAlpha = 1;
      }
    } else if (anim === 'cat_zzz') {
      for (var z = 0; z < 2; z++) {
        var zp = (t * 0.38 + z * 0.5) % 1;
        ctx.globalAlpha = Math.sin(zp * Math.PI) * 0.85;
        ctx.fillStyle = '#ffd984';
        ctx.font = '800 ' + (10 + z * 3) + 'px sans-serif';
        ctx.fillText('Z', fxOffX + zp * 12, fxOffY - zp * 20);
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'neon_glow') {
      var na = (isNight ? 0.44 : (isDusk ? 0.28 : 0.14)) * (0.8 + 0.2 * Math.sin(t * 4));
      var ng = ctx.createRadialGradient(fxOffX, fxOffY, 6, fxOffX, fxOffY, 54);
      ng.addColorStop(0, 'rgba(255, 165, 215, ' + na.toFixed(2) + ')');
      ng.addColorStop(1, 'rgba(120, 225, 255, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(fxOffX, fxOffY, 54, 0, TAU);
      ctx.fill();
    } else if (anim === 'leaf_fall') {
      for (var lf = 0; lf < 3; lf++) {
        var lp3 = (t * 0.34 + lf * 0.33) % 1;
        ctx.globalAlpha = Math.sin(lp3 * Math.PI) * 0.85;
        ctx.fillStyle = lf % 2 ? '#ff7b47' : '#ffd066';
        ctx.beginPath();
        ctx.ellipse(-20 + lf * 20 + Math.sin(t * 2 + lf) * 8, -14 + lp3 * 54, 3.8, 2.1, t + lf, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (anim === 'chime') {
      var cp3 = (t * 0.5) % 1;
      ctx.globalAlpha = Math.sin(cp3 * Math.PI) * 0.82;
      ctx.fillStyle = '#9be8ff';
      ctx.font = '700 12px sans-serif';
      ctx.fillText('♪', fxOffX + Math.sin(t * 3) * 5, fxOffY - 6 - cp3 * 16);
      ctx.globalAlpha = 1;
    } else if (anim === 'flash') {
      var fp = (t * 0.35) % 1;
      if (fp < 0.12) {
        var fa2 = Math.sin((fp / 0.12) * Math.PI) * 0.85;
        var fg = ctx.createRadialGradient(fxOffX, fxOffY, 1, fxOffX, fxOffY, 32);
        fg.addColorStop(0, 'rgba(255, 255, 240, ' + fa2.toFixed(2) + ')');
        fg.addColorStop(1, 'rgba(255, 240, 180, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fxOffX, fxOffY, 32, 0, TAU);
        ctx.fill();
      }
    }

    if ((isNight || isDusk) && def.nightGlow) {
      var ga = isNight ? 0.34 : 0.18;
      var rad = def.nightGlow.r || 76;
      var oy = def.nightGlow.oy || 0;
      var wg2 = ctx.createRadialGradient(0, oy, 5, 0, oy, rad);
      wg2.addColorStop(0, def.nightGlow.col || ('rgba(255, 210, 128, ' + ga + ')'));
      wg2.addColorStop(1, 'rgba(255, 190, 100, 0)');
      ctx.fillStyle = wg2;
      ctx.beginPath();
      ctx.arc(0, oy, rad, 0, TAU);
      ctx.fill();
    }

    void weather;
    ctx.restore();
  }

  SP.NightMarketArt = {
    drawBaseScene: drawBaseScene,
    drawStickerArt: drawStickerArt,
    drawStickerLiveOverlay: drawStickerLiveOverlay
  };
})(window);
