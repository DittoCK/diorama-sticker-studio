(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  var VALID_FINISHES = ['gloss', 'holo', 'washi', 'foil'];
  var VALID_SURFACES = ['matte', 'shimmer', 'starry', 'grid'];
  var VALID_WEATHERS = ['sunny', 'rain', 'snow'];
  var VALID_TIMES = ['day', 'dusk', 'night'];
  var VALID_GUIDE_MODES = ['guide', 'anchor', 'blind'];
  var SNAP_RADIUS = 56;
  var NEAR_RADIUS = 180;

  function safeAudio(method) {
    var aud = SP.Audio;
    if (!aud || typeof aud[method] !== 'function') return;
    try {
      var args = Array.prototype.slice.call(arguments, 1);
      aud[method].apply(aud, args);
    } catch (e) {}
  }

  function getSavedProgress(packId) {
    var pack = SP.packs && SP.packs[packId];
    var total = pack && Array.isArray(pack.stickers) ? pack.stickers.length : 0;
    var placed = 0;
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem('sticker_platform_save_v1_' + packId);
        if (raw) {
          var data = JSON.parse(raw);
          if (data && Array.isArray(data.placedList)) {
            placed = data.placedList.length;
          }
        }
      }
    } catch (e) {}
    return { placed: placed, total: total };
  }

  function normalizeAllPacks(allPacks, primaryPack) {
    var list = [];
    var byId = {};
    function addPack(p) {
      if (!p || !p.id || byId[p.id]) return;
      byId[p.id] = p;
      list.push(p);
    }
    addPack(primaryPack);
    if (Array.isArray(allPacks)) {
      for (var i = 0; i < allPacks.length; i++) addPack(allPacks[i]);
    } else if (allPacks && typeof allPacks === 'object') {
      for (var k in allPacks) {
        if (Object.prototype.hasOwnProperty.call(allPacks, k)) addPack(allPacks[k]);
      }
    } else if (SP.packs) {
      for (var pk in SP.packs) {
        if (Object.prototype.hasOwnProperty.call(SP.packs, pk)) addPack(SP.packs[pk]);
      }
    }
    return { list: list, byId: byId };
  }

  function createCoreEngine(pack, cache, options) {
    options = options || {};
    var mode = options.mode === 'diy' ? 'diy' : 'story';
    var STORAGE_KEY = (mode === 'diy' ? 'sticker_platform_diy_v1_' : 'sticker_platform_save_v1_') + pack.id;

    var packInfo = normalizeAllPacks(mode === 'diy' ? (options.allPacks || SP.packs) : [pack], pack);
    var allPacksList = packInfo.list;
    var packById = packInfo.byId;
    var packCaches = {};
    packCaches[pack.id] = cache;
    if (options.allCaches && typeof options.allCaches === 'object') {
      for (var cid in options.allCaches) {
        if (options.allCaches[cid]) packCaches[cid] = options.allCaches[cid];
      }
    }

    var stickerById = {};
    var stickerPackById = {};
    var zoneTotals = {};
    var diySeq = 0;

    for (var pi = 0; pi < allPacksList.length; pi++) {
      var pk = allPacksList[pi];
      var sts = pk.stickers || [];
      // Assign sequential step numbers (01..N) matching PET sheet reading order (row by row, left to right)!
      var orderedForSteps = sts.slice().sort(function (a, b) {
        var sa = a.sheet || 0, sb = b.sheet || 0;
        if (sa !== sb) return sa - sb;
        var rowA = Math.round((a.trayY || 0) / 48);
        var rowB = Math.round((b.trayY || 0) / 48);
        if (rowA !== rowB) return rowA - rowB;
        return (a.trayX || 0) - (b.trayX || 0);
      });
      for (var oi = 0; oi < orderedForSteps.length; oi++) {
        orderedForSteps[oi].stepNum = oi + 1;
      }
      for (var si = 0; si < sts.length; si++) {
        var st = sts[si];
        var compKey = pk.id + '::' + st.id;
        stickerById[compKey] = st;
        stickerPackById[compKey] = pk;
        if (!stickerById[st.id] || pk.id === pack.id) {
          stickerById[st.id] = st;
          stickerPackById[st.id] = pk;
        }
        if (pk.id === pack.id) {
          zoneTotals[st.zoneId] = (zoneTotals[st.zoneId] || 0) + 1;
        }
      }
    }

    var worldFX = (SP.WorldFX && typeof SP.WorldFX.createWorldFX === 'function')
      ? SP.WorldFX.createWorldFX(pack)
      : null;

    var defaultTime = VALID_TIMES.indexOf(pack.defaultTime) !== -1 ? pack.defaultTime : 'day';

    var state = {
      mode: mode,
      pack: pack,
      cache: cache,
      allPacks: allPacksList,
      stickerById: stickerById,
      zoneTotals: zoneTotals,
      elapsed: 0,
      toolMode: 'hand', // 'hand' | 'tweezers' | 'squeegee'
      stickerFinish: 'gloss', // 'gloss' | 'holo' | 'washi' | 'foil'
      surfaceType: 'matte', // 'matte' | 'shimmer' | 'starry' | 'grid'
      targetSurfaceType: 'matte',
      cardFlipAnim: 0, // 0..1 during 3D card flip
      timeMode: defaultTime, // 'day' | 'dusk' | 'night'
      weather: 'sunny', // 'sunny' | 'rain' | 'snow'
      guideMode: mode === 'diy' ? 'blind' : 'guide', // 'guide' | 'anchor' | 'blind'
      dragPreview: null, // { stickerId, sourcePackId, worldX, worldY, insideStage }
      activeSheet: 0,
      selectedStickerId: null,
      selectedInstanceId: null,
      settings: {
        wastePeel: mode !== 'diy',
        manualSqueegee: mode !== 'diy',
        gentleSnap: mode !== 'diy',
        sound: true,
        glossFx: true
      },
      wasteCleared: (pack.sheets || []).map(function () { return mode === 'diy'; }),
      wasteAnim: (pack.sheets || []).map(function () { return mode === 'diy' ? 1.2 : 0; }),
      wasteAutoFinishing: (pack.sheets || []).map(function () { return false; }),
      placedMap: {},
      placementOrder: [], // ordered array of instanceIds (== stickerIds in story mode)
      awakeZones: {},
      unlockedStories: {},
      foundCats: {},
      pettedCats: {},
      particles: [],
      fireflies: createFireflies(pack.worldW, pack.worldH),
      tiltX: 0,
      tiltY: 0,
      overlayPeekTarget: 0,
      overlayPeekAlpha: 0,
      refHighlightId: null,
      refHighlightTimer: 0,
      timelapse: {
        active: false,
        progress: 0,
        duration: 14,
        shownCount: 0
      },
      camera: {
        zoom: 1,
        targetZoom: 1,
        panX: 0,
        panY: 0,
        targetPanX: 0,
        targetPanY: 0
      },
      listeners: {
        change: [],
        zoneAwake: [],
        toast: [],
        storyUnlock: []
      }
    };

    var flipActive = false;
    var flipDuration = 0.45;
    var pendingSurface = null;
    var flipSwapped = false;
    var lastPetAudioMs = 0;

    function createFireflies(W, H) {
      var arr = [];
      for (var f = 0; f < 34; f++) {
        arr.push({
          x: 50 + Math.random() * (W - 100),
          y: 60 + Math.random() * (H - 120),
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 16,
          phase: Math.random() * Math.PI * 2,
          r: 2 + Math.random() * 2.2
        });
      }
      return arr;
    }

    function on(ev, fn) {
      if (state.listeners[ev] && typeof fn === 'function') {
        state.listeners[ev].push(fn);
      }
    }

    function emit(ev, payload) {
      var list = state.listeners[ev] || [];
      for (var idx = 0; idx < list.length; idx++) {
        try { list[idx](payload); } catch (e) {}
      }
    }

    function getPackCache(packId) {
      var pid = packId || pack.id;
      if (packCaches[pid]) return packCaches[pid];
      var targetPack = packById[pid] || (SP.packs && SP.packs[pid]);
      if (!targetPack) return cache;
      if (SP.StickerBaker && typeof SP.StickerBaker.createPackCache === 'function') {
        packCaches[pid] = SP.StickerBaker.createPackCache(targetPack);
        return packCaches[pid];
      }
      return cache;
    }

    function getStickerDef(stickerId, sourcePackId) {
      if (sourcePackId && stickerById[sourcePackId + '::' + stickerId]) {
        return stickerById[sourcePackId + '::' + stickerId];
      }
      return stickerById[stickerId] || null;
    }

    function getStickerPack(stickerId, sourcePackId) {
      if (sourcePackId && packById[sourcePackId]) return packById[sourcePackId];
      if (sourcePackId && SP.packs && SP.packs[sourcePackId]) return SP.packs[sourcePackId];
      return stickerPackById[stickerId] || pack;
    }

    function getStickerTex(stickerId, sourcePackId) {
      var srcPack = getStickerPack(stickerId, sourcePackId);
      var c = getPackCache(srcPack.id);
      if (c && typeof c.get === 'function') {
        var tex = c.get(stickerId);
        if (tex) return tex;
      }
      var def = getStickerDef(stickerId, sourcePackId);
      if (def && SP.StickerBaker && typeof SP.StickerBaker.bakeSticker === 'function') {
        var baked = SP.StickerBaker.bakeSticker(srcPack, def);
        if (c && c.stickers) c.stickers[stickerId] = baked;
        return baked;
      }
      return null;
    }

    function getAllStickers() {
      var out = [];
      for (var i = 0; i < allPacksList.length; i++) {
        var pk = allPacksList[i];
        var sts = pk.stickers || [];
        for (var j = 0; j < sts.length; j++) {
          out.push({ packId: pk.id, packTitle: pk.title, def: sts[j] });
        }
      }
      return out;
    }

    function saveProgress() {
      try {
        if (!global.localStorage) return;
        var placedList = [];
        for (var idx = 0; idx < state.placementOrder.length; idx++) {
          var key = state.placementOrder[idx];
          var p = state.placedMap[key];
          if (!p) continue;
          var rec = {
            id: p.stickerId || p.id,
            instanceId: p.instanceId || key,
            x: Math.round(p.x * 10) / 10,
            y: Math.round(p.y * 10) / 10,
            pressProgress: p.pressProgress >= 0.99 ? 1 : p.pressProgress
          };
          if (p.sourcePackId && p.sourcePackId !== pack.id) rec.sourcePackId = p.sourcePackId;
          if (typeof p.scale === 'number' && p.scale !== 1) rec.scale = Math.round(p.scale * 1000) / 1000;
          if (typeof p.rotation === 'number' && p.rotation !== 0) rec.rotation = Math.round(p.rotation * 10) / 10;
          if (p.flipX) rec.flipX = true;
          if (typeof p.zOffset === 'number' && p.zOffset !== 0) rec.zOffset = p.zOffset;
          if (p.finish) rec.finish = p.finish;
          placedList.push(rec);
        }
        var data = {
          v: 2,
          mode: mode,
          surfaceType: state.surfaceType,
          stickerFinish: state.stickerFinish,
          timeMode: state.timeMode,
          weather: state.weather,
          guideMode: state.guideMode,
          activeSheet: state.activeSheet,
          settings: state.settings,
          wasteCleared: state.wasteCleared,
          unlockedStories: state.unlockedStories,
          foundCats: state.foundCats,
          placedList: placedList
        };
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {}
    }

    function loadProgress() {
      try {
        if (!global.localStorage) return;
        var raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        var data = JSON.parse(raw);
        if (!data || (data.v !== 1 && data.v !== 2)) return;
        if (VALID_SURFACES.indexOf(data.surfaceType) !== -1) {
          state.surfaceType = data.surfaceType;
          state.targetSurfaceType = data.surfaceType;
        }
        if (VALID_FINISHES.indexOf(data.stickerFinish) !== -1) state.stickerFinish = data.stickerFinish;
        if (VALID_TIMES.indexOf(data.timeMode) !== -1) state.timeMode = data.timeMode;
        if (VALID_WEATHERS.indexOf(data.weather) !== -1) state.weather = data.weather;
        if (VALID_GUIDE_MODES.indexOf(data.guideMode) !== -1) {
          state.guideMode = data.guideMode;
        } else {
          state.guideMode = mode === 'diy' ? 'blind' : 'guide';
        }
        if (typeof data.activeSheet === 'number' && data.activeSheet >= 0 && data.activeSheet < (pack.sheets || []).length) {
          state.activeSheet = data.activeSheet;
        }
        if (data.settings) {
          for (var k in state.settings) {
            if (typeof data.settings[k] === 'boolean') state.settings[k] = data.settings[k];
          }
          // Migrate legacy v1 saves in Story mode so returning players immediately enjoy magnetic snap-weld!
          if (data.v === 1 && mode !== 'diy') {
            state.settings.gentleSnap = true;
          }
        }
        if (Array.isArray(data.wasteCleared)) {
          for (var s = 0; s < (pack.sheets || []).length; s++) {
            state.wasteCleared[s] = mode === 'diy' ? true : !!data.wasteCleared[s];
            state.wasteAnim[s] = state.wasteCleared[s] ? 1.2 : 0;
          }
        }
        if (data.unlockedStories && typeof data.unlockedStories === 'object') {
          for (var uk in data.unlockedStories) {
            if (data.unlockedStories[uk]) state.unlockedStories[uk] = true;
          }
        }
        if (data.foundCats && typeof data.foundCats === 'object') {
          for (var fk in data.foundCats) {
            if (data.foundCats[fk]) state.foundCats[fk] = true;
          }
        }
        if (Array.isArray(data.placedList)) {
          for (var i = 0; i < data.placedList.length; i++) {
            var item = data.placedList[i];
            var sid = item.stickerId || item.id;
            var srcPid = item.sourcePackId || pack.id;
            var def = getStickerDef(sid, srcPid);
            if (!def) continue;
            var instId = mode === 'diy'
              ? (item.instanceId || ('diy_' + (++diySeq) + '_' + def.id))
              : def.id;
            if (mode === 'diy') {
              var m = /^diy_(\d+)_/.exec(instId);
              if (m) diySeq = Math.max(diySeq, parseInt(m[1], 10) || 0);
            }
            var dist = Math.hypot(item.x - def.targetX, item.y - def.targetY);
            state.placedMap[instId] = {
              id: def.id,
              instanceId: instId,
              stickerId: def.id,
              sourcePackId: srcPid,
              x: item.x,
              y: item.y,
              scale: typeof item.scale === 'number' ? item.scale : 1,
              rotation: typeof item.rotation === 'number' ? item.rotation : 0,
              flipX: !!item.flipX,
              zOffset: typeof item.zOffset === 'number' ? item.zOffset : 0,
              finish: VALID_FINISHES.indexOf(item.finish) !== -1 ? item.finish : null,
              pressProgress: typeof item.pressProgress === 'number' ? item.pressProgress : 1,
              wellPlaced: dist <= (def.tolRadius || 65) * 1.45,
              scalePop: 0,
              glossFlash: 0,
              bounce: 0
            };
            state.placementOrder.push(instId);
            if (def.isCat || def.toySound === 'cat') state.foundCats[def.id] = true;
          }
        }
      } catch (e) {}
      evaluateZones(true);
      safeAudio('setEnabled', state.settings.sound);
      if (pack.themeAudio) safeAudio('setTheme', pack.themeAudio);
      safeAudio('setWeather', state.weather);
    }

    function spawnParticles(x, y, count, kind) {
      var cols = kind === 'zone' || kind === 'story'
        ? ['#ffe27a', '#ff9db8', '#7ecbb3', '#ffffff', '#ffa964']
        : ['#fff7dc', '#ffd87a', '#ffbc99', '#ffffff'];
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = (kind === 'zone' || kind === 'story' ? 50 : 28) + Math.random() * (kind === 'zone' ? 95 : 55);
        state.particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'heart' ? 35 : 14),
          life: 0.65 + Math.random() * 0.55,
          maxLife: 1.1,
          size: (kind === 'zone' || kind === 'story' ? 4 : 2.6) + Math.random() * 3,
          col: cols[i % cols.length],
          text: kind === 'heart' ? (i % 2 === 0 ? '♥' : '✨') : (kind === 'story' && i % 4 === 0 ? '★' : null)
        });
      }
    }

    function getZoneStats() {
      var counts = {};
      var wellCounts = {};
      for (var key in state.placedMap) {
        var p = state.placedMap[key];
        if (p.sourcePackId && p.sourcePackId !== pack.id) continue;
        var def = getStickerDef(p.stickerId || p.id, pack.id);
        if (!def) continue;
        counts[def.zoneId] = (counts[def.zoneId] || 0) + 1;
        if (p.wellPlaced) wellCounts[def.zoneId] = (wellCounts[def.zoneId] || 0) + 1;
      }
      return (pack.zones || []).map(function (z) {
        var total = zoneTotals[z.id] || 1;
        var placed = counts[z.id] || 0;
        var well = wellCounts[z.id] || 0;
        var ratio = well / total;
        return {
          zone: z,
          total: total,
          placed: placed,
          well: well,
          ratio: ratio,
          awake: mode === 'diy' ? true : !!state.awakeZones[z.id]
        };
      });
    }

    function evaluateZones(silent) {
      var stats = getZoneStats();
      var awakeCnt = 0;
      var newlyAwakeZones = [];
      for (var i = 0; i < stats.length; i++) {
        var s = stats[i];
        var shouldAwake = mode === 'diy' || s.ratio >= (s.zone.threshold || 0.75);
        if (shouldAwake) awakeCnt++;
        if (shouldAwake && !state.awakeZones[s.zone.id]) {
          state.awakeZones[s.zone.id] = true;
          newlyAwakeZones.push(s.zone);
          if (!silent && mode !== 'diy') {
            safeAudio('playZoneAwake', i);
            emit('zoneAwake', s.zone);
            var avgX = 0, avgY = 0, n = 0;
            for (var k = 0; k < pack.stickers.length; k++) {
              if (pack.stickers[k].zoneId === s.zone.id) {
                avgX += pack.stickers[k].targetX;
                avgY += pack.stickers[k].targetY;
                n++;
              }
            }
            if (n > 0) spawnParticles(avgX / n, avgY / n, 26, 'zone');
          }
        } else if (!shouldAwake && state.awakeZones[s.zone.id]) {
          state.awakeZones[s.zone.id] = false;
        }
      }
      safeAudio('setAwakeZonesCount', awakeCnt);
      if (!silent && newlyAwakeZones.length > 0) {
        for (var zi = 0; zi < newlyAwakeZones.length; zi++) {
          checkWorldStories({ type: 'zone', zoneId: newlyAwakeZones[zi].id });
        }
      }
    }

    function fallbackCheckStories(ev) {
      var chains = pack.storyChains || [];
      var newly = [];
      for (var i = 0; i < chains.length; i++) {
        var sc = chains[i];
        if (!sc || !sc.id || state.unlockedStories[sc.id]) continue;
        var prm = sc.params || {};
        var ok = false;
        if (sc.type === 'proximity') {
          var idA = prm.stickerA || sc.a || (sc.stickers && sc.stickers[0]);
          var idB = prm.stickerB || sc.b || (sc.stickers && sc.stickers[1]);
          var maxD = prm.maxDist || sc.maxDist || 180;
          var pA = null, pB = null;
          for (var k in state.placedMap) {
            var item = state.placedMap[k];
            if ((item.stickerId || item.id) === idA) pA = item;
            if ((item.stickerId || item.id) === idB) pB = item;
          }
          if (pA && pB && Math.hypot(pA.x - pB.x, pA.y - pB.y) <= maxD) ok = true;
        } else if (sc.type === 'weather_click') {
          var targetId = prm.stickerId || sc.stickerId;
          var reqW = prm.weather || sc.weather;
          if (ev && ev.type === 'click' && ev.stickerId === targetId && (!reqW || state.weather === reqW)) {
            ok = true;
          }
        } else if (sc.type === 'zone_combo') {
          var zIds = prm.zoneIds || sc.zones || [];
          if (zIds.length > 0) {
            ok = true;
            for (var z = 0; z < zIds.length; z++) {
              if (!state.awakeZones[zIds[z]]) { ok = false; break; }
            }
          }
        } else if (sc.type === 'all_cats') {
          var catInfo = getCatStats();
          if (catInfo.total > 0 && catInfo.found >= catInfo.total) ok = true;
        }
        if (ok) {
          state.unlockedStories[sc.id] = true;
          newly.push(sc);
        }
      }
      return newly;
    }

    function checkWorldStories(ev) {
      var before = {};
      for (var k in state.unlockedStories) {
        if (state.unlockedStories[k]) before[k] = true;
      }
      var newly = [];
      if (worldFX && typeof worldFX.checkStories === 'function') {
        try {
          var res = worldFX.checkStories(state, ev);
          if (Array.isArray(res)) newly = res.slice();
        } catch (e) {}
      } else {
        newly = fallbackCheckStories(ev);
      }

      // Also catch any story IDs written directly into state.unlockedStories
      var chains = pack.storyChains || [];
      var byId = {};
      for (var c = 0; c < chains.length; c++) byId[chains[c].id] = chains[c];

      var seen = {};
      var finalUnlocked = [];
      for (var i = 0; i < newly.length; i++) {
        var obj = typeof newly[i] === 'string' ? (byId[newly[i]] || { id: newly[i], title: newly[i] }) : newly[i];
        if (!obj || !obj.id || seen[obj.id]) continue;
        seen[obj.id] = true;
        state.unlockedStories[obj.id] = true;
        finalUnlocked.push(obj);
      }
      for (var uk in state.unlockedStories) {
        if (state.unlockedStories[uk] && !before[uk] && !seen[uk]) {
          seen[uk] = true;
          finalUnlocked.push(byId[uk] || { id: uk, title: uk });
        }
      }

      if (finalUnlocked.length > 0) {
        for (var u = 0; u < finalUnlocked.length; u++) {
          var stObj = finalUnlocked[u];
          safeAudio('playStoryUnlock');
          spawnParticles(
            (ev && typeof ev.x === 'number') ? ev.x : pack.worldW * 0.5,
            (ev && typeof ev.y === 'number') ? ev.y : pack.worldH * 0.4,
            24,
            'story'
          );
          emit('storyUnlock', stObj);
          emit('toast', {
            text: '📖 奇遇解锁：' + (stObj.icon ? stObj.icon + ' ' : '') + (stObj.title || stObj.id),
            isZone: true,
            isStory: true
          });
        }
        saveProgress();
        emit('change');
      }
      return finalUnlocked;
    }

    function getStoryStats() {
      if (worldFX && typeof worldFX.getStoryStats === 'function') {
        try {
          var stats = worldFX.getStoryStats(state);
          if (stats && typeof stats === 'object') return stats;
        } catch (e) {}
      }
      var chains = pack.storyChains || [];
      var unlocked = 0;
      var list = chains.map(function (sc) {
        var isUn = !!state.unlockedStories[sc.id];
        if (isUn) unlocked++;
        return { story: sc, unlocked: isUn };
      });
      return { total: chains.length, unlocked: unlocked, list: list };
    }

    function getCatStats() {
      if (worldFX && typeof worldFX.getCatStats === 'function') {
        try {
          var stats = worldFX.getCatStats(state);
          if (stats && typeof stats === 'object') return stats;
        } catch (e) {}
      }
      var cats = [];
      var found = 0;
      var placed = 0;
      for (var i = 0; i < (pack.stickers || []).length; i++) {
        var def = pack.stickers[i];
        if (!def.isCat && def.toySound !== 'cat') continue;
        var isPlaced = false;
        for (var k in state.placedMap) {
          if ((state.placedMap[k].stickerId || state.placedMap[k].id) === def.id) {
            isPlaced = true;
            break;
          }
        }
        var isFound = isPlaced || !!state.foundCats[def.id];
        if (isPlaced) placed++;
        if (isFound) found++;
        cats.push({ def: def, placed: isPlaced, found: isFound, petted: !!state.pettedCats[def.id] });
      }
      return { total: cats.length, found: found, placed: placed, cats: cats };
    }

    function triggerCelebrationFireworks(x, y, count) {
      var W = pack.worldW;
      var H = pack.worldH;
      if (worldFX && typeof worldFX.triggerFireworks === 'function') {
        if (typeof x === 'number' && typeof y === 'number') {
          worldFX.triggerFireworks(x, y, count || 2);
        } else {
          var pts = [
            [W * 0.28, H * 0.22],
            [W * 0.52, H * 0.16],
            [W * 0.74, H * 0.24],
            [W * 0.4, H * 0.32]
          ];
          for (var i = 0; i < pts.length; i++) {
            worldFX.triggerFireworks(pts[i][0], pts[i][1], 1);
          }
        }
      } else {
        var cx = typeof x === 'number' ? x : W * 0.5;
        var cy = typeof y === 'number' ? y : H * 0.26;
        spawnParticles(cx, cy, 34, 'zone');
      }
      safeAudio('playFirework');
    }

    function setFinish(f) {
      if (VALID_FINISHES.indexOf(f) === -1) return state.stickerFinish;
      state.stickerFinish = f;
      for (var k in state.placedMap) {
        state.placedMap[k].glossFlash = 0.72;
      }
      saveProgress();
      emit('change');
      return state.stickerFinish;
    }

    function flipSurface(nextSurface) {
      var target = nextSurface;
      if (!target || VALID_SURFACES.indexOf(target) === -1) {
        var curIdx = VALID_SURFACES.indexOf(state.targetSurfaceType || state.surfaceType);
        target = VALID_SURFACES[(curIdx + 1) % VALID_SURFACES.length];
      }
      if (target === state.surfaceType && !flipActive) return target;
      pendingSurface = target;
      state.targetSurfaceType = target;
      flipActive = true;
      flipSwapped = false;
      state.cardFlipAnim = 0.001;
      if (SP.Audio && typeof SP.Audio.playCardFlip === 'function') {
        safeAudio('playCardFlip');
      } else {
        safeAudio('playSheetFlip');
      }
      emit('change');
      return target;
    }

    function setWeather(w) {
      if (VALID_WEATHERS.indexOf(w) === -1) return state.weather;
      state.weather = w;
      safeAudio('setWeather', w);
      checkWorldStories({ type: 'weather', weather: w });
      saveProgress();
      emit('change');
      return state.weather;
    }

    function setTimeMode(m) {
      if (VALID_TIMES.indexOf(m) === -1) return state.timeMode;
      state.timeMode = m;
      saveProgress();
      emit('change');
      return state.timeMode;
    }

    function setGuideMode(m) {
      if (VALID_GUIDE_MODES.indexOf(m) === -1) return state.guideMode;
      state.guideMode = m;
      saveProgress();
      emit('change');
      return state.guideMode;
    }

    function setDragPreview(info) {
      state.dragPreview = info || null;
    }

    function getSnapInfo(stickerId, worldX, worldY, sourcePackId) {
      var def = getStickerDef(stickerId, sourcePackId);
      if (!def || def.targetX == null || def.targetY == null) return null;
      var dist = Math.hypot((worldX || 0) - def.targetX, (worldY || 0) - def.targetY);
      var snapped = mode !== 'diy' && !!state.settings.gentleSnap && dist <= SNAP_RADIUS;
      var near = mode !== 'diy' && dist <= NEAR_RADIUS;
      return {
        def: def,
        targetX: def.targetX,
        targetY: def.targetY,
        dist: dist,
        snapRadius: SNAP_RADIUS,
        snapped: snapped,
        near: near,
        stepNum: def.stepNum || 0
      };
    }

    // Place sticker ANYWHERE on the board; magnetically welds flush onto neighboring walls within SNAP_RADIUS when gentleSnap is ON!
    function placeSticker(stickerId, worldX, worldY, opts) {
      opts = opts || {};
      var srcPackId = opts.sourcePackId || null;
      var def = getStickerDef(stickerId, srcPackId);
      if (!def) return null;
      var srcPack = getStickerPack(def.id, srcPackId);

      var x = Math.max(36, Math.min(pack.worldW - 36, worldX));
      var y = Math.max(36, Math.min(pack.worldH - 46, worldY));

      var dist = Math.hypot(x - def.targetX, y - def.targetY);
      var didSnap = false;
      if (mode !== 'diy' && state.settings.gentleSnap && dist <= SNAP_RADIUS) {
        x = def.targetX;
        y = def.targetY;
        dist = 0;
        didSnap = true;
      }

      var wellPlaced = mode === 'diy' ? true : (dist <= (def.tolRadius || 65) * 1.45);
      var needsSqueegee = mode !== 'diy' && !!(def.isLarge && state.settings.manualSqueegee);

      var instId;
      if (mode === 'diy') {
        instId = opts.instanceId || ('diy_' + (++diySeq) + '_' + def.id);
      } else {
        instId = def.id;
      }

      var placedObj = {
        id: def.id,
        instanceId: instId,
        stickerId: def.id,
        sourcePackId: srcPack.id,
        x: x,
        y: y,
        scale: typeof opts.scale === 'number' ? Math.max(0.25, Math.min(3, opts.scale)) : 1,
        rotation: typeof opts.rotation === 'number' ? opts.rotation : 0,
        flipX: !!opts.flipX,
        zOffset: typeof opts.zOffset === 'number' ? Math.max(-500, Math.min(500, Math.round(opts.zOffset))) : 0,
        finish: VALID_FINISHES.indexOf(opts.finish) !== -1 ? opts.finish : null,
        pressProgress: needsSqueegee ? 0 : 1,
        wellPlaced: wellPlaced,
        snapped: didSnap,
        weldFlash: didSnap ? 1.0 : 0,
        scalePop: 1.0,
        glossFlash: 1.0,
        bounce: 0
      };

      state.placedMap[instId] = placedObj;
      if (mode === 'diy') state.selectedInstanceId = instId;

      var prevIdx = state.placementOrder.indexOf(instId);
      if (prevIdx !== -1) state.placementOrder.splice(prevIdx, 1);
      state.placementOrder.push(instId);

      if (def.isCat || def.toySound === 'cat') {
        state.foundCats[def.id] = true;
      }

      safeAudio('playStickPress', wellPlaced, needsSqueegee);
      safeAudio('haptic', wellPlaced ? 12 : 6);
      spawnParticles(x, y, wellPlaced ? 10 : 5, 'spark');

      evaluateZones(false);
      checkWorldStories({
        type: 'place',
        stickerId: def.id,
        instanceId: instId,
        x: x,
        y: y,
        weather: state.weather
      });

      saveProgress();
      emit('change');

      if (mode === 'story' && state.placementOrder.length === pack.stickers.length) {
        triggerCelebrationFireworks();
        emit('toast', {
          text: '🎉 全部 ' + pack.stickers.length + ' 张贴纸完成！点右上角 🎬 播放或导出延时摄影吧！',
          isZone: true
        });
      }
      return placedObj;
    }

    // Lift an already-placed sticker back up (Tweezers or long-press!)
    function liftPlacedSticker(instanceOrStickerId) {
      var p = state.placedMap[instanceOrStickerId];
      if (!p) return null;
      delete state.placedMap[instanceOrStickerId];
      var idx = state.placementOrder.indexOf(instanceOrStickerId);
      if (idx !== -1) state.placementOrder.splice(idx, 1);
      if (state.selectedInstanceId === instanceOrStickerId) {
        state.selectedInstanceId = null;
      }
      safeAudio('playTweezersLift');
      evaluateZones(true);
      saveProgress();
      emit('change');
      return p;
    }

    // DIY Per-Placed Transform Controls (absolute values; rotation in degrees)
    function updatePlacedTransform(instanceId, patch) {
      var p = state.placedMap[instanceId];
      if (!p || !patch || typeof patch !== 'object') return null;
      if (typeof patch.scale === 'number' && !isNaN(patch.scale)) {
        p.scale = Math.max(0.25, Math.min(3.0, patch.scale));
      }
      if (typeof patch.rotation === 'number' && !isNaN(patch.rotation)) {
        var r = patch.rotation % 360;
        if (r > 180) r -= 360;
        if (r <= -180) r += 360;
        p.rotation = r;
      }
      if (typeof patch.flipX === 'boolean') {
        p.flipX = patch.flipX;
      }
      if (typeof patch.zOffset === 'number' && !isNaN(patch.zOffset)) {
        p.zOffset = Math.max(-500, Math.min(500, Math.round(patch.zOffset)));
      }
      if (patch.finish === null || patch.finish === '') {
        p.finish = null;
      } else if (VALID_FINISHES.indexOf(patch.finish) !== -1) {
        p.finish = patch.finish;
      }
      if (typeof patch.x === 'number' && !isNaN(patch.x)) {
        p.x = Math.max(36, Math.min(pack.worldW - 36, patch.x));
      }
      if (typeof patch.y === 'number' && !isNaN(patch.y)) {
        p.y = Math.max(36, Math.min(pack.worldH - 46, patch.y));
      }
      p.glossFlash = 0.55;
      saveProgress();
      emit('change');
      return p;
    }

    function deletePlaced(instanceId) {
      var p = state.placedMap[instanceId];
      if (!p) return false;
      delete state.placedMap[instanceId];
      var idx = state.placementOrder.indexOf(instanceId);
      if (idx !== -1) state.placementOrder.splice(idx, 1);
      if (state.selectedInstanceId === instanceId) {
        state.selectedInstanceId = null;
      }
      safeAudio('playTweezersLift');
      evaluateZones(true);
      saveProgress();
      emit('change');
      return true;
    }

    function duplicatePlaced(instanceId) {
      var orig = state.placedMap[instanceId];
      if (!orig) return null;
      var newX = Math.max(40, Math.min(pack.worldW - 40, orig.x + 28));
      var newY = Math.max(40, Math.min(pack.worldH - 50, orig.y + 24));
      var newInstId = 'diy_' + (++diySeq) + '_' + (orig.stickerId || orig.id);
      var copy = {
        id: orig.stickerId || orig.id,
        instanceId: newInstId,
        stickerId: orig.stickerId || orig.id,
        sourcePackId: orig.sourcePackId || pack.id,
        x: newX,
        y: newY,
        scale: orig.scale || 1,
        rotation: orig.rotation || 0,
        flipX: !!orig.flipX,
        zOffset: (orig.zOffset || 0) + 1,
        finish: orig.finish || null,
        pressProgress: 1,
        wellPlaced: true,
        scalePop: 0.9,
        glossFlash: 0.8,
        bounce: 0
      };
      state.placedMap[newInstId] = copy;
      state.placementOrder.push(newInstId);
      state.selectedInstanceId = newInstId;
      safeAudio('playStickPress', true, false);
      spawnParticles(newX, newY, 8, 'spark');
      saveProgress();
      emit('change');
      return copy;
    }

    function selectPlacedInstance(instanceId) {
      state.selectedInstanceId = (instanceId && state.placedMap[instanceId]) ? instanceId : null;
      emit('change');
      return state.selectedInstanceId;
    }

    function applyShareCode(codeOrData) {
      var decoded = typeof codeOrData === 'string'
        ? (SP.Creator && SP.Creator.decodeShareCode ? SP.Creator.decodeShareCode(codeOrData) : null)
        : codeOrData;
      if (!decoded || !Array.isArray(decoded.items)) return { ok: false, count: 0 };

      state.placedMap = {};
      state.placementOrder = [];
      state.selectedInstanceId = null;

      if (VALID_SURFACES.indexOf(decoded.surfaceType) !== -1) {
        state.surfaceType = decoded.surfaceType;
        state.targetSurfaceType = decoded.surfaceType;
      }
      if (VALID_TIMES.indexOf(decoded.timeMode) !== -1) state.timeMode = decoded.timeMode;
      if (VALID_WEATHERS.indexOf(decoded.weather) !== -1) state.weather = decoded.weather;
      if (VALID_FINISHES.indexOf(decoded.stickerFinish) !== -1) state.stickerFinish = decoded.stickerFinish;

      for (var s = 0; s < state.wasteCleared.length; s++) {
        state.wasteCleared[s] = true;
        state.wasteAnim[s] = 1.2;
      }

      var placedCount = 0;
      for (var i = 0; i < decoded.items.length; i++) {
        var it = decoded.items[i];
        var def = getStickerDef(it.stickerId, it.sourcePackId);
        if (!def) continue;
        var instId = mode === 'diy' ? ('diy_' + (++diySeq) + '_' + def.id) : def.id;
        var dist = Math.hypot(it.x - def.targetX, it.y - def.targetY);
        state.placedMap[instId] = {
          id: def.id,
          instanceId: instId,
          stickerId: def.id,
          sourcePackId: it.sourcePackId || pack.id,
          x: Math.max(36, Math.min(pack.worldW - 36, it.x)),
          y: Math.max(36, Math.min(pack.worldH - 46, it.y)),
          scale: typeof it.scale === 'number' ? Math.max(0.25, Math.min(3, it.scale)) : 1,
          rotation: typeof it.rotation === 'number' ? it.rotation : 0,
          flipX: !!it.flipX,
          zOffset: typeof it.zOffset === 'number' ? it.zOffset : 0,
          finish: VALID_FINISHES.indexOf(it.finish) !== -1 ? it.finish : null,
          pressProgress: 1,
          wellPlaced: mode === 'diy' ? true : (dist <= (def.tolRadius || 65) * 1.45),
          scalePop: 0.65,
          glossFlash: 0.7,
          bounce: 0
        };
        state.placementOrder.push(instId);
        if (def.isCat || def.toySound === 'cat') state.foundCats[def.id] = true;
        placedCount++;
      }

      evaluateZones(true);
      safeAudio('setWeather', state.weather);
      saveProgress();
      emit('change');
      return { ok: true, count: placedCount, packId: decoded.packId, mode: decoded.mode };
    }

    function smoothStickerAt(worldX, worldY, amount) {
      var hit = hitTestPlaced(worldX, worldY, true);
      if (!hit || hit.pressProgress >= 1) return false;
      hit.pressProgress = Math.min(1, hit.pressProgress + (amount || 0.35));
      hit.glossFlash = 0.85;
      var done = hit.pressProgress >= 1;
      safeAudio('playSqueegee', done);
      if (done) {
        hit.scalePop = 0.65;
        spawnParticles(hit.x, hit.y, 12, 'spark');
        saveProgress();
        emit('change');
      }
      return true;
    }

    // Top-down hit test among placed stickers (highest z-order first, scale & rotation aware!)
    function hitTestPlaced(worldX, worldY, onlyUnpressed) {
      var list = getSortedPlacedList();
      for (var i = list.length - 1; i >= 0; i--) {
        var p = list[i];
        if (onlyUnpressed && p.pressProgress >= 1) continue;
        var def = getStickerDef(p.stickerId || p.id, p.sourcePackId);
        if (!def) continue;
        var sc = p.scale || 1;
        var dx = worldX - p.x;
        var dy = worldY - p.y;
        if (p.rotation) {
          var rad = -p.rotation * Math.PI / 180;
          var cos = Math.cos(rad);
          var sin = Math.sin(rad);
          var rx = dx * cos - dy * sin;
          var ry = dx * sin + dy * cos;
          dx = rx;
          dy = ry;
        }
        var ws = Number(def.worldScale) || 1;
        var hw = def.w * ws * 0.46 * sc;
        var hh = def.h * ws * 0.46 * sc;
        if (Math.abs(dx) <= hw && Math.abs(dy) <= hh) {
          return p;
        }
      }
      return null;
    }

    function interactPlacedSticker(p) {
      if (!p) return;
      var def = getStickerDef(p.stickerId || p.id, p.sourcePackId);
      if (!def) return;
      if (p.pressProgress < 1) {
        smoothStickerAt(p.x, p.y, 0.55);
        return;
      }
      p.bounce = 1.0;
      p.glossFlash = 0.7;
      if (mode === 'diy') {
        state.selectedInstanceId = p.instanceId || p.id;
        emit('change');
      }
      if (def.isCat || def.toySound === 'cat') {
        state.foundCats[def.id] = true;
        state.pettedCats[def.id] = true;
      }
      var awake = mode === 'diy' || !!state.awakeZones[def.zoneId];
      safeAudio('playToyReaction', def.toySound || 'default');
      spawnParticles(p.x, p.y - def.h * 0.2, 6, def.isCat || def.toySound === 'cat' || def.toySound === 'dog' ? 'heart' : 'spark');

      checkWorldStories({
        type: 'click',
        stickerId: def.id,
        instanceId: p.instanceId || p.id,
        x: p.x,
        y: p.y,
        weather: state.weather
      });

      if (awake) {
        var msgs = {
          cat: '🐱 「' + def.name + '」舒服地眯起眼发出呼噜声~',
          dog: '🐶 「' + def.name + '」开心地摇起小短尾汪汪叫！',
          excavator: '🚜 挖掘机轰隆隆铲起一大斗土！',
          sizzle: '🍗 滋滋作响，飘出整条街最香的味道！',
          slide: '🍄 咻——小朋友欢呼着滑下滑梯！'
        };
        if (msgs[def.toySound]) {
          emit('toast', { text: msgs[def.toySound], isZone: false });
        }
      }
    }

    function petAt(wx, wy) {
      var hit = hitTestPlaced(wx, wy, false);
      if (!hit) return null;
      var def = getStickerDef(hit.stickerId || hit.id, hit.sourcePackId);
      if (!def || (!def.isCat && def.toySound !== 'cat')) return null;

      hit.bounce = Math.max(hit.bounce, 0.55);
      state.foundCats[def.id] = true;
      state.pettedCats[def.id] = true;

      if (worldFX && typeof worldFX.petAt === 'function') {
        try { worldFX.petAt(wx, wy, state); } catch (e) {}
      } else {
        var now = Date.now();
        if (now - lastPetAudioMs > 550) {
          lastPetAudioMs = now;
          safeAudio('playToyReaction', 'cat');
          spawnParticles(wx, wy - 14, 5, 'heart');
        }
      }
      checkWorldStories({
        type: 'pet',
        stickerId: def.id,
        instanceId: hit.instanceId || hit.id,
        x: hit.x,
        y: hit.y,
        weather: state.weather
      });
      return hit;
    }

    function getSortedPlacedList() {
      var arr = [];
      for (var id in state.placedMap) {
        arr.push(state.placedMap[id]);
      }
      var sortFn = (cache && cache.sortKey) || (SP.StickerBaker && SP.StickerBaker.sortKeyForSticker) || function (d, y) {
        return ((d && d.zBase) || 50) * 10000 + (y || 0);
      };
      arr.sort(function (a, b) {
        var da = getStickerDef(a.stickerId || a.id, a.sourcePackId);
        var db = getStickerDef(b.stickerId || b.id, b.sourcePackId);
        var ka = (da ? sortFn(da, a.y) : a.y) + (a.zOffset || 0) * 1000;
        var kb = (db ? sortFn(db, b.y) : b.y) + (b.zOffset || 0) * 1000;
        return ka - kb;
      });
      return arr;
    }

    function completeWastePeel(sheetIdx, silent) {
      if (state.wasteCleared[sheetIdx]) return;
      state.wasteCleared[sheetIdx] = true;
      state.wasteAutoFinishing[sheetIdx] = true;
      if (!silent) {
        safeAudio('playWasteComplete');
        emit('toast', { text: '✨ 第 ' + (sheetIdx + 1) + ' 张 PET 排废完成！按住贴纸往外拉即可卷边撕起', isZone: false });
      } else {
        state.wasteAnim[sheetIdx] = 1.2;
        state.wasteAutoFinishing[sheetIdx] = false;
      }
      saveProgress();
      emit('change');
    }

    function startTimelapse() {
      if (state.placementOrder.length === 0) {
        emit('toast', { text: '先贴上几张贴纸再播放延时摄影回放哦~', isZone: false });
        return false;
      }
      state.timelapse.active = true;
      state.timelapse.progress = 0;
      state.timelapse.shownCount = 0;
      state.timelapse.duration = Math.max(5, Math.min(15, state.placementOrder.length * 0.14 + 2.5));
      resetCamera();
      emit('change');
      return true;
    }

    function stopTimelapse() {
      state.timelapse.active = false;
      emit('change');
    }

    function demoFillTown() {
      state.placedMap = {};
      state.placementOrder = [];
      state.selectedInstanceId = null;
      for (var s = 0; s < (pack.sheets || []).length; s++) {
        state.wasteCleared[s] = true;
        state.wasteAnim[s] = 1.2;
      }
      for (var i = 0; i < (pack.stickers || []).length; i++) {
        var def = pack.stickers[i];
        var instId = mode === 'diy' ? ('diy_' + (++diySeq) + '_' + def.id) : def.id;
        state.placedMap[instId] = {
          id: def.id,
          instanceId: instId,
          stickerId: def.id,
          sourcePackId: pack.id,
          x: def.targetX,
          y: def.targetY,
          scale: 1,
          rotation: 0,
          flipX: false,
          zOffset: 0,
          finish: null,
          pressProgress: 1,
          wellPlaced: true,
          scalePop: 0.6,
          glossFlash: 0.8,
          bounce: 0
        };
        state.placementOrder.push(instId);
        if (def.isCat || def.toySound === 'cat') state.foundCats[def.id] = true;
      }
      evaluateZones(true);
      checkWorldStories({ type: 'place', weather: state.weather });
      triggerCelebrationFireworks();
      safeAudio('playZoneAwake', 0);
      saveProgress();
      emit('change');
      emit('toast', {
        text: '✨ 已铺满全套 ' + pack.stickers.length + ' 张贴纸，全片区活过来啦！可切夜景/天气或点 🎬 回放',
        isZone: true
      });
    }

    function resetAllProgress() {
      state.placedMap = {};
      state.placementOrder = [];
      state.awakeZones = {};
      state.unlockedStories = {};
      state.foundCats = {};
      state.pettedCats = {};
      state.selectedInstanceId = null;
      for (var s = 0; s < (pack.sheets || []).length; s++) {
        state.wasteCleared[s] = mode === 'diy' || !state.settings.wastePeel;
        state.wasteAnim[s] = state.wasteCleared[s] ? 1.2 : 0;
        state.wasteAutoFinishing[s] = false;
      }
      state.activeSheet = 0;
      safeAudio('setAwakeZonesCount', 0);
      saveProgress();
      emit('change');
      emit('toast', { text: '🧹 已清空场景底卡，可以重新享受撕贴造景啦！', isZone: false });
    }

    function resetCamera() {
      state.camera.targetZoom = 1;
      state.camera.targetPanX = 0;
      state.camera.targetPanY = 0;
    }

    function getViewTransform(viewW, viewH) {
      var pad = 22;
      var baseScale = Math.min((viewW - pad * 2) / pack.worldW, (viewH - pad * 2) / pack.worldH);
      baseScale = Math.max(0.15, baseScale);
      var scale = baseScale * state.camera.zoom;

      var maxPanX = Math.max(80, (pack.worldW * scale - viewW) * 0.5 + 140);
      var maxPanY = Math.max(80, (pack.worldH * scale - viewH) * 0.5 + 140);
      state.camera.panX = Math.max(-maxPanX, Math.min(maxPanX, state.camera.panX));
      state.camera.panY = Math.max(-maxPanY, Math.min(maxPanY, state.camera.panY));
      state.camera.targetPanX = Math.max(-maxPanX, Math.min(maxPanX, state.camera.targetPanX));
      state.camera.targetPanY = Math.max(-maxPanY, Math.min(maxPanY, state.camera.targetPanY));

      var offsetX = (viewW - pack.worldW * scale) * 0.5 + state.camera.panX;
      var offsetY = (viewH - pack.worldH * scale) * 0.5 + state.camera.panY;

      return {
        width: viewW,
        height: viewH,
        baseScale: baseScale,
        scale: scale,
        offsetX: offsetX,
        offsetY: offsetY
      };
    }

    function update(dt) {
      var safeDt = Math.max(0, Math.min(0.1, dt || 0));
      state.elapsed += safeDt;

      // 3D Card Surface Flip Animation (0 -> 1 over 0.45s, swapping surface at 0.5!)
      if (flipActive) {
        state.cardFlipAnim += safeDt / flipDuration;
        if (!flipSwapped && state.cardFlipAnim >= 0.5) {
          flipSwapped = true;
          if (pendingSurface) {
            state.surfaceType = pendingSurface;
            saveProgress();
            emit('change');
          }
        }
        if (state.cardFlipAnim >= 1) {
          state.cardFlipAnim = 0;
          flipActive = false;
          if (!flipSwapped && pendingSurface) {
            state.surfaceType = pendingSurface;
            saveProgress();
            emit('change');
          }
          pendingSurface = null;
        }
      }

      // Smooth spring camera
      var cam = state.camera;
      var k = Math.min(1, safeDt * 12);
      cam.zoom += (cam.targetZoom - cam.zoom) * k;
      cam.panX += (cam.targetPanX - cam.panX) * k;
      cam.panY += (cam.targetPanY - cam.panY) * k;

      state.overlayPeekAlpha += (state.overlayPeekTarget - state.overlayPeekAlpha) * Math.min(1, safeDt * 14);

      if (state.refHighlightTimer > 0) {
        state.refHighlightTimer = Math.max(0, state.refHighlightTimer - safeDt);
        if (state.refHighlightTimer <= 0) state.refHighlightId = null;
      }

      for (var s = 0; s < state.wasteAutoFinishing.length; s++) {
        if (state.wasteAutoFinishing[s]) {
          state.wasteAnim[s] += safeDt * 1.9;
          if (state.wasteAnim[s] >= 1.15) {
            state.wasteAnim[s] = 1.2;
            state.wasteAutoFinishing[s] = false;
          }
        }
      }

      for (var id in state.placedMap) {
        var p = state.placedMap[id];
        if (p.scalePop > 0) p.scalePop = Math.max(0, p.scalePop - safeDt * 3.4);
        if (p.glossFlash > 0) p.glossFlash = Math.max(0, p.glossFlash - safeDt * 1.8);
        if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - safeDt * 2.8);
        if (p.weldFlash > 0) p.weldFlash = Math.max(0, p.weldFlash - safeDt * 2.6);
      }

      if (state.timelapse.active) {
        state.timelapse.progress += safeDt / state.timelapse.duration;
        var targetCnt = Math.min(
          state.placementOrder.length,
          Math.floor(state.timelapse.progress * state.placementOrder.length)
        );
        if (targetCnt > state.timelapse.shownCount) {
          for (var ti = state.timelapse.shownCount; ti < targetCnt; ti++) {
            var sid = state.placementOrder[ti];
            if (state.placedMap[sid]) {
              state.placedMap[sid].scalePop = 0.85;
              state.placedMap[sid].glossFlash = 0.7;
            }
          }
          state.timelapse.shownCount = targetCnt;
          if (targetCnt % 4 === 0) safeAudio('playStickPress', true, false);
        }
        if (state.timelapse.progress >= 1.12) {
          stopTimelapse();
        }
      }

      for (var pi = state.particles.length - 1; pi >= 0; pi--) {
        var pt = state.particles[pi];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 40 * safeDt;
        pt.vx *= 0.96;
        if (pt.life <= 0) state.particles.splice(pi, 1);
      }

      if (state.timeMode !== 'day') {
        for (var fi = 0; fi < state.fireflies.length; fi++) {
          var ff = state.fireflies[fi];
          ff.phase += safeDt * 2.6;
          ff.x += ff.vx * safeDt;
          ff.y += ff.vy * safeDt;
          if (ff.x < 40 || ff.x > pack.worldW - 40) ff.vx *= -1;
          if (ff.y < 40 || ff.y > pack.worldH - 40) ff.vy *= -1;
        }
      }

      if (worldFX && typeof worldFX.update === 'function') {
        try { worldFX.update(safeDt, state); } catch (e) {}
      }
    }

    function formatStepNum(n) {
      var v = Math.max(1, Number(n) || 1);
      return v < 10 ? ('0' + v) : String(v);
    }

    function drawCornerCrosshairs(ctx, cx, cy, hw, hh, color, lw, arm) {
      var a = arm || 9;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw || 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Top-left corner bracket
      ctx.moveTo(cx - hw, cy - hh + a); ctx.lineTo(cx - hw, cy - hh); ctx.lineTo(cx - hw + a, cy - hh);
      // Top-right corner bracket
      ctx.moveTo(cx + hw - a, cy - hh); ctx.lineTo(cx + hw, cy - hh); ctx.lineTo(cx + hw, cy - hh + a);
      // Bottom-left corner bracket
      ctx.moveTo(cx - hw, cy + hh - a); ctx.lineTo(cx - hw, cy + hh); ctx.lineTo(cx - hw + a, cy + hh);
      // Bottom-right corner bracket
      ctx.moveTo(cx + hw - a, cy + hh); ctx.lineTo(cx + hw, cy + hh); ctx.lineTo(cx + hw, cy + hh - a);
      // Tiny center registration crosshair (+)
      ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5);
      ctx.stroke();
      ctx.restore();
    }

    function drawStepPill(ctx, cx, cy, stepNum, isDark, accent) {
      var label = formatStepNum(stepNum);
      var pw = label.length >= 3 ? 46 : 38;
      var ph = 26;
      ctx.save();
      ctx.translate(cx, cy);
      // Soft grounding shadow for razor legibility over busy streets/buildings
      ctx.fillStyle = 'rgba(22, 14, 10, 0.22)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-pw * 0.5 + 1.5, -ph * 0.5 + 2.5, pw, ph, 13);
      else ctx.rect(-pw * 0.5 + 1.5, -ph * 0.5 + 2.5, pw, ph);
      ctx.fill();

      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 13);
      else ctx.rect(-pw * 0.5, -ph * 0.5, pw, ph);

      if (accent === 'snapped') {
        ctx.fillStyle = 'rgba(24, 174, 118, 0.98)';
        ctx.strokeStyle = '#d9ffef';
        ctx.lineWidth = 2.4;
      } else if (accent === 'active') {
        ctx.fillStyle = 'rgba(232, 84, 54, 0.96)';
        ctx.strokeStyle = '#fff1cf';
        ctx.lineWidth = 2.4;
      } else if (isDark) {
        ctx.fillStyle = 'rgba(26, 28, 56, 0.92)';
        ctx.strokeStyle = 'rgba(252, 218, 138, 0.90)';
        ctx.lineWidth = 1.9;
      } else {
        ctx.fillStyle = 'rgba(255, 250, 238, 0.94)';
        ctx.strokeStyle = 'rgba(126, 72, 38, 0.85)';
        ctx.lineWidth = 1.9;
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = (accent === 'snapped' || accent === 'active') ? '#ffffff' : (isDark ? '#ffe6a3' : '#522f1a');
      ctx.font = '800 14.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    }

    function drawGuideSlot(ctx, st, tex, isDark, isAnchorOnly, alpha) {
      if (!st || !tex || st.targetX == null || st.targetY == null) return;
      var ws = Number(st.worldScale) || 1;
      var hw = (st.w || 64) * ws * 0.44;
      var hh = (st.h || 64) * ws * 0.44;
      var crossCol = isDark ? 'rgba(252, 220, 148, 0.64)' : 'rgba(138, 88, 52, 0.52)';

      ctx.save();
      ctx.globalAlpha = alpha;
      if (!isAnchorOnly && tex.outlineCanvas) {
        ctx.drawImage(tex.outlineCanvas, st.targetX - tex.logW * 0.5, st.targetY - tex.logH * 0.5, tex.logW, tex.logH);
        if (isDark) {
          // Extra warm luminous lift on dark/night cards so silhouette stays crystal clear!
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(tex.outlineCanvas, st.targetX - tex.logW * 0.5, st.targetY - tex.logH * 0.5, tex.logW, tex.logH);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = alpha;
        }
      }
      drawCornerCrosshairs(ctx, st.targetX, st.targetY, hw, hh, crossCol, isAnchorOnly ? 1.8 : 1.35, isAnchorOnly ? 10 : 7);
      drawStepPill(ctx, st.targetX, st.targetY, st.stepNum, isDark, 'idle');
      ctx.restore();
    }

    // Pass 1 (UNDER placed stickers): Sheet 0 base-building blueprints so placed walls overlap cleanly!
    function renderGuidesUnder(ctx) {
      if (mode === 'diy' || state.guideMode === 'blind') return;
      var isDark = state.surfaceType === 'starry' || state.timeMode === 'night';
      var isAnchor = state.guideMode === 'anchor';
      var activeS = state.activeSheet;
      var dragId = (state.dragPreview && state.dragPreview.insideStage) ? state.dragPreview.stickerId : null;
      var list = pack.stickers || [];

      for (var i = 0; i < list.length; i++) {
        var st = list[i];
        if (st.sheet !== 0) continue;
        if (state.placedMap[st.id]) continue;
        if (st.id === dragId) continue; // rendered vibrantly in Pass 2 on top!
        var tex = getStickerTex(st.id, pack.id);
        var slotAlpha = activeS === 0 ? 0.94 : 0.28;
        drawGuideSlot(ctx, st, tex, isDark, isAnchor, slotAlpha);
      }
    }

    // Pass 2 (OVER placed stickers & night overlay): Sheet 1..4 attachment outlines + Live Drag Alignment Crosshairs & Snap-Weld Ghost!
    function renderGuidesOver(ctx) {
      if (mode === 'diy') return;
      var isDark = state.surfaceType === 'starry' || state.timeMode === 'night';
      var isAnchor = state.guideMode === 'anchor';
      var activeS = state.activeSheet;
      var dp = state.dragPreview && state.dragPreview.insideStage ? state.dragPreview : null;
      var dragId = dp ? dp.stickerId : null;
      var t = state.elapsed;

      // A. Active Sheet 1..4 unplaced attachment guides (signs, balconies, trees, residents/cats ON TOP of buildings!)
      if (state.guideMode !== 'blind' && activeS > 0) {
        var list = pack.stickers || [];
        for (var i = 0; i < list.length; i++) {
          var st = list[i];
          if (st.sheet !== activeS) continue;
          if (state.placedMap[st.id]) continue;
          if (st.id === dragId) continue;
          var tex = getStickerTex(st.id, pack.id);
          drawGuideSlot(ctx, st, tex, isDark, isAnchor, 0.88);
        }
      }

      // B. Focused / Dragged / Hint-Found Active Sticker Target Guide + Alignment Extension Lines + Snap-Weld Preview
      var focusId = dragId || state.refHighlightId || (state.selectedStickerId && !state.placedMap[state.selectedStickerId] ? state.selectedStickerId : null);
      if (!focusId || state.placedMap[focusId]) return;
      var fDef = getStickerDef(focusId, pack.id);
      var fTex = getStickerTex(focusId, pack.id);
      if (!fDef || !fTex || fDef.targetX == null || fDef.targetY == null) return;

      var isDraggingThis = !!(dp && dp.stickerId === focusId);
      var snap = isDraggingThis ? getSnapInfo(focusId, dp.worldX, dp.worldY, pack.id) : null;
      var isSnapped = !!(snap && snap.snapped);
      var isRefFind = state.refHighlightId === focusId && state.refHighlightTimer > 0;

      // In blind mode, stay clean unless player explicitly clicked "参考卡找位" or entered magnetic snap zone with gentleSnap ON!
      if (state.guideMode === 'blind' && !isRefFind && !(isDraggingThis && snap && snap.snapped)) {
        return;
      }

      var tx = fDef.targetX;
      var ty = fDef.targetY;
      var ws = Number(fDef.worldScale) || 1;
      var hw = (fDef.w || 64) * ws * 0.46;
      var hh = (fDef.h || 64) * ws * 0.46;
      var pulse = 0.5 + 0.5 * Math.sin(t * 7.5);

      ctx.save();

      // 1. Architectural Dashed Alignment Extension Lines (horizontal, vertical & subtle 2:1 isometric axes!)
      if (isDraggingThis || isRefFind) {
        var lineCol = isSnapped ? 'rgba(54, 214, 152, 0.86)' : 'rgba(240, 108, 72, 0.72)';
        var isoCol = isSnapped ? 'rgba(54, 214, 152, 0.42)' : 'rgba(245, 182, 92, 0.36)';
        ctx.save();
        if (ctx.setLineDash) ctx.setLineDash([8, 6]);
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = isSnapped ? 2.2 : 1.7;
        ctx.beginPath();
        // Horizontal & vertical alignment rails
        ctx.moveTo(tx - hw - 135, ty); ctx.lineTo(tx + hw + 135, ty);
        ctx.moveTo(tx, ty - hh - 135); ctx.lineTo(tx, ty + hh + 135);
        ctx.stroke();

        // Subtle 2:1 isometric architectural grid extension lines matching street angles!
        if (ctx.setLineDash) ctx.setLineDash([5, 7]);
        ctx.strokeStyle = isoCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx - 150, ty - 72); ctx.lineTo(tx + 150, ty + 72);
        ctx.moveTo(tx - 150, ty + 72); ctx.lineTo(tx + 150, ty - 72);
        ctx.stroke();

        // Live magnetic tether from floating cursor to target slot when approaching
        if (isDraggingThis && snap && !isSnapped && snap.dist <= 280) {
          if (ctx.setLineDash) ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(255, 206, 110, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(dp.worldX, dp.worldY);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Pulsing True-Silhouette Active / Snapped Contour Outline
      var outlineImg = isSnapped
        ? (fTex.outlineSnappedCanvas || fTex.outlineActiveCanvas)
        : (fTex.outlineActiveCanvas || fTex.outlineCanvas);
      if (outlineImg) {
        ctx.save();
        ctx.globalAlpha = isSnapped ? 1.0 : (0.76 + pulse * 0.24);
        ctx.drawImage(outlineImg, tx - fTex.logW * 0.5, ty - fTex.logH * 0.5, fTex.logW, fTex.logH);
        ctx.restore();
      }

      // 3. Magnetic Snap-Weld Ghost Preview (shows sticker seamlessly welded flush onto neighboring walls BEFORE releasing!)
      if (isSnapped && (fTex.placedCanvas || fTex.canvas)) {
        ctx.save();
        ctx.globalAlpha = 0.76;
        ctx.drawImage(fTex.placedCanvas || fTex.canvas, tx - fTex.logW * 0.5, ty - fTex.logH * 0.5, fTex.logW, fTex.logH);
        ctx.restore();
      }

      // 4. Crisp corner registration brackets
      drawCornerCrosshairs(
        ctx,
        tx,
        ty,
        hw + (isSnapped ? 2 : 4 + pulse * 3),
        hh + (isSnapped ? 2 : 4 + pulse * 3),
        isSnapped ? 'rgba(54, 224, 158, 0.98)' : 'rgba(240, 100, 68, 0.92)',
        isSnapped ? 2.5 : 2.1,
        12
      );

      // 5. Floating Craft Alignment Tag Pill
      var tagText = isSnapped
        ? ('✓ 咔哒咬合 · #' + formatStepNum(fDef.stepNum) + ' ' + fDef.name)
        : ('#' + formatStepNum(fDef.stepNum) + ' ' + fDef.name);
      ctx.font = '800 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      var tw = Math.min(260, ctx.measureText(tagText).width + 22);
      var th = 26;
      var tagY = Math.max(46, ty - hh - 20);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(tx - tw * 0.5, tagY - th * 0.5, tw, th, 13);
      else ctx.rect(tx - tw * 0.5, tagY - th * 0.5, tw, th);
      ctx.fillStyle = isSnapped ? 'rgba(24, 158, 106, 0.95)' : 'rgba(42, 28, 22, 0.90)';
      ctx.strokeStyle = isSnapped ? '#c9ffe9' : '#ffbe7d';
      ctx.lineWidth = 1.8;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSnapped ? '#ffffff' : '#fff4de';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, tx, tagY + 0.5);

      if (!isSnapped) {
        drawStepPill(ctx, tx, ty, fDef.stepNum, isDark, 'active');
      }

      ctx.restore();
    }

    function renderWorldContents(ctx, isExport, customAllowedSet) {
      var W = pack.worldW;
      var H = pack.worldH;
      var t = state.elapsed;

      // 1. Base Scene Card (4 Surfaces + Time + Weather)
      if (pack.art && pack.art.drawBaseScene) {
        pack.art.drawBaseScene(ctx, W, H, state.surfaceType, state.timeMode, t, state.tiltX, state.tiltY, state.weather);
      }

      // 1b. Living Ecology & Under-Sticker Weather (puddles, roamers on roads, etc.)
      if (worldFX && typeof worldFX.renderUnder === 'function') {
        try { worldFX.renderUnder(ctx, state); } catch (e) {}
      }

      // 1c. Pass 1 保姆级定位线 (Under placed stickers: Sheet 0 building footprints so placed walls cover seams cleanly!)
      if (!isExport && !state.timelapse.active) {
        renderGuidesUnder(ctx);
      }

      // 2. Placed Stickers sorted in true 2.5D Z-Order!
      var list = getSortedPlacedList();
      var allowedSet = customAllowedSet || null;
      if (!allowedSet && state.timelapse.active && !isExport) {
        allowedSet = {};
        for (var ti = 0; ti < state.timelapse.shownCount; ti++) {
          allowedSet[state.placementOrder[ti]] = true;
        }
      }

      var hasFinishRenderer = SP.StickerBaker && typeof SP.StickerBaker.drawStickerWithFinish === 'function';

      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        var instKey = p.instanceId || p.id;
        if (allowedSet && !allowedSet[instKey]) continue;
        var def = getStickerDef(p.stickerId || p.id, p.sourcePackId);
        var tex = getStickerTex(p.stickerId || p.id, p.sourcePackId);
        if (!def || !tex) continue;

        var srcPack = getStickerPack(p.stickerId || p.id, p.sourcePackId);
        var awake = mode === 'diy' || !!state.awakeZones[def.zoneId];
        var popScale = 1 + Math.sin(p.scalePop * Math.PI) * 0.08 + Math.sin(p.bounce * Math.PI) * 0.1;
        var userScale = p.scale || 1;
        var totalScale = popScale * userScale;
        var rotRad = (p.rotation || 0) * Math.PI / 180;
        var swayAng = (awake && def.liveSway && !isExport) ? Math.sin(t * 2.3 + p.x * 0.02) * def.liveSway : 0;
        var effFinish = p.finish || state.stickerFinish || 'gloss';

        ctx.save();
        ctx.translate(p.x, p.y);
        if (rotRad + swayAng) ctx.rotate(rotRad + swayAng);
        ctx.scale((p.flipX ? -1 : 1) * totalScale, totalScale);

        // Ultra-thin seamless PET contact shadow (tight when pressed so adjacent walls fuse flush!)
        ctx.save();
        var shOff = p.pressProgress < 1 ? 4.5 : 1.1;
        ctx.translate(shOff * 0.65, shOff);
        ctx.globalAlpha = p.pressProgress < 1 ? 0.22 : 0.085;
        var shMask = tex.placedMask || tex.cutoutMask;
        if (shMask) {
          ctx.drawImage(shMask, -tex.logW * 0.5, -tex.logH * 0.5, tex.logW, tex.logH);
        }
        ctx.restore();

        // Baked seamless PET sticker with active Finish Shader (isPlaced = true -> zero white moat!)
        if (hasFinishRenderer) {
          SP.StickerBaker.drawStickerWithFinish(
            ctx,
            tex,
            0,
            0,
            tex.logW,
            tex.logH,
            effFinish,
            state.tiltX,
            state.tiltY,
            t,
            state.settings.glossFx ? p.glossFlash : 0,
            true
          );
        } else {
          ctx.drawImage(tex.placedCanvas || tex.canvas, -tex.logW * 0.5, -tex.logH * 0.5, tex.logW, tex.logH);
          if (state.settings.glossFx && p.glossFlash > 0.02 && SP.StickerBaker && SP.StickerBaker.drawDynamicGloss) {
            SP.StickerBaker.drawDynamicGloss(ctx, tex, 0, 0, tex.logW, tex.logH, 1 - p.glossFlash, p.glossFlash * 0.55);
          }
        }

        // Expanding mint-gold seam-weld flash ring on magnetic snap placement!
        if (!isExport && p.weldFlash > 0.02) {
          ctx.save();
          var wf = p.weldFlash;
          var radW = Math.max(tex.logW, tex.logH) * (0.44 + (1 - wf) * 0.22);
          ctx.strokeStyle = 'rgba(72, 232, 168, ' + (wf * 0.85).toFixed(3) + ')';
          ctx.lineWidth = 3.2 * wf;
          ctx.beginPath();
          ctx.arc(0, 0, radW, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // DIY selection highlight frame
        if (!isExport && mode === 'diy' && state.selectedInstanceId === instKey) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.92)';
          ctx.lineWidth = 2.4 / Math.max(0.4, userScale);
          if (ctx.setLineDash) ctx.setLineDash([7, 5]);
          ctx.strokeRect(-tex.logW * 0.5 - 3, -tex.logH * 0.5 - 3, tex.logW + 6, tex.logH + 6);
          ctx.restore();
        }

        ctx.restore();

        if (!isExport && p.pressProgress < 1 && SP.PeelFX && SP.PeelFX.drawUnpressedHint) {
          SP.PeelFX.drawUnpressedHint(ctx, tex, p.x, p.y, tex.logW * userScale, tex.logH * userScale, p.pressProgress, t);
        }

        if (awake && srcPack && srcPack.art && srcPack.art.drawStickerLiveOverlay) {
          try {
            srcPack.art.drawStickerLiveOverlay(ctx, def, p, t, state.timeMode, state.weather);
          } catch (e) {}
        }
      }

      // 3. Dusk / Night Cozy Street Atmosphere Overlay
      if (state.timeMode === 'dusk') {
        ctx.save();
        ctx.fillStyle = 'rgba(176, 86, 56, 0.18)';
        ctx.fillRect(26, 26, W - 52, H - 74);
        ctx.restore();
      } else if (state.timeMode === 'night') {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 22, 54, 0.44)';
        ctx.fillRect(26, 26, W - 52, H - 74);
        for (var j = 0; j < list.length; j++) {
          var np = list[j];
          var nKey = np.instanceId || np.id;
          if (allowedSet && !allowedSet[nKey]) continue;
          var ndef = getStickerDef(np.stickerId || np.id, np.sourcePackId);
          if (ndef && ndef.nightGlow) {
            var rad = (ndef.nightGlow.r || 85) * (np.scale || 1);
            var oy = (ndef.nightGlow.oy || 0) * (np.scale || 1);
            var ng = ctx.createRadialGradient(np.x, np.y + oy, 6, np.x, np.y + oy, rad);
            ng.addColorStop(0, ndef.nightGlow.col || 'rgba(255, 224, 138, 0.45)');
            ng.addColorStop(1, 'rgba(255, 200, 100, 0)');
            ctx.fillStyle = ng;
            ctx.beginPath();
            ctx.arc(np.x, np.y + oy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (var fi = 0; fi < state.fireflies.length; fi++) {
          var ff = state.fireflies[fi];
          var fa = 0.28 + 0.72 * Math.abs(Math.sin(ff.phase));
          ctx.fillStyle = 'rgba(255, 238, 146, ' + fa.toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3b. Over-Sticker Weather, Fireworks, Umbrellas, Petting Hearts
      if (worldFX && typeof worldFX.renderOver === 'function') {
        try { worldFX.renderOver(ctx, state); } catch (e) {}
      }

      // 3c. Pass 2 保姆级定位线 & 实时磁吸对齐预览 (Rendered crisp & legible even over buildings & night lighting!)
      if (!isExport && !state.timelapse.active) {
        renderGuidesOver(ctx);
      }

      // 4. Hold-to-Peek Translucent Reference Overlay
      if (!isExport && state.overlayPeekAlpha > 0.01 && cache && cache.refCanvas) {
        ctx.save();
        ctx.globalAlpha = state.overlayPeekAlpha;
        ctx.drawImage(cache.refCanvas, 0, 0, W, H);
        ctx.restore();
      }

      // 5. Core Particles
      if (!isExport) {
        for (var pi = 0; pi < state.particles.length; pi++) {
          var pt = state.particles[pi];
          var alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
          ctx.save();
          ctx.globalAlpha = alpha;
          if (pt.text) {
            ctx.fillStyle = pt.col;
            ctx.font = '700 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(pt.text, pt.x, pt.y);
          } else {
            ctx.fillStyle = pt.col;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    function renderScene(ctx, viewW, viewH) {
      var view = getViewTransform(viewW, viewH);
      ctx.save();
      ctx.clearRect(0, 0, viewW, viewH);

      var flipScaleX = 1;
      var flipShadow = 0;
      if (flipActive && state.cardFlipAnim > 0) {
        if (SP.PeelFX && typeof SP.PeelFX.getCardFlipScaleX === 'function') {
          var fx = SP.PeelFX.getCardFlipScaleX(state.cardFlipAnim);
          if (typeof fx === 'number') {
            flipScaleX = Math.max(0.02, Math.abs(fx));
            flipShadow = 1 - flipScaleX;
          } else if (fx && typeof fx === 'object') {
            flipScaleX = typeof fx.absScaleX === 'number'
              ? Math.max(0.02, fx.absScaleX)
              : Math.max(0.02, Math.abs(typeof fx.scaleX === 'number' ? fx.scaleX : Math.cos(state.cardFlipAnim * Math.PI)));
            flipShadow = typeof fx.shadow === 'number' ? fx.shadow : (1 - flipScaleX);
          }
        } else {
          flipScaleX = Math.max(0.02, Math.abs(Math.cos(state.cardFlipAnim * Math.PI)));
          flipShadow = Math.sin(state.cardFlipAnim * Math.PI);
        }
      }

      ctx.save();
      ctx.translate(view.offsetX, view.offsetY);
      ctx.scale(view.scale, view.scale);

      if (flipScaleX < 0.999) {
        ctx.translate(pack.worldW * 0.5, 0);
        ctx.scale(flipScaleX, 1);
        ctx.translate(-pack.worldW * 0.5, 0);
      }

      // Soft craft-table card drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(14, 22, pack.worldW, pack.worldH, 18);
      else ctx.rect(14, 22, pack.worldW, pack.worldH);
      ctx.fill();

      renderWorldContents(ctx, false);

      // Subtle 3D turning shadow during card flip
      if (flipShadow > 0.02) {
        ctx.fillStyle = 'rgba(18, 12, 8, ' + (flipShadow * 0.28).toFixed(3) + ')';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(0, 0, pack.worldW, pack.worldH, 18);
        else ctx.rect(0, 0, pack.worldW, pack.worldH);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
      return view;
    }

    function exportMemorialPNG() {
      var c = document.createElement('canvas');
      c.width = pack.worldW;
      c.height = pack.worldH;
      var ctx = c.getContext('2d');
      renderWorldContents(ctx, true);

      var finishNames = { gloss: '特油亮膜', holo: '全息镭射', washi: '和纸磨砂', foil: '烫金描边' };
      var surfNames = { matte: '哑膜卡', shimmer: '细闪膜', starry: '星空暗卡', grid: '手账网格' };
      var weatherNames = { sunny: '晴日', rain: '细雨', snow: '飘雪' };
      var timeNames = { day: '白日', dusk: '黄昏', night: '夜市' };

      // Elegant printed collector footer + wax-ink stamp
      ctx.save();
      var barY = pack.worldH - 46;
      ctx.fillStyle = state.surfaceType === 'starry' ? 'rgba(20, 22, 46, 0.84)' : 'rgba(252, 246, 234, 0.88)';
      ctx.fillRect(26, barY, pack.worldW - 52, 34);
      ctx.strokeStyle = 'rgba(168, 124, 82, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(26, barY, pack.worldW - 52, 34);

      var labelTitle = mode === 'diy' ? ('跨主题自由 DIY · ' + pack.title) : pack.title;
      var countText = mode === 'diy'
        ? ('共贴 ' + state.placementOrder.length + ' 枚')
        : ('已收集 ' + state.placementOrder.length + '/' + (pack.stickers || []).length + ' 枚');
      var moodText = [
        finishNames[state.stickerFinish] || '特油亮膜',
        surfNames[state.surfaceType] || '哑膜卡',
        timeNames[state.timeMode] || '白日',
        weatherNames[state.weather] || '晴日'
      ].join(' · ');

      ctx.fillStyle = state.surfaceType === 'starry' ? '#f9e6be' : '#3e2b22';
      ctx.font = '700 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTitle + '  |  ' + countText, 44, barY + 17);

      ctx.fillStyle = state.surfaceType === 'starry' ? 'rgba(235, 214, 178, 0.8)' : 'rgba(104, 76, 58, 0.85)';
      ctx.font = '600 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(moodText, pack.worldW - 116, barY + 17);

      // Vintage circular collector seal stamp
      var sx = pack.worldW - 66;
      var sy = pack.worldH - 64;
      ctx.translate(sx, sy);
      ctx.rotate(-0.18);
      ctx.fillStyle = 'rgba(196, 68, 56, 0.14)';
      ctx.strokeStyle = 'rgba(196, 68, 56, 0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(184, 54, 44, 0.9)';
      ctx.font = '800 12px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('手作造景', 0, -6);
      var nowD = new Date();
      var dateStr = nowD.getFullYear() + '.' + (nowD.getMonth() + 1) + '.' + nowD.getDate();
      ctx.font = '700 9.5px sans-serif';
      ctx.fillText(dateStr, 0, 10);
      ctx.restore();

      return c.toDataURL('image/png');
    }

    // Native WebM Timelapse Video Exporter (720 x 972 @ 30fps)
    function recordTimelapseVideo(onProgress) {
      return new Promise(function (resolve) {
        if (
          typeof global.MediaRecorder === 'undefined' ||
          typeof document === 'undefined' ||
          state.placementOrder.length === 0
        ) {
          resolve(null);
          return;
        }

        var recW = 720;
        var recH = 972;
        var recCanvas = document.createElement('canvas');
        recCanvas.width = recW;
        recCanvas.height = recH;
        if (typeof recCanvas.captureStream !== 'function') {
          resolve(null);
          return;
        }

        var mimeCandidates = [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm'
        ];
        var mimeType = '';
        for (var m = 0; m < mimeCandidates.length; m++) {
          if (typeof global.MediaRecorder.isTypeSupported !== 'function' || global.MediaRecorder.isTypeSupported(mimeCandidates[m])) {
            mimeType = mimeCandidates[m];
            break;
          }
        }

        var stream;
        var recorder;
        try {
          stream = recCanvas.captureStream(30);
          recorder = mimeType
            ? new global.MediaRecorder(stream, { mimeType: mimeType, videoBitsPerSecond: 3200000 })
            : new global.MediaRecorder(stream);
          if (!mimeType && recorder.mimeType) mimeType = recorder.mimeType;
        } catch (e) {
          resolve(null);
          return;
        }

        var chunks = [];
        recorder.ondataavailable = function (ev) {
          if (ev && ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = function () {
          resolve(null);
        };
        recorder.onstop = function () {
          try {
            var blob = new Blob(chunks, { type: mimeType || 'video/webm' });
            var url = (global.URL && typeof global.URL.createObjectURL === 'function')
              ? global.URL.createObjectURL(blob)
              : '';
            if (typeof onProgress === 'function') onProgress(1);
            resolve({ blob: blob, url: url, mimeType: mimeType || 'video/webm' });
          } catch (e) {
            resolve(null);
          }
        };

        var rctx = recCanvas.getContext('2d');
        var order = state.placementOrder.slice();
        var totalStickers = order.length;
        var buildDuration = Math.max(4.0, Math.min(11.5, totalStickers * 0.095 + 2.2));
        var finaleDuration = 1.8;
        var totalDuration = buildDuration + finaleDuration;
        var fps = 30;
        var totalFrames = Math.ceil(totalDuration * fps);
        var frameIdx = 0;
        var prevShown = 0;
        var savedElapsed = state.elapsed;

        try {
          recorder.start(100);
        } catch (e) {
          resolve(null);
          return;
        }

        function drawBanner(ctx, shownCnt, progress) {
          ctx.save();
          // Top frosted title banner
          ctx.fillStyle = 'rgba(32, 22, 18, 0.72)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(24, 18, recW - 48, 44, 22);
          else ctx.rect(24, 18, recW - 48, 44);
          ctx.fill();
          ctx.strokeStyle = 'rgba(245, 206, 138, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#fff3d6';
          ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('✨ ' + (mode === 'diy' ? '自由 DIY · ' + pack.title : pack.title), 44, 40);

          ctx.fillStyle = '#ffd68a';
          ctx.font = '700 14px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(shownCnt + ' / ' + totalStickers, recW - 44, 40);

          // Bottom progress bar
          var barX = 36, barY = recH - 26, barW = recW - 72, barH = 8;
          ctx.fillStyle = 'rgba(24, 16, 12, 0.55)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(barX, barY, barW, barH, 4);
          else ctx.rect(barX, barY, barW, barH);
          ctx.fill();

          var fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
          fillGrad.addColorStop(0, '#f5b86c');
          fillGrad.addColorStop(1, '#ff8f7a');
          ctx.fillStyle = fillGrad;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(barX, barY, Math.max(8, barW * progress), barH, 4);
          else ctx.rect(barX, barY, Math.max(8, barW * progress), barH);
          ctx.fill();
          ctx.restore();
        }

        function stepFrame() {
          if (frameIdx > totalFrames) {
            state.elapsed = savedElapsed;
            try { recorder.stop(); } catch (e) { resolve(null); }
            return;
          }

          var tSec = frameIdx / fps;
          var buildProg = Math.min(1, tSec / buildDuration);
          var shown = Math.min(totalStickers, Math.ceil(buildProg * totalStickers));
          state.elapsed = savedElapsed + tSec;

          if (shown > prevShown) {
            for (var k = prevShown; k < shown; k++) {
              var pObj = state.placedMap[order[k]];
              if (pObj) {
                pObj.scalePop = 0.85;
                pObj.glossFlash = 0.75;
              }
            }
            prevShown = shown;
          }

          // Decay pops smoothly for recording
          for (var d = 0; d < shown; d++) {
            var pd = state.placedMap[order[d]];
            if (pd) {
              if (pd.scalePop > 0) pd.scalePop = Math.max(0, pd.scalePop - (1 / fps) * 3.4);
              if (pd.glossFlash > 0) pd.glossFlash = Math.max(0, pd.glossFlash - (1 / fps) * 1.8);
            }
          }

          var allowed = {};
          for (var a = 0; a < shown; a++) allowed[order[a]] = true;

          rctx.save();
          rctx.clearRect(0, 0, recW, recH);
          rctx.scale(recW / pack.worldW, recH / pack.worldH);
          renderWorldContents(rctx, true, allowed);
          rctx.restore();

          // Warm living finale glow overlay
          if (tSec > buildDuration) {
            var fProg = (tSec - buildDuration) / finaleDuration;
            var glowA = Math.sin(fProg * Math.PI) * 0.16;
            rctx.save();
            var fg = rctx.createRadialGradient(recW * 0.5, recH * 0.45, 40, recW * 0.5, recH * 0.45, recW * 0.75);
            fg.addColorStop(0, 'rgba(255, 240, 190, ' + glowA.toFixed(3) + ')');
            fg.addColorStop(1, 'rgba(255, 210, 140, 0)');
            rctx.fillStyle = fg;
            rctx.fillRect(0, 0, recW, recH);
            rctx.restore();
          }

          drawBanner(rctx, shown, Math.min(1, frameIdx / totalFrames));
          if (typeof onProgress === 'function') {
            onProgress(Math.min(0.99, frameIdx / totalFrames));
          }

          frameIdx++;
          global.setTimeout(stepFrame, Math.round(1000 / fps));
        }

        stepFrame();
      });
    }

    loadProgress();

    return {
      state: state,
      on: on,
      emit: emit,
      saveProgress: saveProgress,
      getZoneStats: getZoneStats,
      getStoryStats: getStoryStats,
      getCatStats: getCatStats,
      triggerCelebrationFireworks: triggerCelebrationFireworks,
      setFinish: setFinish,
      flipSurface: flipSurface,
      setWeather: setWeather,
      setTimeMode: setTimeMode,
      setGuideMode: setGuideMode,
      setDragPreview: setDragPreview,
      getSnapInfo: getSnapInfo,
      getPackCache: getPackCache,
      getStickerDef: getStickerDef,
      getStickerTex: getStickerTex,
      getAllStickers: getAllStickers,
      placeSticker: placeSticker,
      liftPlacedSticker: liftPlacedSticker,
      updatePlacedTransform: updatePlacedTransform,
      deletePlaced: deletePlaced,
      duplicatePlaced: duplicatePlaced,
      selectPlacedInstance: selectPlacedInstance,
      applyShareCode: applyShareCode,
      smoothStickerAt: smoothStickerAt,
      hitTestPlaced: hitTestPlaced,
      interactPlacedSticker: interactPlacedSticker,
      petAt: petAt,
      completeWastePeel: completeWastePeel,
      startTimelapse: startTimelapse,
      stopTimelapse: stopTimelapse,
      demoFillTown: demoFillTown,
      resetAllProgress: resetAllProgress,
      resetCamera: resetCamera,
      getViewTransform: getViewTransform,
      update: update,
      renderScene: renderScene,
      exportMemorialPNG: exportMemorialPNG,
      recordTimelapseVideo: recordTimelapseVideo
    };
  }

  SP.createCoreEngine = createCoreEngine;
  SP.getSavedProgress = getSavedProgress;
})(window);
