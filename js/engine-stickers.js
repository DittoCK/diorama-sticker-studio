(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var BAKE_SCALE = 1.5;
  var DIE_PAD = 10; // logical pixels around sprite for PET die-cut border

  // Shared compact scratch canvas for silhouette-clipped real-time finish shaders
  var _fxCanvas = null;
  var _fxCtx = null;

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function resizeCanvas(c, w, h) {
    var tw = Math.max(1, Math.ceil(w));
    var th = Math.max(1, Math.ceil(h));
    if (c.width !== tw) c.width = tw;
    if (c.height !== th) c.height = th;
    return c;
  }

  function getFxScratch(w, h) {
    if (!_fxCanvas) {
      _fxCanvas = makeCanvas(w, h);
      _fxCtx = _fxCanvas.getContext('2d');
    } else {
      resizeCanvas(_fxCanvas, w, h);
    }
    return { canvas: _fxCanvas, ctx: _fxCtx };
  }

  function paintTintedMaskInto(targetCanvas, srcCanvas, fillStyle) {
    resizeCanvas(targetCanvas, srcCanvas.width, srcCanvas.height);
    var ctx = targetCanvas.getContext('2d');
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(srcCanvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = fillStyle;
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.globalCompositeOperation = 'source-over';
    return targetCanvas;
  }

  function createTintedMask(srcCanvas, fillStyle) {
    return paintTintedMaskInto(makeCanvas(srcCanvas.width, srcCanvas.height), srcCanvas, fillStyle);
  }

  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || 'sticker');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h || 1;
  }

  function isImageReady(img) {
    if (!img) return false;
    if (typeof img.complete === 'boolean' && !img.complete) return false;
    if (typeof img.naturalWidth === 'number' && img.naturalWidth === 0 && img.width === 0) return false;
    return true;
  }

  function drawRawStickerSource(rctx, pack, def, w, h, onAsyncLoad) {
    var img = def.imageEl;
    if (!img && def.imageDataUrl && typeof Image !== 'undefined') {
      try {
        img = new Image();
        def.imageEl = img;
        if (onAsyncLoad) {
          img.onload = function () { onAsyncLoad(); };
        }
        img.src = def.imageDataUrl;
      } catch (e) {
        img = null;
      }
    } else if (img && typeof img.complete === 'boolean' && !img.complete && onAsyncLoad && !img._spHooked) {
      img._spHooked = true;
      var prevLoad = img.onload;
      img.onload = function (ev) {
        if (typeof prevLoad === 'function') {
          try { prevLoad.call(img, ev); } catch (e) {}
        }
        onAsyncLoad();
      };
    }

    if (img && isImageReady(img)) {
      var iw = img.naturalWidth || img.width || w;
      var ih = img.naturalHeight || img.height || h;
      var fit = Math.min(w / Math.max(1, iw), h / Math.max(1, ih));
      var dw = iw * fit;
      var dh = ih * fit;
      rctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      return;
    }

    if (pack && pack.art && typeof pack.art.drawStickerArt === 'function') {
      pack.art.drawStickerArt(rctx, def);
      return;
    }

    // Clean placeholder silhouette while async dataURL hydrates (or headless custom sticker test)
    rctx.fillStyle = '#f6ead7';
    rctx.strokeStyle = '#d9b589';
    rctx.lineWidth = 2;
    var rad = Math.min(12, w * 0.2, h * 0.2);
    rctx.beginPath();
    if (rctx.roundRect) {
      rctx.roundRect(2, 2, Math.max(4, w - 4), Math.max(4, h - 4), rad);
    } else {
      rctx.rect(2, 2, Math.max(4, w - 4), Math.max(4, h - 4));
    }
    rctx.fill();
    rctx.stroke();
  }

  function buildPrebakedFinishes(finishes, raw, out, cutoutMask, pxW, pxH, seedStr) {
    // 1. GLOSS (特油亮膜): Dual crisp diagonal UV varnish bands + top-left thick glaze catchlight
    var glossC = resizeCanvas(finishes.gloss || makeCanvas(pxW, pxH), pxW, pxH);
    var gctx = glossC.getContext('2d');
    gctx.clearRect(0, 0, pxW, pxH);
    gctx.drawImage(cutoutMask, 0, 0);
    gctx.globalCompositeOperation = 'source-in';
    var gGrad = gctx.createLinearGradient(0, 0, pxW, pxH * 0.92);
    gGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.30)');
    gGrad.addColorStop(0.22, 'rgba(255, 255, 255, 0.04)');
    gGrad.addColorStop(0.44, 'rgba(255, 253, 245, 0.22)');
    gGrad.addColorStop(0.54, 'rgba(255, 255, 255, 0.0)');
    gGrad.addColorStop(0.84, 'rgba(210, 238, 255, 0.05)');
    gGrad.addColorStop(1.0, 'rgba(235, 248, 255, 0.18)');
    gctx.fillStyle = gGrad;
    gctx.fillRect(0, 0, pxW, pxH);
    gctx.globalCompositeOperation = 'source-over';
    finishes.gloss = glossC;

    // 2. HOLO (全息镭射幻彩): Prismatic iridescent film facets (tuned so ink stays crisp & saturated!)
    var holoC = resizeCanvas(finishes.holo || makeCanvas(pxW, pxH), pxW, pxH);
    var hctx = holoC.getContext('2d');
    hctx.clearRect(0, 0, pxW, pxH);
    hctx.drawImage(cutoutMask, 0, 0);
    hctx.globalCompositeOperation = 'source-in';
    var hGrad = hctx.createLinearGradient(0, pxH * 0.1, pxW, pxH * 0.9);
    hGrad.addColorStop(0.0, 'rgba(255, 118, 212, 0.22)');
    hGrad.addColorStop(0.2, 'rgba(255, 218, 102, 0.20)');
    hGrad.addColorStop(0.4, 'rgba(110, 244, 198, 0.22)');
    hGrad.addColorStop(0.6, 'rgba(114, 198, 255, 0.24)');
    hGrad.addColorStop(0.8, 'rgba(190, 138, 255, 0.22)');
    hGrad.addColorStop(1.0, 'rgba(255, 138, 186, 0.20)');
    hctx.fillStyle = hGrad;
    hctx.fillRect(0, 0, pxW, pxH);

    // Subtle prism diffraction facet triangles clipped inside silhouette
    hctx.globalCompositeOperation = 'source-atop';
    var seed = hashSeed(seedStr);
    var step = Math.max(18, Math.round(Math.min(pxW, pxH) * 0.22));
    for (var fy = 0; fy < pxH; fy += step) {
      for (var fx = 0; fx < pxW; fx += step) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        var huePick = seed % 4;
        hctx.fillStyle =
          huePick === 0 ? 'rgba(255, 255, 255, 0.11)' :
          huePick === 1 ? 'rgba(150, 245, 255, 0.10)' :
          huePick === 2 ? 'rgba(255, 175, 235, 0.10)' :
                          'rgba(255, 242, 165, 0.09)';
        hctx.beginPath();
        hctx.moveTo(fx, fy);
        hctx.lineTo(fx + step, fy + (seed & 1 ? step * 0.4 : 0));
        hctx.lineTo(fx + step * 0.45, fy + step);
        hctx.closePath();
        hctx.fill();
      }
    }
    hctx.globalCompositeOperation = 'source-over';
    finishes.holo = holoC;

    // 3. WASHI (和纸磨砂微纤维): Warm semi-translucent Japanese rice-paper border & mulberry micro-fibers
    var washiC = resizeCanvas(finishes.washi || makeCanvas(pxW, pxH), pxW, pxH);
    var wctx = washiC.getContext('2d');
    wctx.clearRect(0, 0, pxW, pxH);
    var washiRim = createTintedMask(raw, 'rgba(251, 243, 226, 0.91)');
    var wSteps = 14;
    var wRad = 3.6 * BAKE_SCALE;
    for (var wi = 0; wi < wSteps; wi++) {
      var wa = (Math.PI * 2 * wi) / wSteps;
      var jitter = 1 + ((wi % 3) - 1) * 0.09; // subtle soft deckled paper edge
      wctx.drawImage(washiRim, Math.cos(wa) * wRad * jitter, Math.sin(wa) * wRad * jitter);
    }
    wctx.globalAlpha = 0.93;
    wctx.drawImage(raw, 0, 0);
    wctx.globalAlpha = 1;

    // Warm ivory rice-paper tint + micro-fibers clipped strictly inside the washi silhouette
    wctx.globalCompositeOperation = 'source-atop';
    wctx.fillStyle = 'rgba(248, 236, 212, 0.17)';
    wctx.fillRect(0, 0, pxW, pxH);

    var fSeed = hashSeed(seedStr + '_washi');
    var fiberCount = Math.max(18, Math.min(72, Math.round((pxW * pxH) / 700)));
    wctx.lineWidth = 1.05;
    for (var fi = 0; fi < fiberCount; fi++) {
      fSeed = (Math.imul(fSeed, 1664525) + 1013904223) >>> 0;
      var x0 = (fSeed % 1000) / 1000 * pxW;
      fSeed = (Math.imul(fSeed, 1664525) + 1013904223) >>> 0;
      var y0 = (fSeed % 1000) / 1000 * pxH;
      fSeed = (Math.imul(fSeed, 1664525) + 1013904223) >>> 0;
      var fa = ((fSeed % 628) / 100);
      var flen = (6 + (fSeed % 11)) * BAKE_SCALE * 0.7;
      wctx.strokeStyle = (fi & 1) ? 'rgba(255, 252, 244, 0.34)' : 'rgba(196, 170, 134, 0.17)';
      wctx.beginPath();
      wctx.moveTo(x0, y0);
      wctx.quadraticCurveTo(
        x0 + Math.cos(fa + 0.35) * flen * 0.55,
        y0 + Math.sin(fa + 0.35) * flen * 0.55,
        x0 + Math.cos(fa) * flen,
        y0 + Math.sin(fa) * flen
      );
      wctx.stroke();
    }
    wctx.globalCompositeOperation = 'source-over';
    finishes.washi = washiC;

    // 4. FOIL (烫金描边): Hot-stamped metallic champagne-gold contour hugging artwork + die-cut gold trim
    var foilMaskC = resizeCanvas(finishes.foilMask || makeCanvas(pxW, pxH), pxW, pxH);
    var fmctx = foilMaskC.getContext('2d');
    fmctx.clearRect(0, 0, pxW, pxH);
    var rawSolid = createTintedMask(raw, '#000000');
    var fSteps = 16;
    var foilOuter = 2.35 * BAKE_SCALE;
    for (var gi = 0; gi < fSteps; gi++) {
      var ga = (Math.PI * 2 * gi) / fSteps;
      fmctx.drawImage(rawSolid, Math.cos(ga) * foilOuter, Math.sin(ga) * foilOuter);
    }
    // Punch inner artwork core out so a crisp embossed gold contour ring hugs the sprite!
    fmctx.globalCompositeOperation = 'destination-out';
    fmctx.drawImage(rawSolid, 0, 0);
    fmctx.globalCompositeOperation = 'source-over';

    // Add outer die-cut hairline gold rim ring
    var dieOuterC = makeCanvas(pxW, pxH);
    var doctx = dieOuterC.getContext('2d');
    doctx.drawImage(cutoutMask, 0, 0);
    doctx.globalCompositeOperation = 'destination-out';
    var shrink = 1.45 * BAKE_SCALE;
    doctx.drawImage(cutoutMask, shrink, shrink, Math.max(1, pxW - shrink * 2), Math.max(1, pxH - shrink * 2));
    doctx.globalCompositeOperation = 'source-over';
    fmctx.globalAlpha = 0.72;
    fmctx.drawImage(dieOuterC, 0, 0);
    fmctx.globalAlpha = 1;
    finishes.foilMask = foilMaskC;

    var foilC = resizeCanvas(finishes.foil || makeCanvas(pxW, pxH), pxW, pxH);
    var fctx = foilC.getContext('2d');
    fctx.clearRect(0, 0, pxW, pxH);
    fctx.drawImage(foilMaskC, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    var goldGrad = fctx.createLinearGradient(0, 0, pxW, pxH);
    goldGrad.addColorStop(0.0, '#fff5c8');
    goldGrad.addColorStop(0.24, '#e6b44c');
    goldGrad.addColorStop(0.48, '#a96f1e');
    goldGrad.addColorStop(0.70, '#ffe89a');
    goldGrad.addColorStop(1.0, '#c68a2a');
    fctx.fillStyle = goldGrad;
    fctx.fillRect(0, 0, pxW, pxH);
    fctx.globalCompositeOperation = 'source-over';
    finishes.foil = foilC;
  }

  // Build true-silhouette architectural positioning outline canvases from raw artwork mask
  function buildOutlineCanvas(targetCanvas, rawSolid, pxW, pxH, strokeColor, fillColor, ringPx) {
    var c = resizeCanvas(targetCanvas || makeCanvas(pxW, pxH), pxW, pxH);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, pxW, pxH);

    // Outer dilated ring
    var ring = makeCanvas(pxW, pxH);
    var rctx = ring.getContext('2d');
    var steps = 12;
    var rad = ringPx * BAKE_SCALE;
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      rctx.drawImage(rawSolid, Math.cos(a) * rad, Math.sin(a) * rad);
    }
    // Hollow out interior to leave crisp silhouette contour line!
    rctx.globalCompositeOperation = 'destination-out';
    rctx.drawImage(rawSolid, 0, 0);
    rctx.globalCompositeOperation = 'source-in';
    rctx.fillStyle = strokeColor;
    rctx.fillRect(0, 0, pxW, pxH);
    rctx.globalCompositeOperation = 'source-over';

    // Subtle interior blueprint fill
    if (fillColor) {
      var fillC = createTintedMask(rawSolid, fillColor);
      ctx.drawImage(fillC, 0, 0);
    }
    ctx.drawImage(ring, 0, 0);
    return c;
  }

  // Bakes a single sticker (vector OR Creator PNG/DataURL) into crisp PET textures + seamless placed canvas + true outlines!
  function bakeSticker(pack, def) {
    def = def || {};
    var ws = Number(def.worldScale) || 1;
    var baseW = Math.max(8, Number(def.w) || (def.imageEl && (def.imageEl.naturalWidth || def.imageEl.width)) || 64);
    var baseH = Math.max(8, Number(def.h) || (def.imageEl && (def.imageEl.naturalHeight || def.imageEl.height)) || 64);
    var logW = (baseW + DIE_PAD * 2) * ws;
    var logH = (baseH + DIE_PAD * 2) * ws;
    var pxW = Math.ceil(logW * BAKE_SCALE);
    var pxH = Math.ceil(logH * BAKE_SCALE);

    var tex = {
      id: def.id,
      canvas: makeCanvas(pxW, pxH),         // Transparent narrow-cut PET sticker (for PET sheet & mid-air peeling)
      placedCanvas: makeCanvas(pxW, pxH),   // Seamless placed sticker (NO opaque white moat — welds wall-to-wall!)
      backCanvas: makeCanvas(pxW, pxH),
      ghostCanvas: makeCanvas(pxW, pxH),
      cutoutMask: makeCanvas(pxW, pxH),
      placedMask: makeCanvas(pxW, pxH),
      outlineCanvas: makeCanvas(pxW, pxH),
      outlineActiveCanvas: makeCanvas(pxW, pxH),
      outlineSnappedCanvas: makeCanvas(pxW, pxH),
      finishes: {},
      logW: logW,
      logH: logH,
      worldScale: ws,
      pad: DIE_PAD * ws,
      scale: BAKE_SCALE
    };

    var rebaking = false;
    function renderIntoTex() {
      if (rebaking) return;
      rebaking = true;

      // 1. Raw crisp artwork canvas (scaled by BAKE_SCALE * ws for razor sharpness!)
      var raw = makeCanvas(pxW, pxH);
      var rctx = raw.getContext('2d');
      rctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in rctx) rctx.imageSmoothingQuality = 'high';
      rctx.save();
      rctx.scale(BAKE_SCALE * ws, BAKE_SCALE * ws);
      rctx.translate(DIE_PAD, DIE_PAD);
      drawRawStickerSource(rctx, pack, def, baseW, baseH, function () {
        rebaking = false;
        renderIntoTex();
      });
      rctx.restore();

      // 2a. Seamless Placed Canvas (TRUE transparent PET — zero opaque white border moat so stickers weld together!)
      var placed = resizeCanvas(tex.placedCanvas, pxW, pxH);
      var pctx = placed.getContext('2d');
      pctx.clearRect(0, 0, pxW, pxH);
      pctx.drawImage(raw, 0, 0);

      // Subtle glossy UV clear-coat clipped strictly inside raw artwork
      var placedGloss = makeCanvas(pxW, pxH);
      var pgctx = placedGloss.getContext('2d');
      pgctx.drawImage(raw, 0, 0);
      pgctx.globalCompositeOperation = 'source-in';
      var pSheen = pgctx.createLinearGradient(0, 0, pxW, pxH);
      pSheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.16)');
      pSheen.addColorStop(0.32, 'rgba(255, 255, 255, 0.02)');
      pSheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.13)');
      pSheen.addColorStop(0.62, 'rgba(255, 255, 255, 0.0)');
      pSheen.addColorStop(1.0, 'rgba(220, 240, 255, 0.08)');
      pgctx.fillStyle = pSheen;
      pgctx.fillRect(0, 0, pxW, pxH);
      pctx.drawImage(placedGloss, 0, 0);

      // 2b. PET Sheet / Floating Canvas: ultra-narrow translucent clear-PET die-cut film rim (NOT thick white!)
      var rimTranslucent = createTintedMask(raw, 'rgba(255, 253, 248, 0.42)');
      var rimClear = createTintedMask(raw, 'rgba(195, 228, 250, 0.46)');
      var rimSpec = createTintedMask(raw, 'rgba(255, 255, 255, 0.58)');

      var out = resizeCanvas(tex.canvas, pxW, pxH);
      var octx = out.getContext('2d');
      octx.clearRect(0, 0, pxW, pxH);
      var steps = 14;
      var outerR = 2.6 * BAKE_SCALE;
      var innerR = 1.6 * BAKE_SCALE;

      for (var i = 0; i < steps; i++) {
        var a = (Math.PI * 2 * i) / steps;
        octx.drawImage(rimClear, Math.cos(a) * outerR, Math.sin(a) * outerR);
      }
      octx.drawImage(rimSpec, -outerR * 0.65, -outerR * 0.65);
      for (var j = 0; j < steps; j++) {
        var b = (Math.PI * 2 * j) / steps;
        octx.drawImage(rimTranslucent, Math.cos(b) * innerR, Math.sin(b) * innerR);
      }
      octx.drawImage(placed, 0, 0);

      // 3. Solid silhouette masks (placedMask for tight board shadows/finishes, cutoutMask for PET liner/waste)
      paintTintedMaskInto(tex.placedMask, raw, '#000000');
      paintTintedMaskInto(tex.cutoutMask, out, '#000000');

      // 4. Translucent adhesive underside (seen when peeling off PET sheet)
      paintTintedMaskInto(tex.backCanvas, out, 'rgba(249, 246, 239, 0.88)');
      var bctx = tex.backCanvas.getContext('2d');
      bctx.save();
      bctx.globalCompositeOperation = 'source-atop';
      bctx.globalAlpha = 0.16;
      bctx.translate(pxW, 0);
      bctx.scale(-1, 1);
      bctx.drawImage(raw, 0, 0);
      bctx.restore();

      // 5. Kiss-cut cavity ghost left on clear PET liner after peeling
      var gh = resizeCanvas(tex.ghostCanvas, pxW, pxH);
      var ghctx = gh.getContext('2d');
      ghctx.clearRect(0, 0, pxW, pxH);
      var ghFill = createTintedMask(out, 'rgba(255, 252, 245, 0.10)');
      var ghRim = createTintedMask(out, 'rgba(255, 248, 232, 0.26)');
      ghctx.drawImage(ghRim, 0, 0);
      ghctx.globalCompositeOperation = 'destination-out';
      ghctx.drawImage(tex.cutoutMask, 1.5, 1.5, Math.max(1, pxW - 3), Math.max(1, pxH - 3));
      ghctx.globalCompositeOperation = 'source-over';
      ghctx.drawImage(ghFill, 0, 0);

      // 6. Auto-generated TRUE-SILHOUETTE Positioning Lines (保姆级定位轮廓 — crisp & unmistakable!)
      buildOutlineCanvas(tex.outlineCanvas, tex.placedMask, pxW, pxH, 'rgba(122, 68, 36, 0.78)', 'rgba(176, 126, 84, 0.11)', 2.15);
      buildOutlineCanvas(tex.outlineActiveCanvas, tex.placedMask, pxW, pxH, 'rgba(235, 84, 54, 0.96)', 'rgba(255, 214, 122, 0.24)', 2.85);
      buildOutlineCanvas(tex.outlineSnappedCanvas, tex.placedMask, pxW, pxH, 'rgba(36, 204, 140, 0.99)', 'rgba(104, 238, 184, 0.25)', 3.15);

      // 7. Pre-bake all 4 physical finishes tightly clipped to placedMask so no white halo bleeds!
      buildPrebakedFinishes(tex.finishes, raw, placed, tex.placedMask, pxW, pxH, def.id || def.name || 'st');
      rebaking = false;
    }

    renderIntoTex();
    return tex;
  }

  function sortKeyForSticker(def, yPos, zOffset) {
    if (!def) return 0;
    var ws = Number(def.worldScale) || 1;
    var base = ((def.zBase || 50) + (zOffset || 0)) * 10000;
    var footY = (yPos != null ? yPos : (def.targetY || 0)) + (def.h || 60) * ws * 0.42;
    return base + footY;
  }

  // Creates an offscreen full-pack sticker cache + waste overlays + 1:1 Physical Reference Card
  function createPackCache(pack) {
    pack = pack || { stickers: [], sheets: [], worldW: 1200, worldH: 1620 };
    var map = {};
    var stickers = pack.stickers || [];
    var sheets = pack.sheets || [];
    var wasteCanvases = [];
    var refScale = 0.78;
    var refCanvas = null;

    for (var i = 0; i < stickers.length; i++) {
      map[stickers[i].id] = bakeSticker(pack, stickers[i]);
    }

    function buildWasteSheet(s) {
      var sh = sheets[s];
      if (!sh) return null;
      var sw = sh.sheetW || 660;
      var shH = sh.sheetH || 1020;
      var wc = resizeCanvas(wasteCanvases[s] || makeCanvas(sw, shH), sw, shH);
      var wctx = wc.getContext('2d');
      wctx.clearRect(0, 0, sw, shH);

      // Frosted translucent PET waste release film fill
      var wg = wctx.createLinearGradient(0, 0, sw, shH);
      wg.addColorStop(0, sh.wasteTint || 'rgba(245, 205, 165, 0.36)');
      wg.addColorStop(0.48, 'rgba(255, 249, 238, 0.25)');
      wg.addColorStop(1, sh.wasteTint || 'rgba(245, 205, 165, 0.36)');
      wctx.fillStyle = wg;
      wctx.fillRect(0, 0, sw, shH);

      // Subtle diagonal frosted PET brushed film grain
      wctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      wctx.lineWidth = 1.15;
      for (var dl = -shH; dl < sw + shH; dl += 24) {
        wctx.beginPath();
        wctx.moveTo(dl, 0);
        wctx.lineTo(dl + shH * 0.58, shH);
        wctx.stroke();
      }

      // Delicate corner die-cut registration crop marks
      wctx.strokeStyle = 'rgba(255, 245, 224, 0.42)';
      wctx.lineWidth = 1.2;
      var regs = [[16, 46], [sw - 16, 46], [16, shH - 16], [sw - 16, shH - 16]];
      for (var r = 0; r < regs.length; r++) {
        wctx.beginPath();
        wctx.moveTo(regs[r][0] - 5, regs[r][1]);
        wctx.lineTo(regs[r][0] + 5, regs[r][1]);
        wctx.moveTo(regs[r][0], regs[r][1] - 5);
        wctx.lineTo(regs[r][0], regs[r][1] + 5);
        wctx.stroke();
      }

      // Punch clean die-cut holes around every sticker on this sheet
      wctx.globalCompositeOperation = 'destination-out';
      var curStickers = pack.stickers || [];
      for (var k = 0; k < curStickers.length; k++) {
        var def = curStickers[k];
        if (def.sheet !== s) continue;
        var tex = map[def.id] || (map[def.id] = bakeSticker(pack, def));
        var tScale = def.trayScale || 1;
        var ws = tex.worldScale || 1;
        var dw = (tex.logW / ws) * tScale;
        var dh = (tex.logH / ws) * tScale;
        wctx.drawImage(tex.cutoutMask, (def.trayX || 0) - dw * 0.5, (def.trayY || 0) - dh * 0.5, dw, dh);
      }
      wctx.globalCompositeOperation = 'source-over';

      // Crisp PET waste border frame + top craft instruction label
      wctx.strokeStyle = 'rgba(255, 240, 210, 0.68)';
      wctx.lineWidth = 2.5;
      wctx.strokeRect(4, 4, sw - 8, shH - 8);
      wctx.fillStyle = 'rgba(255, 244, 224, 0.82)';
      wctx.font = '700 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      wctx.fillText('PET 排废边框 · 捏住右上角撕除 ↗', 18, 28);

      wasteCanvases[s] = wc;
      return wc;
    }

    for (var s = 0; s < sheets.length; s++) {
      buildWasteSheet(s);
    }

    var cacheObj = {
      stickers: map,
      wasteCanvases: wasteCanvases,
      refCanvas: null,
      refScale: refScale,
      get: function (id) {
        if (map[id]) return map[id];
        var list = pack.stickers || [];
        for (var idx = 0; idx < list.length; idx++) {
          if (list[idx].id === id) return bakeOne(list[idx]);
        }
        return null;
      },
      sortKey: sortKeyForSticker,
      bakeOne: bakeOne,
      rebuildRefCard: rebuildRefCard
    };

    function bakeOne(def, sourcePack) {
      if (!def) return null;
      var tex = bakeSticker(sourcePack || def._sourcePack || pack, def);
      if (def.id) map[def.id] = tex;
      if (typeof def.sheet === 'number' && sheets[def.sheet]) {
        buildWasteSheet(def.sheet);
      }
      return tex;
    }

    function rebuildRefCard() {
      var worldW = pack.worldW || 1200;
      var worldH = pack.worldH || 1620;
      refCanvas = resizeCanvas(refCanvas || makeCanvas(worldW * refScale, worldH * refScale), worldW * refScale, worldH * refScale);
      var rctx = refCanvas.getContext('2d');
      rctx.clearRect(0, 0, refCanvas.width, refCanvas.height);
      rctx.save();
      rctx.scale(refScale, refScale);

      var defTime = pack.defaultTime || 'day';
      if (pack.art && typeof pack.art.drawBaseScene === 'function') {
        pack.art.drawBaseScene(rctx, worldW, worldH, 'matte', defTime, 0, 0, 0, 'sunny');
      } else {
        rctx.fillStyle = '#f6efe0';
        rctx.fillRect(0, 0, worldW, worldH);
      }

      var curList = (pack.stickers || []).slice().sort(function (a, b) {
        return sortKeyForSticker(a) - sortKeyForSticker(b);
      });

      for (var m = 0; m < curList.length; m++) {
        var st = curList[m];
        if (st.targetX == null || st.targetY == null) continue;
        var btex = map[st.id] || bakeOne(st);
        if (!btex) continue;

        // Subtle printed PET thickness shadow on Reference Card (seamless placedCanvas — zero white moat!)
        rctx.save();
        rctx.globalAlpha = 0.10;
        rctx.drawImage(
          btex.placedMask || btex.cutoutMask,
          st.targetX - btex.logW * 0.5 + 1.2,
          st.targetY - btex.logH * 0.5 + 1.8,
          btex.logW,
          btex.logH
        );
        rctx.restore();

        rctx.drawImage(
          btex.placedCanvas || btex.canvas,
          st.targetX - btex.logW * 0.5,
          st.targetY - btex.logH * 0.5,
          btex.logW,
          btex.logH
        );
      }
      rctx.restore();
      cacheObj.refCanvas = refCanvas;
      return refCanvas;
    }

    rebuildRefCard();
    return cacheObj;
  }

  function drawStarSparkle(ctx, sx, sy, r, alpha) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx, sy, sx + r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + r);
    ctx.quadraticCurveTo(sx, sy, sx - r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draws a silhouette-masked dynamic glossy UV oil sheen band centered at (x, y)
  function drawDynamicGloss(ctx, tex, x, y, w, h, phase, strength) {
    if (!tex || !tex.canvas) return;
    var dw = w || tex.logW;
    var dh = h || tex.logH;
    var alpha = Math.max(0, Math.min(0.75, strength == null ? 0.32 : strength));
    if (alpha <= 0.005) return;

    var bandPos = (((phase || 0) % 1) + 1) % 1;
    var fxScale = Math.min(1, 148 / Math.max(24, Math.max(dw, dh)));
    var fw = Math.max(16, Math.round(dw * fxScale));
    var fh = Math.max(16, Math.round(dh * fxScale));
    var fx = getFxScratch(fw, fh);
    var fctx = fx.ctx;

    fctx.clearRect(0, 0, fw, fh);
    fctx.globalCompositeOperation = 'source-over';
    var gx = -fw * 0.35 + bandPos * fw * 1.7;
    var bw = Math.max(16, fw * 0.34);
    var grad = fctx.createLinearGradient(gx - bw, 0, gx + bw, fh * 0.85);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(0.38, 'rgba(255, 252, 240, 0.55)');
    grad.addColorStop(0.50, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.62, 'rgba(230, 246, 255, 0.45)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, fw, fh);

    if (tex.cutoutMask) {
      fctx.globalCompositeOperation = 'destination-in';
      fctx.drawImage(tex.cutoutMask, 0, 0, fw, fh);
      fctx.globalCompositeOperation = 'source-over';
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(fx.canvas, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
  }

  // Renders sticker centered at (x, y) with authentic real-time tilt-reactive physical finish
  function drawStickerWithFinish(ctx, tex, x, y, w, h, finish, tiltX, tiltY, t, glossFlash, isPlaced) {
    if (!ctx || !tex || !tex.canvas) return;
    var dw = w || tex.logW;
    var dh = h || tex.logH;
    var mode = finish || 'gloss';
    var tx = Number(tiltX) || 0;
    var ty = Number(tiltY) || 0;
    var time = Number(t) || 0;
    var flash = Math.max(0, Math.min(1.2, Number(glossFlash) || 0));
    var fin = tex.finishes || {};
    var placedMode = isPlaced !== false;

    ctx.save();
    ctx.translate(x, y);

    if (mode === 'washi') {
      // Semi-translucent warm fibrous Japanese rice-paper finish
      var prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = prevAlpha * 0.94;
      ctx.drawImage(fin.washi || tex.canvas, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.globalAlpha = prevAlpha;

      // Soft matte paper tilt warmth / smoothing flash (diffuse, non-plastic)
      var matteBoost = Math.max(0, (tx * -0.18 + ty * -0.18)) * 0.14 + flash * 0.24;
      if (matteBoost > 0.015 && tex.cutoutMask) {
        var wScale = Math.min(1, 128 / Math.max(24, Math.max(dw, dh)));
        var ww = Math.max(16, Math.round(dw * wScale));
        var wh = Math.max(16, Math.round(dh * wScale));
        var wfx = getFxScratch(ww, wh);
        wfx.ctx.clearRect(0, 0, ww, wh);
        wfx.ctx.globalCompositeOperation = 'source-over';
        var wg = wfx.ctx.createLinearGradient(0, 0, ww, wh);
        wg.addColorStop(0, 'rgba(255, 249, 232, 0.85)');
        wg.addColorStop(0.6, 'rgba(250, 236, 206, 0.30)');
        wg.addColorStop(1, 'rgba(232, 208, 172, 0.0)');
        wfx.ctx.fillStyle = wg;
        wfx.ctx.fillRect(0, 0, ww, wh);
        wfx.ctx.globalCompositeOperation = 'destination-in';
        wfx.ctx.drawImage(tex.cutoutMask, 0, 0, ww, wh);
        wfx.ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = prevAlpha * Math.min(0.45, matteBoost);
        ctx.drawImage(wfx.canvas, -dw * 0.5, -dh * 0.5, dw, dh);
      }
      ctx.restore();
      return;
    }

    // Base PET sticker artwork: seamless placedCanvas when stuck on board, narrow clear-PET canvas when floating/peeling
    var baseImg = placedMode ? (tex.placedCanvas || tex.canvas) : tex.canvas;
    var activeMask = placedMode ? (tex.placedMask || tex.cutoutMask) : tex.cutoutMask;
    ctx.drawImage(baseImg, -dw * 0.5, -dh * 0.5, dw, dh);

    if (mode === 'holo') {
      // Pre-baked iridescent prism facets (softened so ink stays vivid & crisp)
      if (fin.holo) {
        ctx.save();
        ctx.globalAlpha = 0.16 + flash * 0.12;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(fin.holo, -dw * 0.5, -dh * 0.5, dw, dh);
        ctx.restore();
      }

      // Real-time tilt-reactive prismatic rainbow diffraction band clipped to silhouette
      var hScale = Math.min(1, 152 / Math.max(24, Math.max(dw, dh)));
      var hw = Math.max(16, Math.round(dw * hScale));
      var hh = Math.max(16, Math.round(dh * hScale));
      var hfx = getFxScratch(hw, hh);
      var hctx = hfx.ctx;
      hctx.clearRect(0, 0, hw, hh);
      hctx.globalCompositeOperation = 'source-over';

      var phaseH = (((tx * 0.65 + ty * 0.45 + time * 0.22 + (x + y) * 0.00055 + flash * 0.5) % 1) + 1) % 1;
      var angH = 0.65 + tx * 0.42 - ty * 0.28;
      var cxH = hw * 0.5 + (phaseH - 0.5) * hw * 1.15;
      var cyH = hh * 0.5 + (phaseH - 0.5) * hh * 0.65;
      var spanH = Math.hypot(hw, hh) * 0.72;
      var dxH = Math.cos(angH) * spanH;
      var dyH = Math.sin(angH) * spanH;

      var rGrad = hctx.createLinearGradient(cxH - dxH, cyH - dyH, cxH + dxH, cyH + dyH);
      rGrad.addColorStop(0.00, 'rgba(255, 110, 198, 0)');
      rGrad.addColorStop(0.18, 'rgba(255, 118, 212, 0.52)');
      rGrad.addColorStop(0.34, 'rgba(255, 226, 108, 0.58)');
      rGrad.addColorStop(0.50, 'rgba(116, 255, 214, 0.62)');
      rGrad.addColorStop(0.66, 'rgba(122, 196, 255, 0.60)');
      rGrad.addColorStop(0.82, 'rgba(204, 140, 255, 0.52)');
      rGrad.addColorStop(1.00, 'rgba(255, 128, 190, 0)');
      hctx.fillStyle = rGrad;
      hctx.fillRect(0, 0, hw, hh);

      if (activeMask) {
        hctx.globalCompositeOperation = 'destination-in';
        hctx.drawImage(activeMask, 0, 0, hw, hh);
        hctx.globalCompositeOperation = 'source-over';
      }

      ctx.save();
      ctx.globalAlpha = Math.min(0.42, 0.22 + Math.hypot(tx, ty) * 0.10 + flash * 0.20);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(hfx.canvas, -dw * 0.5, -dh * 0.5, dw, dh);

      // Subtle holographic 4-point prism sparkles inside inner sticker core
      var spkPhase = time * 3.1 + x * 0.03 + y * 0.02;
      drawStarSparkle(ctx, -dw * 0.16, -dh * 0.14, Math.min(7, dw * 0.075), Math.max(0, Math.sin(spkPhase)) * (0.45 + flash * 0.4));
      drawStarSparkle(ctx, dw * 0.17, dh * 0.11, Math.min(6, dw * 0.062), Math.max(0, Math.cos(spkPhase * 1.17)) * (0.40 + flash * 0.4));
      ctx.restore();
      ctx.restore();
      return;
    }

    if (mode === 'foil') {
      // Pre-baked embossed champagne-gold contour & die-cut gold trim
      if (fin.foil) {
        ctx.drawImage(fin.foil, -dw * 0.5, -dh * 0.5, dw, dh);
      }

      // Real-time liquid-gold metallic glint gliding strictly along the stamped foil contour!
      var fMask = fin.foilMask || tex.cutoutMask;
      if (fMask) {
        var fScale = Math.min(1, 160 / Math.max(24, Math.max(dw, dh)));
        var fw = Math.max(16, Math.round(dw * fScale));
        var fh = Math.max(16, Math.round(dh * fScale));
        var ffx = getFxScratch(fw, fh);
        var fctx = ffx.ctx;
        fctx.clearRect(0, 0, fw, fh);
        fctx.globalCompositeOperation = 'source-over';

        var foilPhase = (((tx * 0.75 - ty * 0.45 + time * 0.26 + (x - y) * 0.0006 + flash * 0.65) % 1) + 1) % 1;
        var fx0 = -fw * 0.35 + foilPhase * fw * 1.7;
        var fbw = Math.max(14, fw * 0.30);
        var fGrad = fctx.createLinearGradient(fx0 - fbw, 0, fx0 + fbw, fh * 0.9);
        fGrad.addColorStop(0.0, 'rgba(255, 226, 130, 0)');
        fGrad.addColorStop(0.35, 'rgba(255, 232, 148, 0.72)');
        fGrad.addColorStop(0.50, 'rgba(255, 253, 232, 1.0)');
        fGrad.addColorStop(0.65, 'rgba(246, 198, 84, 0.72)');
        fGrad.addColorStop(1.0, 'rgba(255, 215, 110, 0)');
        fctx.fillStyle = fGrad;
        fctx.fillRect(0, 0, fw, fh);

        fctx.globalCompositeOperation = 'destination-in';
        fctx.drawImage(fMask, 0, 0, fw, fh);
        fctx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalAlpha = Math.min(0.95, 0.62 + flash * 0.33);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(ffx.canvas, -dw * 0.5, -dh * 0.5, dw, dh);
        ctx.restore();
      }

      if (flash > 0.02) {
        drawDynamicGloss(ctx, tex, 0, 0, dw, dh, 1 - flash, flash * 0.38);
      }
      ctx.restore();
      return;
    }

    // Default: GLOSS (特油亮膜) — thick UV clear-coat glaze + tilt-reactive specular glint
    if (fin.gloss) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(fin.gloss, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    }

    var tiltMag = Math.hypot(tx, ty);
    var glossStrength = Math.min(0.65, 0.14 + tiltMag * 0.22 + flash * 0.48);
    if (glossStrength > 0.02) {
      var glossPhase = flash > 0.04
        ? (1 - flash * 0.85)
        : (0.5 + tx * 0.42 + ty * 0.26 + Math.sin(time * 0.9 + (x + y) * 0.004) * 0.08);
      drawDynamicGloss(ctx, tex, 0, 0, dw, dh, glossPhase, glossStrength);
    }

    ctx.restore();
  }

  SP.StickerBaker = {
    BAKE_SCALE: BAKE_SCALE,
    DIE_PAD: DIE_PAD,
    bakeSticker: bakeSticker,
    createPackCache: createPackCache,
    sortKeyForSticker: sortKeyForSticker,
    drawStickerWithFinish: drawStickerWithFinish,
    drawDynamicGloss: drawDynamicGloss
  };
})(window);
