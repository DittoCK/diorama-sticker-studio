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

  // 2. Clean Craft Board Renderer for Custom / Imported Creator Packs
  function createCustomPackArt(title, subtitle) {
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
      art: createCustomPackArt(safeTitle, safeSub)
    };
    repackCustomSheets(pack);
    return pack;
  }

  function addStickerToCustomPack(pack, item) {
    if (!pack || !item) return null;
    pack.stickers = pack.stickers || [];
    var idx = pack.stickers.length;
    var sheetIdx = Math.floor(idx / STICKERS_PER_SHEET);
    ensureSheetExists(pack, sheetIdx);

    var w = Math.max(24, Math.min(360, Math.round(item.w || 120)));
    var h = Math.max(24, Math.min(360, Math.round(item.h || 120)));

    // Generate unique sticker ID
    var id = item.id || ('cst_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 6));
    var used = {};
    for (var i = 0; i < pack.stickers.length; i++) used[pack.stickers[i].id] = true;
    while (used[id]) {
      id = 'cst_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 7);
    }

    // Spread default target positions neatly across board
    var col = idx % 4;
    var row = Math.floor(idx / 4) % 5;
    var defTargetX = Math.max(120, Math.min(1080, 210 + col * 260));
    var defTargetY = Math.max(150, Math.min(1440, 220 + row * 270));

    var zoneId = item.zoneId || (pack.zones && pack.zones[0] ? pack.zones[0].id : 'zone_custom_main');
    var dataUrl = item.dataUrl || item.imageDataUrl || null;

    var def = {
      id: id,
      name: (item.name && String(item.name).trim()) || ('原创贴纸 #' + (idx + 1)),
      sheet: sheetIdx,
      zoneId: zoneId,
      w: w,
      h: h,
      targetX: typeof item.targetX === 'number' ? item.targetX : defTargetX,
      targetY: typeof item.targetY === 'number' ? item.targetY : defTargetY,
      zBase: typeof item.zBase === 'number' ? item.zBase : 50,
      tolRadius: typeof item.tolRadius === 'number' ? item.tolRadius : 75,
      isLarge: item.isLarge != null ? !!item.isLarge : (w >= 170 || h >= 170),
      isCat: !!item.isCat,
      renderKey: id,
      imageDataUrl: dataUrl,
      imageEl: item.imageEl || null
    };

    pack.stickers.push(def);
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
        w: Math.max(24, Math.min(360, Math.round(raw.w || 120))),
        h: Math.max(24, Math.min(360, Math.round(raw.h || 120))),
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
      stickers: normalizedStickers,
      art: createCustomPackArt(title, subtitle)
    };

    if (needsRepack || pack.sheets.length === 0) {
      repackCustomSheets(pack);
    }

    var tasks = normalizedStickers.map(function (st) {
      return hydrateImageSafe(st.imageDataUrl, st.w, st.h).then(function (imgEl) {
        st.imageEl = imgEl;
      });
    });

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
