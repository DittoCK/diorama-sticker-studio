(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  SP.packs = SP.packs || {};
  if (typeof SP.registerPack !== 'function') {
    SP.registerPack = function (pack) {
      if (!pack || !pack.id) return pack;
      SP.packs[pack.id] = pack;
      if (!SP.defaultPackId) SP.defaultPackId = pack.id;
      return pack;
    };
  }

  var CUSTOM_INDEX_KEY = 'sticker_platform_custom_packs_v1';
  var CUSTOM_PACK_PREFIX = 'sticker_platform_custom_pack_v1_';
  var SHARE_PREFIX = 'DSS1:';

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  // Pure-JS UTF-8 + Base64URL helpers (zero external deps, browser + Node safe)
  var B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function utf8ToBytes(str) {
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        var next = str.charCodeAt(++i);
        var cp = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
        bytes.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    return bytes;
  }

  function bytesToUtf8(bytes) {
    var out = '';
    var i = 0;
    while (i < bytes.length) {
      var b0 = bytes[i++];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if ((b0 & 0xe0) === 0xc0 && i < bytes.length) {
        var b1 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
      } else if ((b0 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
        var c1 = bytes[i++];
        var c2 = bytes[i++];
        out += String.fromCharCode(((b0 & 0x0f) << 12) | ((c1 & 0x3f) << 6) | (c2 & 0x3f));
      } else if ((b0 & 0xf8) === 0xf0 && i + 2 < bytes.length) {
        var d1 = bytes[i++];
        var d2 = bytes[i++];
        var d3 = bytes[i++];
        var cp = (((b0 & 0x07) << 18) | ((d1 & 0x3f) << 12) | ((d2 & 0x3f) << 6) | (d3 & 0x3f)) - 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function base64UrlEncode(str) {
    var bytes = utf8ToBytes(str);
    var out = '';
    for (var i = 0; i < bytes.length; i += 3) {
      var a = bytes[i];
      var b = i + 1 < bytes.length ? bytes[i + 1] : 0;
      var c = i + 2 < bytes.length ? bytes[i + 2] : 0;
      var triple = (a << 16) | (b << 8) | c;
      out += B64_CHARS[(triple >> 18) & 63];
      out += B64_CHARS[(triple >> 12) & 63];
      if (i + 1 < bytes.length) out += B64_CHARS[(triple >> 6) & 63];
      if (i + 2 < bytes.length) out += B64_CHARS[triple & 63];
    }
    return out;
  }

  function base64UrlDecode(str) {
    var clean = String(str || '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    var lut = {};
    for (var k = 0; k < B64_CHARS.length; k++) lut[B64_CHARS[k]] = k;
    var bytes = [];
    for (var i = 0; i < clean.length; i += 4) {
      var v0 = lut[clean[i]];
      var v1 = lut[clean[i + 1]];
      if (v0 === undefined || v1 === undefined) throw new Error('Invalid share code');
      var v2 = i + 2 < clean.length ? lut[clean[i + 2]] : -1;
      var v3 = i + 3 < clean.length ? lut[clean[i + 3]] : -1;
      bytes.push((v0 << 2) | (v1 >> 4));
      if (v2 >= 0) bytes.push(((v1 & 15) << 4) | (v2 >> 2));
      if (v3 >= 0) bytes.push(((v2 & 3) << 6) | v3);
    }
    return bytesToUtf8(bytes);
  }

  // 1. Background Removal (BFS Corner Flood-Fill / Light Background / None + Auto-Crop)
  function removeBackgroundFromImage(img, opts) {
    opts = opts || {};
    var tolerance = typeof opts.tolerance === 'number' ? opts.tolerance : 34;
    var feather = opts.feather !== false;
    var mode = opts.mode || 'corners'; // 'corners' | 'white' | 'none'
    var maxSize = typeof opts.maxSize === 'number' ? opts.maxSize : 240;
    var pad = typeof opts.pad === 'number' ? opts.pad : 6;

    var srcW = (img && (img.naturalWidth || img.width)) || 120;
    var srcH = (img && (img.naturalHeight || img.height)) || 120;
    var workMax = Math.max(maxSize * 2, 360);
    var workScale = Math.min(1, workMax / Math.max(1, srcW, srcH));
    var w = Math.max(1, Math.round(srcW * workScale));
    var h = Math.max(1, Math.round(srcH * workScale));

    var workCanvas = makeCanvas(w, h);
    var wctx = workCanvas.getContext('2d');
    if (img) {
      try { wctx.drawImage(img, 0, 0, w, h); } catch (e) {}
    }

    var imgData = null;
    try {
      if (typeof wctx.getImageData === 'function') {
        imgData = wctx.getImageData(0, 0, w, h);
      }
    } catch (e) {
      imgData = null;
    }

    var minX = 0, minY = 0, maxX = w - 1, maxY = h - 1;

    if (imgData && imgData.data && imgData.data.length >= w * h * 4) {
      var data = imgData.data;
      var total = w * h;
      var bgMask = new Uint8Array(total);
      var tolSq = (tolerance * 1.55) * (tolerance * 1.55);
      var stepTolSq = (tolerance * 0.65) * (tolerance * 0.65);
      var driftTolSq = (tolerance * 2.25) * (tolerance * 2.25);

      if (mode === 'corners') {
        var corners = [
          [0, 0],
          [w - 1, 0],
          [0, h - 1],
          [w - 1, h - 1]
        ];
        var opaqueCorners = 0;
        for (var c0 = 0; c0 < corners.length; c0++) {
          var ci0 = (corners[c0][1] * w + corners[c0][0]) * 4;
          if (data[ci0 + 3] >= 20) opaqueCorners++;
        }

        // Only flood-fill if corners aren't already transparent PNG background
        if (opaqueCorners > 0) {
          var visited = new Uint8Array(total);
          var queue = new Int32Array(total);

          for (var c = 0; c < corners.length; c++) {
            var sx = corners[c][0];
            var sy = corners[c][1];
            var sIdx = sy * w + sx;
            if (visited[sIdx]) continue;
            var sOff = sIdx * 4;
            if (data[sOff + 3] < 20) continue;

            var sr = data[sOff];
            var sg = data[sOff + 1];
            var sb = data[sOff + 2];

            var head = 0;
            var tail = 0;
            visited[sIdx] = 1;
            queue[tail++] = sIdx;

            while (head < tail) {
              var cur = queue[head++];
              bgMask[cur] = 1;
              var curOff = cur * 4;
              var cr = data[curOff];
              var cg = data[curOff + 1];
              var cb = data[curOff + 2];
              data[curOff + 3] = 0;

              var cx = cur % w;
              var cy = (cur - cx) / w;

              // 4-connected neighbors
              for (var dir = 0; dir < 4; dir++) {
                var nx = dir === 0 ? cx + 1 : (dir === 1 ? cx - 1 : cx);
                var ny = dir === 2 ? cy + 1 : (dir === 3 ? cy - 1 : cy);
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                var nIdx = ny * w + nx;
                if (visited[nIdx]) continue;
                var nOff = nIdx * 4;
                if (data[nOff + 3] < 16) {
                  visited[nIdx] = 1;
                  bgMask[nIdx] = 1;
                  continue;
                }
                var nr = data[nOff];
                var ng = data[nOff + 1];
                var nb = data[nOff + 2];

                var dr0 = nr - sr, dg0 = ng - sg, db0 = nb - sb;
                var distSeed = dr0 * dr0 + dg0 * dg0 + db0 * db0;
                var drc = nr - cr, dgc = ng - cg, dbc = nb - cb;
                var distStep = drc * drc + dgc * dgc + dbc * dbc;

                if (distSeed <= tolSq || (distStep <= stepTolSq && distSeed <= driftTolSq)) {
                  visited[nIdx] = 1;
                  queue[tail++] = nIdx;
                }
              }
            }
          }
        }
      } else if (mode === 'white') {
        var whiteTolSq = (tolerance * 1.75) * (tolerance * 1.75);
        var maxSat = tolerance * 1.25;
        for (var i = 0; i < total; i++) {
          var off = i * 4;
          if (data[off + 3] === 0) continue;
          var r = data[off], g = data[off + 1], b = data[off + 2];
          var dr = 255 - r, dg = 255 - g, db = 255 - b;
          var sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (dr * dr + dg * dg + db * db <= whiteTolSq && sat <= maxSat) {
            bgMask[i] = 1;
            data[off + 3] = 0;
          }
        }
      }

      // Soft edge feathering for crisp die-cut anti-aliasing
      if (feather && mode !== 'none') {
        for (var fy = 1; fy < h - 1; fy++) {
          for (var fx = 1; fx < w - 1; fx++) {
            var fIdx = fy * w + fx;
            if (bgMask[fIdx]) continue;
            var fOff = fIdx * 4;
            var alpha = data[fOff + 3];
            if (alpha === 0) continue;
            var bgAdj =
              bgMask[fIdx - 1] +
              bgMask[fIdx + 1] +
              bgMask[fIdx - w] +
              bgMask[fIdx + w];
            if (bgAdj > 0) {
              data[fOff + 3] = Math.max(0, Math.round(alpha * (1 - 0.16 * bgAdj)));
            }
          }
        }
      }

      if (typeof wctx.putImageData === 'function') {
        wctx.putImageData(imgData, 0, 0);
      }

      // Auto-crop transparent bounding box
      var bx0 = w, by0 = h, bx1 = -1, by1 = -1;
      for (var py = 0; py < h; py++) {
        for (var px = 0; px < w; px++) {
          if (data[(py * w + px) * 4 + 3] > 12) {
            if (px < bx0) bx0 = px;
            if (py < by0) by0 = py;
            if (px > bx1) bx1 = px;
            if (py > by1) by1 = py;
          }
        }
      }
      if (bx1 >= bx0 && by1 >= by0) {
        minX = bx0;
        minY = by0;
        maxX = bx1;
        maxY = by1;
      }
    }

    var cropW = Math.max(1, maxX - minX + 1);
    var cropH = Math.max(1, maxY - minY + 1);
    var innerMax = Math.max(24, maxSize - pad * 2);
    var fitScale = Math.min(1, innerMax / Math.max(cropW, cropH));
    var drawW = Math.max(16, Math.round(cropW * fitScale));
    var drawH = Math.max(16, Math.round(cropH * fitScale));
    var outW = Math.min(maxSize, drawW + pad * 2);
    var outH = Math.min(maxSize, drawH + pad * 2);

    var outCanvas = makeCanvas(outW, outH);
    var octx = outCanvas.getContext('2d');
    octx.drawImage(
      workCanvas,
      minX, minY, cropW, cropH,
      Math.round((outW - drawW) * 0.5),
      Math.round((outH - drawH) * 0.5),
      drawW, drawH
    );

    var dataUrl = '';
    try { dataUrl = outCanvas.toDataURL('image/png'); } catch (e) {}
    try { outCanvas.src = dataUrl; } catch (e) {}

    return {
      dataUrl: dataUrl,
      w: outW,
      h: outH,
      imageEl: outCanvas
    };
  }

  // 1b. Smart Image Classifier: detects full-bleed 'scene' vs multi-sticker 'sheet' vs isolated 'single' sticker
  function analyzeUploadedImage(img) {
    var srcW = (img && (img.naturalWidth || img.width)) || 120;
    var srcH = (img && (img.naturalHeight || img.height)) || 120;
    var scale = Math.min(1, 128 / Math.max(1, srcW, srcH));
    var w = Math.max(8, Math.round(srcW * scale));
    var h = Math.max(8, Math.round(srcH * scale));
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    try { ctx.drawImage(img, 0, 0, w, h); } catch (e) {}
    var imgData = null;
    try { imgData = ctx.getImageData(0, 0, w, h); } catch (e) { imgData = null; }
    if (!imgData || !imgData.data) {
      return { kind: 'single', aspect: srcW / Math.max(1, srcH), islands: 1, uniformBorder: 1, transparentRatio: 0 };
    }
    var d = imgData.data;
    var total = w * h;
    var transparent = 0;
    for (var i = 0; i < total; i++) {
      if (d[i * 4 + 3] < 24) transparent++;
    }
    var transparentRatio = transparent / total;

    // Inspect outer border ring uniformity (solid background vs full-bleed scene artwork)
    var borderPts = [];
    for (var bx = 0; bx < w; bx++) {
      borderPts.push(bx, (h - 1) * w + bx);
    }
    for (var by = 1; by < h - 1; by++) {
      borderPts.push(by * w, by * w + (w - 1));
    }
    // Reference color from corners
    var cornerIdx = [0, w - 1, (h - 1) * w, (h - 1) * w + (w - 1)];
    var cr = 0, cg = 0, cb = 0, cCount = 0;
    for (var ci = 0; ci < cornerIdx.length; ci++) {
      var co = cornerIdx[ci] * 4;
      if (d[co + 3] >= 24) {
        cr += d[co]; cg += d[co + 1]; cb += d[co + 2]; cCount++;
      }
    }
    if (cCount > 0) { cr /= cCount; cg /= cCount; cb /= cCount; }

    var borderMatch = 0;
    var borderTransparent = 0;
    for (var bi = 0; bi < borderPts.length; bi++) {
      var po = borderPts[bi] * 4;
      if (d[po + 3] < 24) {
        borderTransparent++;
        borderMatch++;
      } else if (cCount > 0) {
        var dr = d[po] - cr, dg = d[po + 1] - cg, db = d[po + 2] - cb;
        if (dr * dr + dg * dg + db * db <= 38 * 38) borderMatch++;
      }
    }
    var uniformBorder = borderMatch / Math.max(1, borderPts.length);
    var hasBg = transparentRatio >= 0.14 || borderTransparent / Math.max(1, borderPts.length) >= 0.6 || uniformBorder >= 0.78;

    if (!hasBg) {
      return {
        kind: 'scene',
        aspect: srcW / Math.max(1, srcH),
        islands: 1,
        uniformBorder: uniformBorder,
        transparentRatio: transparentRatio
      };
    }

    // Build quick foreground mask to count distinct sticker islands (sheet vs single sticker)
    var fg = new Uint8Array(total);
    for (var pi = 0; pi < total; pi++) {
      var o = pi * 4;
      if (d[o + 3] < 24) continue;
      if (transparentRatio < 0.14 && cCount > 0) {
        var r0 = d[o] - cr, g0 = d[o + 1] - cg, b0 = d[o + 2] - cb;
        if (r0 * r0 + g0 * g0 + b0 * b0 <= 36 * 36) continue;
      }
      fg[pi] = 1;
    }

    // 1px dilation so fine gaps inside one sticker don't split it
    var dil = new Uint8Array(total);
    for (var yy = 0; yy < h; yy++) {
      for (var xx = 0; xx < w; xx++) {
        var idx = yy * w + xx;
        if (!fg[idx]) continue;
        dil[idx] = 1;
        if (xx > 0) dil[idx - 1] = 1;
        if (xx + 1 < w) dil[idx + 1] = 1;
        if (yy > 0) dil[idx - w] = 1;
        if (yy + 1 < h) dil[idx + w] = 1;
      }
    }

    var vis = new Uint8Array(total);
    var q = new Int32Array(total);
    var minArea = Math.max(16, Math.round(total * 0.008));
    var islands = 0;
    for (var k = 0; k < total; k++) {
      if (!dil[k] || vis[k]) continue;
      var head = 0, tail = 0;
      vis[k] = 1;
      q[tail++] = k;
      while (head < tail) {
        var cur = q[head++];
        var cx = cur % w;
        var cy = (cur - cx) / w;
        if (cx > 0 && dil[cur - 1] && !vis[cur - 1]) { vis[cur - 1] = 1; q[tail++] = cur - 1; }
        if (cx + 1 < w && dil[cur + 1] && !vis[cur + 1]) { vis[cur + 1] = 1; q[tail++] = cur + 1; }
        if (cy > 0 && dil[cur - w] && !vis[cur - w]) { vis[cur - w] = 1; q[tail++] = cur - w; }
        if (cy + 1 < h && dil[cur + w] && !vis[cur + w]) { vis[cur + w] = 1; q[tail++] = cur + w; }
      }
      if (tail >= minArea) islands++;
    }

    return {
      kind: islands >= 2 ? 'sheet' : 'single',
      aspect: srcW / Math.max(1, srcH),
      islands: Math.max(1, islands),
      uniformBorder: uniformBorder,
      transparentRatio: transparentRatio
    };
  }

  // Compute optimal (cols, rows) grid for desired piece count & image aspect ratio
  function resolveSceneGrid(pieceCount, aspect) {
    var count = Number(pieceCount) || 12;
    var portrait = (aspect || 0.75) < 0.92;
    var square = (aspect || 0.75) >= 0.92 && (aspect || 0.75) <= 1.12;
    if (count <= 6) return portrait ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 };
    if (count <= 9) return { cols: 3, rows: 3 };
    if (count <= 12) return square ? { cols: 3, rows: 4 } : (portrait ? { cols: 3, rows: 4 } : { cols: 4, rows: 3 });
    if (count <= 16) return { cols: 4, rows: 4 };
    if (count <= 20) return portrait ? { cols: 4, rows: 5 } : { cols: 5, rows: 4 };
    return portrait ? { cols: 4, rows: 6 } : { cols: 6, rows: 4 };
  }

  // Build deterministic interlocking edge path helper (smooth organic wave/tab curves, ZERO jagged corners!)
  function traceTilePath(ctx, x0, y0, cellW, cellH, r, c, rows, cols, cutStyle, padRight, padBottom) {
    var x1 = x0 + cellW + (padRight || 0);
    var y1 = y0 + cellH + (padBottom || 0);
    var isWavy = cutStyle !== 'grid';
    var tabAmp = isWavy ? Math.min(cellW, cellH) * 0.145 : 0;

    function hDir(row, col) { return ((row + col) % 2 === 0) ? 1 : -1; }
    function vDir(row, col) { return ((row * 3 + col) % 2 === 0) ? 1 : -1; }

    function drawHEdge(ax, bx, y, dir, forward) {
      if (!isWavy || dir === 0) {
        ctx.lineTo(bx, y);
        return;
      }
      var len = bx - ax;
      var s = dir * tabAmp;
      var p1 = ax + len * 0.30;
      var p2 = ax + len * 0.38;
      var pm = ax + len * 0.50;
      var p3 = ax + len * 0.62;
      var p4 = ax + len * 0.70;
      ctx.lineTo(p1, y);
      ctx.bezierCurveTo(p2, y, p2 - len * 0.04, y + s, pm, y + s);
      ctx.bezierCurveTo(p3 + len * 0.04, y + s, p3, y, p4, y);
      ctx.lineTo(bx, y);
    }

    function drawVEdge(x, ay, by, dir) {
      if (!isWavy || dir === 0) {
        ctx.lineTo(x, by);
        return;
      }
      var len = by - ay;
      var s = dir * tabAmp;
      var p1 = ay + len * 0.30;
      var p2 = ay + len * 0.38;
      var pm = ay + len * 0.50;
      var p3 = ay + len * 0.62;
      var p4 = ay + len * 0.70;
      ctx.lineTo(x, p1);
      ctx.bezierCurveTo(x, p2, x + s, p2 - len * 0.04, x + s, pm);
      ctx.bezierCurveTo(x + s, p3 + len * 0.04, x, p3, x, p4);
      ctx.lineTo(x, by);
    }

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    // Top edge (left -> right)
    drawHEdge(x0, x1, y0, r === 0 ? 0 : hDir(r, c), true);
    // Right edge (top -> bottom)
    drawVEdge(x1, y0, y1, c === cols - 1 ? 0 : vDir(r, c + 1));
    // Bottom edge (right -> left)
    drawHEdge(x1, x0, y1, r === rows - 1 ? 0 : hDir(r + 1, c), false);
    // Left edge (bottom -> top)
    drawVEdge(x0, y1, y0, c === 0 ? 0 : vDir(r, c));
    ctx.closePath();
  }

  // 1c. Full-Scene Interlocking Diorama Slicer (turns ANY full illustration/photo into a complete full-card sticker diorama!)
  function sliceSceneIntoInterlockingStickers(img, opts) {
    opts = opts || {};
    var worldW = opts.worldW || 1200;
    var worldH = opts.worldH || 1620;
    var srcW = (img && (img.naturalWidth || img.width)) || 600;
    var srcH = (img && (img.naturalHeight || img.height)) || 800;
    var aspect = srcW / Math.max(1, srcH);
    var pieceCount = Number(opts.pieceCount) || 12;
    var cutStyle = opts.cutStyle || 'puzzle'; // 'puzzle' | 'grid'
    var grid = resolveSceneGrid(pieceCount, aspect);
    var cols = grid.cols;
    var rows = grid.rows;

    // Fit full artwork cleanly inside the printed diorama frame (leaving crisp border & collector footer!)
    var frameX = 48, frameY = 48, frameW = worldW - 96, frameH = worldH - 124;
    var fitScale = Math.min(frameW / Math.max(1, srcW), frameH / Math.max(1, srcH));
    var artW = Math.round(srcW * fitScale);
    var artH = Math.round(srcH * fitScale);
    var artX = Math.round(frameX + (frameW - artW) * 0.5);
    var artY = Math.round(frameY + (frameH - artH) * 0.5);

    // Master rasterized artwork canvas at balanced crisp resolution (max 960px long edge)
    var masterScale = Math.min(1, 960 / Math.max(artW, artH));
    var mW = Math.max(cols * 48, Math.round(artW * masterScale));
    var mH = Math.max(rows * 48, Math.round(artH * masterScale));
    var masterC = makeCanvas(mW, mH);
    var mctx = masterC.getContext('2d');
    mctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in mctx) mctx.imageSmoothingQuality = 'high';
    if (img) {
      try { mctx.drawImage(img, 0, 0, mW, mH); } catch (e) {}
    }

    // Generate lightweight faded blueprint watermark of full image for the scene base card
    var baseW = Math.min(480, mW);
    var baseH = Math.max(1, Math.round(baseW * (mH / Math.max(1, mW))));
    var baseC = makeCanvas(baseW, baseH);
    var bctx = baseC.getContext('2d');
    bctx.drawImage(masterC, 0, 0, baseW, baseH);
    var baseDataUrl = '';
    try { baseDataUrl = baseC.toDataURL('image/jpeg', 0.72); } catch (e) {
      try { baseDataUrl = baseC.toDataURL('image/png'); } catch (e2) {}
    }

    var cellW = artW / cols;
    var cellH = artH / rows;
    var tabOverhang = cutStyle === 'grid' ? 0 : Math.min(cellW, cellH) * 0.165;
    var bleedWorld = 1.8; // tiny seamless tuck under adjacent higher-z piece -> ZERO hairline crack at any zoom!
    var maxTilePx = 310;
    var stickers = [];
    var baseName = (opts.baseName && String(opts.baseName).trim()) || '画幅拼块';

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var wx0 = artX + c * cellW;
        var wy0 = artY + r * cellH;
        var padL = c === 0 ? 0 : tabOverhang;
        var padR = c === cols - 1 ? 0 : (tabOverhang + bleedWorld);
        var padT = r === 0 ? 0 : tabOverhang;
        var padB = r === rows - 1 ? 0 : (tabOverhang + bleedWorld);

        var boxX0 = wx0 - padL;
        var boxY0 = wy0 - padT;
        var boxW = cellW + padL + padR;
        var boxH = cellH + padT + padB;

        var tileScale = Math.min(1, maxTilePx / Math.max(boxW, boxH));
        var outW = Math.max(32, Math.round(boxW * tileScale));
        var outH = Math.max(32, Math.round(boxH * tileScale));
        var sx = outW / boxW;
        var sy = outH / boxH;

        var tileC = makeCanvas(outW, outH);
        var tctx = tileC.getContext('2d');
        tctx.imageSmoothingEnabled = true;
        if ('imageSmoothingQuality' in tctx) tctx.imageSmoothingQuality = 'high';

        // Pass 1: exact mathematically identical interlocking silhouette curve
        tctx.save();
        tctx.scale(sx, sy);
        tctx.translate(-boxX0, -boxY0);
        traceTilePath(tctx, wx0, wy0, cellW, cellH, r, c, rows, cols, cutStyle, 0, 0);
        tctx.clip();
        tctx.drawImage(masterC, artX, artY, artW, artH);
        tctx.restore();

        // Pass 2 & 3: real pixel 1.5px bleed tucked under right/bottom higher-Z neighbors -> ZERO anti-aliasing seam crack!
        if (c < cols - 1) {
          tctx.save();
          tctx.globalCompositeOperation = 'destination-over';
          tctx.scale(sx, sy);
          tctx.translate(-boxX0, -boxY0);
          traceTilePath(tctx, wx0 + bleedWorld, wy0, cellW, cellH, r, c, rows, cols, cutStyle, 0, 0);
          tctx.clip();
          tctx.drawImage(masterC, artX, artY, artW, artH);
          tctx.restore();
        }
        if (r < rows - 1) {
          tctx.save();
          tctx.globalCompositeOperation = 'destination-over';
          tctx.scale(sx, sy);
          tctx.translate(-boxX0, -boxY0);
          traceTilePath(tctx, wx0, wy0 + bleedWorld, cellW, cellH, r, c, rows, cols, cutStyle, 0, 0);
          tctx.clip();
          tctx.drawImage(masterC, artX, artY, artW, artH);
          tctx.restore();
        }

        var dataUrl = '';
        try { dataUrl = tileC.toDataURL('image/png'); } catch (e) {}
        try { tileC.src = dataUrl; } catch (e) {}

        var worldScale = boxW / outW;
        var numStr = (idx + 1 < 10 ? '0' : '') + (idx + 1);
        stickers.push({
          id: 'scene_' + numStr + '_' + Math.random().toString(36).slice(2, 5),
          name: baseName + ' #' + numStr,
          w: outW,
          h: outH,
          worldScale: Math.round(worldScale * 10000) / 10000,
          targetX: Math.round((boxX0 + boxW * 0.5) * 10) / 10,
          targetY: Math.round((boxY0 + boxH * 0.5) * 10) / 10,
          zBase: 20 + idx,
          tolRadius: Math.max(70, Math.round(Math.min(cellW, cellH) * 0.42)),
          isLarge: false,
          dataUrl: dataUrl,
          imageEl: tileC
        });
      }
    }

    return {
      cols: cols,
      rows: rows,
      cutStyle: cutStyle,
      artRect: { x: artX, y: artY, w: artW, h: artH },
      baseImageDataUrl: opts.includeWatermark === false ? '' : baseDataUrl,
      baseImageEl: opts.includeWatermark === false ? null : baseC,
      stickers: stickers
    };
  }

  // 1d. Multi-Sticker Sheet Auto-Splitter (detects disconnected islands via BFS and extracts each sticker cleanly!)
  function splitStickerSheetAuto(img, opts) {
    opts = opts || {};
    var tolerance = typeof opts.tolerance === 'number' ? opts.tolerance : 34;
    var bgMode = opts.mode || 'corners';
    var maxStickers = opts.maxStickers || 36;
    var srcW = (img && (img.naturalWidth || img.width)) || 300;
    var srcH = (img && (img.naturalHeight || img.height)) || 300;
    var workScale = Math.min(1, 760 / Math.max(1, srcW, srcH));
    var w = Math.max(16, Math.round(srcW * workScale));
    var h = Math.max(16, Math.round(srcH * workScale));

    // Reuse clean background removal on full sheet without cropping down to 240px!
    var cleaned = removeBackgroundFromImage(img, {
      tolerance: tolerance,
      feather: true,
      mode: bgMode,
      maxSize: Math.max(w, h),
      pad: 0
    });
    var sheetC = cleaned.imageEl;
    var sw = sheetC.width;
    var sh = sheetC.height;
    var sctx = sheetC.getContext('2d');
    var imgData = null;
    try { imgData = sctx.getImageData(0, 0, sw, sh); } catch (e) { imgData = null; }
    if (!imgData || !imgData.data) {
      return [cleaned];
    }

    var data = imgData.data;
    var total = sw * sh;
    var fg = new Uint8Array(total);
    for (var i = 0; i < total; i++) {
      if (data[i * 4 + 3] > 20) fg[i] = 1;
    }

    // 2px morphological dilation to bridge fine outlines inside one sticker without merging neighbors
    var dil = new Uint8Array(total);
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var idx = y * sw + x;
        if (!fg[idx]) continue;
        for (var dy = -2; dy <= 2; dy++) {
          var ny = y + dy;
          if (ny < 0 || ny >= sh) continue;
          var rowOff = ny * sw;
          for (var dx = -2; dx <= 2; dx++) {
            var nx = x + dx;
            if (nx >= 0 && nx < sw) dil[rowOff + nx] = 1;
          }
        }
      }
    }

    var vis = new Uint8Array(total);
    var q = new Int32Array(total);
    var minArea = Math.max(120, Math.round(total * 0.0025));
    var boxes = [];

    for (var p = 0; p < total; p++) {
      if (!dil[p] || vis[p]) continue;
      var head = 0, tail = 0;
      vis[p] = 1;
      q[tail++] = p;
      var bx0 = sw, by0 = sh, bx1 = -1, by1 = -1;
      var fgPixels = 0;

      while (head < tail) {
        var cur = q[head++];
        var cx = cur % sw;
        var cy = (cur - cx) / sw;
        if (fg[cur]) {
          fgPixels++;
          if (cx < bx0) bx0 = cx;
          if (cy < by0) by0 = cy;
          if (cx > bx1) bx1 = cx;
          if (cy > by1) by1 = cy;
        }
        if (cx > 0 && dil[cur - 1] && !vis[cur - 1]) { vis[cur - 1] = 1; q[tail++] = cur - 1; }
        if (cx + 1 < sw && dil[cur + 1] && !vis[cur + 1]) { vis[cur + 1] = 1; q[tail++] = cur + 1; }
        if (cy > 0 && dil[cur - sw] && !vis[cur - sw]) { vis[cur - sw] = 1; q[tail++] = cur - sw; }
        if (cy + 1 < sh && dil[cur + sw] && !vis[cur + sw]) { vis[cur + sw] = 1; q[tail++] = cur + sw; }
      }

      if (fgPixels >= minArea && bx1 - bx0 >= 14 && by1 - by0 >= 14) {
        boxes.push({ x0: bx0, y0: by0, x1: bx1, y1: by1, area: fgPixels });
      }
    }

    if (boxes.length === 0) return [cleaned];

    // Sort cleanly top-to-bottom in rows, then left-to-right
    boxes.sort(function (a, b) {
      var ra = Math.round(((a.y0 + a.y1) * 0.5) / Math.max(40, sh * 0.14));
      var rb = Math.round(((b.y0 + b.y1) * 0.5) / Math.max(40, sh * 0.14));
      if (ra !== rb) return ra - rb;
      return a.x0 - b.x0;
    });
    if (boxes.length > maxStickers) boxes.length = maxStickers;

    var baseName = (opts.baseName && String(opts.baseName).trim()) || '拆图贴纸';
    var outItems = [];
    var pad = 6;
    for (var bi = 0; bi < boxes.length; bi++) {
      var b = boxes[bi];
      var cw = b.x1 - b.x0 + 1;
      var ch = b.y1 - b.y0 + 1;
      var fit = Math.min(1, 228 / Math.max(cw, ch));
      var dw = Math.max(24, Math.round(cw * fit));
      var dh = Math.max(24, Math.round(ch * fit));
      var ow = dw + pad * 2;
      var oh = dh + pad * 2;
      var oc = makeCanvas(ow, oh);
      var octx = oc.getContext('2d');
      octx.drawImage(sheetC, b.x0, b.y0, cw, ch, pad, pad, dw, dh);
      var url = '';
      try { url = oc.toDataURL('image/png'); } catch (e) {}
      try { oc.src = url; } catch (e) {}

      // Preserve relative board position cleanly inside 1200x1620
      var relX = ((b.x0 + b.x1) * 0.5) / Math.max(1, sw);
      var relY = ((b.y0 + b.y1) * 0.5) / Math.max(1, sh);
      var tx = Math.round(130 + relX * 940);
      var ty = Math.round(160 + relY * 1260);
      var numS = (bi + 1 < 10 ? '0' : '') + (bi + 1);
      outItems.push({
        name: baseName + ' #' + numS,
        w: ow,
        h: oh,
        targetX: tx,
        targetY: ty,
        dataUrl: url,
        imageEl: oc
      });
    }
    return outItems;
  }

  // 2. Clean Craft Board Renderer for Custom / Imported Creator Packs (supports optional subtle scene blueprint watermark!)
  function createCustomPackArt(title, subtitle, packRef) {
    return {
      drawBaseScene: function (ctx, W, H, surfaceType, timeMode, t, tiltX, tiltY, weather) {
        var surf = surfaceType || 'matte';
        ctx.save();

        // Outer card body
        var grad = ctx.createLinearGradient(0, 0, W, H);
        if (surf === 'starry') {
          grad.addColorStop(0, '#1a213d');
          grad.addColorStop(0.5, '#25264a');
          grad.addColorStop(1, '#1d1c36');
        } else if (surf === 'grid') {
          grad.addColorStop(0, '#fbf6eb');
          grad.addColorStop(1, '#f2e8d6');
        } else if (surf === 'shimmer') {
          grad.addColorStop(0, '#fdf8f0');
          grad.addColorStop(0.5, '#f6ecdf');
          grad.addColorStop(1, '#f2e4d3');
        } else {
          grad.addColorStop(0, '#f8f0e3');
          grad.addColorStop(1, '#ede0cc');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(0, 0, W, H, 18);
        else ctx.rect(0, 0, W, H);
        ctx.fill();

        // Inner craft mat border
        var bx = 26, by = 26, bw = W - 52, bh = H - 74;
        ctx.strokeStyle = surf === 'starry' ? 'rgba(245, 212, 134, 0.32)' : 'rgba(138, 102, 74, 0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        if (surf === 'grid') {
          ctx.strokeStyle = 'rgba(150, 126, 98, 0.16)';
          ctx.lineWidth = 1;
          for (var gx = bx + 32; gx < bx + bw; gx += 32) {
            ctx.beginPath();
            ctx.moveTo(gx, by);
            ctx.lineTo(gx, by + bh);
            ctx.stroke();
          }
          for (var gy = by + 32; gy < by + bh; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(bx, gy);
            ctx.lineTo(bx + bw, gy);
            ctx.stroke();
          }
        } else if (surf === 'starry') {
          // Twinkling golden starlight dots
          for (var si = 0; si < 65; si++) {
            var sx = bx + ((si * 173 + 47) % (bw - 20)) + 10;
            var sy = by + ((si * 251 + 83) % (bh - 20)) + 10;
            var tw = 0.35 + 0.65 * Math.abs(Math.sin((t || 0) * 1.8 + si * 0.9));
            ctx.fillStyle = si % 3 === 0
              ? 'rgba(255, 226, 146, ' + tw.toFixed(2) + ')'
              : 'rgba(218, 232, 255, ' + (tw * 0.8).toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(sx, sy, (si % 5 === 0) ? 2.4 : 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (surf === 'shimmer') {
          // Tilt-reactive fine champagne shimmer specks
          var tx = (tiltX || 0) * 30;
          var ty = (tiltY || 0) * 30;
          for (var mi = 0; mi < 70; mi++) {
            var mx = bx + ((mi * 197 + 31) % (bw - 16)) + 8;
            var my = by + ((mi * 283 + 59) % (bh - 16)) + 8;
            var gl = 0.25 + 0.75 * Math.abs(Math.sin((t || 0) * 2.1 + mi + (tx + ty) * 0.06));
            ctx.fillStyle = 'rgba(255, 240, 195, ' + (gl * 0.65).toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Optional subtle full-card scene watermark/blueprint (when user slices a full illustration into interlocking stickers!)
        if (packRef && packRef.baseImageEl && packRef.baseImageRect) {
          var br = packRef.baseImageRect;
          ctx.save();
          ctx.globalAlpha = surf === 'starry' ? 0.22 : 0.16;
          try {
            ctx.drawImage(packRef.baseImageEl, br.x, br.y, br.w, br.h);
          } catch (e) {}
          // Delicate printed frame border around the full illustration canvas
          ctx.globalAlpha = 1;
          ctx.strokeStyle = surf === 'starry' ? 'rgba(248, 218, 146, 0.42)' : 'rgba(138, 92, 56, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(br.x - 2, br.y - 2, br.w + 4, br.h + 4);
          ctx.restore();
        }

        // Subtle warm paper corner brackets
        ctx.strokeStyle = surf === 'starry' ? 'rgba(255, 226, 150, 0.45)' : 'rgba(176, 126, 86, 0.42)';
        ctx.lineWidth = 2.5;
        var cl = 20;
        var corners = [
          [bx + 10, by + 10, 1, 1],
          [bx + bw - 10, by + 10, -1, 1],
          [bx + 10, by + bh - 10, 1, -1],
          [bx + bw - 10, by + bh - 10, -1, -1]
        ];
        for (var ci = 0; ci < corners.length; ci++) {
          var cc = corners[ci];
          ctx.beginPath();
          ctx.moveTo(cc[0], cc[1] + cc[3] * cl);
          ctx.lineTo(cc[0], cc[1]);
          ctx.lineTo(cc[0] + cc[2] * cl, cc[1]);
          ctx.stroke();
        }

        // Subtle rain dampness tint when raining
        if (weather === 'rain') {
          ctx.fillStyle = 'rgba(92, 130, 168, 0.08)';
          ctx.fillRect(bx, by, bw, bh);
        }

        // Footer caption
        ctx.fillStyle = surf === 'starry' ? 'rgba(255, 238, 198, 0.72)' : 'rgba(94, 70, 52, 0.65)';
        ctx.font = '700 15px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title || '原创 PET 贴纸造景卡', W * 0.5, H - 20);
        ctx.restore();
      },

      drawStickerArt: function (ctx, def) {
        if (def && def.imageEl) {
          try {
            ctx.drawImage(def.imageEl, 0, 0, def.w, def.h);
            return;
          } catch (e) {}
        }
        // Clean fallback badge if imageEl not yet hydrated
        var w = (def && def.w) || 80;
        var h = (def && def.h) || 80;
        ctx.save();
        ctx.fillStyle = (def && def.fallbackColor) || '#f6cfa6';
        ctx.strokeStyle = '#3a2822';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(4, 4, w - 8, h - 8, 12);
        else ctx.rect(4, 4, w - 8, h - 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      },

      drawStickerLiveOverlay: function (ctx, def, placed, t) {
        if (!placed) return;
        var pulse = 0.4 + 0.6 * Math.abs(Math.sin((t || 0) * 2.4 + (placed.x || 0) * 0.03));
        ctx.save();
        ctx.fillStyle = 'rgba(255, 240, 175, ' + (pulse * 0.42).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(placed.x + (def.w || 60) * 0.28, placed.y - (def.h || 60) * 0.28, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };
  }

  // 3. Auto-Pack Custom PET Sheets (Zero Overlap Guaranteed, including DIE_PAD)
  var STICKERS_PER_SHEET = 20;

  function ensureSheetExists(pack, sheetIdx) {
    pack.sheets = pack.sheets || [];
    while (pack.sheets.length <= sheetIdx) {
      var n = pack.sheets.length;
      pack.sheets.push({
        id: 'sheet_' + (n + 1),
        index: n,
        num: (n + 1 < 10 ? '0' : '') + (n + 1),
        shortName: '原创P' + (n + 1),
        title: '第 ' + (n + 1) + ' 张 PET · 原创贴纸页',
        wasteTint: 'rgba(244, 198, 168, 0.32)',
        sheetW: 660,
        sheetH: 640
      });
    }
  }

  function repackCustomSheets(pack) {
    if (!pack) return;
    pack.stickers = pack.stickers || [];
    var sheetCount = Math.max(1, Math.ceil(pack.stickers.length / STICKERS_PER_SHEET));
    pack.sheets = pack.sheets || [];
    ensureSheetExists(pack, sheetCount - 1);
    if (pack.sheets.length > sheetCount) {
      pack.sheets.length = sheetCount;
    }

    var diePad = (SP.StickerBaker && SP.StickerBaker.DIE_PAD) || 10;

    for (var s = 0; s < pack.sheets.length; s++) {
      var sheet = pack.sheets[s];
      sheet.index = s;
      sheet.sheetW = sheet.sheetW || 660;
      var list = [];
      for (var i = 0; i < pack.stickers.length; i++) {
        if (pack.stickers[i].sheet === s) list.push(pack.stickers[i]);
      }

      var cols = 3;
      var padX = 24;
      var padTop = 62;
      var gapX = 18;
      var gapY = 22;
      var cellW = (sheet.sheetW - padX * 2 - gapX * (cols - 1)) / cols;
      var maxCellH = 152;
      var rows = Math.ceil(list.length / cols);
      var curY = padTop;

      for (var r = 0; r < rows; r++) {
        var rowH = 82;
        var rowItems = [];
        for (var c = 0; c < cols; c++) {
          var idx = r * cols + c;
          if (idx >= list.length) break;
          var st = list[idx];
          var logW = (st.w || 100) + diePad * 2;
          var logH = (st.h || 100) + diePad * 2;
          var sc = Math.min(1, (cellW - 8) / logW, (maxCellH - 8) / logH);
          st.trayScale = sc;
          st.trayW = (st.w || 100) * sc;
          st.trayH = (st.h || 100) * sc;
          var occH = logH * sc;
          if (occH > rowH) rowH = occH;
          rowItems.push({ item: st, col: c });
        }
        for (var j = 0; j < rowItems.length; j++) {
          var it = rowItems[j].item;
          it.trayX = padX + rowItems[j].col * (cellW + gapX) + cellW * 0.5;
          it.trayY = curY + rowH * 0.5;
        }
        curY += rowH + gapY;
      }
      sheet.sheetH = Math.max(580, Math.ceil(curY + 36));
    }
  }

  // 4. Custom Pack Builder API
  function createCustomPack(title, subtitle, opts) {
    opts = opts || {};
    var safeTitle = (title && String(title).trim()) || '我的原创贴纸包';
    var safeSub = (subtitle && String(subtitle).trim()) || '原创 PET 刀切贴纸 · 自由造景工坊';
    var id = opts.id || ('custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));

    var pack = {
      id: id,
      isCustom: true,
      title: safeTitle,
      subtitle: safeSub,
      badge: '原创工坊 · 0枚',
      coverPalette: opts.coverPalette || ['#e89b6c', '#d87a80', '#f9e3b4'],
      themeAudio: opts.themeAudio || 'town',
      defaultTime: opts.defaultTime || 'day',
      worldW: 1200,
      worldH: 1620,
      zones: [
        {
          id: 'zone_custom_main',
          name: '原创造景画板',
          icon: '✂️',
          desc: '自由拼贴你的原创 PET 刀切贴纸',
          awakeDesc: '你的原创贴纸世界被点亮啦！',
          threshold: 0.6
        }
      ],
      sheets: [],
      stickers: [],
      storyChains: [],
      roamers: [],
      baseImageDataUrl: opts.baseImageDataUrl || '',
      baseImageRect: opts.baseImageRect || null,
      baseImageEl: opts.baseImageEl || null,
      art: null
    };
    pack.art = createCustomPackArt(safeTitle, safeSub, pack);
    repackCustomSheets(pack);
    return pack;
  }

  // Nicely center standalone stickers when a user adds 1..6 individual items (never dump #1 lonely in top-left!)
  function rebalanceStandaloneTargets(pack) {
    if (!pack || !Array.isArray(pack.stickers)) return;
    var autoList = pack.stickers.filter(function (s) { return s._autoTarget; });
    var n = autoList.length;
    if (n === 0) return;
    var cols = n === 1 ? 1 : (n === 2 ? 2 : (n <= 4 ? 2 : (n <= 9 ? 3 : 4)));
    var rows = Math.ceil(n / cols);
    var usableW = 940;
    var usableH = 1260;
    var stepX = usableW / Math.max(1, cols);
    var stepY = usableH / Math.max(1, rows);
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols);
      var c = i % cols;
      var rowCols = (r === rows - 1 && n % cols !== 0) ? (n % cols) : cols;
      var rowW = rowCols * stepX;
      var startX = 600 - rowW * 0.5 + stepX * 0.5;
      var startY = 790 - (rows * stepY) * 0.5 + stepY * 0.5;
      autoList[i].targetX = Math.round(startX + c * stepX);
      autoList[i].targetY = Math.round(startY + r * stepY);
    }
  }

  function addStickerToCustomPack(pack, item) {
    if (!pack || !item) return null;
    pack.stickers = pack.stickers || [];
    var idx = pack.stickers.length;
    var sheetIdx = Math.floor(idx / STICKERS_PER_SHEET);
    ensureSheetExists(pack, sheetIdx);

    var w = Math.max(24, Math.min(480, Math.round(item.w || 120)));
    var h = Math.max(24, Math.min(480, Math.round(item.h || 120)));

    // Generate unique sticker ID
    var id = item.id || ('cst_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 6));
    var used = {};
    for (var i = 0; i < pack.stickers.length; i++) used[pack.stickers[i].id] = true;
    while (used[id]) {
      id = 'cst_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 7);
    }

    var hasExplicitTarget = typeof item.targetX === 'number' && typeof item.targetY === 'number';
    var zoneId = item.zoneId || (pack.zones && pack.zones[0] ? pack.zones[0].id : 'zone_custom_main');
    var dataUrl = item.dataUrl || item.imageDataUrl || null;

    var def = {
      id: id,
      name: (item.name && String(item.name).trim()) || ('原创贴纸 #' + (idx + 1)),
      sheet: sheetIdx,
      zoneId: zoneId,
      w: w,
      h: h,
      worldScale: typeof item.worldScale === 'number' && item.worldScale > 0 ? item.worldScale : 1,
      targetX: hasExplicitTarget ? item.targetX : 600,
      targetY: hasExplicitTarget ? item.targetY : 790,
      _autoTarget: !hasExplicitTarget,
      zBase: typeof item.zBase === 'number' ? item.zBase : 50,
      tolRadius: typeof item.tolRadius === 'number' ? item.tolRadius : 75,
      isLarge: item.isLarge != null ? !!item.isLarge : (w >= 170 || h >= 170),
      isCat: !!item.isCat,
      renderKey: id,
      imageDataUrl: dataUrl,
      imageEl: item.imageEl || null
    };

    pack.stickers.push(def);
    if (!hasExplicitTarget) rebalanceStandaloneTargets(pack);
    repackCustomSheets(pack);
    pack.badge = '原创工坊 · ' + pack.stickers.length + '枚';
    return def;
  }

  function removeStickerFromCustomPack(pack, stickerId) {
    if (!pack || !Array.isArray(pack.stickers)) return false;
    var found = false;
    for (var i = pack.stickers.length - 1; i >= 0; i--) {
      if (pack.stickers[i].id === stickerId) {
        pack.stickers.splice(i, 1);
        found = true;
      }
    }
    if (!found) return false;
    for (var k = 0; k < pack.stickers.length; k++) {
      pack.stickers[k].sheet = Math.floor(k / STICKERS_PER_SHEET);
    }
    repackCustomSheets(pack);
    pack.badge = '原创工坊 · ' + pack.stickers.length + '枚';
    return true;
  }

  // 5. Portable .stickerpack.json Export / Import + Safe LocalStorage Persistence
  function extractDataUrl(st) {
    if (st.imageDataUrl) return st.imageDataUrl;
    if (st.imageEl) {
      try {
        if (typeof st.imageEl.toDataURL === 'function') {
          return st.imageEl.toDataURL('image/png');
        }
        var c = makeCanvas(st.w || 120, st.h || 120);
        c.getContext('2d').drawImage(st.imageEl, 0, 0, c.width, c.height);
        return c.toDataURL('image/png');
      } catch (e) {}
    }
    return '';
  }

  function exportPackJSON(pack) {
    if (!pack) throw new Error('Pack is required');
    var serializedStickers = (pack.stickers || []).map(function (st) {
      return {
        id: st.id,
        name: st.name,
        sheet: st.sheet || 0,
        zoneId: st.zoneId || 'zone_custom_main',
        w: st.w,
        h: st.h,
        worldScale: st.worldScale || 1,
        targetX: st.targetX,
        targetY: st.targetY,
        trayX: st.trayX,
        trayY: st.trayY,
        trayW: st.trayW,
        trayH: st.trayH,
        trayScale: st.trayScale,
        zBase: st.zBase || 50,
        tolRadius: st.tolRadius || 75,
        isLarge: !!st.isLarge,
        isCat: !!st.isCat,
        imageDataUrl: extractDataUrl(st)
      };
    });

    var payload = {
      format: 'diorama-sticker-pack',
      version: 1,
      id: pack.id,
      title: pack.title,
      subtitle: pack.subtitle || '',
      badge: pack.badge || ('原创工坊 · ' + serializedStickers.length + '枚'),
      coverPalette: pack.coverPalette || ['#e89b6c', '#d87a80', '#f9e3b4'],
      themeAudio: pack.themeAudio || 'town',
      defaultTime: pack.defaultTime || 'day',
      worldW: pack.worldW || 1200,
      worldH: pack.worldH || 1620,
      zones: pack.zones || [],
      sheets: pack.sheets || [],
      storyChains: pack.storyChains || [],
      roamers: pack.roamers || [],
      baseImageDataUrl: pack.baseImageDataUrl || '',
      baseImageRect: pack.baseImageRect || null,
      stickers: serializedStickers
    };
    return JSON.stringify(payload);
  }

  function hydrateImageSafe(dataUrl, w, h) {
    return new Promise(function (resolve) {
      if (!dataUrl) {
        resolve(null);
        return;
      }
      if (typeof global.Image === 'undefined') {
        resolve({ src: dataUrl, width: w || 120, height: h || 120, complete: true });
        return;
      }
      var img = new global.Image();
      var settled = false;
      var isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
      var timer = global.setTimeout(function () {
        if (settled) return;
        settled = true;
        if (!img.width) img.width = w || 120;
        if (!img.height) img.height = h || 120;
        resolve(img);
      }, isNode ? 40 : 1500);

      function finish(val) {
        if (settled) return;
        settled = true;
        global.clearTimeout(timer);
        resolve(val);
      }

      img.onload = function () { finish(img); };
      img.onerror = function () { finish(null); };
      img.src = dataUrl;
      if (img.complete && (img.naturalWidth > 0 || img.width > 0)) {
        finish(img);
      }
    });
  }

  function persistCustomPack(pack, jsonStr) {
    try {
      if (!global.localStorage) return false;
      var rawIdx = global.localStorage.getItem(CUSTOM_INDEX_KEY);
      var ids = [];
      if (rawIdx) {
        try { ids = JSON.parse(rawIdx) || []; } catch (e) { ids = []; }
      }
      if (!Array.isArray(ids)) ids = [];
      if (ids.indexOf(pack.id) === -1) ids.push(pack.id);
      global.localStorage.setItem(CUSTOM_PACK_PREFIX + pack.id, jsonStr || exportPackJSON(pack));
      global.localStorage.setItem(CUSTOM_INDEX_KEY, JSON.stringify(ids));
      return true;
    } catch (e) {
      // Safely ignore QuotaExceededError / private browsing restrictions
      return false;
    }
  }

  function importPackJSON(jsonStr, opts) {
    opts = opts || {};
    var data;
    try {
      data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    } catch (e) {
      return Promise.reject(new Error('贴纸包 JSON 解析失败: ' + e.message));
    }

    if (!data || typeof data !== 'object' || !Array.isArray(data.stickers)) {
      return Promise.reject(new Error('无效的 .stickerpack.json 格式：缺少 stickers 数组'));
    }

    var packId = (data.id && String(data.id).trim()) || ('custom-' + Date.now().toString(36));
    var title = (data.title && String(data.title).trim()) || '导入的原创贴纸包';
    var subtitle = (data.subtitle && String(data.subtitle).trim()) || ('导入贴纸包 · ' + data.stickers.length + ' 枚');

    var zones = (Array.isArray(data.zones) && data.zones.length > 0)
      ? data.zones
      : [{
          id: 'zone_custom_main',
          name: '原创造景画板',
          icon: '✂️',
          desc: '自由拼贴导入的原创贴纸',
          awakeDesc: '原创贴纸世界活起来啦！',
          threshold: 0.6
        }];

    var defaultZoneId = zones[0].id;
    var normalizedStickers = [];
    var needsRepack = false;

    for (var i = 0; i < data.stickers.length; i++) {
      var raw = data.stickers[i];
      if (!raw || typeof raw !== 'object') continue;
      var st = {
        id: String(raw.id || ('imp_' + (i + 1))),
        name: String(raw.name || ('贴纸 #' + (i + 1))),
        sheet: typeof raw.sheet === 'number' ? raw.sheet : Math.floor(i / STICKERS_PER_SHEET),
        zoneId: raw.zoneId || defaultZoneId,
        w: Math.max(24, Math.min(480, Math.round(raw.w || 120))),
        h: Math.max(24, Math.min(480, Math.round(raw.h || 120))),
        worldScale: typeof raw.worldScale === 'number' && raw.worldScale > 0 ? raw.worldScale : 1,
        targetX: typeof raw.targetX === 'number' ? raw.targetX : 200 + (i % 4) * 240,
        targetY: typeof raw.targetY === 'number' ? raw.targetY : 220 + (Math.floor(i / 4) % 5) * 260,
        trayX: raw.trayX,
        trayY: raw.trayY,
        trayW: raw.trayW,
        trayH: raw.trayH,
        trayScale: raw.trayScale,
        zBase: typeof raw.zBase === 'number' ? raw.zBase : 50,
        tolRadius: typeof raw.tolRadius === 'number' ? raw.tolRadius : 75,
        isLarge: !!raw.isLarge,
        isCat: !!raw.isCat,
        renderKey: String(raw.id || ('imp_' + (i + 1))),
        imageDataUrl: raw.imageDataUrl || raw.dataUrl || '',
        imageEl: null
      };
      if (typeof st.trayX !== 'number' || typeof st.trayY !== 'number' || typeof st.trayScale !== 'number') {
        needsRepack = true;
      }
      normalizedStickers.push(st);
    }

    var pack = {
      id: packId,
      isCustom: true,
      title: title,
      subtitle: subtitle,
      badge: data.badge || ('原创工坊 · ' + normalizedStickers.length + '枚'),
      coverPalette: Array.isArray(data.coverPalette) ? data.coverPalette : ['#e89b6c', '#d87a80', '#f9e3b4'],
      themeAudio: data.themeAudio || 'town',
      defaultTime: data.defaultTime || 'day',
      worldW: data.worldW || 1200,
      worldH: data.worldH || 1620,
      zones: zones,
      sheets: Array.isArray(data.sheets) ? data.sheets.slice() : [],
      storyChains: Array.isArray(data.storyChains) ? data.storyChains : [],
      roamers: Array.isArray(data.roamers) ? data.roamers : [],
      baseImageDataUrl: data.baseImageDataUrl || '',
      baseImageRect: data.baseImageRect || null,
      baseImageEl: null,
      stickers: normalizedStickers,
      art: null
    };
    pack.art = createCustomPackArt(title, subtitle, pack);

    if (needsRepack || pack.sheets.length === 0) {
      repackCustomSheets(pack);
    }

    var tasks = normalizedStickers.map(function (st) {
      return hydrateImageSafe(st.imageDataUrl, st.w, st.h).then(function (imgEl) {
        st.imageEl = imgEl;
      });
    });
    if (pack.baseImageDataUrl) {
      tasks.push(hydrateImageSafe(pack.baseImageDataUrl, 480, 640).then(function (imgEl) {
        pack.baseImageEl = imgEl;
      }));
    }

    return Promise.all(tasks).then(function () {
      SP.registerPack(pack);
      if (opts.persist !== false) {
        persistCustomPack(pack, typeof jsonStr === 'string' ? jsonStr : null);
      }
      return pack;
    });
  }

  function loadSavedCustomPacks() {
    var ids = [];
    try {
      if (!global.localStorage) return Promise.resolve([]);
      var raw = global.localStorage.getItem(CUSTOM_INDEX_KEY);
      if (raw) ids = JSON.parse(raw) || [];
    } catch (e) {
      return Promise.resolve([]);
    }
    if (!Array.isArray(ids) || ids.length === 0) return Promise.resolve([]);

    var promises = [];
    for (var i = 0; i < ids.length; i++) {
      try {
        var packJson = global.localStorage.getItem(CUSTOM_PACK_PREFIX + ids[i]);
        if (packJson) {
          promises.push(importPackJSON(packJson, { persist: false }).catch(function () { return null; }));
        }
      } catch (e) {}
    }
    return Promise.all(promises).then(function (res) {
      return res.filter(Boolean);
    });
  }

  function deleteSavedCustomPack(packId) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.removeItem(CUSTOM_PACK_PREFIX + packId);
      var raw = global.localStorage.getItem(CUSTOM_INDEX_KEY);
      var ids = raw ? JSON.parse(raw) : [];
      if (Array.isArray(ids)) {
        ids = ids.filter(function (id) { return id !== packId; });
        global.localStorage.setItem(CUSTOM_INDEX_KEY, JSON.stringify(ids));
      }
      if (SP.packs && SP.packs[packId] && SP.packs[packId].isCustom) {
        delete SP.packs[packId];
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  // 6. Compact Share Code Encoder / Decoder (Works for both Story & DIY modes!)
  function encodeShareCode(core) {
    if (!core || !core.state || !core.state.pack) return '';
    var st = core.state;
    var items = [];
    var order = st.placementOrder || Object.keys(st.placedMap || {});

    for (var i = 0; i < order.length; i++) {
      var key = order[i];
      var p = st.placedMap[key];
      if (!p) continue;
      var sid = p.stickerId || p.id;
      var srcPack = (p.sourcePackId && p.sourcePackId !== st.pack.id) ? p.sourcePackId : '';
      var scaleInt = Math.round((typeof p.scale === 'number' ? p.scale : 1) * 100);
      var rotDeg = Math.round(typeof p.rotation === 'number' ? p.rotation : 0);
      var flip = p.flipX ? 1 : 0;
      var zOff = Math.round(typeof p.zOffset === 'number' ? p.zOffset : 0);
      var fin = p.finish || '';

      // Compact tuple; trim trailing defaults to keep share codes short!
      var row = [sid, Math.round(p.x), Math.round(p.y)];
      if (srcPack || scaleInt !== 100 || rotDeg !== 0 || flip || zOff !== 0 || fin) {
        row.push(srcPack, scaleInt, rotDeg, flip, zOff, fin);
      }
      items.push(row);
    }

    var payload = {
      v: 1,
      p: st.pack.id,
      m: st.mode || 'story',
      s: st.surfaceType || 'matte',
      t: st.timeMode || 'day',
      w: st.weather || 'sunny',
      f: st.stickerFinish || 'gloss',
      i: items
    };
    return SHARE_PREFIX + base64UrlEncode(JSON.stringify(payload));
  }

  function decodeShareCode(code) {
    if (!code || typeof code !== 'string') {
      throw new Error('分享码为空');
    }
    var trimmed = code.trim();
    var jsonText;
    if (trimmed.indexOf(SHARE_PREFIX) === 0) {
      jsonText = base64UrlDecode(trimmed.slice(SHARE_PREFIX.length));
    } else if (trimmed.charAt(0) === '{') {
      jsonText = trimmed;
    } else {
      jsonText = base64UrlDecode(trimmed);
    }

    var data = JSON.parse(jsonText);
    if (!data || !data.p || !Array.isArray(data.i)) {
      throw new Error('分享码格式无效');
    }

    var items = [];
    for (var k = 0; k < data.i.length; k++) {
      var r = data.i[k];
      if (!Array.isArray(r) || r.length < 3) continue;
      items.push({
        stickerId: String(r[0]),
        x: Number(r[1]) || 0,
        y: Number(r[2]) || 0,
        sourcePackId: r[3] ? String(r[3]) : data.p,
        scale: r.length > 4 && typeof r[4] === 'number' ? r[4] / 100 : 1,
        rotation: r.length > 5 && typeof r[5] === 'number' ? r[5] : 0,
        flipX: !!(r.length > 6 && r[6]),
        zOffset: r.length > 7 && typeof r[7] === 'number' ? r[7] : 0,
        finish: r.length > 8 && r[8] ? String(r[8]) : null
      });
    }

    return {
      version: data.v || 1,
      packId: String(data.p),
      mode: data.m === 'diy' ? 'diy' : 'story',
      surfaceType: data.s || 'matte',
      timeMode: data.t || 'day',
      weather: data.w || 'sunny',
      stickerFinish: data.f || 'gloss',
      items: items
    };
  }

  SP.Creator = {
    removeBackgroundFromImage: removeBackgroundFromImage,
    analyzeUploadedImage: analyzeUploadedImage,
    resolveSceneGrid: resolveSceneGrid,
    traceTilePath: traceTilePath,
    sliceSceneIntoInterlockingStickers: sliceSceneIntoInterlockingStickers,
    splitStickerSheetAuto: splitStickerSheetAuto,
    createCustomPack: createCustomPack,
    addStickerToCustomPack: addStickerToCustomPack,
    removeStickerFromCustomPack: removeStickerFromCustomPack,
    repackCustomSheets: repackCustomSheets,
    exportPackJSON: exportPackJSON,
    importPackJSON: importPackJSON,
    saveCustomPack: persistCustomPack,
    loadSavedCustomPacks: loadSavedCustomPacks,
    deleteSavedCustomPack: deleteSavedCustomPack,
    encodeShareCode: encodeShareCode,
    decodeShareCode: decodeShareCode
  };
})(window);
