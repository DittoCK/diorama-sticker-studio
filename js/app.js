(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var packCaches = {};
  var thumbCache = {};
  var rafStarted = false;
  var lastTs = 0;

  // Creator Studio draft state
  var creatorState = {
    draftPack: null,
    sourceImg: null,
    lastCut: null
  };

  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getRegisteredPacks() {
    var out = [];
    if (!SP.packs) return out;
    var order = ['town-corner-21', 'night-market-22', 'coastal-bookstore-23'];
    var seen = {};
    for (var i = 0; i < order.length; i++) {
      if (SP.packs[order[i]]) {
        out.push(SP.packs[order[i]]);
        seen[order[i]] = true;
      }
    }
    for (var k in SP.packs) {
      if (!seen[k] && SP.packs[k] && SP.packs[k].stickers) {
        out.push(SP.packs[k]);
      }
    }
    return out;
  }

  function ensurePackCache(pack, forceRebuild) {
    if (!pack) return null;
    if (!forceRebuild && packCaches[pack.id]) return packCaches[pack.id];
    packCaches[pack.id] = SP.StickerBaker.createPackCache(pack);
    return packCaches[pack.id];
  }

  function getSavedProgress(pack) {
    var total = (pack && pack.stickers) ? pack.stickers.length : 0;
    if (SP.active && SP.active.mode !== 'diy' && SP.active.pack && SP.active.pack.id === pack.id) {
      var st = SP.active.core.state;
      var zStats = [];
      try { zStats = SP.active.core.getZoneStats() || []; } catch (e) {}
      var awake = zStats.filter(function (z) { return z.awake; }).length;
      return {
        placed: Object.keys(st.placedMap || {}).length,
        total: total,
        awakeZones: awake,
        totalZones: (pack.zones || []).length
      };
    }
    if (typeof SP.getSavedProgress === 'function') {
      try {
        var r = SP.getSavedProgress(pack.id);
        if (r && typeof r.placed === 'number') {
          return {
            placed: r.placed,
            total: r.total || total,
            awakeZones: r.awakeZones || 0,
            totalZones: r.totalZones || (pack.zones || []).length
          };
        }
      } catch (e) {}
    }
    try {
      var raw =
        global.localStorage.getItem('sticker_platform_save_v2_' + pack.id) ||
        global.localStorage.getItem('sticker_platform_save_v1_' + pack.id);
      if (raw) {
        var data = JSON.parse(raw);
        var placedList = data.placedList || data.placed || [];
        var cnt = Array.isArray(placedList) ? placedList.length : Object.keys(placedList || {}).length;
        return { placed: cnt, total: total, awakeZones: 0, totalZones: (pack.zones || []).length };
      }
    } catch (e) {}
    return { placed: 0, total: total, awakeZones: 0, totalZones: (pack.zones || []).length };
  }

  function renderPackThumbnail(pack, targetCanvas) {
    if (!pack || !targetCanvas) return;
    var tw = 240;
    var th = 200;
    targetCanvas.width = tw;
    targetCanvas.height = th;
    var ctx = targetCanvas.getContext('2d');
    ctx.clearRect(0, 0, tw, th);

    // If cached thumbnail exists, blit immediately!
    if (thumbCache[pack.id]) {
      ctx.drawImage(thumbCache[pack.id], 0, 0, tw, th);
      return;
    }

    var off = document.createElement('canvas');
    off.width = tw;
    off.height = th;
    var octx = off.getContext('2d');

    if (packCaches[pack.id] && packCaches[pack.id].refCanvas) {
      var rc = packCaches[pack.id].refCanvas;
      octx.drawImage(rc, 0, 0, rc.width, Math.min(rc.height, rc.width * (th / tw)), 0, 0, tw, th);
    } else if (pack.art && pack.art.drawBaseScene) {
      var W = pack.worldW || 1200;
      var H = pack.worldH || 1620;
      var sc = tw / W;
      octx.save();
      octx.scale(sc, sc);
      try {
        pack.art.drawBaseScene(octx, W, H, 'matte', pack.defaultTime || 'day', 0, 0, 0, 'sunny');
      } catch (e) {}
      // Draw up to 18 representative large/hero stickers sorted by Y for crisp miniature book art!
      var list = (pack.stickers || []).slice().sort(function (a, b) {
        return ((b.w || 60) * (b.h || 60)) - ((a.w || 60) * (a.h || 60));
      }).slice(0, 18);
      list.sort(function (a, b) { return (a.targetY || 0) - (b.targetY || 0); });
      for (var i = 0; i < list.length; i++) {
        var def = list[i];
        octx.save();
        octx.translate((def.targetX || 600) - (def.w || 80) * 0.5, (def.targetY || 600) - (def.h || 80) * 0.5);
        try {
          if (def.imageEl && def.imageEl.complete) {
            octx.drawImage(def.imageEl, 0, 0, def.w || 80, def.h || 80);
          } else if (pack.art.drawStickerArt) {
            pack.art.drawStickerArt(octx, def);
          }
        } catch (e) {}
        octx.restore();
      }
      octx.restore();
    } else {
      octx.fillStyle = '#f5ecd9';
      octx.fillRect(0, 0, tw, th);
    }

    thumbCache[pack.id] = off;
    ctx.drawImage(off, 0, 0, tw, th);
  }

  function showLobbyToast(msg) {
    var el = document.getElementById('lobby-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showLobbyToast._tid);
    showLobbyToast._tid = global.setTimeout(function () {
      el.classList.add('hidden');
    }, 3200);
  }

  function setLobbyOpen(open) {
    var lobby = document.getElementById('studio-lobby');
    if (!lobby) return;
    if (open) {
      renderLobbyShelf();
      lobby.classList.remove('lobby-hidden');
    } else {
      lobby.classList.add('lobby-hidden');
    }
  }

  function renderLobbyShelf() {
    var shelf = document.getElementById('lobby-bookshelf');
    var diySelect = document.getElementById('diy-base-select');
    var closeBtn = document.getElementById('btn-lobby-close');
    if (!shelf) return;

    var packs = getRegisteredPacks();
    var activeId = SP.active && SP.active.pack ? SP.active.pack.id : null;
    if (closeBtn) closeBtn.classList.toggle('hidden', !SP.active);

    shelf.innerHTML = '';
    for (var i = 0; i < packs.length; i++) {
      (function (pk) {
        var prog = getSavedProgress(pk);
        var pct = prog.total > 0 ? Math.min(100, Math.round((prog.placed / prog.total) * 100)) : 0;
        var pal = pk.coverPalette || ['#f3a661', '#e06954', '#ffe8a8'];
        var book = document.createElement('article');
        book.className = 'pack-book' + (pk.id === activeId && SP.active && SP.active.mode !== 'diy' ? ' is-current' : '');
        book.style.setProperty('--cover-a', pal[0] || '#f3a661');
        book.style.setProperty('--cover-b', pal[1] || '#e06954');
        book.style.setProperty('--cover-c', pal[2] || '#ffe8a8');

        var badgeText = pk.badge || ((pk.stickers ? pk.stickers.length : 0) + ' 枚刀切贴纸');
        var ctaText = prog.placed > 0 ? '继续造景 →' : '开始撕贴 →';
        book.innerHTML =
          '<div class="book-spine" aria-hidden="true"></div>' +
          '<div class="book-cover">' +
            (pk.isCustom ? '<span class="book-custom-tag">自制包</span>' : '') +
            '<span class="book-badge">' + escapeHTML(badgeText) + '</span>' +
            '<div class="book-thumb"><canvas></canvas></div>' +
            '<div class="book-title">' + escapeHTML(pk.title || pk.id) + '</div>' +
            '<div class="book-sub">' + escapeHTML(pk.subtitle || '250×350mm 造景贴纸书') + '</div>' +
            '<div class="book-progress"><div class="book-progress-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="book-meta-row"><span>已贴 ' + prog.placed + ' / ' + prog.total + '</span><span>' + pct + '%</span></div>' +
            '<button class="book-play-btn" type="button">' + ctaText + '</button>' +
          '</div>';

        var thumbCanvas = book.querySelector('canvas');
        renderPackThumbnail(pk, thumbCanvas);

        book.addEventListener('click', function () {
          if (SP.Audio && SP.Audio.unlock) SP.Audio.unlock();
          if (SP.Audio && SP.Audio.playSheetFlip) SP.Audio.playSheetFlip();
          SP.loadSession({ packId: pk.id, mode: 'story' });
        });
        shelf.appendChild(book);
      })(packs[i]);
    }

    if (diySelect) {
      var prevVal = diySelect.value;
      diySelect.innerHTML = '';
      for (var j = 0; j < packs.length; j++) {
        var opt = document.createElement('option');
        opt.value = packs[j].id;
        opt.textContent = packs[j].title || packs[j].id;
        diySelect.appendChild(opt);
      }
      if (prevVal && SP.packs && SP.packs[prevVal]) diySelect.value = prevVal;
    }
  }

  function loadSession(opts) {
    opts = opts || {};
    var mode = opts.mode === 'diy' ? 'diy' : 'story';
    var packs = getRegisteredPacks();
    var packId = opts.packId || SP.defaultPackId || (packs[0] && packs[0].id);
    var pack = (SP.packs && SP.packs[packId]) || packs[0];
    if (!pack) {
      console.error('No sticker pack registered.');
      return null;
    }

    // 1. Cleanly tear down previous UI session so zero duplicate listeners ever accumulate!
    if (SP.active && SP.active.ui && typeof SP.active.ui.destroy === 'function') {
      SP.active.ui.destroy();
    }

    // 2. Bake/reuse pack caches (in DIY mode, ensure all packs are baked for cross-theme mixing!)
    var cache = ensurePackCache(pack, !!opts.forceRebuild);
    if (mode === 'diy') {
      for (var i = 0; i < packs.length; i++) {
        ensurePackCache(packs[i], false);
      }
    }

    // 3. Create Core Engine + UI Controller
    var core = SP.createCoreEngine(pack, cache, {
      mode: mode,
      allPacks: SP.packs,
      allCaches: packCaches
    });
    var ui = SP.createUIController(core, {
      mode: mode,
      allPacks: SP.packs,
      allCaches: packCaches
    });

    SP.active = {
      packId: pack.id,
      mode: mode,
      pack: pack,
      cache: cache,
      core: core,
      ui: ui
    };

    // 4. Sync Audio theme & weather cleanly
    if (SP.Audio) {
      if (SP.Audio.setTheme) SP.Audio.setTheme(pack.themeAudio || 'town');
      if (SP.Audio.setWeather) SP.Audio.setWeather(core.state.weather || 'sunny');
    }

    if (!opts.keepLobbyOpen) {
      setLobbyOpen(false);
    }

    if (!rafStarted) {
      rafStarted = true;
      global.requestAnimationFrame(mainLoop);
    }
    return SP.active;
  }

  function mainLoop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (SP.active && SP.active.core && SP.active.ui) {
      SP.active.core.update(dt);
      SP.active.ui.renderFrame(dt);
    }
    global.requestAnimationFrame(mainLoop);
  }

  // --- Creator Studio PET Sticker Workshop Controller ---
  function setupCreatorStudio() {
    var modal = document.getElementById('modal-creator');
    var titleInput = document.getElementById('creator-pack-title');
    var subInput = document.getElementById('creator-pack-subtitle');
    var dropzone = document.getElementById('creator-dropzone');
    var fileInput = document.getElementById('creator-file-input');
    var previewCanvas = document.getElementById('creator-preview-canvas');
    var previewStatus = document.getElementById('creator-preview-status');
    var nameInput = document.getElementById('creator-sticker-name');
    var bgModeSelect = document.getElementById('creator-bg-mode');
    var tolSlider = document.getElementById('creator-tolerance');
    var tolVal = document.getElementById('creator-tolerance-val');
    var btnAdd = document.getElementById('btn-creator-add');
    var countLabel = document.getElementById('creator-count-label');
    var listEl = document.getElementById('creator-sticker-list');
    var btnImportJson = document.getElementById('btn-creator-import-json');
    var btnExportJson = document.getElementById('btn-creator-export-json');
    var btnPlay = document.getElementById('btn-creator-play');
    var btnClear = document.getElementById('btn-creator-clear');
    var jsonFileInput = document.getElementById('input-import-pack-file');

    var modeSceneBtn = document.getElementById('creator-mode-scene');
    var modeSheetBtn = document.getElementById('creator-mode-sheet');
    var modeSingleBtn = document.getElementById('creator-mode-single');
    var detectTip = document.getElementById('creator-detect-tip');
    var sceneControls = document.getElementById('creator-scene-controls');
    var cutoutControls = document.getElementById('creator-cutout-controls');
    var slicePresetSelect = document.getElementById('creator-slice-preset');
    var cutStyleSelect = document.getElementById('creator-cut-style');
    var baseWatermarkCheck = document.getElementById('creator-base-watermark');
    var keepBackdropCheck = document.getElementById('creator-keep-backdrop');
    var backdropRow = document.getElementById('creator-backdrop-row');
    var autoOptionsRow = document.getElementById('creator-auto-options');
    var previewWrap = document.getElementById('creator-preview-wrap');
    var toolAutoBtn = document.getElementById('creator-tool-auto');
    var toolTapBtn = document.getElementById('creator-tool-tap');
    var toolLassoBtn = document.getElementById('creator-tool-lasso');

    if (!modal) return;

    creatorState.importMode = 'scene'; // 'scene' | 'sheet' | 'single'
    creatorState.sceneTool = 'auto';   // 'auto' | 'tap' | 'lasso'
    creatorState.analysis = null;
    creatorState.lastSegmentation = null;
    creatorState.previewImgRect = null;
    creatorState.lassoPoints = null;

    function ensureDraft() {
      if (!creatorState.draftPack && SP.Creator && SP.Creator.createCustomPack) {
        creatorState.draftPack = SP.Creator.createCustomPack(
          (titleInput && titleInput.value.trim()) || '我的专属造景包',
          (subInput && subInput.value.trim()) || '创作者工坊自制 PET 贴纸集'
        );
      }
      return creatorState.draftPack;
    }

    function updateAddButtonLabel() {
      if (!btnAdd) return;
      var pieces = (slicePresetSelect && Number(slicePresetSelect.value)) || 12;
      var algo = (cutStyleSelect && cutStyleSelect.value) || 'objects';
      if (creatorState.importMode === 'scene') {
        if (creatorState.sceneTool === 'tap') {
          btnAdd.textContent = '👆 请直接点击左侧图片里的物件抠出（或点此一键拆件）';
        } else if (creatorState.sceneTool === 'lasso') {
          btnAdd.textContent = '✂️ 请在左侧图片上画圈抠物件（或点此一键拆件）';
        } else if (algo === 'objects') {
          btnAdd.textContent = '🪄 一键智能拆出 ' + pieces + ' 枚轮廓物件贴纸';
        } else {
          btnAdd.textContent = '🧩 一键拆解为 ' + pieces + ' 枚咬合贴纸';
        }
      } else if (creatorState.importMode === 'sheet') {
        btnAdd.textContent = '✨ 自动识别并拆出全部贴纸';
      } else {
        btnAdd.textContent = '➕ 加入当前贴纸包';
      }
    }

    function setSceneTool(tool) {
      creatorState.sceneTool = (tool === 'tap' || tool === 'lasso') ? tool : 'auto';
      if (toolAutoBtn) toolAutoBtn.classList.toggle('active', creatorState.sceneTool === 'auto');
      if (toolTapBtn) toolTapBtn.classList.toggle('active', creatorState.sceneTool === 'tap');
      if (toolLassoBtn) toolLassoBtn.classList.toggle('active', creatorState.sceneTool === 'lasso');
      if (previewWrap) {
        previewWrap.classList.toggle('interactive', creatorState.importMode === 'scene' && creatorState.sceneTool !== 'auto');
      }
      if (autoOptionsRow) autoOptionsRow.classList.toggle('hidden', creatorState.sceneTool !== 'auto');
      if (backdropRow) {
        var algo = (cutStyleSelect && cutStyleSelect.value) || 'objects';
        backdropRow.classList.toggle('hidden', creatorState.sceneTool !== 'auto' || algo !== 'objects');
      }
      updateAddButtonLabel();
      if (creatorState.sourceImg) reprocessPreview();
    }

    function setImportMode(m) {
      creatorState.importMode = (m === 'sheet' || m === 'single') ? m : 'scene';
      if (modeSceneBtn) modeSceneBtn.classList.toggle('active', creatorState.importMode === 'scene');
      if (modeSheetBtn) modeSheetBtn.classList.toggle('active', creatorState.importMode === 'sheet');
      if (modeSingleBtn) modeSingleBtn.classList.toggle('active', creatorState.importMode === 'single');
      if (sceneControls) sceneControls.classList.toggle('hidden', creatorState.importMode !== 'scene');
      if (cutoutControls) cutoutControls.classList.toggle('hidden', creatorState.importMode === 'scene');
      if (previewWrap) {
        previewWrap.classList.toggle('interactive', creatorState.importMode === 'scene' && creatorState.sceneTool !== 'auto');
      }
      updateAddButtonLabel();
      if (creatorState.sourceImg) reprocessPreview();
    }

    function computePreviewRect(img) {
      var cw = previewCanvas.width;
      var ch = previewCanvas.height;
      var iw = (img && (img.naturalWidth || img.width)) || 200;
      var ih = (img && (img.naturalHeight || img.height)) || 200;
      var pad = 10;
      var sc = Math.min((cw - pad * 2) / Math.max(1, iw), (ch - pad * 2) / Math.max(1, ih));
      var dw = iw * sc;
      var dh = ih * sc;
      var dx = (cw - dw) * 0.5;
      var dy = (ch - dh) * 0.5;
      return { dx: dx, dy: dy, dw: dw, dh: dh, iw: iw, ih: ih };
    }

    function drawInteractiveManualPreview(img, lassoPts) {
      if (!previewCanvas || !img) return;
      var ctx = previewCanvas.getContext('2d');
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      var r = computePreviewRect(img);
      creatorState.previewImgRect = r;
      var draft = ensureDraft();

      // If user has already cut manual objects, show the live diorama base card (with extracted spots turned to sepia line-art!)
      if (draft && draft.baseImageEl && draft.baseImageIsDiorama && draft.stickers && draft.stickers.length) {
        ctx.drawImage(draft.baseImageEl, r.dx, r.dy, r.dw, r.dh);
        // Highlight already-cut stickers with crisp mint outline & numbers!
        var artRect = draft.baseImageRect || SP.Creator.computeArtRect(img, 1200, 1620);
        for (var i = 0; i < draft.stickers.length; i++) {
          var st = draft.stickers[i];
          var ws = st.worldScale || 1;
          var rx = r.dx + ((st.targetX - artRect.x) / Math.max(1, artRect.w)) * r.dw;
          var ry = r.dy + ((st.targetY - artRect.y) / Math.max(1, artRect.h)) * r.dh;
          var rw = ((st.w * ws) / Math.max(1, artRect.w)) * r.dw;
          var rh = ((st.h * ws) / Math.max(1, artRect.h)) * r.dh;
          ctx.save();
          ctx.strokeStyle = 'rgba(126, 224, 186, 0.9)';
          ctx.lineWidth = 1.5;
          if (ctx.setLineDash) ctx.setLineDash([4, 3]);
          ctx.strokeRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh);
          ctx.restore();
          ctx.fillStyle = 'rgba(26, 158, 108, 0.92)';
          ctx.beginPath();
          ctx.arc(rx, ry, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(i + 1 < 10 ? ('0' + (i + 1)) : String(i + 1), rx, ry + 0.5);
        }
      } else {
        ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);
      }

      // Active freehand lasso path while dragging!
      if (lassoPts && lassoPts.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r.dx + lassoPts[0].x * r.dw, r.dy + lassoPts[0].y * r.dh);
        for (var k = 1; k < lassoPts.length; k++) {
          ctx.lineTo(r.dx + lassoPts[k].x * r.dw, r.dy + lassoPts[k].y * r.dh);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 224, 128, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#ffe58c';
        ctx.lineWidth = 2.2;
        if (ctx.setLineDash) ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      }

      previewStatus.textContent = creatorState.sceneTool === 'tap'
        ? '👆 直接点击图片上的任意房子/花树即可抠成贴纸！'
        : '✂️ 按住鼠标在图片上画圈，松手即可抠出该物件！';
    }

    function drawObjectSegmentationPreview(img, seg) {
      if (!previewCanvas || !img || !seg) return;
      var ctx = previewCanvas.getContext('2d');
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      var r = computePreviewRect(img);
      creatorState.previewImgRect = r;

      // Show the actual Diorama Base Card (soft backdrop + hand-drawn sepia line-art) right in preview!
      if (seg.baseImageEl) {
        ctx.drawImage(seg.baseImageEl, r.dx, r.dy, r.dw, r.dh);
      } else {
        ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);
      }

      // Draw crisp organic object contour borders from segmentation labels (NO square grid!)
      if (seg.labels && seg.maskW && seg.maskH) {
        var mw = seg.maskW, mh = seg.maskH;
        var edgeC = document.createElement('canvas');
        edgeC.width = mw;
        edgeC.height = mh;
        var ectx = edgeC.getContext('2d');
        var ed = ectx.createImageData(mw, mh);
        var d = ed.data;
        var lb = seg.labels;
        for (var y = 0; y < mh; y++) {
          for (var x = 0; x < mw; x++) {
            var p = y * mw + x;
            var v = lb[p];
            if (v < 0) continue;
            var isBorder =
              (x > 0 && lb[p - 1] !== v) ||
              (x + 1 < mw && lb[p + 1] !== v) ||
              (y > 0 && lb[p - mw] !== v) ||
              (y + 1 < mh && lb[p + mw] !== v);
            var o = p * 4;
            if (isBorder) {
              d[o] = 255; d[o + 1] = 232; d[o + 2] = 152; d[o + 3] = 235;
            } else {
              // Very subtle warm hue tint per extracted object so users distinguish every contoured piece!
              var huePick = Math.abs(v) % 5;
              d[o] = huePick === 0 ? 255 : (huePick === 1 ? 150 : (huePick === 2 ? 255 : (huePick === 3 ? 160 : 245)));
              d[o + 1] = huePick === 0 ? 190 : (huePick === 1 ? 225 : (huePick === 2 ? 226 : (huePick === 3 ? 210 : 175)));
              d[o + 2] = huePick === 0 ? 130 : (huePick === 1 ? 200 : (huePick === 2 ? 140 : (huePick === 3 ? 255 : 210)));
              d[o + 3] = 48;
            }
          }
        }
        ectx.putImageData(ed, 0, 0);
        ctx.drawImage(edgeC, r.dx, r.dy, r.dw, r.dh);
      }

      // Draw crisp step-number pills at each real object's center!
      var artRect = seg.artRect;
      for (var i = 0; i < seg.stickers.length; i++) {
        var st = seg.stickers[i];
        var cx = r.dx + ((st.targetX - artRect.x) / Math.max(1, artRect.w)) * r.dw;
        var cy = r.dy + ((st.targetY - artRect.y) / Math.max(1, artRect.h)) * r.dh;
        ctx.fillStyle = 'rgba(34, 22, 16, 0.86)';
        ctx.strokeStyle = 'rgba(255, 228, 150, 0.92)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe9a8';
        ctx.font = '800 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(i + 1 < 10 ? ('0' + (i + 1)) : String(i + 1), cx, cy + 0.5);
      }

      previewStatus.textContent = '🪄 轮廓智能拆件 · 共 ' + seg.stickers.length + ' 枚物件 + 手绘线稿底卡';
    }

    function drawSceneSlicePreview(img) {
      if (!previewCanvas || !img) return;
      var ctx = previewCanvas.getContext('2d');
      var cw = previewCanvas.width;
      var ch = previewCanvas.height;
      ctx.clearRect(0, 0, cw, ch);

      var r = computePreviewRect(img);
      creatorState.previewImgRect = r;
      ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);

      var pieces = (slicePresetSelect && Number(slicePresetSelect.value)) || 12;
      var grid = SP.Creator.resolveSceneGrid(pieces, r.iw / Math.max(1, r.ih));
      var cols = grid.cols, rows = grid.rows;
      var cellW = r.dw / cols, cellH = r.dh / rows;

      ctx.save();
      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          var idx = rr * cols + cc + 1;
          var x0 = r.dx + cc * cellW;
          var y0 = r.dy + rr * cellH;
          SP.Creator.traceTilePath(ctx, x0, y0, cellW, cellH, rr, cc, rows, cols, 'puzzle', 0, 0);
          ctx.strokeStyle = 'rgba(255, 245, 210, 0.92)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          var cx = x0 + cellW * 0.5;
          var cy = y0 + cellH * 0.5;
          ctx.fillStyle = 'rgba(32, 22, 16, 0.78)';
          ctx.beginPath();
          ctx.arc(cx, cy, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe59c';
          ctx.font = '800 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(idx < 10 ? ('0' + idx) : String(idx), cx, cy + 0.5);
        }
      }
      ctx.restore();

      previewStatus.textContent = '🧩 咬合波浪预览 · ' + cols + '×' + rows + ' = ' + (cols * rows) + ' 枚';
    }

    function drawDieCutPreview(cut) {
      if (!previewCanvas) return;
      var ctx = previewCanvas.getContext('2d');
      var cw = previewCanvas.width;
      var ch = previewCanvas.height;
      ctx.clearRect(0, 0, cw, ch);
      if (!cut || !cut.imageEl) return;

      var pad = 22;
      var sc = Math.min((cw - pad * 2) / Math.max(1, cut.w), (ch - pad * 2) / Math.max(1, cut.h));
      var dw = cut.w * sc;
      var dh = cut.h * sc;
      var dx = (cw - dw) * 0.5;
      var dy = (ch - dh) * 0.5;

      // Simulated translucent clear-PET die-cut outline preview
      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.92)';
      ctx.shadowBlur = 0;
      for (var a = 0; a < 12; a++) {
        var ang = (a / 12) * Math.PI * 2;
        ctx.shadowOffsetX = Math.cos(ang) * 3.2;
        ctx.shadowOffsetY = Math.sin(ang) * 3.2;
        ctx.drawImage(cut.imageEl, dx, dy, dw, dh);
      }
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(cut.imageEl, dx, dy, dw, dh);
      ctx.restore();
    }

    function reprocessPreview() {
      if (!creatorState.sourceImg || !SP.Creator) return;
      updateAddButtonLabel();

      if (creatorState.importMode === 'scene') {
        creatorState.lastCut = null;
        if (creatorState.sceneTool === 'tap' || creatorState.sceneTool === 'lasso') {
          drawInteractiveManualPreview(creatorState.sourceImg, creatorState.lassoPoints);
          return;
        }
        var algo = (cutStyleSelect && cutStyleSelect.value) || 'objects';
        if (backdropRow) backdropRow.classList.toggle('hidden', algo !== 'objects');
        if (algo === 'objects' && SP.Creator.segmentSceneIntoObjects) {
          var count = (slicePresetSelect && Number(slicePresetSelect.value)) || 12;
          var keepBg = !keepBackdropCheck || keepBackdropCheck.checked;
          var lineArt = !baseWatermarkCheck || baseWatermarkCheck.checked;
          var seg = SP.Creator.segmentSceneIntoObjects(creatorState.sourceImg, {
            objectCount: count,
            keepBackdrop: keepBg,
            includeWatermark: lineArt,
            baseName: (nameInput && nameInput.value.trim()) || '造景物件'
          });
          creatorState.lastSegmentation = seg;
          drawObjectSegmentationPreview(creatorState.sourceImg, seg);
        } else {
          creatorState.lastSegmentation = null;
          drawSceneSlicePreview(creatorState.sourceImg);
        }
        return;
      }

      var tol = Number(tolSlider.value) || 34;
      tolVal.textContent = String(tol);
      var cut = SP.Creator.removeBackgroundFromImage(creatorState.sourceImg, {
        tolerance: tol,
        feather: true,
        mode: bgModeSelect.value || 'corners'
      });
      creatorState.lastCut = cut;
      if (cut && cut.imageEl) {
        if (cut.imageEl.complete !== false) {
          drawDieCutPreview(cut);
        } else {
          cut.imageEl.onload = function () { drawDieCutPreview(cut); };
        }
        if (creatorState.importMode === 'sheet') {
          var est = (creatorState.analysis && creatorState.analysis.islands) || 2;
          previewStatus.textContent = '✨ 素材表预览 · 预计拆出约 ' + est + ' 枚独立贴纸';
        } else {
          previewStatus.textContent = '🖼️ 单枚 PET 预览 · ' + Math.round(cut.w) + '×' + Math.round(cut.h) + 'px';
        }
      }
    }

    function commitCurrentSourceToDraft(silentToast) {
      if (!creatorState.sourceImg || !SP.Creator) return 0;
      var draft = ensureDraft();
      draft.title = titleInput.value.trim() || '我的专属造景包';
      draft.subtitle = subInput.value.trim() || '创作者工坊自制 PET 贴纸集';
      var baseName = nameInput.value.trim() || draft.title || '原创贴纸';

      if (creatorState.importMode === 'scene') {
        var algo = (cutStyleSelect && cutStyleSelect.value) || 'objects';
        var pieces = (slicePresetSelect && Number(slicePresetSelect.value)) || 12;
        var wantLineArt = !baseWatermarkCheck || baseWatermarkCheck.checked;
        var keepBg = !keepBackdropCheck || keepBackdropCheck.checked;

        if (algo === 'objects' && SP.Creator.segmentSceneIntoObjects) {
          var seg = creatorState.lastSegmentation || SP.Creator.segmentSceneIntoObjects(creatorState.sourceImg, {
            objectCount: pieces,
            keepBackdrop: keepBg,
            includeWatermark: wantLineArt,
            baseName: baseName
          });
          draft.stickers = [];
          draft.baseImageDataUrl = seg.baseImageDataUrl || '';
          draft.baseImageRect = seg.artRect || null;
          draft.baseImageEl = seg.baseImageEl || null;
          draft.baseImageIsDiorama = true;
          draft.subtitle = '边缘轮廓智能造景 · ' + seg.stickers.length + ' 枚独立物件 + 手绘线稿底卡';
          if (subInput) subInput.value = draft.subtitle;
          for (var oi = 0; oi < seg.stickers.length; oi++) {
            SP.Creator.addStickerToCustomPack(draft, seg.stickers[oi]);
          }
          renderDraftList();
          if (!silentToast) {
            showLobbyToast('🪄 已按真实轮廓拆出 ' + seg.stickers.length + ' 枚物件贴纸 + 手绘线稿底卡！点右下角立即开贴');
          }
          return seg.stickers.length;
        }

        var sliced = SP.Creator.sliceSceneIntoInterlockingStickers(creatorState.sourceImg, {
          pieceCount: pieces,
          cutStyle: 'puzzle',
          baseName: baseName,
          includeWatermark: wantLineArt
        });
        draft.stickers = [];
        draft.baseImageDataUrl = sliced.baseImageDataUrl || '';
        draft.baseImageRect = sliced.artRect || null;
        draft.baseImageEl = sliced.baseImageEl || null;
        draft.baseImageIsDiorama = false;
        draft.subtitle = sliced.cols + '×' + sliced.rows + ' 咬合切片造景 · ' + sliced.stickers.length + ' 枚 PET 贴纸';
        if (subInput) subInput.value = draft.subtitle;
        for (var i = 0; i < sliced.stickers.length; i++) {
          SP.Creator.addStickerToCustomPack(draft, sliced.stickers[i]);
        }
        renderDraftList();
        if (!silentToast) {
          showLobbyToast('🧩 已拆解为 ' + sliced.stickers.length + ' 枚咬合贴纸，点右下角立即开贴！');
        }
        return sliced.stickers.length;
      }

      if (creatorState.importMode === 'sheet') {
        var items = SP.Creator.splitStickerSheetAuto(creatorState.sourceImg, {
          tolerance: Number(tolSlider.value) || 34,
          mode: bgModeSelect.value || 'corners',
          baseName: baseName
        });
        for (var k = 0; k < items.length; k++) {
          SP.Creator.addStickerToCustomPack(draft, items[k]);
        }
        renderDraftList();
        if (!silentToast) {
          showLobbyToast('✨ 已从素材表自动拆出 ' + items.length + ' 枚独立 PET 贴纸！');
        }
        return items.length;
      }

      // Single isolated sticker mode
      if (!creatorState.lastCut) reprocessPreview();
      if (!creatorState.lastCut) return 0;
      SP.Creator.addStickerToCustomPack(draft, {
        name: nameInput.value.trim() || ('自制贴纸 #' + ((draft.stickers ? draft.stickers.length : 0) + 1)),
        imageDataUrl: creatorState.lastCut.dataUrl,
        imageEl: creatorState.lastCut.imageEl,
        w: creatorState.lastCut.w,
        h: creatorState.lastCut.h
      });
      renderDraftList();
      if (!silentToast) {
        showLobbyToast('✨ 已加入贴纸包！可继续拖入下一张或立即开玩');
      }
      return 1;
    }

    function addManualCutObjectToDraft(obj, labelPrefix) {
      if (!obj || !creatorState.sourceImg) return;
      var draft = ensureDraft();
      var idx = (draft.stickers ? draft.stickers.length : 0) + 1;
      var numS = idx < 10 ? ('0' + idx) : String(idx);
      var baseName = (nameInput && nameInput.value.trim()) || labelPrefix || '手抠物件';
      SP.Creator.addStickerToCustomPack(draft, {
        name: baseName + ' #' + numS,
        w: obj.w,
        h: obj.h,
        worldScale: obj.worldScale,
        targetX: obj.targetX,
        targetY: obj.targetY,
        zBase: 20 + idx,
        tolRadius: obj.tolRadius,
        isLarge: false,
        dataUrl: obj.dataUrl,
        imageEl: obj.imageEl
      });
      // Rebuild diorama base card so ONLY the manually cut objects turn into warm sepia line-art blanks!
      if (SP.Creator.rebuildDioramaBaseCardForStickers) {
        var lineArt = !baseWatermarkCheck || baseWatermarkCheck.checked;
        var baseCard = SP.Creator.rebuildDioramaBaseCardForStickers(
          creatorState.sourceImg,
          draft.stickers,
          obj.artRect,
          { lineArt: lineArt }
        );
        draft.baseImageDataUrl = baseCard.dataUrl;
        draft.baseImageEl = baseCard.canvas;
        draft.baseImageRect = obj.artRect;
        draft.baseImageIsDiorama = true;
      }
      draft.subtitle = '手抠造景贴纸 · ' + draft.stickers.length + ' 枚物件 + 原画线稿底卡';
      if (subInput) subInput.value = draft.subtitle;
      renderDraftList();
      drawInteractiveManualPreview(creatorState.sourceImg, null);
    }

    // Interactive pointer handlers on #creator-preview-canvas for 👆 点选抠件 & ✂️ 自由套索圈选!
    function getNormalizedPreviewPoint(e) {
      var r = creatorState.previewImgRect;
      if (!r || !previewCanvas) return null;
      var rect = previewCanvas.getBoundingClientRect();
      var cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * previewCanvas.width;
      var cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * previewCanvas.height;
      var nx = (cx - r.dx) / Math.max(1, r.dw);
      var ny = (cy - r.dy) / Math.max(1, r.dh);
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
      return { x: nx, y: ny };
    }

    if (previewCanvas) {
      var lassoActiveId = null;
      previewCanvas.addEventListener('pointerdown', function (e) {
        if (creatorState.importMode !== 'scene' || !creatorState.sourceImg) return;
        if (creatorState.sceneTool === 'auto') return;
        var pt = getNormalizedPreviewPoint(e);
        if (!pt) return;
        e.preventDefault();
        if (creatorState.sceneTool === 'tap') {
          var picked = SP.Creator.extractObjectAtPoint(creatorState.sourceImg, pt.x, pt.y, { tolerance: 42 });
          if (picked) {
            addManualCutObjectToDraft(picked, '点选物件');
            showLobbyToast('👆 已沿着边缘抠出 1 枚物件贴纸！可继续点选下一个，或直接开贴');
          } else {
            showLobbyToast('⚠️ 该点区域过小，换个物件位置试试，或切到 ✂️ 套索圈选');
          }
        } else if (creatorState.sceneTool === 'lasso') {
          lassoActiveId = e.pointerId;
          try { previewCanvas.setPointerCapture(e.pointerId); } catch (err) {}
          creatorState.lassoPoints = [pt];
          drawInteractiveManualPreview(creatorState.sourceImg, creatorState.lassoPoints);
        }
      });
      previewCanvas.addEventListener('pointermove', function (e) {
        if (lassoActiveId !== e.pointerId || !creatorState.lassoPoints) return;
        var pt = getNormalizedPreviewPoint(e);
        if (!pt) return;
        var last = creatorState.lassoPoints[creatorState.lassoPoints.length - 1];
        if (Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.012) {
          creatorState.lassoPoints.push(pt);
          drawInteractiveManualPreview(creatorState.sourceImg, creatorState.lassoPoints);
        }
      });
      function finishLasso(e) {
        if (lassoActiveId !== e.pointerId) return;
        lassoActiveId = null;
        var pts = creatorState.lassoPoints;
        creatorState.lassoPoints = null;
        if (pts && pts.length >= 5) {
          var cutObj = SP.Creator.extractObjectFromLasso(creatorState.sourceImg, pts);
          if (cutObj) {
            addManualCutObjectToDraft(cutObj, '圈选物件');
            showLobbyToast('✂️ 已圈选抠出 1 枚物件贴纸！可继续圈选下一个，或直接开贴');
            return;
          }
        }
        drawInteractiveManualPreview(creatorState.sourceImg, null);
      }
      previewCanvas.addEventListener('pointerup', finishLasso);
      previewCanvas.addEventListener('pointercancel', finishLasso);
    }

    function renderDraftList() {
      var draft = ensureDraft();
      var list = (draft && draft.stickers) ? draft.stickers : [];
      countLabel.textContent = list.length + ' 枚贴纸';
      listEl.innerHTML = '';
      if (!list.length) {
        listEl.innerHTML = '<div class="creator-empty">还没有添加贴纸哦，先从左侧拖入图片吧！</div>';
        return;
      }
      for (var i = 0; i < list.length; i++) {
        (function (st) {
          var card = document.createElement('div');
          card.className = 'creator-item';
          card.innerHTML =
            '<button class="creator-item-del" type="button" title="移除">✕</button>' +
            '<img src="' + (st.imageDataUrl || '') + '" alt="' + escapeHTML(st.name || '') + '" />' +
            '<span class="creator-item-name">' + escapeHTML(st.name || st.id) + '</span>';
          card.querySelector('.creator-item-del').addEventListener('click', function () {
            if (SP.Creator && SP.Creator.removeStickerFromCustomPack) {
              SP.Creator.removeStickerFromCustomPack(draft, st.id);
              if (creatorState.sourceImg && draft.baseImageIsDiorama && SP.Creator.rebuildDioramaBaseCardForStickers) {
                var bc = SP.Creator.rebuildDioramaBaseCardForStickers(
                  creatorState.sourceImg,
                  draft.stickers,
                  draft.baseImageRect,
                  { lineArt: !baseWatermarkCheck || baseWatermarkCheck.checked }
                );
                draft.baseImageDataUrl = bc.dataUrl;
                draft.baseImageEl = bc.canvas;
                if (creatorState.sceneTool !== 'auto') drawInteractiveManualPreview(creatorState.sourceImg, null);
              }
              renderDraftList();
            }
          });
          listEl.appendChild(card);
        })(list[i]);
      }
    }

    function handleImageFiles(files) {
      if (!files || !files.length || !SP.Creator) return;
      var arr = Array.prototype.slice.call(files);
      var batchAutoAdd = arr.length > 1;
      arr.forEach(function (file, idx) {
        if (!file.type || file.type.indexOf('image/') !== 0) return;
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var baseName = (file.name || '自定义贴纸').replace(/\.[^.]+$/, '');
            creatorState.sourceImg = img;
            creatorState.lastSegmentation = null;
            nameInput.value = baseName;
            if (!batchAutoAdd && titleInput && (!titleInput.value.trim() || titleInput.value.trim() === '我的专属造景包')) {
              titleInput.value = baseName;
            }

            if (batchAutoAdd) {
              setImportMode('single');
              var anMulti = SP.Creator.analyzeUploadedImage ? SP.Creator.analyzeUploadedImage(img) : null;
              if (anMulti && anMulti.kind === 'scene' && bgModeSelect) bgModeSelect.value = 'none';
              reprocessPreview();
              if (creatorState.lastCut) {
                var draft = ensureDraft();
                SP.Creator.addStickerToCustomPack(draft, {
                  name: baseName,
                  imageDataUrl: creatorState.lastCut.dataUrl,
                  imageEl: creatorState.lastCut.imageEl,
                  w: creatorState.lastCut.w,
                  h: creatorState.lastCut.h
                });
                renderDraftList();
                if (idx === arr.length - 1) {
                  showLobbyToast('✂️ 已批量加入 ' + arr.length + ' 枚 PET 贴纸！');
                }
              }
              return;
            }

            // Single file dropped -> run Smart Image Classifier to pick the ideal workflow automatically!
            var info = SP.Creator.analyzeUploadedImage ? SP.Creator.analyzeUploadedImage(img) : { kind: 'scene', islands: 1 };
            creatorState.analysis = info;
            if (info.kind === 'scene') {
              if (bgModeSelect) bgModeSelect.value = 'none';
              if (cutStyleSelect) cutStyleSelect.value = 'objects';
              creatorState.sceneTool = 'auto';
              setImportMode('scene');
              setSceneTool('auto');
              if (detectTip) {
                detectTip.classList.remove('hidden');
                detectTip.textContent = '🪄 识别为完整插画：已按真实物体边缘拆件（非拼图！）+ 背景留在手绘线稿底卡；也可切👆点选或✂️套索精准手抠！';
              }
            } else if (info.kind === 'sheet') {
              if (bgModeSelect) bgModeSelect.value = info.transparentRatio >= 0.14 ? 'none' : 'corners';
              setImportMode('sheet');
              if (detectTip) {
                detectTip.classList.remove('hidden');
                detectTip.textContent = '✨ 识别为多图素材表（约 ' + info.islands + ' 个独立元素）：点下方按钮一键自动拆出全部贴纸！';
              }
            } else {
              if (bgModeSelect) bgModeSelect.value = info.transparentRatio >= 0.14 ? 'none' : 'corners';
              setImportMode('single');
              if (detectTip) {
                detectTip.classList.remove('hidden');
                detectTip.textContent = '🖼️ 识别为单枚独立素材：已自动优化去背，也可切到【🪄 智能拆物件造景】按轮廓拆件！';
              }
            }
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    dropzone.addEventListener('click', function () { fileInput.click(); });
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', function () { dropzone.classList.remove('drag-over'); });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files) handleImageFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files.length) handleImageFiles(fileInput.files);
      fileInput.value = '';
    });

    if (modeSceneBtn) modeSceneBtn.addEventListener('click', function () { setImportMode('scene'); });
    if (modeSheetBtn) modeSheetBtn.addEventListener('click', function () { setImportMode('sheet'); });
    if (modeSingleBtn) modeSingleBtn.addEventListener('click', function () { setImportMode('single'); });
    if (toolAutoBtn) toolAutoBtn.addEventListener('click', function () { setSceneTool('auto'); });
    if (toolTapBtn) toolTapBtn.addEventListener('click', function () { setSceneTool('tap'); });
    if (toolLassoBtn) toolLassoBtn.addEventListener('click', function () { setSceneTool('lasso'); });
    if (slicePresetSelect) slicePresetSelect.addEventListener('change', function () { creatorState.lastSegmentation = null; reprocessPreview(); });
    if (cutStyleSelect) cutStyleSelect.addEventListener('change', function () { creatorState.lastSegmentation = null; reprocessPreview(); });
    if (keepBackdropCheck) keepBackdropCheck.addEventListener('change', function () { creatorState.lastSegmentation = null; reprocessPreview(); });
    if (baseWatermarkCheck) baseWatermarkCheck.addEventListener('change', function () { creatorState.lastSegmentation = null; reprocessPreview(); });

    bgModeSelect.addEventListener('change', reprocessPreview);
    tolSlider.addEventListener('input', reprocessPreview);

    btnAdd.addEventListener('click', function () {
      if (!creatorState.sourceImg || !SP.Creator) {
        showLobbyToast('请先拖入或选择一张图片素材');
        return;
      }
      commitCurrentSourceToDraft(false);
    });

    if (btnClear) {
      btnClear.addEventListener('click', function () {
        var draft = ensureDraft();
        draft.stickers = [];
        draft.baseImageDataUrl = '';
        draft.baseImageRect = null;
        draft.baseImageEl = null;
        draft.baseImageIsDiorama = false;
        renderDraftList();
        if (creatorState.sourceImg && creatorState.sceneTool !== 'auto') {
          drawInteractiveManualPreview(creatorState.sourceImg, null);
        }
        showLobbyToast('🧹 已清空当前贴纸包列表');
      });
    }

    btnExportJson.addEventListener('click', function () {
      var draft = ensureDraft();
      if ((!draft || !draft.stickers || !draft.stickers.length) && creatorState.sourceImg) {
        commitCurrentSourceToDraft(true);
      }
      if (!draft || !draft.stickers || !draft.stickers.length) {
        showLobbyToast('贴纸包还是空的，先上传图片吧！');
        return;
      }
      draft.title = titleInput.value.trim() || '我的专属造景包';
      draft.subtitle = subInput.value.trim() || '创作者工坊自制 PET 贴纸集';
      var jsonStr = SP.Creator.exportPackJSON(draft);
      var blob = new Blob([jsonStr], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = (draft.title || 'custom-pack') + '.stickerpack.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      global.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      showLobbyToast('💾 已导出 .stickerpack.json 贴纸包文件！');
    });

    btnImportJson.addEventListener('click', function () {
      if (jsonFileInput) jsonFileInput.click();
    });

    btnPlay.addEventListener('click', function () {
      var draft = ensureDraft();
      // Zero-friction 1-click flow: if user uploaded a photo and directly clicks Play, auto-extract objects!
      if ((!draft || !draft.stickers || !draft.stickers.length) && creatorState.sourceImg) {
        commitCurrentSourceToDraft(true);
      }
      if (!draft || !draft.stickers || !draft.stickers.length) {
        showLobbyToast('请先上传一张图片或导入贴纸包再开玩哦！');
        return;
      }
      draft.title = titleInput.value.trim() || '我的专属造景包';
      draft.subtitle = subInput.value.trim() || '创作者工坊自制 PET 贴纸集';
      draft.isCustom = true;
      var jsonStr = SP.Creator.exportPackJSON(draft);
      Promise.resolve(SP.Creator.importPackJSON(jsonStr)).then(function (hydrated) {
        var target = hydrated || draft;
        target.isCustom = true;
        delete packCaches[target.id];
        delete thumbCache[target.id];
        modal.classList.add('hidden');
        renderLobbyShelf();
        SP.loadSession({ packId: target.id, mode: 'story', forceRebuild: true });
        if (SP.active && SP.active.core) {
          for (var ws = 0; ws < (target.sheets || []).length; ws++) {
            SP.active.core.completeWastePeel(ws, true);
          }
        }
        if (SP.active && SP.active.ui) {
          SP.active.ui.showToast('🚀 「' + target.title + '」（' + target.stickers.length + ' 枚轮廓物件）已上架，对照手绘线稿贴上即上色！', true);
        }
      });
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.add('hidden');
    });
    var closeBtn = modal.querySelector('[data-close-modal="modal-creator"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () { modal.classList.add('hidden'); });
    }

    setImportMode('scene');
    setSceneTool('auto');

    SP.openCreatorModal = function () {
      ensureDraft();
      renderDraftList();
      modal.classList.remove('hidden');
    };
  }

  function setupLobbyBindings() {
    var btnLobby = document.getElementById('btn-lobby');
    var btnLobbyClose = document.getElementById('btn-lobby-close');
    var btnLobbyImport = document.getElementById('btn-lobby-import');
    var btnLobbyImportCard = document.getElementById('btn-lobby-import-card');
    var btnEnterDiy = document.getElementById('btn-enter-diy');
    var btnOpenCreator = document.getElementById('btn-open-creator');
    var diySelect = document.getElementById('diy-base-select');
    var jsonFileInput = document.getElementById('input-import-pack-file');

    if (btnLobby) {
      btnLobby.addEventListener('click', function () {
        if (SP.Audio && SP.Audio.playSheetFlip) SP.Audio.playSheetFlip();
        setLobbyOpen(true);
      });
    }
    if (btnLobbyClose) {
      btnLobbyClose.addEventListener('click', function () { setLobbyOpen(false); });
    }
    if (btnEnterDiy) {
      btnEnterDiy.addEventListener('click', function () {
        if (SP.Audio && SP.Audio.unlock) SP.Audio.unlock();
        var baseId = (diySelect && diySelect.value) || SP.defaultPackId;
        SP.loadSession({ packId: baseId, mode: 'diy' });
        if (SP.active && SP.active.ui) {
          SP.active.ui.showToast('🎨 已进入跨主题 DIY 自由混搭沙盒！全库 320+ 贴纸无限复用', true);
        }
      });
    }
    if (btnOpenCreator) {
      btnOpenCreator.addEventListener('click', function () {
        if (SP.openCreatorModal) SP.openCreatorModal();
      });
    }
    function triggerImportJson() {
      if (jsonFileInput) jsonFileInput.click();
    }
    if (btnLobbyImport) btnLobbyImport.addEventListener('click', triggerImportJson);
    if (btnLobbyImportCard) btnLobbyImportCard.addEventListener('click', triggerImportJson);

    if (jsonFileInput) {
      jsonFileInput.addEventListener('change', function () {
        var file = jsonFileInput.files && jsonFileInput.files[0];
        jsonFileInput.value = '';
        if (!file || !SP.Creator || !SP.Creator.importPackJSON) return;
        var reader = new FileReader();
        reader.onload = function () {
          Promise.resolve(SP.Creator.importPackJSON(String(reader.result || ''))).then(function (imported) {
            if (!imported) {
              showLobbyToast('⚠️ 贴纸包格式无效，请检查 .stickerpack.json 文件');
              return;
            }
            imported.isCustom = true;
            delete packCaches[imported.id];
            delete thumbCache[imported.id];
            var cm = document.getElementById('modal-creator');
            if (cm) cm.classList.add('hidden');
            renderLobbyShelf();
            SP.loadSession({ packId: imported.id, mode: 'story', forceRebuild: true });
            if (SP.active && SP.active.ui) {
              SP.active.ui.showToast('📥 已导入贴纸包「' + imported.title + '」并立即开贴！', true);
            }
          }).catch(function () {
            showLobbyToast('⚠️ 导入失败，请确认是有效的 .stickerpack.json 文件');
          });
        };
        reader.readAsText(file);
      });
    }
  }

  function bootstrap() {
    var notice = document.getElementById('js-blocked-notice');
    if (notice) notice.style.display = 'none';

    setupCreatorStudio();
    setupLobbyBindings();

    // Hydrate any user-saved custom packs before rendering the 3D Bookshelf Lobby
    var ready = (SP.Creator && typeof SP.Creator.loadSavedCustomPacks === 'function')
      ? Promise.resolve(SP.Creator.loadSavedCustomPacks()).catch(function () {})
      : Promise.resolve();

    ready.then(function () {
      var packs = getRegisteredPacks();
      if (!packs.length) {
        console.error('No sticker pack registered.');
        return;
      }
      // Boot default pack underneath so canvas is live immediately, while displaying the 3D Bookshelf Lobby!
      SP.loadSession({ packId: SP.defaultPackId || packs[0].id, mode: 'story', keepLobbyOpen: true });
      renderLobbyShelf();
    });
  }

  SP.loadSession = loadSession;
  SP.openLobby = function () { setLobbyOpen(true); };
  SP.closeLobby = function () { setLobbyOpen(false); };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
