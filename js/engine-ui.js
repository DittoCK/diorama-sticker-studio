(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var FINISH_ORDER = ['gloss', 'holo', 'washi', 'foil'];
  var FINISH_META = {
    gloss: { icon: '💎', label: '特油亮膜', toast: '💎 已切换【特油亮膜】工艺：倾斜可见 UV 镜面流光' },
    holo: { icon: '🌈', label: '全息镭射', toast: '🌈 已切换【全息镭射】工艺：移动视角泛起幻彩光带' },
    washi: { icon: '📜', label: '和纸磨砂', toast: '📜 已切换【和纸磨砂】工艺：温柔半透微纤维纸感' },
    foil: { icon: '👑', label: '烫金描边', toast: '👑 已切换【烫金描边】工艺：金属描边闪闪发光' }
  };
  var SURFACE_ORDER = ['matte', 'shimmer', 'starry', 'grid'];
  var SURFACE_META = {
    matte: { icon: '📄', label: '哑膜卡', toast: '📄 翻转至【复古哑膜纸】底卡' },
    shimmer: { icon: '✨', label: '细闪膜', toast: '✨ 翻转至【细闪星光膜】底卡，移动视角可看星点微闪！' },
    starry: { icon: '🌌', label: '星空暗卡', toast: '🌌 翻转至【星空暗卡】：深靛蓝夜空与金色星芒' },
    grid: { icon: '📓', label: '手账网格', toast: '📓 翻转至【手账网格】：温暖牛皮点阵手账纸' }
  };
  var WEATHER_ORDER = ['sunny', 'rain', 'snow'];
  var WEATHER_META = {
    sunny: { icon: '☀️', label: '晴天', toast: '☀️ 云开雾散，暖阳光束洒满街角' },
    rain: { icon: '🌧️', label: '细雨', toast: '🌧️ 淅淅沥沥的细雨落下，路面泛起涟漪' },
    snow: { icon: '❄️', label: '飘雪', toast: '❄️ 细雪轻轻飘落，屋檐结起温柔霜边' }
  };
  var TIME_ORDER = ['day', 'dusk', 'night'];
  var TIME_META = {
    day: { icon: '🌤️', label: '白日', toast: '🌤️ 切回白日烟火街头' },
    dusk: { icon: '🌆', label: '黄昏', toast: '🌆 暖橘黄昏温柔降临' },
    night: { icon: '🌙', label: '夜市', toast: '🌙 霓虹夜市点亮整条街角！' }
  };
  var GUIDE_ORDER = ['guide', 'anchor', 'blind'];
  var GUIDE_META = {
    guide: { icon: '🎯', label: '保姆定位', toast: '🎯 已开启【保姆级定位线】：底卡显示带编号真实轮廓与磁吸对齐线' },
    anchor: { icon: '➕', label: '十字锚点', toast: '➕ 已切换【十字锚点】模式：清爽编号 + 四角十字对位刻度' },
    blind: { icon: '🎨', label: '无框盲贴', toast: '🎨 已切换【无框盲贴】模式：纯白底卡零线条，自由挑战参考卡！' }
  };

  function createUIController(core, uiOpts) {
    uiOpts = uiOpts || {};
    var state = core.state;
    var pack = state.pack;
    var cache = state.cache;
    var mode = state.mode || uiOpts.mode || 'story';
    var isDIY = mode === 'diy';
    var destroyed = false;

    // ---- Listener registry: every DOM/window listener is torn down on destroy() (zero duplicate handlers across sessions!) ----
    var boundListeners = [];
    function listen(target, type, fn, opts) {
      if (!target || !target.addEventListener) return;
      target.addEventListener(type, fn, opts);
      boundListeners.push({ target: target, type: type, fn: fn, opts: opts });
    }
    var pendingTimers = [];
    function later(fn, ms) {
      var id = global.setTimeout(fn, ms);
      pendingTimers.push(id);
      return id;
    }

    // ---- Multi-pack helpers (DIY sandbox mixes stickers from ALL packs!) ----
    function packList() {
      var src = state.allPacks || uiOpts.allPacks;
      var arr = [];
      if (Array.isArray(src)) {
        arr = src.slice();
      } else if (src && typeof src === 'object') {
        for (var k in src) if (src[k] && src[k].stickers) arr.push(src[k]);
      }
      if (!arr.length) arr = [pack];
      return arr;
    }
    function findPack(id) {
      var list = packList();
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return (SP.packs && SP.packs[id]) || null;
    }
    function getCacheFor(packId) {
      if (!packId || packId === pack.id) return cache;
      var c = null;
      if (core.getPackCache) {
        try { c = core.getPackCache(packId); } catch (e) { c = null; }
      }
      if (!c && uiOpts.allCaches) c = uiOpts.allCaches[packId] || null;
      return c || cache;
    }
    var diy = { packId: pack.id, sheetIdx: {} };
    function trayPack() {
      return isDIY ? (findPack(diy.packId) || pack) : pack;
    }
    function trayCache() {
      return isDIY ? getCacheFor(diy.packId) : cache;
    }
    function activeSheetIdx() {
      if (!isDIY) return state.activeSheet;
      var n = (trayPack().sheets || []).length;
      var v = diy.sheetIdx[diy.packId] || 0;
      return Math.max(0, Math.min(Math.max(0, n - 1), v));
    }
    function setActiveSheetIdx(idx) {
      if (isDIY) {
        diy.sheetIdx[diy.packId] = idx;
      } else {
        state.activeSheet = idx;
        core.saveProgress();
      }
    }
    function getDef(stickerId, sourcePackId) {
      var d = null;
      if (core.getStickerDef) {
        try { d = core.getStickerDef(stickerId, sourcePackId); } catch (e) { d = null; }
      }
      if (!d && sourcePackId) {
        var sp = findPack(sourcePackId);
        if (sp) {
          for (var i = 0; i < sp.stickers.length; i++) if (sp.stickers[i].id === stickerId) { d = sp.stickers[i]; break; }
        }
      }
      return d || state.stickerById[stickerId] || null;
    }
    function getTex(stickerId, sourcePackId) {
      var t = null;
      if (core.getStickerTex) {
        try { t = core.getStickerTex(stickerId, sourcePackId); } catch (e) { t = null; }
      }
      if (!t) {
        var c = sourcePackId ? getCacheFor(sourcePackId) : cache;
        t = c && c.get ? c.get(stickerId) : null;
        if (!t && c !== cache) t = cache.get(stickerId);
      }
      return t;
    }
    function instanceKey(p) { return p ? (p.instanceId || p.id) : null; }
    function stickerKey(p) { return p ? (p.stickerId || p.defId || p.id) : null; }
    function isCatDef(def) { return !!(def && (def.isCat || def.toySound === 'cat')); }
    function isConsumed(def) { return !isDIY && !!state.placedMap[def.id]; }
    function needsWasteSheet() {
      return !isDIY && state.settings.wastePeel && !state.wasteCleared[state.activeSheet];
    }
    function findPlacedByInstance(iid) {
      if (!iid) return null;
      if (state.placedMap[iid]) return state.placedMap[iid];
      for (var k in state.placedMap) {
        if (instanceKey(state.placedMap[k]) === iid) return state.placedMap[k];
      }
      return null;
    }
    function placedCount() { return Object.keys(state.placedMap).length; }
    function currentFinish() { return state.stickerFinish || 'gloss'; }
    function playSfx(name, arg) {
      if (SP.Audio && typeof SP.Audio[name] === 'function') {
        try { SP.Audio[name](arg); } catch (e) {}
      }
    }

    var dom = {
      app: document.getElementById('app'),
      packTitle: document.getElementById('pack-title'),
      progressText: document.getElementById('progress-text'),
      progressBarFill: document.getElementById('progress-bar-fill'),
      btnPackInfo: document.getElementById('btn-pack-info'),
      btnStories: document.getElementById('btn-stories'),
      storiesBadge: document.getElementById('stories-badge'),
      modeBadge: document.getElementById('mode-badge'),
      btnStickerFinish: document.getElementById('btn-sticker-finish'),
      finishIcon: document.getElementById('finish-icon'),
      finishLabel: document.getElementById('finish-label'),
      btnGuideMode: document.getElementById('btn-guide-mode'),
      guideIcon: document.getElementById('guide-icon'),
      guideLabel: document.getElementById('guide-label'),
      btnWeatherCycle: document.getElementById('btn-weather-cycle'),
      weatherIcon: document.getElementById('weather-icon'),
      weatherLabel: document.getElementById('weather-label'),
      btnFireworks: document.getElementById('btn-fireworks'),
      btnAudioMixer: document.getElementById('btn-audio-mixer'),

      diyTransformBar: document.getElementById('diy-transform-bar'),
      diySelectedName: document.getElementById('diy-selected-name'),
      diyScaleDown: document.getElementById('diy-scale-down'),
      diyScaleLabel: document.getElementById('diy-scale-label'),
      diyScaleUp: document.getElementById('diy-scale-up'),
      diyRotLeft: document.getElementById('diy-rot-left'),
      diyRotRight: document.getElementById('diy-rot-right'),
      diyFlipX: document.getElementById('diy-flip-x'),
      diyLayerDown: document.getElementById('diy-layer-down'),
      diyLayerUp: document.getElementById('diy-layer-up'),
      diyFinishCycle: document.getElementById('diy-finish-cycle'),
      diyDuplicate: document.getElementById('diy-duplicate'),
      diyDelete: document.getElementById('diy-delete'),
      diyDeselect: document.getElementById('diy-deselect'),
      diyPackBar: document.getElementById('diy-pack-bar'),
      binderTitle: document.getElementById('binder-title'),

      modalStories: document.getElementById('modal-stories'),
      storiesModalTitle: document.getElementById('stories-modal-title'),
      storiesModalDesc: document.getElementById('stories-modal-desc'),
      tabStoryZones: document.getElementById('tab-story-zones'),
      tabStoryChains: document.getElementById('tab-story-chains'),
      tabStoryCats: document.getElementById('tab-story-cats'),
      panelStoryZones: document.getElementById('panel-story-zones'),
      panelStoryChains: document.getElementById('panel-story-chains'),
      panelStoryCats: document.getElementById('panel-story-cats'),
      storiesList: document.getElementById('stories-list'),
      catsGrid: document.getElementById('cats-grid'),

      modalAudio: document.getElementById('modal-audio'),
      audioThemeLabel: document.getElementById('audio-theme-label'),
      optMusicOn: document.getElementById('opt-music-on'),
      volMusic: document.getElementById('vol-music'),
      volMusicVal: document.getElementById('vol-music-val'),
      volAmbience: document.getElementById('vol-ambience'),
      volAmbienceVal: document.getElementById('vol-ambience-val'),
      volSfx: document.getElementById('vol-sfx'),
      volSfxVal: document.getElementById('vol-sfx-val'),
      optVinylOn: document.getElementById('opt-vinyl-on'),
      peelTexPet: document.getElementById('peel-tex-pet'),
      peelTexWashi: document.getElementById('peel-tex-washi'),
      peelTexResin: document.getElementById('peel-tex-resin'),
      btnAudioTest: document.getElementById('btn-audio-test'),

      btnRecordWebm: document.getElementById('btn-record-webm'),
      webmProgressWrap: document.getElementById('webm-progress-wrap'),
      webmStatusText: document.getElementById('webm-status-text'),
      webmProgressFill: document.getElementById('webm-progress-fill'),
      btnDownloadWebm: document.getElementById('btn-download-webm'),
      btnCopyShareCode: document.getElementById('btn-copy-share-code'),
      shareCodeInput: document.getElementById('share-code-input'),
      btnImportShareCode: document.getElementById('btn-import-share-code'),

      toolHand: document.getElementById('tool-hand'),
      toolTweezers: document.getElementById('tool-tweezers'),
      toolSqueegee: document.getElementById('tool-squeegee'),
      btnCardSurface: document.getElementById('btn-card-surface'),
      surfaceIcon: document.getElementById('surface-icon'),
      surfaceLabel: document.getElementById('surface-label'),
      btnTimeCycle: document.getElementById('btn-time-cycle'),
      timeIcon: document.getElementById('time-icon'),
      timeLabel: document.getElementById('time-label'),

      btnRefToggle: document.getElementById('btn-ref-toggle'),
      btnOverlayPeek: document.getElementById('btn-overlay-peek'),
      btnResetView: document.getElementById('btn-reset-view'),
      btnTimelapse: document.getElementById('btn-timelapse'),
      btnExport: document.getElementById('btn-export'),
      btnSettings: document.getElementById('btn-settings'),

      stageArea: document.getElementById('stage-area'),
      sceneCanvas: document.getElementById('scene-canvas'),
      dragOverlayCanvas: document.getElementById('drag-overlay-canvas'),
      toastStack: document.getElementById('toast-stack'),
      stageHintText: document.getElementById('stage-hint-text'),

      refCardWindow: document.getElementById('ref-card-window'),
      refCardDragHandle: document.getElementById('ref-card-drag-handle'),
      refZoomLabel: document.getElementById('ref-zoom-label'),
      btnRefZoomOut: document.getElementById('btn-ref-zoom-out'),
      btnRefZoomIn: document.getElementById('btn-ref-zoom-in'),
      btnRefReset: document.getElementById('btn-ref-reset'),
      btnRefClose: document.getElementById('btn-ref-close'),
      refCardBody: document.getElementById('ref-card-body'),
      refCardCanvas: document.getElementById('ref-card-canvas'),
      refResizeHandle: document.getElementById('ref-resize-handle'),

      petBinder: document.getElementById('pet-binder'),
      binderMobileToggle: document.getElementById('binder-mobile-toggle'),
      binderMobileLabel: document.getElementById('binder-mobile-label'),
      btnHintFind: document.getElementById('btn-hint-find'),
      btnSheetZoom: document.getElementById('btn-sheet-zoom'),
      sheetTabs: document.getElementById('sheet-tabs'),
      petSheetStage: document.getElementById('pet-sheet-stage'),
      petSheetCanvas: document.getElementById('pet-sheet-canvas'),
      wasteBanner: document.getElementById('waste-banner'),
      btnQuickWaste: document.getElementById('btn-quick-waste'),
      inspectorZoneTag: document.getElementById('inspector-zone-tag'),
      inspectorName: document.getElementById('inspector-name'),
      sheetRemainingCount: document.getElementById('sheet-remaining-count'),

      timelapseBar: document.getElementById('timelapse-bar'),
      tlStatus: document.getElementById('tl-status'),
      tlFill: document.getElementById('tl-fill'),
      btnTlStop: document.getElementById('btn-tl-stop'),

      zonesGrid: document.getElementById('zones-grid'),
      zonesSummaryText: document.getElementById('zones-summary-text'),

      modalSettings: document.getElementById('modal-settings'),
      optWastePeel: document.getElementById('opt-waste-peel'),
      optManualSqueegee: document.getElementById('opt-manual-squeegee'),
      optGentleSnap: document.getElementById('opt-gentle-snap'),
      optSound: document.getElementById('opt-sound'),
      optGlossFx: document.getElementById('opt-gloss-fx'),
      btnResetSave: document.getElementById('btn-reset-save'),
      btnDemoFill: document.getElementById('btn-demo-fill'),

      modalExport: document.getElementById('modal-export'),
      exportPreviewImg: document.getElementById('export-preview-img'),
      exportMetaText: document.getElementById('export-meta-text'),
      btnDownloadPng: document.getElementById('btn-download-png')
    };

    var sceneCtx = dom.sceneCanvas.getContext('2d');
    var sheetCtx = dom.petSheetCanvas.getContext('2d');
    var refCtx = dom.refCardCanvas.getContext('2d');
    var dragCtx = dom.dragOverlayCanvas.getContext('2d');

    // PET Sheet scroll/zoom state
    var sheetView = {
      scrollY: 0,
      scrollX: 0,
      zoom: 1 // 1 or 1.45
    };

    // Floating Reference Card internal view state
    var refView = {
      open: true,
      zoom: 1,
      panX: 0,
      panY: 0
    };

    // Unified Sticker Peel & Drag Controller (handles peeling from PET sheet OR lifting from scene board!)
    var activeDrag = null;
    /* activeDrag shape:
       {
         pointerId, pointerType, stickerId, origin: 'tray' | 'board',
         phase: 'peeling' | 'floating',
         startClientX, startClientY, curClientX, curClientY, lastClientX, lastClientY,
         vx, vy, peelProgress, peelAngle,
         trayScreenX, trayScreenY, trayDrawW, trayDrawH,
         originalBoardPos: { x, y } | null
       }
    */
    var wasteDrag = null;
    var sheetPan = null;

    // Scene canvas multi-touch & pointer tracking
    var scenePointers = {};
    var scenePinch = null;
    var sceneGesture = null;
    var lastSceneTap = { time: 0, x: 0, y: 0 };
    var lastViewTransform = null;

    // Elastic half-peel snap-back springs (sticker released on PET sheet before fully peeled)
    var snapBacks = [];
    var lastFrameTs = 0;
    var lastPetAt = 0;
    var hudSig = '';
    var activeStoryTab = 'zones';
    var webmBusy = false;

    function escapeHTML(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    // --- Helper utilities ---
    function syncCanvasSize(canvas) {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      var rect = canvas.getBoundingClientRect();
      var cssW = Math.max(1, Math.round(rect.width));
      var cssH = Math.max(1, Math.round(rect.height));
      var targetW = Math.round(cssW * dpr);
      var targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return { w: cssW, h: cssH, dpr: dpr, rect: rect };
    }

    function showToast(text, isZone) {
      var el = document.createElement('div');
      el.className = 'toast-pill' + (isZone ? ' zone-toast' : '');
      el.textContent = text;
      dom.toastStack.appendChild(el);
      while (dom.toastStack.children.length > 3) {
        dom.toastStack.removeChild(dom.toastStack.firstChild);
      }
      global.setTimeout(function () {
        el.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
        el.style.opacity = '0';
        el.style.transform = 'translateY(-8px)';
        global.setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 380);
      }, isZone ? 4200 : 2800);
    }

    function setHint(text) {
      if (dom.stageHintText) dom.stageHintText.textContent = text;
    }

    function openModal(el) {
      if (el) el.classList.remove('hidden');
    }
    function closeModal(el) {
      if (el) el.classList.add('hidden');
    }

    // --- Sheet Geometry Helpers ---
    function getSheetTransform(viewW, viewH) {
      var sh = trayPack().sheets[activeSheetIdx()];
      var fitScale = Math.min((viewW - 18) / sh.sheetW, 1.0);
      var scale = fitScale * sheetView.zoom;
      var drawW = sh.sheetW * scale;
      var drawH = sh.sheetH * scale;

      var maxScrollY = Math.max(0, drawH - viewH + 26);
      var maxScrollX = Math.max(0, (drawW - viewW) * 0.5 + 16);
      sheetView.scrollY = Math.max(0, Math.min(maxScrollY, sheetView.scrollY));
      sheetView.scrollX = Math.max(-maxScrollX, Math.min(maxScrollX, sheetView.scrollX));

      var offsetX = (viewW - drawW) * 0.5 - sheetView.scrollX;
      var offsetY = 10 - sheetView.scrollY;
      return {
        sheet: sh,
        scale: scale,
        offsetX: offsetX,
        offsetY: offsetY,
        drawW: drawW,
        drawH: drawH
      };
    }

    function clientToSheet(clientX, clientY) {
      var rect = dom.petSheetCanvas.getBoundingClientRect();
      var lx = clientX - rect.left;
      var ly = clientY - rect.top;
      var tr = getSheetTransform(rect.width, rect.height);
      return {
        x: (lx - tr.offsetX) / tr.scale,
        y: (ly - tr.offsetY) / tr.scale,
        tr: tr,
        rect: rect
      };
    }

    function hitTestSheetSticker(sx, sy) {
      var activeS = activeSheetIdx();
      var tp = trayPack();
      for (var i = tp.stickers.length - 1; i >= 0; i--) {
        var def = tp.stickers[i];
        if (def.sheet !== activeS) continue;
        if (isConsumed(def)) continue;
        var hw = def.trayW * 0.52 + 6;
        var hh = def.trayH * 0.52 + 6;
        if (Math.abs(sx - def.trayX) <= hw && Math.abs(sy - def.trayY) <= hh) {
          return def;
        }
      }
      return null;
    }

    function clientToSceneWorld(clientX, clientY) {
      var rect = dom.sceneCanvas.getBoundingClientRect();
      var lx = clientX - rect.left;
      var ly = clientY - rect.top;
      var view = core.getViewTransform(rect.width, rect.height);
      return {
        x: (lx - view.offsetX) / view.scale,
        y: (ly - view.offsetY) / view.scale,
        insideStage: clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom,
        view: view
      };
    }

    // --- Sync HUD, Tabs, Inspector, Modals ---
    function buildSheetTabs() {
      dom.sheetTabs.innerHTML = '';
      var tp = trayPack();
      dom.sheetTabs.classList.toggle('many-tabs', tp.sheets.length !== 5);
      for (var i = 0; i < tp.sheets.length; i++) {
        (function (idx) {
          var sh = tp.sheets[idx];
          var btn = document.createElement('button');
          btn.className = 'sheet-tab';
          btn.setAttribute('data-sheet', String(idx));
          btn.innerHTML =
            '<span class="sheet-tab-num">P' + escapeHTML(sh.num || String(idx + 1)) + '</span>' +
            '<span class="sheet-tab-name">' + escapeHTML(sh.shortName || sh.title || '') + '</span>' +
            '<span class="sheet-tab-cnt" id="tab-cnt-' + idx + '"></span>';
          btn.addEventListener('click', function () {
            SP.Audio.unlock();
            if (activeSheetIdx() !== idx) {
              setActiveSheetIdx(idx);
              sheetView.scrollY = 0;
              sheetView.scrollX = 0;
              SP.Audio.playSheetFlip();
              syncUI();
            }
          });
          dom.sheetTabs.appendChild(btn);
        })(i);
      }
    }

    function cycleNext(order, cur) {
      var i = order.indexOf(cur);
      return order[(i + 1) % order.length];
    }

    // Lightweight HUD toggle labels (also polled every frame so 3D flip mid-switch & core-side changes stay in sync)
    function syncHudToggles() {
      var gMode = state.guideMode || (isDIY ? 'blind' : 'guide');
      var gm = GUIDE_META[gMode] || GUIDE_META.guide;
      if (dom.btnGuideMode) {
        dom.btnGuideMode.classList.toggle('hidden', isDIY);
        if (dom.guideIcon) dom.guideIcon.textContent = gm.icon;
        if (dom.guideLabel) dom.guideLabel.textContent = gm.label;
        dom.btnGuideMode.classList.toggle('active', gMode !== 'blind');
      }

      var fin = FINISH_META[currentFinish()] || FINISH_META.gloss;
      dom.finishIcon.textContent = fin.icon;
      dom.finishLabel.textContent = fin.label;
      dom.btnStickerFinish.classList.toggle('active', currentFinish() !== 'gloss');

      var surf = SURFACE_META[state.surfaceType] || SURFACE_META.matte;
      dom.surfaceIcon.textContent = surf.icon;
      dom.surfaceLabel.textContent = surf.label;
      dom.btnCardSurface.classList.toggle('active', state.surfaceType !== 'matte');

      var wea = WEATHER_META[state.weather || 'sunny'] || WEATHER_META.sunny;
      dom.weatherIcon.textContent = wea.icon;
      dom.weatherLabel.textContent = wea.label;
      dom.btnWeatherCycle.classList.toggle('active', (state.weather || 'sunny') !== 'sunny');

      var tm = TIME_META[state.timeMode] || TIME_META.day;
      dom.timeIcon.textContent = tm.icon;
      dom.timeLabel.textContent = tm.label;
      dom.btnTimeCycle.classList.toggle('active', state.timeMode !== 'day');

      var app = dom.app;
      for (var f = 0; f < FINISH_ORDER.length; f++) app.classList.toggle('finish-' + FINISH_ORDER[f], FINISH_ORDER[f] === currentFinish());
      for (var s = 0; s < SURFACE_ORDER.length; s++) app.classList.toggle('theme-' + SURFACE_ORDER[s], SURFACE_ORDER[s] === state.surfaceType);
      app.classList.toggle('mode-diy', isDIY);
    }

    function hudSignature() {
      return [state.guideMode || '', currentFinish(), state.surfaceType, state.weather, state.timeMode, state.selectedInstanceId || '', placedCount()].join('|');
    }

    function getCatList() {
      var out = [];
      var src = isDIY ? packList() : [pack];
      for (var pi = 0; pi < src.length; pi++) {
        var pk = src[pi];
        if (!pk || !pk.stickers) continue;
        for (var i = 0; i < pk.stickers.length; i++) {
          if (isCatDef(pk.stickers[i])) out.push({ def: pk.stickers[i], pack: pk });
        }
        if (!isDIY) break;
      }
      return out;
    }

    function isStickerPlaced(def) {
      if (state.placedMap[def.id]) return true;
      if (!isDIY) return false;
      for (var k in state.placedMap) if (stickerKey(state.placedMap[k]) === def.id) return true;
      return false;
    }

    function catStats() {
      var cats = getCatList();
      var found = 0;
      var fc = state.foundCats || {};
      for (var i = 0; i < cats.length; i++) if (fc[cats[i].def.id]) found++;
      if (core.getCatStats) {
        try {
          var cs = core.getCatStats();
          if (cs && typeof cs.found === 'number') found = Math.max(found, cs.found);
        } catch (e) {}
      }
      return { found: found, total: cats.length, list: cats };
    }

    function storyChains() {
      return (pack.storyChains || []).slice();
    }

    function storyUnlockedCount() {
      var us = state.unlockedStories || {};
      var list = storyChains();
      var n = 0;
      for (var i = 0; i < list.length; i++) if (us[list[i].id]) n++;
      return { unlocked: n, total: list.length };
    }

    function syncDiyBar() {
      var show = isDIY && !!state.selectedInstanceId;
      var p = show ? findPlacedByInstance(state.selectedInstanceId) : null;
      if (!p) show = false;
      dom.diyTransformBar.classList.toggle('hidden', !show);
      if (!show) return;
      var def = getDef(stickerKey(p), p.sourcePackId);
      dom.diySelectedName.textContent = def ? def.name : '已选贴纸';
      dom.diyScaleLabel.textContent = Math.round((p.scale || 1) * 100) + '%';
      dom.diyFlipX.classList.toggle('active', !!p.flipX);
      var fm = FINISH_META[p.finish || currentFinish()] || FINISH_META.gloss;
      dom.diyFinishCycle.textContent = fm.icon;
      dom.diyFinishCycle.title = '单枚工艺：' + fm.label + '（点击切换）';
    }

    function buildDiyPackBar() {
      dom.diyPackBar.classList.toggle('hidden', !isDIY);
      dom.diyPackBar.innerHTML = '';
      if (!isDIY) return;
      var list = packList();
      for (var i = 0; i < list.length; i++) {
        (function (pk) {
          var chip = document.createElement('button');
          chip.className = 'diy-pack-chip' + (pk.id === diy.packId ? ' active' : '');
          var col = (pk.coverPalette && pk.coverPalette[0]) || '#f5c36c';
          chip.innerHTML = '<span class="chip-dot" style="background:' + escapeHTML(col) + '"></span>' +
            escapeHTML(pk.title || pk.id) + ' · ' + pk.stickers.length;
          chip.addEventListener('click', function () {
            if (diy.packId === pk.id) return;
            diy.packId = pk.id;
            sheetView.scrollX = 0;
            sheetView.scrollY = 0;
            SP.Audio.playSheetFlip();
            buildDiyPackBar();
            buildSheetTabs();
            syncUI();
          });
          dom.diyPackBar.appendChild(chip);
        })(list[i]);
      }
    }

    function syncUI() {
      if (destroyed) return;
      var tp = trayPack();
      var aIdx = activeSheetIdx();
      var placedCnt = placedCount();
      var stats = [];
      try { stats = core.getZoneStats() || []; } catch (e) { stats = []; }
      var awakeCnt = stats.filter(function (s) { return s.awake; }).length;

      if (isDIY) {
        var libTotal = 0;
        var pl = packList();
        for (var li = 0; li < pl.length; li++) libTotal += pl[li].stickers.length;
        dom.packTitle.textContent = 'DIY 自由混搭沙盒';
        dom.progressText.textContent = '已摆放 ' + placedCnt + ' 枚 · 素材库 ' + libTotal + ' 枚';
        dom.progressBarFill.style.width = Math.min(100, placedCnt / 1.2) + '%';
        dom.binderTitle.textContent = '跨主题素材库 · 无限复用';
      } else {
        var total = pack.stickers.length || 1;
        dom.packTitle.textContent = pack.title;
        dom.progressText.textContent = '已贴 ' + placedCnt + ' / ' + pack.stickers.length + ' · 片区 ' + awakeCnt + '/' + stats.length;
        dom.progressBarFill.style.width = ((placedCnt / total) * 100).toFixed(1) + '%';
        dom.binderTitle.textContent = 'PET 刀切贴纸册';
      }
      dom.modeBadge.classList.toggle('hidden', !isDIY);

      var cst = catStats();
      dom.storiesBadge.textContent = '🐱 ' + cst.found + '/' + cst.total;

      // Tool buttons
      dom.toolHand.classList.toggle('active', state.toolMode === 'hand');
      dom.toolTweezers.classList.toggle('active', state.toolMode === 'tweezers');
      dom.toolSqueegee.classList.toggle('active', state.toolMode === 'squeegee');
      dom.sceneCanvas.classList.toggle('cursor-tweezers', state.toolMode === 'tweezers');
      dom.sceneCanvas.classList.toggle('cursor-squeegee', state.toolMode === 'squeegee');

      syncHudToggles();
      hudSig = hudSignature();

      // Reference card toggle
      dom.refCardWindow.classList.toggle('hidden-card', !refView.open);
      dom.btnRefToggle.classList.toggle('active', refView.open);

      // Sheet tabs & remaining counts
      var curRemain = 0;
      var curTotal = 0;
      for (var s = 0; s < tp.sheets.length; s++) {
        var sTotal = 0;
        var sPlaced = 0;
        for (var k = 0; k < tp.stickers.length; k++) {
          var st = tp.stickers[k];
          if (st.sheet === s) {
            sTotal++;
            if (isConsumed(st)) sPlaced++;
          }
        }
        var remain = sTotal - sPlaced;
        if (s === aIdx) { curRemain = remain; curTotal = sTotal; }
        var tabEl = dom.sheetTabs.children[s];
        if (tabEl) {
          tabEl.classList.toggle('active', s === aIdx);
          tabEl.classList.toggle('completed', !isDIY && remain === 0);
          var cntEl = document.getElementById('tab-cnt-' + s);
          if (cntEl) cntEl.textContent = isDIY ? (sTotal + ' 枚') : (remain === 0 ? '✓ 齐' : (sPlaced + '/' + sTotal));
        }
      }

      var needsWaste = needsWasteSheet();
      dom.wasteBanner.classList.toggle('hidden', !needsWaste);
      var curSheet = tp.sheets[aIdx] || { title: '' };
      if (isDIY) {
        dom.sheetRemainingCount.textContent = '本页 ' + curTotal + ' 枚 · ∞ 复用';
        dom.binderMobileLabel.textContent = (tp.title || '') + ' · ' + curSheet.title + '（点此折叠/展开）';
      } else {
        dom.sheetRemainingCount.textContent = curRemain === 0 ? '本页已贴完 ✓' : ('本页剩 ' + curRemain + ' 张');
        dom.binderMobileLabel.textContent = curSheet.title + ' · 剩 ' + curRemain + ' 张（点此折叠/展开）';
      }

      // Inspector display
      var sel = state.selectedStickerId ? getDef(state.selectedStickerId, isDIY ? diy.packId : undefined) : null;
      if (sel) {
        var zObj = (tp.zones || []).filter(function (z) { return z.id === sel.zoneId; })[0];
        var numTag = (!isDIY && sel.stepNum) ? ('#' + (sel.stepNum < 10 ? '0' + sel.stepNum : sel.stepNum) + ' ') : '';
        dom.inspectorZoneTag.textContent = zObj ? (zObj.icon + ' ' + zObj.name) : ('P0' + ((sel.sheet || 0) + 1));
        dom.inspectorName.textContent = numTag + sel.name + (isCatDef(sel) ? ' 🐾' : '') + (sel.isLarge && !isDIY ? '（大件 · 贴后划过抹平）' : '');
      } else {
        dom.inspectorZoneTag.textContent = 'P' + (curSheet.num || (aIdx + 1));
        dom.inspectorName.textContent = needsWaste
          ? '先捏住右上角撕掉排废膜，露出编号刀切贴纸'
          : (isDIY ? '任意贴纸可无限次撕下复用，点已贴贴纸可缩放旋转镜像' : '按住带编号贴纸往外撕起，拖近同号定位轮廓自动咔哒咬合！');
      }

      // Settings checkboxes
      dom.optWastePeel.checked = state.settings.wastePeel;
      dom.optManualSqueegee.checked = state.settings.manualSqueegee;
      dom.optGentleSnap.checked = state.settings.gentleSnap;
      dom.optSound.checked = state.settings.sound;
      dom.optGlossFx.checked = state.settings.glossFx;

      // Timelapse bar
      dom.timelapseBar.classList.toggle('hidden', !state.timelapse.active);

      // Dynamic stage hint bar (kept fresh across pack switches, DIY mode, and mobile bottom-sheet!)
      if (!activeDrag && !wasteDrag) {
        if (isDIY) {
          setHint(state.selectedInstanceId
            ? '已选中贴纸：使用上方工具条缩放、旋转、镜像、调图层，或按 Delete 移除'
            : 'DIY 自由沙盒：从贴纸册无限撕贴全宇宙素材，点击已贴贴纸可缩放旋转镜像');
        } else if (placedCnt >= pack.stickers.length && pack.stickers.length > 0) {
          setHint('🎉 全套 ' + pack.stickers.length + ' 枚贴纸已集齐！可切夜景/细雨/飘雪、放烟花，或点 🎬 播放延时回放');
        } else if (needsWaste) {
          setHint('先在贴纸册第 ' + (aIdx + 1) + ' 张 PET 页右上角撕开排废膜，再按底卡编号定位轮廓开贴！');
        } else {
          setHint('按住贴纸册编号贴纸撕起，拖近底卡同号轮廓线自动咔哒粘紧！顶部 🎯 可切锚点/盲贴 (G)');
        }
      }

      syncDiyBar();

      if (!dom.modalStories.classList.contains('hidden')) {
        renderStoriesModal();
      }
    }

    function setStoryTab(tab) {
      activeStoryTab = tab;
      dom.tabStoryZones.classList.toggle('active', tab === 'zones');
      dom.tabStoryChains.classList.toggle('active', tab === 'chains');
      dom.tabStoryCats.classList.toggle('active', tab === 'cats');
      dom.panelStoryZones.classList.toggle('hidden', tab !== 'zones');
      dom.panelStoryChains.classList.toggle('hidden', tab !== 'chains');
      dom.panelStoryCats.classList.toggle('hidden', tab !== 'cats');
    }

    function renderStoriesModal() {
      renderZonesModal();
      renderStoryChainsPanel();
      renderCatsPanel();
      var su = storyUnlockedCount();
      var cs = catStats();
      dom.storiesModalTitle.textContent = '📖 ' + (isDIY ? 'DIY 沙盒' : pack.title) + ' · 奇遇与寻猫图鉴';
      dom.storiesModalDesc.textContent = '隐藏奇遇 ' + su.unlocked + '/' + su.total + ' · 已摸到小猫 ' + cs.found + '/' + cs.total + ' · 拼齐片区 75% 即通电活过来！';
      dom.tabStoryChains.textContent = '✨ 隐藏奇遇链 ' + su.unlocked + '/' + su.total;
      dom.tabStoryCats.textContent = '🐱 躲猫猫寻猫 ' + cs.found + '/' + cs.total;
      setStoryTab(activeStoryTab);
    }

    function renderZonesModal() {
      var stats = [];
      try { stats = core.getZoneStats() || []; } catch (e) { stats = []; }
      dom.zonesGrid.innerHTML = '';
      var totalPlaced = placedCount();
      if (!stats.length) {
        dom.zonesGrid.innerHTML = '<div class="creator-empty">DIY 自由沙盒不计片区进度，尽情混搭吧！</div>';
      }
      for (var i = 0; i < stats.length; i++) {
        var s = stats[i];
        var pct = Math.min(100, Math.round(s.ratio * 100));
        var card = document.createElement('div');
        card.className = 'zone-card' + (s.awake ? ' awake' : '');
        card.innerHTML =
          '<div class="zone-card-top">' +
            '<span class="zone-card-name">' + escapeHTML(s.zone.icon) + ' ' + escapeHTML(s.zone.name) + '</span>' +
            '<span class="zone-status-badge">' + (s.awake ? '✨ 已活过来' : (s.well + '/' + s.total + ' 对位')) + '</span>' +
          '</div>' +
          '<div class="zone-card-desc">' + escapeHTML(s.awake ? s.zone.awakeDesc : s.zone.desc) + '</div>' +
          '<div class="zone-bar"><div class="zone-bar-fill" style="width:' + pct + '%"></div></div>';
        dom.zonesGrid.appendChild(card);
      }
      dom.zonesSummaryText.textContent = isDIY
        ? ('DIY 沙盒已摆放 ' + totalPlaced + ' 枚贴纸（自动保存）')
        : ('总进度：已贴 ' + totalPlaced + ' / ' + pack.stickers.length + ' 张（自由摆放在任意位置也会保存）');
    }

    function renderStoryChainsPanel() {
      var list = storyChains();
      var us = state.unlockedStories || {};
      dom.storiesList.innerHTML = '';
      if (!list.length) {
        dom.storiesList.innerHTML = '<div class="creator-empty">这个主题暂未收录隐藏奇遇链，去撸撸街角的小猫吧！</div>';
        return;
      }
      for (var i = 0; i < list.length; i++) {
        var sc = list[i];
        var ok = !!us[sc.id];
        var item = document.createElement('div');
        item.className = 'story-item' + (ok ? ' unlocked' : '');
        item.innerHTML =
          '<div class="story-icon">' + escapeHTML(ok ? (sc.icon || '✨') : '🔒') + '</div>' +
          '<div>' +
            '<div class="story-title">' + escapeHTML(ok ? (sc.title || sc.id) : ('？？？ · ' + (sc.title ? sc.title.replace(/[^\s·]/g, function (c, idx) { return idx < 2 ? c : '＊'; }) : '未解锁奇遇'))) + '</div>' +
            '<div class="story-desc">' + escapeHTML(ok ? (sc.desc || sc.rewardText || '奇遇已解锁！') : '尚未触发的隐藏剧情，试试特殊的贴纸组合与互动吧~') + '</div>' +
            (ok ? '' : '<div class="story-hint">💡 提示：' + escapeHTML(sc.hint || '把相关贴纸贴近一些，或换个天气点点看') + '</div>') +
          '</div>';
        dom.storiesList.appendChild(item);
      }
    }

    function renderCatsPanel() {
      var cs = catStats();
      var fc = state.foundCats || {};
      dom.catsGrid.innerHTML = '';
      var head = document.createElement('div');
      head.className = 'cats-summary';
      head.textContent = cs.total
        ? ('🐾 已摸到 ' + cs.found + ' / ' + cs.total + ' 只躲猫猫小猫 · 贴上后用手指来回轻抚即可撸猫！')
        : '这个贴纸包里还没有小猫哦~';
      dom.catsGrid.appendChild(head);
      for (var i = 0; i < cs.list.length; i++) {
        var def = cs.list[i].def;
        var found = !!fc[def.id];
        var placed = isStickerPlaced(def);
        var card = document.createElement('div');
        card.className = 'cat-card' + (found ? ' found' : (placed ? ' placed' : ''));
        var sheetNum = (def.sheet || 0) + 1;
        card.innerHTML =
          '<div class="cat-face">' + (found ? '😻' : '🐱') + '</div>' +
          '<div class="cat-name">' + escapeHTML(found || placed ? def.name : ('第 ' + sheetNum + ' 张 PET 上的神秘小猫')) + '</div>' +
          '<div class="cat-status">' + (found ? '💗 已撸到 · 呼噜呼噜' : (placed ? '已贴上 · 用手指来回轻抚它' : ('🔍 藏在第 ' + sheetNum + ' 张贴纸页'))) + '</div>';
        dom.catsGrid.appendChild(card);
      }
    }

    // --- Reference Card Render & Interactions ---
    function renderRefCard() {
      if (!refView.open || !cache.refCanvas) return;
      var sz = syncCanvasSize(dom.refCardCanvas);
      refCtx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);
      refCtx.clearRect(0, 0, sz.w, sz.h);

      var rw = cache.refCanvas.width;
      var rh = cache.refCanvas.height;
      var baseScale = Math.min((sz.w - 10) / rw, (sz.h - 10) / rh);
      var scale = baseScale * refView.zoom;
      var maxPX = Math.max(0, (rw * scale - sz.w) * 0.5 + 30);
      var maxPY = Math.max(0, (rh * scale - sz.h) * 0.5 + 30);
      refView.panX = Math.max(-maxPX, Math.min(maxPX, refView.panX));
      refView.panY = Math.max(-maxPY, Math.min(maxPY, refView.panY));

      var ox = (sz.w - rw * scale) * 0.5 + refView.panX;
      var oy = (sz.h - rh * scale) * 0.5 + refView.panY;

      refCtx.drawImage(cache.refCanvas, ox, oy, rw * scale, rh * scale);

      // Gentle highlight ring on Reference Card when player clicks "参考卡找位"
      if (state.refHighlightId && state.refHighlightTimer > 0) {
        var def = state.stickerById[state.refHighlightId];
        if (def) {
          var hx = ox + def.targetX * cache.refScale * scale;
          var hy = oy + def.targetY * cache.refScale * scale;
          var pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 8);
          var rad = Math.max(16, Math.max(def.w, def.h) * 0.36 * cache.refScale * scale) + pulse * 6;
          refCtx.save();
          refCtx.strokeStyle = '#ff5e4d';
          refCtx.lineWidth = 3;
          refCtx.beginPath();
          refCtx.arc(hx, hy, rad, 0, Math.PI * 2);
          refCtx.stroke();
          refCtx.strokeStyle = 'rgba(255, 232, 130, 0.9)';
          refCtx.lineWidth = 2;
          refCtx.beginPath();
          refCtx.arc(hx, hy, rad + 5, 0, Math.PI * 2);
          refCtx.stroke();
          refCtx.restore();
        }
      }
      dom.refZoomLabel.textContent = Math.round(refView.zoom * 100) + '%';
    }

    function focusRefCardOnSticker(def) {
      if (!def) return;
      refView.open = true;
      dom.refCardWindow.classList.remove('hidden-card');
      dom.btnRefToggle.classList.add('active');
      refView.zoom = 2.1;
      var rect = dom.refCardCanvas.getBoundingClientRect();
      var rw = cache.refCanvas.width;
      var rh = cache.refCanvas.height;
      var baseScale = Math.min((rect.width - 10) / rw, (rect.height - 10) / rh);
      var scale = baseScale * refView.zoom;
      refView.panX = (rw * 0.5 - def.targetX * cache.refScale) * scale;
      refView.panY = (rh * 0.5 - def.targetY * cache.refScale) * scale;
      state.refHighlightId = def.id;
      state.refHighlightTimer = 4.0;
    }

    // --- PET Sheet Renderer ---
    function renderPetSheet() {
      if (dom.petBinder.classList.contains('collapsed')) return;
      var sz = syncCanvasSize(dom.petSheetCanvas);
      sheetCtx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);
      sheetCtx.clearRect(0, 0, sz.w, sz.h);

      var tp = trayPack();
      var tc = trayCache();
      var aIdx = activeSheetIdx();
      var tr = getSheetTransform(sz.w, sz.h);
      var sh = tr.sheet;
      if (!sh) return;

      sheetCtx.save();
      sheetCtx.translate(tr.offsetX, tr.offsetY);
      sheetCtx.scale(tr.scale, tr.scale);

      // Clear glossy PET backing sheet base
      var petGrad = sheetCtx.createLinearGradient(0, 0, sh.sheetW, sh.sheetH);
      petGrad.addColorStop(0, 'rgba(255, 252, 245, 0.16)');
      petGrad.addColorStop(0.4, 'rgba(220, 236, 250, 0.09)');
      petGrad.addColorStop(1, 'rgba(255, 246, 230, 0.14)');
      sheetCtx.fillStyle = petGrad;
      sheetCtx.beginPath();
      if (sheetCtx.roundRect) {
        sheetCtx.roundRect(0, 0, sh.sheetW, sh.sheetH, 14);
      } else {
        sheetCtx.rect(0, 0, sh.sheetW, sh.sheetH);
      }
      sheetCtx.fill();

      // Faint transparent PET grid lines
      sheetCtx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      sheetCtx.lineWidth = 1;
      for (var gx = 32; gx < sh.sheetW; gx += 32) {
        sheetCtx.beginPath();
        sheetCtx.moveTo(gx, 0);
        sheetCtx.lineTo(gx, sh.sheetH);
        sheetCtx.stroke();
      }
      for (var gy = 32; gy < sh.sheetH; gy += 32) {
        sheetCtx.beginPath();
        sheetCtx.moveTo(0, gy);
        sheetCtx.lineTo(sh.sheetW, gy);
        sheetCtx.stroke();
      }

      // Sheet printed header
      sheetCtx.fillStyle = 'rgba(255, 243, 224, 0.78)';
      sheetCtx.font = '700 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      sheetCtx.fillText(sh.title || '', 20, 30);
      if (isDIY) {
        sheetCtx.fillStyle = 'rgba(255, 200, 225, 0.75)';
        sheetCtx.font = '700 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        sheetCtx.fillText('DIY 无限复用 · ' + (tp.title || ''), 20, 48);
      }

      var finish = currentFinish();
      var srcPackId = isDIY ? diy.packId : undefined;

      // Draw every sticker belonging to this sheet
      for (var i = 0; i < tp.stickers.length; i++) {
        var def = tp.stickers[i];
        if (def.sheet !== aIdx) continue;
        var tex = (tc && tc.get) ? tc.get(def.id) : null;
        if (!tex) tex = getTex(def.id, srcPackId);
        if (!tex) continue;

        var ws = tex.worldScale || 1;
        var dw = (tex.logW / ws) * def.trayScale;
        var dh = (tex.logH / ws) * def.trayScale;
        var consumed = isConsumed(def);
        var isDraggingThis = activeDrag && activeDrag.origin === 'tray' && activeDrag.stickerId === def.id &&
          (!isDIY || activeDrag.sourcePackId === srcPackId);
        var snap = findSnapBack(def.id, srcPackId);

        if (consumed || (isDraggingThis && activeDrag.phase === 'floating' && !isDIY)) {
          // Empty die-cut cavity ghost left behind on clear PET sheet!
          sheetCtx.drawImage(tex.ghostCanvas, def.trayX - dw * 0.5, def.trayY - dh * 0.5, dw, dh);
        } else if (isDraggingThis && activeDrag.phase === 'peeling') {
          // Live physical curl-peel animation right on the PET sheet!
          sheetCtx.drawImage(tex.ghostCanvas, def.trayX - dw * 0.5, def.trayY - dh * 0.5, dw, dh);
          SP.PeelFX.drawPeelingSticker(
            sheetCtx, tex, def.trayX, def.trayY, dw, dh,
            activeDrag.peelProgress, activeDrag.peelAngle, state.settings.glossFx, finish, 0
          );
        } else if (snap) {
          // Elastic half-peel snap-back spring!
          sheetCtx.drawImage(tex.ghostCanvas, def.trayX - dw * 0.5, def.trayY - dh * 0.5, dw, dh);
          SP.PeelFX.drawPeelingSticker(
            sheetCtx, tex, def.trayX, def.trayY, dw, dh,
            snap.progress, snap.angle, state.settings.glossFx, finish, snap.spring
          );
        } else {
          // Selected gentle golden halo
          if (state.selectedStickerId === def.id) {
            sheetCtx.save();
            sheetCtx.fillStyle = 'rgba(245, 195, 108, 0.16)';
            sheetCtx.strokeStyle = 'rgba(245, 195, 108, 0.78)';
            sheetCtx.lineWidth = 2;
            sheetCtx.beginPath();
            if (sheetCtx.roundRect) {
              sheetCtx.roundRect(def.trayX - dw * 0.5 - 4, def.trayY - dh * 0.5 - 4, dw + 8, dh + 8, 10);
            } else {
              sheetCtx.rect(def.trayX - dw * 0.5 - 4, def.trayY - dh * 0.5 - 4, dw + 8, dh + 8);
            }
            sheetCtx.fill();
            sheetCtx.stroke();
            sheetCtx.restore();
          }
          sheetCtx.drawImage(tex.canvas, def.trayX - dw * 0.5, def.trayY - dh * 0.5, dw, dh);
          // Printed stationery step-number pill matching the scene card's 保姆级定位线!
          if (!isDIY && def.stepNum) {
            var nStr = def.stepNum < 10 ? ('0' + def.stepNum) : String(def.stepNum);
            var bx = def.trayX - dw * 0.5 + 14;
            var by = def.trayY + dh * 0.5 - 8;
            var bw = nStr.length >= 3 ? 28 : 23;
            var bh = 16;
            sheetCtx.save();
            sheetCtx.beginPath();
            if (sheetCtx.roundRect) sheetCtx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 8);
            else sheetCtx.rect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
            sheetCtx.fillStyle = state.selectedStickerId === def.id ? 'rgba(232, 92, 62, 0.94)' : 'rgba(38, 28, 22, 0.82)';
            sheetCtx.strokeStyle = state.selectedStickerId === def.id ? '#fff2cf' : 'rgba(245, 205, 138, 0.72)';
            sheetCtx.lineWidth = 1.25;
            sheetCtx.fill();
            sheetCtx.stroke();
            sheetCtx.fillStyle = '#fff8ea';
            sheetCtx.font = '800 10px "PingFang SC", "Microsoft YaHei", sans-serif';
            sheetCtx.textAlign = 'center';
            sheetCtx.textBaseline = 'middle';
            sheetCtx.fillText(nStr, bx, by + 0.5);
            sheetCtx.restore();
          }
          if (isCatDef(def) && !isDIY) {
            // tiny paw hint for hide-and-seek cats on PET sheet
            sheetCtx.save();
            sheetCtx.globalAlpha = 0.5 + 0.3 * Math.sin(state.elapsed * 3 + i);
            sheetCtx.font = '11px sans-serif';
            sheetCtx.fillText('🐾', def.trayX + dw * 0.5 - 10, def.trayY - dh * 0.5 + 6);
            sheetCtx.restore();
          }
        }
      }

      // Draw translucent Waste Border sheet if not yet fully cleared!
      if (!isDIY && state.settings.wastePeel && state.wasteAnim[aIdx] < 1.08 && cache.wasteCanvases && cache.wasteCanvases[aIdx]) {
        SP.PeelFX.drawWasteBorderSheet(
          sheetCtx,
          cache.wasteCanvases[aIdx],
          sh.sheetW,
          sh.sheetH,
          state.wasteAnim[aIdx],
          state.elapsed
        );
      }

      // PET sheet outer border highlight
      sheetCtx.strokeStyle = 'rgba(255, 245, 228, 0.35)';
      sheetCtx.lineWidth = 2;
      sheetCtx.beginPath();
      if (sheetCtx.roundRect) {
        sheetCtx.roundRect(1, 1, sh.sheetW - 2, sh.sheetH - 2, 14);
      } else {
        sheetCtx.rect(1, 1, sh.sheetW - 2, sh.sheetH - 2);
      }
      sheetCtx.stroke();

      sheetCtx.restore();
    }

    // --- Elastic Peel Snap-Back springs ---
    function findSnapBack(stickerId, srcPackId) {
      for (var i = 0; i < snapBacks.length; i++) {
        if (snapBacks[i].stickerId === stickerId && snapBacks[i].sourcePackId === srcPackId) return snapBacks[i];
      }
      return null;
    }
    function startSnapBack(drag) {
      var p0 = Math.max(0.08, Math.min(0.98, drag.peelProgress || 0));
      for (var i = snapBacks.length - 1; i >= 0; i--) {
        if (snapBacks[i].stickerId === drag.stickerId) snapBacks.splice(i, 1);
      }
      snapBacks.push({
        stickerId: drag.stickerId,
        sourcePackId: drag.sourcePackId,
        p0: p0,
        progress: p0,
        angle: drag.peelAngle,
        spring: 0,
        t: 0
      });
      playSfx('playSnapBack');
      playSfx('haptic', 12);
    }
    function updateSnapBacks(dt) {
      for (var i = snapBacks.length - 1; i >= 0; i--) {
        var sb = snapBacks[i];
        sb.t += dt;
        var decay = Math.exp(-sb.t * 7.5);
        // Under-damped spring: sticker slaps back down, overshoots slightly, settles flat
        sb.progress = Math.max(0, sb.p0 * decay * Math.cos(sb.t * 15));
        sb.spring = decay * Math.sin(sb.t * 22);
        if (sb.t > 0.7) snapBacks.splice(i, 1);
      }
    }

    // --- Full-Viewport Floating Drag Overlay Canvas ---
    function renderDragOverlay() {
      var sz = syncCanvasSize(dom.dragOverlayCanvas);
      dragCtx.setTransform(sz.dpr, 0, 0, sz.dpr, 0, 0);
      dragCtx.clearRect(0, 0, sz.w, sz.h);

      if (!activeDrag || activeDrag.phase !== 'floating') return;
      var def = getDef(activeDrag.stickerId, activeDrag.sourcePackId);
      var tex = getTex(activeDrag.stickerId, activeDrag.sourcePackId);
      if (!def || !tex) return;

      // Smoothly scale the floating sticker to match the scene board's live zoom scale!
      var sceneScale = lastViewTransform ? lastViewTransform.scale : 0.55;
      var drawW = tex.logW * sceneScale;
      var drawH = tex.logH * sceneScale;

      // Smart vertical offset on touch devices (or tweezers) so thumb NEVER hides the sticker!
      var offsetY = activeDrag.pointerType === 'touch' ? -64 : (state.toolMode === 'tweezers' ? -14 : 0);
      var drawX = activeDrag.curClientX;
      var drawY = activeDrag.curClientY + offsetY;
      var snapLock = 0;

      // Magnetic visual pull toward target slot when inside snap-weld radius!
      if (!isDIY && activeDrag.snapInfo && activeDrag.snapInfo.snapped && lastViewTransform) {
        var sRect = dom.sceneCanvas.getBoundingClientRect();
        var snapScreenX = sRect.left + lastViewTransform.offsetX + activeDrag.snapInfo.targetX * lastViewTransform.scale;
        var snapScreenY = sRect.top + lastViewTransform.offsetY + activeDrag.snapInfo.targetY * lastViewTransform.scale;
        drawX = drawX + (snapScreenX - drawX) * 0.88;
        drawY = drawY + (snapScreenY - drawY) * 0.88;
        snapLock = 1;
      }

      var tf = activeDrag.transform || {};
      var rotRad = ((tf.rotation || 0) * Math.PI) / 180;

      SP.PeelFX.drawFloatingSticker(
        dragCtx,
        tex,
        drawX,
        drawY,
        drawW,
        drawH,
        activeDrag.vx,
        activeDrag.vy,
        state.toolMode === 'tweezers' || activeDrag.pointerType === 'touch' ? 'tweezers' : 'hand',
        state.settings.glossFx,
        state.elapsed,
        tf.finish || currentFinish(),
        tf.scale || 1,
        rotRad,
        !!tf.flipX,
        snapLock
      );
    }

    // --- Audio Mixer Modal Sync ---
    function syncAudioModal() {
      var themeNames = {
        town: '市井暖阳八音盒 (Town Lo-Fi)',
        night_market: '深夜千灯居酒屋 (Night Market Lo-Fi)',
        coastal: '海风浪声与琴音 (Coastal Breeze)'
      };
      var tk = pack.themeAudio || 'town';
      dom.audioThemeLabel.textContent = '当前主题音轨：' + (themeNames[tk] || themeNames.town);
      var mx = (SP.Audio && SP.Audio.getMixer) ? SP.Audio.getMixer() : { musicVol: 0.55, ambienceVol: 0.6, sfxVol: 0.85, musicOn: true, vinylOn: true, peelTexture: 'pet' };
      dom.optMusicOn.checked = mx.musicOn !== false;
      var mv = Math.round((typeof mx.musicVol === 'number' ? mx.musicVol : 0.55) * 100);
      var av = Math.round((typeof mx.ambienceVol === 'number' ? mx.ambienceVol : 0.6) * 100);
      var sv = Math.round((typeof mx.sfxVol === 'number' ? mx.sfxVol : 0.85) * 100);
      dom.volMusic.value = String(mv);
      dom.volMusicVal.textContent = mv + '%';
      dom.volAmbience.value = String(av);
      dom.volAmbienceVal.textContent = av + '%';
      dom.volSfx.value = String(sv);
      dom.volSfxVal.textContent = sv + '%';
      dom.optVinylOn.checked = mx.vinylOn !== false;
      var pt = mx.peelTexture || 'pet';
      dom.peelTexPet.classList.toggle('active', pt === 'pet');
      dom.peelTexWashi.classList.toggle('active', pt === 'washi');
      dom.peelTexResin.classList.toggle('active', pt === 'resin');
    }

    function pushAudioMixer() {
      if (!SP.Audio || !SP.Audio.setMixer) return;
      var mv = Number(dom.volMusic.value) / 100;
      var av = Number(dom.volAmbience.value) / 100;
      var sv = Number(dom.volSfx.value) / 100;
      dom.volMusicVal.textContent = Math.round(mv * 100) + '%';
      dom.volAmbienceVal.textContent = Math.round(av * 100) + '%';
      dom.volSfxVal.textContent = Math.round(sv * 100) + '%';
      SP.Audio.setMixer({
        musicOn: dom.optMusicOn.checked,
        musicVol: mv,
        ambienceVol: av,
        sfxVol: sv,
        vinylOn: dom.optVinylOn.checked
      });
    }

    // --- Setup All Event Listeners (all registered via listen() for clean destroy!) ---
    function bindEvents() {
      var unlockOnce = function () { if (SP.Audio && SP.Audio.unlock) SP.Audio.unlock(); };
      listen(document, 'pointerdown', unlockOnce, { passive: true });
      listen(document, 'touchstart', unlockOnce, { passive: true });

      listen(global, 'pointermove', function (e) {
        var nx = (e.clientX / Math.max(1, global.innerWidth)) * 2 - 1;
        var ny = (e.clientY / Math.max(1, global.innerHeight)) * 2 - 1;
        state.tiltX += (nx - state.tiltX) * 0.15;
        state.tiltY += (ny - state.tiltY) * 0.15;
      }, { passive: true });

      if (global.DeviceOrientationEvent) {
        listen(global, 'deviceorientation', function (ev) {
          if (typeof ev.gamma === 'number' && typeof ev.beta === 'number') {
            state.tiltX = Math.max(-1, Math.min(1, ev.gamma / 35));
            state.tiltY = Math.max(-1, Math.min(1, (ev.beta - 45) / 35));
          }
        }, true);
      }

      listen(document, 'visibilitychange', function () {
        if (SP.Audio && SP.Audio.setPageVisible) SP.Audio.setPageVisible(!document.hidden);
      });

      // --- Top HUD Buttons ---
      function setTool(m) {
        state.toolMode = m;
        var hints = {
          hand: isDIY
            ? 'DIY 贴纸模式：从右侧自由撕贴，点击已贴贴纸可缩放/旋转/镜像，来回轻抚小猫可撸猫！'
            : '贴纸模式：从右侧撕起贴纸贴到底卡；来回轻抚小猫可撸猫，长按已贴贴纸可揭起微调',
          tweezers: '镊子模式：防手指遮挡精准对位；点击任意已贴贴纸可直接揭起重新挪位或放回贴纸册',
          squeegee: '刮板模式：划过微微翘起的大件贴纸即可抹平服帖，泛起亮膜/镭射高光'
        };
        setHint(hints[m]);
        syncUI();
      }
      listen(dom.toolHand, 'click', function () { setTool('hand'); });
      listen(dom.toolTweezers, 'click', function () { setTool('tweezers'); });
      listen(dom.toolSqueegee, 'click', function () { setTool('squeegee'); });

      // Positioning Guide Mode toggle (保姆定位 / 十字锚点 / 无框盲贴)
      if (dom.btnGuideMode) {
        listen(dom.btnGuideMode, 'click', function () {
          unlockOnce();
          var next = cycleNext(GUIDE_ORDER, state.guideMode || 'guide');
          if (core.setGuideMode) core.setGuideMode(next);
          else {
            state.guideMode = next;
            core.saveProgress();
          }
          playSfx('playSheetFlip');
          showToast(GUIDE_META[next].toast, false);
          syncUI();
        });
      }

      // 4 Sticker Finishes
      listen(dom.btnStickerFinish, 'click', function () {
        unlockOnce();
        var next = cycleNext(FINISH_ORDER, currentFinish());
        if (core.setFinish) {
          core.setFinish(next);
        } else {
          state.stickerFinish = next;
          core.saveProgress();
        }
        playSfx('playSheetFlip');
        showToast(FINISH_META[next].toast, false);
        syncUI();
      });

      // 4 Card Surfaces with 3D Flip
      listen(dom.btnCardSurface, 'click', function () {
        unlockOnce();
        var next = cycleNext(SURFACE_ORDER, state.surfaceType);
        if (core.flipSurface) {
          core.flipSurface(next);
        } else {
          state.surfaceType = next;
          core.saveProgress();
        }
        playSfx('playCardFlip');
        showToast(SURFACE_META[next].toast, false);
        syncUI();
      });

      // 3 Weathers
      listen(dom.btnWeatherCycle, 'click', function () {
        unlockOnce();
        var next = cycleNext(WEATHER_ORDER, state.weather || 'sunny');
        if (core.setWeather) {
          core.setWeather(next);
        } else {
          state.weather = next;
          core.saveProgress();
        }
        if (SP.Audio && SP.Audio.setWeather) SP.Audio.setWeather(next);
        showToast(WEATHER_META[next].toast, false);
        syncUI();
      });

      // 3 Times
      listen(dom.btnTimeCycle, 'click', function () {
        unlockOnce();
        var next = cycleNext(TIME_ORDER, state.timeMode);
        if (core.setTimeMode) {
          core.setTimeMode(next);
        } else {
          state.timeMode = next;
          core.saveProgress();
        }
        showToast(TIME_META[next].toast, false);
        syncUI();
      });

      // Fireworks
      listen(dom.btnFireworks, 'click', function () {
        unlockOnce();
        if (core.triggerCelebrationFireworks) {
          core.triggerCelebrationFireworks();
        } else {
          playSfx('playFirework');
        }
        showToast('🎆 烟花在街角夜空盛放！', false);
      });

      listen(dom.btnRefToggle, 'click', function () {
        refView.open = !refView.open;
        syncUI();
      });
      listen(dom.btnRefClose, 'click', function () {
        refView.open = false;
        syncUI();
      });

      // Hold-to-Peek translucent reference overlay
      function startPeek(e) {
        e.preventDefault();
        state.overlayPeekTarget = 0.62;
        dom.btnOverlayPeek.classList.add('active');
      }
      function endPeek() {
        state.overlayPeekTarget = 0;
        dom.btnOverlayPeek.classList.remove('active');
      }
      listen(dom.btnOverlayPeek, 'pointerdown', startPeek);
      listen(global, 'pointerup', endPeek);
      listen(global, 'pointercancel', endPeek);

      listen(dom.btnResetView, 'click', function () {
        core.resetCamera();
        showToast('🔍 已恢复全卡视角', false);
      });

      listen(dom.btnTimelapse, 'click', function () {
        if (state.timelapse.active) core.stopTimelapse();
        else core.startTimelapse();
      });
      listen(dom.btnTlStop, 'click', function () { core.stopTimelapse(); });

      // Stories / Zones / Cats Modal
      function openStoriesModal(tab) {
        if (tab) activeStoryTab = tab;
        renderStoriesModal();
        openModal(dom.modalStories);
      }
      listen(dom.btnStories, 'click', function () { openStoriesModal(); });
      listen(dom.btnPackInfo, 'click', function () { openStoriesModal('zones'); });
      listen(dom.tabStoryZones, 'click', function () { setStoryTab('zones'); });
      listen(dom.tabStoryChains, 'click', function () { setStoryTab('chains'); });
      listen(dom.tabStoryCats, 'click', function () { setStoryTab('cats'); });

      // Audio Mixer Modal
      listen(dom.btnAudioMixer, 'click', function () {
        unlockOnce();
        syncAudioModal();
        openModal(dom.modalAudio);
      });
      listen(dom.optMusicOn, 'change', pushAudioMixer);
      listen(dom.volMusic, 'input', pushAudioMixer);
      listen(dom.volAmbience, 'input', pushAudioMixer);
      listen(dom.volSfx, 'input', pushAudioMixer);
      listen(dom.optVinylOn, 'change', pushAudioMixer);
      [
        { el: dom.peelTexPet, val: 'pet', label: 'PET 亮膜' },
        { el: dom.peelTexWashi, val: 'washi', label: '和纸磨砂' },
        { el: dom.peelTexResin, val: 'resin', label: '厚滴胶' }
      ].forEach(function (item) {
        listen(item.el, 'click', function () {
          unlockOnce();
          if (SP.Audio && SP.Audio.setPeelTexture) SP.Audio.setPeelTexture(item.val);
          syncAudioModal();
          playSfx('playPeelGrain', 10);
          later(function () { playSfx('playPeelRelease'); }, 140);
          showToast('🎧 撕拉声学已切换为【' + item.label + '】', false);
        });
      });
      listen(dom.btnAudioTest, 'click', function () {
        unlockOnce();
        playSfx('playPeelGrain', 12);
        later(function () { playSfx('playPeelRelease'); }, 130);
        later(function () { playSfx('playStickPress', true); }, 320);
      });

      // Export Modal: PNG + 15s WebM Timelapse + Share Code
      listen(dom.btnExport, 'click', function () {
        var url = core.exportMemorialPNG();
        dom.exportPreviewImg.src = url;
        dom.btnDownloadPng.href = url;
        dom.btnDownloadPng.download = (pack.title || '造景贴纸') + '-纪念卡.png';
        var surf = SURFACE_META[state.surfaceType] || SURFACE_META.matte;
        var fin = FINISH_META[currentFinish()] || FINISH_META.gloss;
        dom.exportMetaText.textContent =
          surf.label + ' · ' + fin.label + ' · 已贴 ' + placedCount() + (isDIY ? ' 枚' : ('/' + pack.stickers.length + ' 张'));
        if (!webmBusy) {
          dom.webmProgressWrap.classList.add('hidden');
          dom.btnDownloadWebm.classList.add('hidden');
        }
        openModal(dom.modalExport);
      });

      listen(dom.btnRecordWebm, 'click', function () {
        if (webmBusy) return;
        if (!core.recordTimelapseVideo) {
          showToast('当前版本暂不支持 WebM 录制', false);
          return;
        }
        if (placedCount() === 0) {
          showToast('先贴上几张贴纸再录制 15 秒延时视频哦~', false);
          return;
        }
        webmBusy = true;
        dom.btnRecordWebm.disabled = true;
        dom.webmProgressWrap.classList.remove('hidden');
        dom.btnDownloadWebm.classList.add('hidden');
        dom.webmProgressFill.style.width = '4%';
        dom.webmStatusText.textContent = '🎬 正在录制 15 秒高清 WebM 延时视频...';
        Promise.resolve(core.recordTimelapseVideo(function (p) {
          var pct = Math.max(0, Math.min(100, Math.round((p || 0) * 100)));
          dom.webmProgressFill.style.width = pct + '%';
          dom.webmStatusText.textContent = '🎬 正在录制延时视频 ' + pct + '%...';
        })).then(function (res) {
          webmBusy = false;
          dom.btnRecordWebm.disabled = false;
          if (res && res.url) {
            dom.webmProgressFill.style.width = '100%';
            dom.webmStatusText.textContent = '✅ 15 秒 WebM 延时视频录制完成！';
            dom.btnDownloadWebm.href = res.url;
            dom.btnDownloadWebm.download = (pack.title || '造景贴纸') + '-15s延时.webm';
            dom.btnDownloadWebm.classList.remove('hidden');
            showToast('🎬 WebM 延时视频已生成，点击即可下载！', true);
          } else {
            dom.webmStatusText.textContent = '⚠️ 当前浏览器不支持 MediaRecorder 录制，请使用桌面 Chrome / Edge';
          }
        }).catch(function () {
          webmBusy = false;
          dom.btnRecordWebm.disabled = false;
          dom.webmStatusText.textContent = '⚠️ 录制中断，请重试';
        });
      });

      listen(dom.btnCopyShareCode, 'click', function () {
        if (!SP.Creator || !SP.Creator.encodeShareCode) {
          showToast('分享码模块未就绪', false);
          return;
        }
        var code = SP.Creator.encodeShareCode(core);
        dom.shareCodeInput.value = code;
        dom.shareCodeInput.select();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            showToast('🔗 作品分享码已复制到剪贴板！', false);
          }, function () {
            showToast('🔗 分享码已生成，可手动全选复制', false);
          });
        } else {
          showToast('🔗 分享码已生成，可手动全选复制', false);
        }
      });

      listen(dom.btnImportShareCode, 'click', function () {
        var code = (dom.shareCodeInput.value || '').trim();
        if (!code) {
          showToast('请先粘贴好友的作品分享码', false);
          return;
        }
        if (core.applyShareCode) {
          var ok = core.applyShareCode(code);
          if (ok) {
            closeModal(dom.modalExport);
            showToast('✨ 已成功还原好友的造景作品！', true);
            syncUI();
            return;
          }
        }
        showToast('⚠️ 分享码无效或对应主题未加载', false);
      });

      // DIY Transform Floating Bar Controls
      function mutateSelected(mutator) {
        if (!isDIY || !state.selectedInstanceId) return;
        var p = findPlacedByInstance(state.selectedInstanceId);
        if (!p) return;
        var patch = mutator(p);
        if (patch && core.updatePlacedTransform) {
          core.updatePlacedTransform(instanceKey(p), patch);
        } else if (patch) {
          for (var k in patch) p[k] = patch[k];
          core.saveProgress();
        }
        syncUI();
      }
      listen(dom.diyScaleDown, 'click', function () {
        mutateSelected(function (p) { return { scale: Math.max(0.35, Math.round(((p.scale || 1) - 0.12) * 100) / 100) }; });
      });
      listen(dom.diyScaleUp, 'click', function () {
        mutateSelected(function (p) { return { scale: Math.min(2.6, Math.round(((p.scale || 1) + 0.12) * 100) / 100) }; });
      });
      listen(dom.diyRotLeft, 'click', function () {
        mutateSelected(function (p) { return { rotation: ((p.rotation || 0) - 15) % 360 }; });
      });
      listen(dom.diyRotRight, 'click', function () {
        mutateSelected(function (p) { return { rotation: ((p.rotation || 0) + 15) % 360 }; });
      });
      listen(dom.diyFlipX, 'click', function () {
        mutateSelected(function (p) { return { flipX: !p.flipX }; });
      });
      listen(dom.diyLayerDown, 'click', function () {
        mutateSelected(function (p) { return { zOffset: (p.zOffset || 0) - 40 }; });
      });
      listen(dom.diyLayerUp, 'click', function () {
        mutateSelected(function (p) { return { zOffset: (p.zOffset || 0) + 40 }; });
      });
      listen(dom.diyFinishCycle, 'click', function () {
        mutateSelected(function (p) { return { finish: cycleNext(FINISH_ORDER, p.finish || currentFinish()) }; });
      });
      listen(dom.diyDuplicate, 'click', function () {
        if (!isDIY || !state.selectedInstanceId) return;
        if (core.duplicatePlaced) {
          var dup = core.duplicatePlaced(state.selectedInstanceId);
          if (dup && core.selectPlacedInstance) core.selectPlacedInstance(instanceKey(dup));
          showToast('📋 已复制一枚相同贴纸', false);
          syncUI();
        }
      });
      listen(dom.diyDelete, 'click', function () {
        if (!isDIY || !state.selectedInstanceId) return;
        if (core.deletePlaced) core.deletePlaced(state.selectedInstanceId);
        if (core.selectPlacedInstance) core.selectPlacedInstance(null);
        else state.selectedInstanceId = null;
        showToast('🗑️ 已移除选中贴纸', false);
        syncUI();
      });
      listen(dom.diyDeselect, 'click', function () {
        if (core.selectPlacedInstance) core.selectPlacedInstance(null);
        else state.selectedInstanceId = null;
        syncUI();
      });

      // Settings Modal
      listen(dom.btnSettings, 'click', function () { openModal(dom.modalSettings); });

      var sessionModals = [dom.modalStories, dom.modalAudio, dom.modalSettings, dom.modalExport];
      sessionModals.forEach(function (backdrop) {
        if (!backdrop) return;
        listen(backdrop, 'click', function (e) {
          if (e.target === backdrop) closeModal(backdrop);
        });
        var btns = backdrop.querySelectorAll('[data-close-modal]');
        for (var cb = 0; cb < btns.length; cb++) {
          (function (btn) {
            listen(btn, 'click', function () {
              closeModal(document.getElementById(btn.getAttribute('data-close-modal')));
            });
          })(btns[cb]);
        }
      });

      listen(dom.optWastePeel, 'change', function () {
        state.settings.wastePeel = dom.optWastePeel.checked;
        if (!state.settings.wastePeel) {
          for (var s = 0; s < pack.sheets.length; s++) {
            state.wasteCleared[s] = true;
            state.wasteAnim[s] = 1.2;
          }
        }
        core.saveProgress();
        syncUI();
      });
      listen(dom.optManualSqueegee, 'change', function () {
        state.settings.manualSqueegee = dom.optManualSqueegee.checked;
        if (!state.settings.manualSqueegee) {
          for (var id in state.placedMap) state.placedMap[id].pressProgress = 1;
        }
        core.saveProgress();
        syncUI();
      });
      listen(dom.optGentleSnap, 'change', function () {
        state.settings.gentleSnap = dom.optGentleSnap.checked;
        core.saveProgress();
      });
      listen(dom.optSound, 'change', function () {
        state.settings.sound = dom.optSound.checked;
        SP.Audio.setEnabled(state.settings.sound);
        core.saveProgress();
      });
      listen(dom.optGlossFx, 'change', function () {
        state.settings.glossFx = dom.optGlossFx.checked;
        core.saveProgress();
      });
      listen(dom.btnResetSave, 'click', function () {
        core.resetAllProgress();
        closeModal(dom.modalSettings);
      });
      listen(dom.btnDemoFill, 'click', function () {
        core.demoFillTown();
        closeModal(dom.modalSettings);
      });

      // Binder header actions
      listen(dom.btnQuickWaste, 'click', function () {
        unlockOnce();
        core.completeWastePeel(state.activeSheet, false);
      });
      listen(dom.btnSheetZoom, 'click', function () {
        sheetView.zoom = sheetView.zoom > 1.1 ? 1 : 1.45;
        dom.btnSheetZoom.textContent = sheetView.zoom > 1.1 ? '🔍 1.5x' : '🔍 1x';
      });
      listen(dom.btnHintFind, 'click', function () {
        if (isDIY) {
          showToast('🎨 DIY 自由沙盒没有固定位置限制，想贴哪里就贴哪里！', false);
          return;
        }
        var targetId = state.selectedStickerId;
        if (!targetId || state.placedMap[targetId]) {
          for (var i = 0; i < pack.stickers.length; i++) {
            var st = pack.stickers[i];
            if (st.sheet === state.activeSheet && !state.placedMap[st.id]) {
              targetId = st.id;
              state.selectedStickerId = st.id;
              break;
            }
          }
        }
        var def = state.stickerById[targetId];
        if (!def) {
          showToast('本页贴纸已经全部贴完啦，切换下一页吧！', false);
          return;
        }
        focusRefCardOnSticker(def);
        var fNum = def.stepNum ? ('#' + (def.stepNum < 10 ? '0' + def.stepNum : def.stepNum) + ' ') : '';
        showToast('🔎 已在参考卡与底卡上同步高亮 ' + fNum + '「' + def.name + '」的定位线！', false);
        syncUI();
      });

      listen(dom.binderMobileToggle, 'click', function () {
        dom.petBinder.classList.toggle('collapsed');
      });

      // --- Floating Reference Card, PET Sheet, Unified Drag, Scene Board ---
      setupRefCardInteractions();
      setupPetSheetInteractions();
      setupUnifiedDragFinish();
      setupSceneCanvasInteractions();

      // --- Keyboard Shortcuts ---
      listen(global, 'keydown', function (e) {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          state.overlayPeekTarget = 0.62;
          dom.btnOverlayPeek.classList.add('active');
        } else if (e.key === 'r' || e.key === 'R') {
          refView.open = !refView.open;
          syncUI();
        } else if (e.key === 'g' || e.key === 'G') {
          if (!isDIY && dom.btnGuideMode) dom.btnGuideMode.click();
        } else if (e.key === 'f' || e.key === 'F') {
          dom.btnStickerFinish.click();
        } else if (e.key === 'w' || e.key === 'W') {
          dom.btnWeatherCycle.click();
        } else if (e.key === 't' || e.key === 'T') {
          dom.btnTimeCycle.click();
        } else if (e.key === '0') {
          core.resetCamera();
        } else if (e.key === '1') {
          setTool('hand');
        } else if (e.key === '2') {
          setTool('tweezers');
        } else if (e.key === '3') {
          setTool('squeegee');
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && isDIY && state.selectedInstanceId) {
          dom.diyDelete.click();
        } else if (e.key === 'Escape') {
          sessionModals.forEach(closeModal);
        }
      });
      listen(global, 'keyup', function (e) {
        if (e.code === 'Space') {
          state.overlayPeekTarget = 0;
          dom.btnOverlayPeek.classList.remove('active');
        }
      });
    }

    function setupRefCardInteractions() {
      var winDrag = null;
      listen(dom.refCardDragHandle, 'pointerdown', function (e) {
        if (e.target.closest('button')) return;
        e.preventDefault();
        dom.refCardDragHandle.setPointerCapture(e.pointerId);
        var rect = dom.refCardWindow.getBoundingClientRect();
        var parentRect = dom.stageArea.getBoundingClientRect();
        winDrag = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origLeft: rect.left - parentRect.left,
          origTop: rect.top - parentRect.top
        };
      });
      listen(dom.refCardDragHandle, 'pointermove', function (e) {
        if (!winDrag || winDrag.id !== e.pointerId) return;
        var parentRect = dom.stageArea.getBoundingClientRect();
        var w = dom.refCardWindow.offsetWidth;
        var h = dom.refCardWindow.offsetHeight;
        var nl = Math.max(4, Math.min(parentRect.width - w - 4, winDrag.origLeft + (e.clientX - winDrag.startX)));
        var nt = Math.max(4, Math.min(parentRect.height - h - 4, winDrag.origTop + (e.clientY - winDrag.startY)));
        dom.refCardWindow.style.left = nl + 'px';
        dom.refCardWindow.style.top = nt + 'px';
      });
      listen(dom.refCardDragHandle, 'pointerup', function () { winDrag = null; });
      listen(dom.refCardDragHandle, 'pointercancel', function () { winDrag = null; });

      var winResize = null;
      listen(dom.refResizeHandle, 'pointerdown', function (e) {
        e.preventDefault();
        dom.refResizeHandle.setPointerCapture(e.pointerId);
        winResize = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origW: dom.refCardWindow.offsetWidth,
          origH: dom.refCardWindow.offsetHeight
        };
      });
      listen(dom.refResizeHandle, 'pointermove', function (e) {
        if (!winResize || winResize.id !== e.pointerId) return;
        var nw = Math.max(190, Math.min(dom.stageArea.clientWidth - 20, winResize.origW + (e.clientX - winResize.startX)));
        var nh = Math.max(240, Math.min(dom.stageArea.clientHeight - 20, winResize.origH + (e.clientY - winResize.startY)));
        dom.refCardWindow.style.width = nw + 'px';
        dom.refCardWindow.style.height = nh + 'px';
      });
      listen(dom.refResizeHandle, 'pointerup', function () { winResize = null; });
      listen(dom.refResizeHandle, 'pointercancel', function () { winResize = null; });

      listen(dom.btnRefZoomIn, 'click', function () { refView.zoom = Math.min(3.6, refView.zoom * 1.28); });
      listen(dom.btnRefZoomOut, 'click', function () { refView.zoom = Math.max(1, refView.zoom / 1.28); });
      listen(dom.btnRefReset, 'click', function () { refView.zoom = 1; refView.panX = 0; refView.panY = 0; });
      listen(dom.refCardCanvas, 'wheel', function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.15 : 0.87;
        refView.zoom = Math.max(1, Math.min(3.6, refView.zoom * factor));
      }, { passive: false });

      var refPan = null;
      listen(dom.refCardCanvas, 'pointerdown', function (e) {
        e.preventDefault();
        dom.refCardCanvas.setPointerCapture(e.pointerId);
        refPan = { id: e.pointerId, lx: e.clientX, ly: e.clientY };
      });
      listen(dom.refCardCanvas, 'pointermove', function (e) {
        if (!refPan || refPan.id !== e.pointerId) return;
        refView.panX += e.clientX - refPan.lx;
        refView.panY += e.clientY - refPan.ly;
        refPan.lx = e.clientX;
        refPan.ly = e.clientY;
      });
      listen(dom.refCardCanvas, 'pointerup', function () { refPan = null; });
      listen(dom.refCardCanvas, 'pointercancel', function () { refPan = null; });
    }

    function setupPetSheetInteractions() {
      listen(dom.petSheetCanvas, 'wheel', function (e) {
        e.preventDefault();
        sheetView.scrollY += e.deltaY * 0.8;
      }, { passive: false });

      listen(dom.petSheetCanvas, 'pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (SP.Audio && SP.Audio.unlock) SP.Audio.unlock();
        var pt = clientToSheet(e.clientX, e.clientY);
        var sh = pt.tr.sheet;
        var needsWaste = needsWasteSheet();

        if (needsWaste) {
          var distCorner = Math.hypot(pt.x - (sh.sheetW - 35), pt.y - 35);
          if (distCorner < 150 || (pt.x > sh.sheetW * 0.55 && pt.y < 180)) {
            e.preventDefault();
            wasteDrag = {
              pointerId: e.pointerId,
              sheetIdx: state.activeSheet,
              startClientX: e.clientX,
              startClientY: e.clientY,
              lastClientX: e.clientX,
              lastClientY: e.clientY
            };
            return;
          }
          sheetPan = { pointerId: e.pointerId, lx: e.clientX, ly: e.clientY };
          return;
        }

        var hit = hitTestSheetSticker(pt.x, pt.y);
        if (hit) {
          e.preventDefault();
          state.selectedStickerId = hit.id;
          syncUI();
          activeDrag = {
            pointerId: e.pointerId,
            pointerType: e.pointerType,
            stickerId: hit.id,
            sourcePackId: isDIY ? diy.packId : pack.id,
            instanceId: null,
            origin: 'tray',
            phase: 'peeling',
            startClientX: e.clientX,
            startClientY: e.clientY,
            curClientX: e.clientX,
            curClientY: e.clientY,
            lastClientX: e.clientX,
            lastClientY: e.clientY,
            vx: 0,
            vy: 0,
            peelProgress: 0.05,
            peelAngle: -Math.PI * 0.75,
            originalBoardPos: null,
            transform: { finish: currentFinish(), scale: 1, rotation: 0, flipX: false, zOffset: 0 }
          };
          setHint('继续往外拉撕起「' + hit.name + '」，半途松手还会弹性弹回哦！');
        } else {
          sheetPan = { pointerId: e.pointerId, lx: e.clientX, ly: e.clientY };
        }
      });
    }

    function setupUnifiedDragFinish() {
      listen(global, 'pointermove', function (e) {
        if (wasteDrag && wasteDrag.pointerId === e.pointerId) {
          var sIdx = wasteDrag.sheetIdx;
          var dx = wasteDrag.startClientX - e.clientX;
          var dy = e.clientY - wasteDrag.startClientY;
          var stepSpeed = Math.hypot(e.clientX - wasteDrag.lastClientX, e.clientY - wasteDrag.lastClientY);
          wasteDrag.lastClientX = e.clientX;
          wasteDrag.lastClientY = e.clientY;

          var rect = dom.petSheetCanvas.getBoundingClientRect();
          var span = Math.max(180, Math.min(rect.width, rect.height) * 0.92);
          var diagPull = Math.max(0, (dx + dy) * 0.65);
          var prog = Math.max(0, Math.min(1.05, diagPull / span));
          state.wasteAnim[sIdx] = prog;
          if (stepSpeed > 1.5) playSfx('playWasteGrain', stepSpeed);
          if (prog >= 0.62) {
            wasteDrag = null;
            core.completeWastePeel(sIdx, false);
          }
          return;
        }

        if (sheetPan && sheetPan.pointerId === e.pointerId) {
          sheetView.scrollY -= (e.clientY - sheetPan.ly);
          sheetView.scrollX -= (e.clientX - sheetPan.lx);
          sheetPan.lx = e.clientX;
          sheetPan.ly = e.clientY;
          return;
        }

        if (activeDrag && activeDrag.pointerId === e.pointerId) {
          var vx = e.clientX - activeDrag.lastClientX;
          var vy = e.clientY - activeDrag.lastClientY;
          var speed = Math.hypot(vx, vy);
          activeDrag.vx = activeDrag.vx * 0.6 + vx * 0.4;
          activeDrag.vy = activeDrag.vy * 0.6 + vy * 0.4;
          activeDrag.lastClientX = e.clientX;
          activeDrag.lastClientY = e.clientY;
          activeDrag.curClientX = e.clientX;
          activeDrag.curClientY = e.clientY;

          if (activeDrag.phase === 'peeling') {
            var pullDx = e.clientX - activeDrag.startClientX;
            var pullDy = e.clientY - activeDrag.startClientY;
            var pullDist = Math.hypot(pullDx, pullDy);
            if (pullDist > 3) activeDrag.peelAngle = Math.atan2(pullDy, pullDx);
            activeDrag.peelProgress = Math.min(1, pullDist / 54);
            if (speed > 1.2) playSfx('playPeelGrain', speed);

            var stageRect = dom.sceneCanvas.getBoundingClientRect();
            var enteredStage = e.clientX >= stageRect.left && e.clientX <= stageRect.right && e.clientY >= stageRect.top && e.clientY <= stageRect.bottom;
            if (activeDrag.peelProgress >= 1 || (enteredStage && pullDist > 18)) {
              activeDrag.phase = 'floating';
              playSfx('playPeelRelease');
              playSfx('haptic', 10);
            }
          }

          if (activeDrag.phase === 'floating' && core.setDragPreview) {
            var moveOffY = activeDrag.pointerType === 'touch' ? -64 : (state.toolMode === 'tweezers' ? -14 : 0);
            var moveWpt = clientToSceneWorld(activeDrag.curClientX, activeDrag.curClientY + moveOffY);
            core.setDragPreview({
              stickerId: activeDrag.stickerId,
              sourcePackId: activeDrag.sourcePackId,
              worldX: moveWpt.x,
              worldY: moveWpt.y,
              insideStage: moveWpt.insideStage
            });
            var snap = (!isDIY && moveWpt.insideStage && core.getSnapInfo)
              ? core.getSnapInfo(activeDrag.stickerId, moveWpt.x, moveWpt.y, activeDrag.sourcePackId)
              : null;
            activeDrag.snapInfo = snap;
            if (snap && snap.snapped) {
              if (!activeDrag.wasSnapped) {
                activeDrag.wasSnapped = true;
                playSfx('haptic', 8);
              }
              setHint('✓ 咔哒咬合！松手即可将 #' + (snap.stepNum < 10 ? '0' + snap.stepNum : snap.stepNum) + '「' + snap.def.name + '」严丝合缝贴紧！');
            } else {
              activeDrag.wasSnapped = false;
            }
          }
        }
      });

      function endGlobalDrag(e) {
        if (wasteDrag && wasteDrag.pointerId === e.pointerId) {
          var sIdx = wasteDrag.sheetIdx;
          if (state.wasteAnim[sIdx] >= 0.38) core.completeWastePeel(sIdx, false);
          else state.wasteAnim[sIdx] = 0;
          wasteDrag = null;
        }
        if (sheetPan && sheetPan.pointerId === e.pointerId) sheetPan = null;

        if (activeDrag && activeDrag.pointerId === e.pointerId) {
          var drag = activeDrag;
          activeDrag = null;
          if (core.setDragPreview) core.setDragPreview(null);

          if (drag.phase === 'peeling') {
            // Released before 100% peeled -> trigger elastic snap-back spring!
            if (drag.peelProgress > 0.08) startSnapBack(drag);
            syncUI();
            return;
          }

          if (drag.phase === 'floating') {
            var offsetY = drag.pointerType === 'touch' ? -64 : (state.toolMode === 'tweezers' ? -14 : 0);
            var dropX = drag.curClientX;
            var dropY = drag.curClientY + offsetY;
            var worldPt = clientToSceneWorld(dropX, dropY);
            var binderRect = dom.petBinder.getBoundingClientRect();
            var droppedOnBinder =
              drag.curClientX >= binderRect.left && drag.curClientX <= binderRect.right &&
              drag.curClientY >= binderRect.top && drag.curClientY <= binderRect.bottom;

            var placeOpts = isDIY ? {
              instanceId: drag.instanceId || undefined,
              sourcePackId: drag.sourcePackId || pack.id,
              scale: (drag.transform && drag.transform.scale) || 1,
              rotation: (drag.transform && drag.transform.rotation) || 0,
              flipX: !!(drag.transform && drag.transform.flipX),
              zOffset: (drag.transform && drag.transform.zOffset) || 0,
              finish: (drag.transform && drag.transform.finish) || currentFinish()
            } : undefined;

            if (worldPt.insideStage && !droppedOnBinder) {
              var placed = core.placeSticker(drag.stickerId, worldPt.x, worldPt.y, placeOpts);
              var def = getDef(drag.stickerId, drag.sourcePackId);
              if (placed) {
                if (isDIY && core.selectPlacedInstance) core.selectPlacedInstance(instanceKey(placed));
                playSfx('haptic', 15);
                if (def) {
                  if (placed.pressProgress < 1) {
                    setHint((placed.snapped ? '✓ 已精准咬合「' : '「') + def.name + '」！手指/鼠标划过一下即可刮平服帖');
                  } else if (isDIY) {
                    setHint('已贴好「' + def.name + '」· 上方工具条可缩放、旋转、镜像与叠层');
                  } else if (placed.snapped) {
                    setHint('✓ 「' + def.name + '」已严丝合缝贴紧！继续挑下一枚编号贴纸吧');
                  } else {
                    setHint('已贴好「' + def.name + '」· 继续对照编号轮廓线寻找下一张贴纸吧');
                  }
                }
                // Auto-advance to the next unfinished PET sheet when current sheet is 100% completed in Story mode!
                if (!isDIY) {
                  var finishedSheet = state.activeSheet;
                  var leftOnCur = 0;
                  for (var ci = 0; ci < pack.stickers.length; ci++) {
                    if (pack.stickers[ci].sheet === finishedSheet && !state.placedMap[pack.stickers[ci].id]) leftOnCur++;
                  }
                  if (leftOnCur === 0 && state.placementOrder.length < pack.stickers.length) {
                    var nextSheet = -1;
                    for (var ns = 0; ns < pack.sheets.length; ns++) {
                      var tryIdx = (finishedSheet + 1 + ns) % pack.sheets.length;
                      var hasUnplaced = pack.stickers.some(function (st) { return st.sheet === tryIdx && !state.placedMap[st.id]; });
                      if (hasUnplaced) { nextSheet = tryIdx; break; }
                    }
                    if (nextSheet !== -1 && nextSheet !== finishedSheet) {
                      (function (fS, nS) {
                        later(function () {
                          if (destroyed || state.activeSheet !== fS) return;
                          setActiveSheetIdx(nS);
                          sheetView.scrollY = 0;
                          sheetView.scrollX = 0;
                          playSfx('playSheetFlip');
                          showToast('✨ 第 ' + (fS + 1) + ' 张 PET 贴纸全部贴齐！自动翻到第 ' + (nS + 1) + ' 页「' + (pack.sheets[nS].shortName || '') + '」', true);
                          syncUI();
                        }, 680);
                      })(finishedSheet, nextSheet);
                    }
                  }
                }
              }
            } else if (drag.origin === 'board' && !droppedOnBinder && drag.originalBoardPos) {
              core.placeSticker(drag.stickerId, drag.originalBoardPos.x, drag.originalBoardPos.y, placeOpts);
            } else if (drag.origin === 'board' && droppedOnBinder) {
              var defBack = getDef(drag.stickerId, drag.sourcePackId);
              showToast('↩️ 已将「' + (defBack ? defBack.name : '贴纸') + '」放回 PET 贴纸册', false);
            }
          }
          syncUI();
        }
      }

      listen(global, 'pointerup', endGlobalDrag);
      listen(global, 'pointercancel', endGlobalDrag);
    }

    function setupSceneCanvasInteractions() {
      function zoomAtClientPoint(clientX, clientY, newZoom) {
        var rect = dom.sceneCanvas.getBoundingClientRect();
        var lx = clientX - rect.left;
        var ly = clientY - rect.top;
        var oldView = core.getViewTransform(rect.width, rect.height);
        var wx = (lx - oldView.offsetX) / oldView.scale;
        var wy = (ly - oldView.offsetY) / oldView.scale;

        var clamped = Math.max(0.75, Math.min(3.4, newZoom));
        state.camera.targetZoom = clamped;
        var newScale = oldView.baseScale * clamped;
        state.camera.targetPanX = lx - wx * newScale - (rect.width - pack.worldW * newScale) * 0.5;
        state.camera.targetPanY = ly - wy * newScale - (rect.height - pack.worldH * newScale) * 0.5;
      }

      function tryPetAt(wx, wy, hit) {
        if (!core.petAt) return false;
        var now = Date.now();
        if (now - lastPetAt < 140) return true;
        var res = core.petAt(wx, wy);
        if (res) {
          lastPetAt = now;
          if (hit) hit.bounce = Math.max(hit.bounce || 0, 0.35);
          return true;
        }
        return false;
      }

      function beginLift(e, hit) {
        var iid = instanceKey(hit);
        var sid = stickerKey(hit);
        var spid = hit.sourcePackId || pack.id;
        var lifted = core.liftPlacedSticker(iid);
        if (!lifted) return null;
        if (isDIY && core.selectPlacedInstance) core.selectPlacedInstance(null);
        return {
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          stickerId: sid,
          sourcePackId: spid,
          instanceId: isDIY ? iid : null,
          origin: 'board',
          phase: 'floating',
          startClientX: e.clientX,
          startClientY: e.clientY,
          curClientX: e.clientX,
          curClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          vx: 0,
          vy: 0,
          peelProgress: 1,
          peelAngle: 0,
          originalBoardPos: { x: lifted.x, y: lifted.y },
          transform: {
            scale: lifted.scale || 1,
            rotation: lifted.rotation || 0,
            flipX: !!lifted.flipX,
            zOffset: lifted.zOffset || 0,
            finish: lifted.finish || currentFinish()
          }
        };
      }

      listen(dom.sceneCanvas, 'wheel', function (e) {
        e.preventDefault();
        var factor = e.deltaY < 0 ? 1.15 : 0.87;
        zoomAtClientPoint(e.clientX, e.clientY, state.camera.targetZoom * factor);
      }, { passive: false });

      listen(dom.sceneCanvas, 'pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (SP.Audio && SP.Audio.unlock) SP.Audio.unlock();
        dom.sceneCanvas.setPointerCapture(e.pointerId);
        scenePointers[e.pointerId] = { x: e.clientX, y: e.clientY };

        var keys = Object.keys(scenePointers);
        if (keys.length === 2) {
          var p1 = scenePointers[keys[0]];
          var p2 = scenePointers[keys[1]];
          scenePinch = {
            dist: Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
            startZoom: state.camera.targetZoom,
            midX: (p1.x + p2.x) * 0.5,
            midY: (p1.y + p2.y) * 0.5
          };
          if (sceneGesture && sceneGesture.longPressTimer) clearTimeout(sceneGesture.longPressTimer);
          sceneGesture = null;
          return;
        }

        var wpt = clientToSceneWorld(e.clientX, e.clientY);
        var hit = core.hitTestPlaced(wpt.x, wpt.y, false);
        var hitDef = hit ? getDef(stickerKey(hit), hit.sourcePackId) : null;

        if (state.toolMode === 'tweezers' && hit) {
          var drag = beginLift(e, hit);
          if (drag) {
            activeDrag = drag;
            setHint('镊子已夹起「' + (hitDef ? hitDef.name : '贴纸') + '」，可重新摆位或拖回贴纸册');
            return;
          }
        }

        if (state.toolMode === 'squeegee' || (hit && hit.pressProgress < 1)) {
          sceneGesture = {
            pointerId: e.pointerId,
            mode: 'squeegee',
            startX: e.clientX,
            startY: e.clientY,
            lx: e.clientX,
            ly: e.clientY,
            moved: false,
            hit: hit
          };
          return;
        }

        // Cat petting stroke mode: rubbing a placed cat sticker pets it gently instead of panning!
        var isCatHit = hit && hit.pressProgress >= 1 && isCatDef(hitDef);
        sceneGesture = {
          pointerId: e.pointerId,
          mode: isCatHit ? 'pet' : 'pan',
          startX: e.clientX,
          startY: e.clientY,
          lx: e.clientX,
          ly: e.clientY,
          moved: false,
          hit: hit,
          longPressTimer: hit ? later(function () {
            if (!sceneGesture || sceneGesture.moved || sceneGesture.pointerId !== e.pointerId) return;
            var drag2 = beginLift(e, hit);
            if (drag2) {
              sceneGesture = null;
              activeDrag = drag2;
              showToast('🪡 已轻轻揭起「' + (hitDef ? hitDef.name : '贴纸') + '」', false);
            }
          }, 400) : null
        };
        if (!isCatHit) dom.sceneCanvas.classList.add('cursor-grabbing');
      });

      listen(dom.sceneCanvas, 'pointermove', function (e) {
        if (scenePointers[e.pointerId]) {
          scenePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
        }
        var keys = Object.keys(scenePointers);
        if (scenePinch && keys.length === 2) {
          var p1 = scenePointers[keys[0]];
          var p2 = scenePointers[keys[1]];
          var dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
          var midX = (p1.x + p2.x) * 0.5;
          var midY = (p1.y + p2.y) * 0.5;
          zoomAtClientPoint(midX, midY, scenePinch.startZoom * (dist / scenePinch.dist));
          state.camera.targetPanX += midX - scenePinch.midX;
          state.camera.targetPanY += midY - scenePinch.midY;
          scenePinch.midX = midX;
          scenePinch.midY = midY;
          return;
        }

        if (!sceneGesture || sceneGesture.pointerId !== e.pointerId) return;
        var dx = e.clientX - sceneGesture.lx;
        var dy = e.clientY - sceneGesture.ly;
        var totalMove = Math.hypot(e.clientX - sceneGesture.startX, e.clientY - sceneGesture.startY);
        if (totalMove > 7) {
          sceneGesture.moved = true;
          if (sceneGesture.longPressTimer) {
            clearTimeout(sceneGesture.longPressTimer);
            sceneGesture.longPressTimer = null;
          }
        }
        sceneGesture.lx = e.clientX;
        sceneGesture.ly = e.clientY;

        if (sceneGesture.mode === 'pet') {
          var pwpt = clientToSceneWorld(e.clientX, e.clientY);
          if (Math.hypot(dx, dy) > 1.5) tryPetAt(pwpt.x, pwpt.y, sceneGesture.hit);
        } else if (sceneGesture.mode === 'squeegee') {
          var wpt = clientToSceneWorld(e.clientX, e.clientY);
          var step = Math.hypot(dx, dy);
          if (step > 1) {
            var smoothed = core.smoothStickerAt(wpt.x, wpt.y, step / 88);
            if (!smoothed && state.toolMode === 'squeegee') {
              var anyHit = core.hitTestPlaced(wpt.x, wpt.y, false);
              if (anyHit) {
                anyHit.glossFlash = Math.max(anyHit.glossFlash || 0, 0.55);
                playSfx('playSqueegee', false);
              }
            }
          }
        } else if (sceneGesture.mode === 'pan' && sceneGesture.moved) {
          state.camera.targetPanX += dx;
          state.camera.targetPanY += dy;
          state.camera.panX += dx * 0.65;
          state.camera.panY += dy * 0.65;
        }
      });

      function endScenePointer(e) {
        delete scenePointers[e.pointerId];
        if (Object.keys(scenePointers).length < 2) scenePinch = null;
        dom.sceneCanvas.classList.remove('cursor-grabbing');

        if (!sceneGesture || sceneGesture.pointerId !== e.pointerId) return;
        var g = sceneGesture;
        sceneGesture = null;
        if (g.longPressTimer) clearTimeout(g.longPressTimer);

        if (!g.moved) {
          if (g.hit) {
            if (isDIY) {
              if (core.selectPlacedInstance) core.selectPlacedInstance(instanceKey(g.hit));
              else state.selectedInstanceId = instanceKey(g.hit);
              syncUI();
            }
            if (g.mode === 'pet') {
              var wpt2 = clientToSceneWorld(e.clientX, e.clientY);
              tryPetAt(wpt2.x, wpt2.y, g.hit);
            }
            core.interactPlacedSticker(g.hit);
          } else {
            if (isDIY && state.selectedInstanceId) {
              if (core.selectPlacedInstance) core.selectPlacedInstance(null);
              else state.selectedInstanceId = null;
              syncUI();
            }
            var now = Date.now();
            var isDbl = (now - lastSceneTap.time) < 320 && Math.hypot(e.clientX - lastSceneTap.x, e.clientY - lastSceneTap.y) < 30;
            lastSceneTap = { time: now, x: e.clientX, y: e.clientY };
            if (isDbl) {
              if (state.camera.targetZoom > 1.25) core.resetCamera();
              else zoomAtClientPoint(e.clientX, e.clientY, 1.9);
            }
          }
        }
      }

      listen(dom.sceneCanvas, 'pointerup', endScenePointer);
      listen(dom.sceneCanvas, 'pointercancel', endScenePointer);
    }

    // Listen to engine events
    core.on('change', syncUI);
    core.on('toast', function (p) {
      if (p && p.text) showToast(p.text, p.isZone);
    });
    core.on('zoneAwake', function (zone) {
      if (!zone) return;
      showToast((zone.icon || '✨') + ' 【' + zone.name + '】通电活过来了！' + (zone.awakeDesc || ''), true);
    });
    core.on('storyUnlock', function (story) {
      if (!story) return;
      showToast((story.icon || '✨') + ' 隐藏奇遇解锁：【' + (story.title || story.id) + '】' + (story.desc ? ' — ' + story.desc : ''), true);
      syncUI();
    });

    // Main render frame
    function renderFrame(dt) {
      if (destroyed) return;
      if (typeof dt !== 'number') {
        var now = performance.now ? performance.now() : Date.now();
        dt = lastFrameTs ? Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000)) : 0.016;
        lastFrameTs = now;
      }
      updateSnapBacks(dt);

      var sig = hudSignature();
      if (sig !== hudSig) {
        hudSig = sig;
        syncHudToggles();
        syncDiyBar();
      }

      var ssz = syncCanvasSize(dom.sceneCanvas);
      sceneCtx.setTransform(ssz.dpr, 0, 0, ssz.dpr, 0, 0);
      lastViewTransform = core.renderScene(sceneCtx, ssz.w, ssz.h);

      renderPetSheet();
      renderRefCard();
      renderDragOverlay();

      if (state.timelapse.active) {
        var pct = Math.min(100, Math.round(state.timelapse.progress * 100));
        dom.tlFill.style.width = pct + '%';
        dom.tlStatus.textContent = '造景延时摄影回放中 ' + state.timelapse.shownCount + '/' + state.placementOrder.length;
      }
    }

    function destroy() {
      destroyed = true;
      for (var i = 0; i < boundListeners.length; i++) {
        var b = boundListeners[i];
        try { b.target.removeEventListener(b.type, b.fn, b.opts); } catch (e) {}
      }
      boundListeners.length = 0;
      for (var t = 0; t < pendingTimers.length; t++) clearTimeout(pendingTimers[t]);
      pendingTimers.length = 0;
      activeDrag = null;
      wasteDrag = null;
      sheetPan = null;
      sceneGesture = null;
      scenePinch = null;
      snapBacks.length = 0;
      if (dragCtx) dragCtx.clearRect(0, 0, dom.dragOverlayCanvas.width, dom.dragOverlayCanvas.height);
      if (dom.toastStack) dom.toastStack.innerHTML = '';
      dom.diyTransformBar.classList.add('hidden');
      dom.timelapseBar.classList.add('hidden');
      [dom.modalStories, dom.modalAudio, dom.modalSettings, dom.modalExport].forEach(closeModal);
    }

    // Init UI
    buildDiyPackBar();
    buildSheetTabs();
    bindEvents();
    if (global.innerWidth <= 780 || isDIY) {
      refView.open = false;
    }
    syncUI();

    return {
      renderFrame: renderFrame,
      syncUI: syncUI,
      showToast: showToast,
      destroy: destroy
    };
  }

  SP.createUIController = createUIController;
})(window);
