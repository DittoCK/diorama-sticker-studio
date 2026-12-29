/*
 * Diorama Sticker Studio — Living World FX
 * window.StickerPlatform.WorldFX.createWorldFX(pack)
 *
 *  - Dynamic weather (sunny Tyndall beams + dust motes + butterflies,
 *    diagonal rain + puddle ripples + umbrellas over pedestrians,
 *    multi-depth snow + frost drift + sparkles)
 *  - Celebration fireworks
 *  - Living roaming ecology along pack.roamers paths
 *  - Interactive cat petting (hearts + purr notes)
 *  - Hidden story chains & hide-and-seek cat evaluator
 *
 * Zero dependencies. Every optional pack/state field is guarded.
 */
(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});
  var INK = '#3a2822';
  var TAU = Math.PI * 2;

  // ---------------------------------------------------------------------------
  // Small utilities
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }

  function hashStr(s) {
    s = String(s || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) | 0;
    }
    return (h >>> 0);
  }

  function makeRng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul ? Math.imul(t ^ (t >>> 15), t | 1) : (t ^ (t >>> 15)) * (t | 1);
      t ^= t + (Math.imul ? Math.imul(t ^ (t >>> 7), t | 61) : (t ^ (t >>> 7)) * (t | 61));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function audio() { return SP.Audio || null; }

  function callAudio(name) {
    var A = audio();
    if (!A || typeof A[name] !== 'function') return;
    var args = Array.prototype.slice.call(arguments, 1);
    try { A[name].apply(A, args); } catch (e) {}
  }

  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s * 0.62, y - s * 0.08, x - s * 0.36, y - s * 0.66, x, y - s * 0.3);
    ctx.bezierCurveTo(x + s * 0.36, y - s * 0.66, x + s * 0.62, y - s * 0.08, x, y + s * 0.35);
    ctx.closePath();
  }

  function starPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
  }

  function setComposite(ctx, mode) {
    try { ctx.globalCompositeOperation = mode; } catch (e) {}
  }

  var FIREWORK_PALETTES = [
    ['#ffd36e', '#fff2c2', '#ff9f43'],
    ['#ff7eb6', '#ffd1e6', '#ff4f8b'],
    ['#7fe3ff', '#d8f7ff', '#4fa8ff'],
    ['#b48bff', '#eadcff', '#ff8af0'],
    ['#8dffb0', '#e6ffe9', '#3fd9a0'],
    ['#ff6b5b', '#ffe0a3', '#ffd36e']
  ];

  var UMBRELLA_PALETTES = [
    ['#ff8fa8', '#ffe2ea'],
    ['#6ec6ff', '#e3f5ff'],
    ['#ffd35c', '#fff4cc'],
    ['#8fdcae', '#e6fbef'],
    ['#c59bff', '#f1e7ff'],
    ['#ff9f5a', '#ffe8d6']
  ];

  // ---------------------------------------------------------------------------
  // Factory
  // ---------------------------------------------------------------------------
  function createWorldFX(pack) {
    pack = pack || {};
    var W = num(pack.worldW, 1200);
    var H = num(pack.worldH, 1620);
    var CARD = { x: 22, y: 22, w: W - 44, h: H - 64 };
    var rng = makeRng(hashStr(pack.id || 'pack'));
    var time = 0;
    var listeners = [];

    // Sticker lookup for this pack
    var packStickers = Array.isArray(pack.stickers) ? pack.stickers : [];
    var stickerById = {};
    for (var si = 0; si < packStickers.length; si++) {
      if (packStickers[si] && packStickers[si].id) stickerById[packStickers[si].id] = packStickers[si];
    }

    function isCatDef(def) {
      return !!(def && (def.isCat === true || def.toySound === 'cat'));
    }

    var catDefs = packStickers.filter(isCatDef);

    // Weather cross-fade mix
    var mix = { sunny: 1, rain: 0, snow: 0 };

    // Particle pools
    var rainDrops = [];
    var ripples = [];
    var snowFlakes = [];
    var motes = [];
    var butterflies = [];
    var frostSparkles = [];
    var rockets = [];
    var sparks = [];
    var flashes = [];
    var fxParticles = [];
    var wakes = [];
    var butterflyTimer = 3;
    var rippleAcc = 0;

    var i;
    for (i = 0; i < 170; i++) {
      var near = i % 3 === 0;
      rainDrops.push({
        x: rand(CARD.x, CARD.x + CARD.w + 200),
        y: rand(CARD.y - 60, CARD.y + CARD.h),
        spd: near ? rand(1150, 1400) : rand(760, 980),
        len: near ? rand(26, 36) : rand(14, 22),
        near: near
      });
    }
    var SNOW_LAYERS = [
      { n: 70, r: [1.0, 1.7], spd: [16, 26], sway: 8, a: 0.55 },
      { n: 50, r: [1.8, 2.8], spd: [28, 42], sway: 14, a: 0.75 },
      { n: 30, r: [3.0, 4.4], spd: [46, 64], sway: 22, a: 0.92 }
    ];
    for (var L = 0; L < SNOW_LAYERS.length; L++) {
      var cfg = SNOW_LAYERS[L];
      for (i = 0; i < cfg.n; i++) {
        snowFlakes.push({
          layer: L,
          x: rand(CARD.x, CARD.x + CARD.w),
          y: rand(CARD.y, CARD.y + CARD.h),
          r: rand(cfg.r[0], cfg.r[1]),
          spd: rand(cfg.spd[0], cfg.spd[1]),
          sway: cfg.sway * rand(0.6, 1.2),
          ph: rand(0, TAU),
          a: cfg.a
        });
      }
    }
    for (i = 0; i < 46; i++) {
      motes.push({
        x: rand(CARD.x, CARD.x + CARD.w * 0.85),
        y: rand(CARD.y, CARD.y + CARD.h * 0.8),
        vx: rand(-5, 7),
        vy: rand(-4, 3),
        r: rand(0.8, 2.1),
        ph: rand(0, TAU)
      });
    }
    for (i = 0; i < 26; i++) {
      frostSparkles.push({
        x: rand(CARD.x + 10, CARD.x + CARD.w - 10),
        y: CARD.y + rand(4, 70),
        ph: rand(0, TAU),
        sp: rand(1.4, 3.2),
        r: rand(2.2, 4.4)
      });
    }

    // Puddle spots: pack.puddles -> samples along ground roamer paths -> deterministic scatter
    var puddles = [];
    (function buildPuddles() {
      if (Array.isArray(pack.puddles)) {
        for (var p = 0; p < pack.puddles.length; p++) {
          var pd = pack.puddles[p];
          if (pd && isFinite(pd.x) && isFinite(pd.y)) puddles.push({ x: +pd.x, y: +pd.y, rx: num(pd.r || pd.rx, 40) });
        }
      }
      var roamers = Array.isArray(pack.roamers) ? pack.roamers : [];
      for (var r = 0; r < roamers.length && puddles.length < 14; r++) {
        var rm = roamers[r];
        if (!rm || !Array.isArray(rm.path) || rm.kind === 'boat' || rm.kind === 'seagull' || rm.kind === 'lantern_float') continue;
        for (var k = 0; k < rm.path.length && puddles.length < 14; k++) {
          var pt = rm.path[k];
          if (!pt || !isFinite(pt.x) || !isFinite(pt.y)) continue;
          if (rng() < 0.6) puddles.push({ x: pt.x + (rng() - 0.5) * 40, y: pt.y + (rng() - 0.5) * 20, rx: 26 + rng() * 30 });
        }
      }
      while (puddles.length < 11) {
        puddles.push({
          x: CARD.x + 90 + rng() * (CARD.w - 180),
          y: CARD.y + CARD.h * 0.22 + rng() * CARD.h * 0.7,
          rx: 26 + rng() * 34
        });
      }
    })();

    // -------------------------------------------------------------------------
    // State helpers (defensive against story / DIY state shapes)
    // -------------------------------------------------------------------------
    function findPackById(state, packId) {
      if (!packId) return null;
      var ap = state && state.allPacks;
      if (ap) {
        if (Array.isArray(ap)) {
          for (var a = 0; a < ap.length; a++) if (ap[a] && ap[a].id === packId) return ap[a];
        } else if (ap[packId]) {
          return ap[packId];
        }
      }
      if (SP.packs && SP.packs[packId]) return SP.packs[packId];
      return null;
    }

    var foreignDefCache = {};
    function resolveDef(p, state) {
      if (!p) return null;
      if (p.def && typeof p.def === 'object') return p.def;
      var sid = p.stickerId || p.id;
      if (p.sourcePackId && p.sourcePackId !== pack.id) {
        var key = p.sourcePackId + '::' + sid;
        if (foreignDefCache[key] !== undefined) return foreignDefCache[key];
        var fp = findPackById(state, p.sourcePackId);
        var found = null;
        if (fp && Array.isArray(fp.stickers)) {
          for (var k = 0; k < fp.stickers.length; k++) {
            if (fp.stickers[k] && fp.stickers[k].id === sid) { found = fp.stickers[k]; break; }
          }
        }
        foreignDefCache[key] = found;
        if (found) return found;
      }
      if (state && state.stickerById && state.stickerById[sid]) return state.stickerById[sid];
      return stickerById[sid] || null;
    }

    function placedList(state) {
      var out = [];
      var pm = state && state.placedMap;
      if (!pm) return out;
      for (var key in pm) {
        if (!Object.prototype.hasOwnProperty.call(pm, key)) continue;
        var p = pm[key];
        if (!p || !isFinite(p.x) || !isFinite(p.y)) continue;
        var def = resolveDef(p, state);
        if (!def) continue;
        out.push({ key: key, p: p, def: def, sid: p.stickerId || p.id || def.id, scale: num(p.scale, 1) || 1 });
      }
      // Timelapse: only reveal what has been "shown" so far
      var tl = state && state.timelapse;
      if (tl && tl.active && Array.isArray(state.placementOrder)) {
        var allowed = {};
        for (var t = 0; t < Math.min(tl.shownCount || 0, state.placementOrder.length); t++) allowed[state.placementOrder[t]] = true;
        out = out.filter(function (it) { return allowed[it.key] || allowed[it.sid]; });
      }
      return out;
    }

    function zoneAwake(state, zoneId) {
      return !!(state && state.awakeZones && state.awakeZones[zoneId]);
    }

    function allAwake(state) {
      if (!state) return true;
      if (state.mode === 'diy' || state.previewAll || state.preview || state.allAwake) return true;
      var zones = Array.isArray(pack.zones) ? pack.zones : [];
      if (!zones.length) return false;
      for (var z = 0; z < zones.length; z++) {
        if (!zoneAwake(state, zones[z].id)) return false;
      }
      return true;
    }

    function timeMode(state) {
      var m = state && state.timeMode;
      return (m === 'dusk' || m === 'night') ? m : 'day';
    }

    function weatherOf(state) {
      var w = state && state.weather;
      return (w === 'rain' || w === 'snow') ? w : 'sunny';
    }

    function clipCard(ctx) {
      ctx.beginPath();
      ctx.rect(CARD.x, CARD.y, CARD.w, CARD.h);
      ctx.clip();
    }

    // -------------------------------------------------------------------------
    // Roaming ecology setup
    // -------------------------------------------------------------------------
    var KIND_SPEED = {
      scooter: 72, corgi: 46, train: 96, boat: 22, seagull: 62,
      lantern_float: 14, tram_gate: 38, tram: 38, cat: 24, bicycle: 55, walker: 22
    };
    var FLYERS = { seagull: true, lantern_float: true, bird: true };
    var WRAPPERS = { train: true, boat: true, seagull: true, lantern_float: true, tram_gate: true, tram: true, bird: true };

    var roamers = [];
    (function buildRoamers() {
      var list = Array.isArray(pack.roamers) ? pack.roamers : [];
      for (var r = 0; r < list.length; r++) {
        var def = list[r];
        if (!def || !Array.isArray(def.path)) continue;
        var pts = [];
        for (var k = 0; k < def.path.length; k++) {
          var pt = def.path[k];
          if (pt && isFinite(pt.x) && isFinite(pt.y)) pts.push({ x: +pt.x, y: +pt.y });
          else if (Array.isArray(pt) && isFinite(pt[0]) && isFinite(pt[1])) pts.push({ x: +pt[0], y: +pt[1] });
        }
        if (pts.length < 2) continue;
        var kind = String(def.kind || 'scooter');
        var first = pts[0], last = pts[pts.length - 1];
        var closedGeom = Math.hypot(first.x - last.x, first.y - last.y) < 24;
        var mode;
        if (def.loop === 'pingpong' || def.loop === 'wrap') mode = def.loop;
        else if (def.loop === true || def.loop === 'loop' || def.loop === 'closed') mode = 'loop';
        else if (closedGeom) mode = 'loop';
        else if (WRAPPERS[kind]) mode = 'wrap';
        else mode = 'pingpong';
        if (mode === 'loop' && !closedGeom) pts.push({ x: first.x, y: first.y });
        var cum = [0];
        for (var s = 1; s < pts.length; s++) {
          cum.push(cum[s - 1] + Math.hypot(pts[s].x - pts[s - 1].x, pts[s].y - pts[s - 1].y));
        }
        var total = cum[cum.length - 1];
        if (total < 4) continue;
        var base = KIND_SPEED[kind] || 40;
        var sp = num(def.speed, 0);
        var speed = sp > 2 ? sp : (sp > 0 ? base * sp : base);
        roamers.push({
          def: def,
          id: def.id || ('roamer_' + r),
          kind: kind,
          zoneId: def.zoneId || null,
          color: def.color || null,
          pts: pts,
          cum: cum,
          total: total,
          mode: mode,
          speed: speed,
          dist: (hashStr(def.id || r) % 1000) / 1000 * total,
          vis: 0,
          seed: hashStr((def.id || '') + kind) % 1000 / 1000 * TAU,
          wakeTimer: 0,
          flyer: !!FLYERS[kind]
        });
      }
    })();

    function samplePath(rm, d) {
      var pts = rm.pts, cum = rm.cum;
      d = clamp(d, 0, rm.total);
      var lo = 0, hi = cum.length - 1;
      while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        if (cum[mid] <= d) lo = mid; else hi = mid;
      }
      var segLen = cum[hi] - cum[lo] || 1;
      var k = (d - cum[lo]) / segLen;
      var a = pts[lo], b = pts[hi];
      var dx = b.x - a.x, dy = b.y - a.y;
      var len = Math.hypot(dx, dy) || 1;
      return { x: a.x + dx * k, y: a.y + dy * k, dx: dx / len, dy: dy / len };
    }

    // Position of roamer at a given travel offset (handles loop / pingpong / wrap)
    function roamerPos(rm, offset) {
      var d = rm.dist - (offset || 0);
      var T = rm.total;
      var out, fade = 1;
      if (rm.mode === 'pingpong') {
        var m = ((d % (2 * T)) + 2 * T) % (2 * T);
        if (m <= T) {
          out = samplePath(rm, m);
        } else {
          out = samplePath(rm, 2 * T - m);
          out.dx = -out.dx; out.dy = -out.dy;
        }
      } else if (rm.mode === 'wrap') {
        var w = ((d % T) + T) % T;
        out = samplePath(rm, w);
        var edge = Math.min(w, T - w);
        fade = clamp(edge / 50, 0, 1);
        if (offset && d < 0) fade = 0;
      } else {
        out = samplePath(rm, ((d % T) + T) % T);
      }
      out.fade = fade;
      return out;
    }

    function updateRoamers(dt, state) {
      var everyone = allAwake(state);
      for (var r = 0; r < roamers.length; r++) {
        var rm = roamers[r];
        var active = everyone || !rm.zoneId || zoneAwake(state, rm.zoneId);
        rm.vis = clamp(rm.vis + (active ? dt * 0.9 : -dt * 1.4), 0, 1);
        if (rm.vis <= 0) continue;
        rm.dist += rm.speed * dt;
        if (rm.dist > rm.total * 1000) rm.dist -= rm.total * 500;
        if (rm.kind === 'boat') {
          rm.wakeTimer -= dt;
          if (rm.wakeTimer <= 0) {
            rm.wakeTimer = 0.32;
            var bp = roamerPos(rm, 0);
            if (bp.fade > 0.2) {
              wakes.push({ x: bp.x - bp.dx * 16, y: bp.y - bp.dy * 8 + 6, dx: bp.dx, dy: bp.dy, age: 0, life: 2.4, a: rm.vis * bp.fade });
            }
          }
        }
      }
      for (var wv = wakes.length - 1; wv >= 0; wv--) {
        wakes[wv].age += dt;
        if (wakes[wv].age >= wakes[wv].life) wakes.splice(wv, 1);
      }
      if (wakes.length > 80) wakes.splice(0, wakes.length - 80);
    }

    // -------------------------------------------------------------------------
    // Roamer renderers (hand-drawn warm-ink miniature diorama toys)
    // -------------------------------------------------------------------------
    function drawScooter(ctx, x, y, dx, dy, color, night) {
      var flip = dx < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip, 1);
      // Ground shadow
      ctx.fillStyle = 'rgba(42, 28, 22, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 17, 6, 0, 0, TAU);
      ctx.fill();
      // Night headlight cone
      if (night) {
        var hg = ctx.createRadialGradient(14, -4, 2, 34, -2, 34);
        hg.addColorStop(0, 'rgba(255, 240, 170, 0.55)');
        hg.addColorStop(1, 'rgba(255, 240, 170, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(12, -5);
        ctx.lineTo(48, -14);
        ctx.lineTo(48, 12);
        ctx.closePath();
        ctx.fill();
      }
      // Wheels
      ctx.fillStyle = '#3a2d2b';
      ctx.beginPath(); ctx.arc(-9, 7, 5, 0, TAU); ctx.arc(10, 7, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e7dfd5';
      ctx.beginPath(); ctx.arc(-9, 7, 2.2, 0, TAU); ctx.arc(10, 7, 2.2, 0, TAU); ctx.fill();
      // Scooter body
      ctx.fillStyle = color || '#ffd24c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-13, 5);
      ctx.lineTo(-9, -4);
      ctx.lineTo(4, -3);
      ctx.lineTo(10, -10);
      ctx.lineTo(14, -6);
      ctx.lineTo(13, 5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Delivery thermal box
      ctx.fillStyle = '#ff8a4c';
      ctx.fillRect(-16, -13, 11, 9);
      ctx.strokeRect(-16, -13, 11, 9);
      // Rider + helmet
      ctx.fillStyle = '#5c9be0';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-4, -14, 9, 10, 3) : ctx.rect(-4, -14, 9, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff5e4';
      ctx.beginPath(); ctx.arc(2, -18, 5, 0, TAU); ctx.fill(); ctx.stroke();
      // Helmet cap
      ctx.fillStyle = color || '#ffd24c';
      ctx.beginPath(); ctx.arc(2, -19, 5.2, Math.PI, TAU); ctx.fill(); ctx.stroke();
      // Headlight dot
      ctx.fillStyle = night ? '#fff8b8' : '#fffdf0';
      ctx.beginPath(); ctx.arc(13, -7, 2.4, 0, TAU); ctx.fill();
      ctx.restore();
    }

    function drawCorgi(ctx, x, y, dx, dy, color, t, seed) {
      var flip = dx < 0 ? -1 : 1;
      var trot = Math.sin(t * 14 + seed);
      var bob = Math.abs(trot) * 2.2;
      ctx.save();
      ctx.translate(x, y - bob);
      ctx.scale(flip, 1);
      // Shadow
      ctx.fillStyle = 'rgba(42, 28, 22, 0.2)';
      ctx.beginPath(); ctx.ellipse(0, 7 + bob, 11, 4, 0, 0, TAU); ctx.fill();
      // Stubby legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 3); ctx.lineTo(-6 - trot * 3, 7);
      ctx.moveTo(5, 3); ctx.lineTo(5 + trot * 3, 7);
      ctx.stroke();
      // Fluffy wagging butt/tail
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath(); ctx.arc(-11, -2 + Math.sin(t * 20 + seed) * 1.4, 3.6, 0, TAU); ctx.fill();
      // Body
      ctx.fillStyle = color || '#e99b4b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 5.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      // White belly
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath(); ctx.ellipse(1, 2.5, 7, 2.6, 0, 0, TAU); ctx.fill();
      // Head
      ctx.fillStyle = color || '#e99b4b';
      ctx.beginPath(); ctx.arc(9, -4, 5.4, 0, TAU); ctx.fill(); ctx.stroke();
      // Perked ears
      ctx.beginPath();
      ctx.moveTo(6, -8); ctx.lineTo(4, -14); ctx.lineTo(9, -9);
      ctx.moveTo(10, -8); ctx.lineTo(12, -14); ctx.lineTo(13, -8);
      ctx.fill(); ctx.stroke();
      // Cute nose & eye
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(11, -5, 1.1, 0, TAU); ctx.arc(14, -3.5, 1.3, 0, TAU); ctx.fill();
      ctx.restore();
    }

    function drawCatRoamer(ctx, x, y, dx, dy, color, t, seed, night) {
      var flip = dx < 0 ? -1 : 1;
      var step = Math.sin(t * 9 + seed);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(flip, 1);
      ctx.fillStyle = 'rgba(42, 28, 22, 0.2)';
      ctx.beginPath(); ctx.ellipse(0, 6, 9, 3.5, 0, 0, TAU); ctx.fill();
      // Swaying curved tail
      ctx.strokeStyle = color || '#38303a';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -1);
      ctx.quadraticCurveTo(-14, -7 + Math.sin(t * 5 + seed) * 2.5, -11, -13);
      ctx.stroke();
      // Body + legs
      ctx.fillStyle = color || '#453c48';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, 3); ctx.lineTo(-5 - step * 2, 6.5);
      ctx.moveTo(5, 3); ctx.lineTo(5 + step * 2, 6.5);
      ctx.stroke();
      // Head + pointy ears
      ctx.beginPath(); ctx.arc(8, -4.5, 4.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, -8); ctx.lineTo(4.5, -12.5); ctx.lineTo(8, -8.5);
      ctx.moveTo(8.5, -8.5); ctx.lineTo(11, -12.5); ctx.lineTo(11.5, -7.5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = night ? '#ffe878' : '#ffffff';
      ctx.beginPath(); ctx.arc(9.8, -5, 1.1, 0, TAU); ctx.fill();
      ctx.restore();
    }

    function drawTrainCar(ctx, x, y, ang, color, isLead, night) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      // Track shadow
      ctx.fillStyle = 'rgba(20, 14, 24, 0.34)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-26, -7, 52, 20, 5) : ctx.rect(-26, -7, 52, 20);
      ctx.fill();
      // Warm headlight beam on lead car
      if (isLead && night) {
        var lg = ctx.createRadialGradient(26, 0, 2, 58, 0, 46);
        lg.addColorStop(0, 'rgba(255, 240, 172, 0.65)');
        lg.addColorStop(1, 'rgba(255, 240, 172, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(24, -6); ctx.lineTo(74, -22); ctx.lineTo(74, 22); ctx.lineTo(24, 6);
        ctx.closePath(); ctx.fill();
      }
      // Retro two-tone commuter car body
      ctx.fillStyle = color || '#d65c4a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-25, -12, 50, 22, 5) : ctx.rect(-25, -12, 50, 22);
      ctx.fill(); ctx.stroke();
      // Cream upper stripe
      ctx.fillStyle = '#f8ecd4';
      ctx.fillRect(-23, -8, 46, 8);
      // Lit glowing passenger windows!
      var winCol = night ? '#ffe58a' : '#cfe7f5';
      for (var w = -18; w <= 12; w += 10) {
        ctx.fillStyle = winCol;
        ctx.fillRect(w, -7, 7, 6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        ctx.strokeRect(w, -7, 7, 6);
        if (night) {
          ctx.fillStyle = 'rgba(255, 226, 128, 0.25)';
          ctx.beginPath(); ctx.arc(w + 3.5, -4, 9, 0, TAU); ctx.fill();
        }
      }
      // Roof highlight + pantograph
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-21, -11, 42, 2.5);
      if (isLead) {
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath(); ctx.arc(24, -4, 2.3, 0, TAU); ctx.arc(24, 3, 2.3, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    function drawBoat(ctx, x, y, dx, dy, color, t, seed) {
      var flip = dx < 0 ? -1 : 1;
      var bob = Math.sin(t * 2.4 + seed) * 2.5;
      var rock = Math.sin(t * 1.9 + seed) * 0.05;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.rotate(rock);
      ctx.scale(flip, 1);
      // Water reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath(); ctx.ellipse(0, 9, 18, 4.5, 0, 0, TAU); ctx.fill();
      // Hull
      ctx.fillStyle = '#fffcf5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-16, 2); ctx.lineTo(18, 2); ctx.lineTo(12, 9); ctx.lineTo(-12, 9); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Hull accent stripe
      ctx.fillStyle = color || '#3c8fc4';
      ctx.fillRect(-13, 4.2, 27, 2.4);
      // Mast
      ctx.strokeStyle = '#6c4d3a';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -24); ctx.stroke();
      // Mainsail & coral jib
      var billow = Math.sin(t * 2.2 + seed) * 2.5;
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(-10 - billow, -10, -12, 0);
      ctx.lineTo(0, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8b74';
      ctx.beginPath();
      ctx.moveTo(1, -18);
      ctx.quadraticCurveTo(9 + billow * 0.6, -9, 13, 0);
      ctx.lineTo(1, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    function drawSeagull(ctx, x, y, dx, dy, t, seed) {
      var flap = Math.sin(t * 6.5 + seed);
      var lift = flap * 4.5;
      var flip = dx < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(x, y - 16 + Math.sin(t * 2.1 + seed) * 5);
      ctx.scale(flip, 1);
      // Wing silhouette
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#334152';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-12, -2 - lift);
      ctx.quadraticCurveTo(-5, -7 - lift * 0.4, 0, 0);
      ctx.quadraticCurveTo(6, -7 - lift * 0.4, 12, -2 - lift);
      ctx.quadraticCurveTo(5, 1, 0, 3);
      ctx.quadraticCurveTo(-5, 1, -12, -2 - lift);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Orange beak
      ctx.fillStyle = '#f59e42';
      ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(7, 1); ctx.lineTo(3, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    function drawLanternFloat(ctx, x, y, color, t, seed) {
      var bob = Math.sin(t * 2.6 + seed) * 4;
      var flicker = 0.85 + 0.15 * Math.sin(t * 9 + seed);
      ctx.save();
      ctx.translate(x, y + bob);
      // Warm glow halo
      var g = ctx.createRadialGradient(0, -2, 2, 0, -2, 26 * flicker);
      g.addColorStop(0, 'rgba(255, 224, 138, 0.72)');
      g.addColorStop(0.5, 'rgba(255, 152, 86, 0.28)');
      g.addColorStop(1, 'rgba(255, 140, 70, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -2, 26 * flicker, 0, TAU); ctx.fill();
      // Lantern paper body
      ctx.fillStyle = color || '#ff9f5a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-7, -11); ctx.quadraticCurveTo(-9, -3, -5, 5);
      ctx.lineTo(5, 5); ctx.quadraticCurveTo(9, -3, 7, -11); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Inner flame core
      ctx.fillStyle = '#fff7c4';
      ctx.beginPath(); ctx.ellipse(0, -2, 3.2, 4.5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    function drawTramGate(ctx, x, y, t, seed, night) {
      var swing = Math.sin(t * 1.4 + seed) * 0.45 + 0.45; // 0..0.9 rad
      var blink = Math.floor(t * 3.2 + seed) % 2 === 0;
      ctx.save();
      ctx.translate(x, y);
      // Post
      ctx.fillStyle = '#e8d8b0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-3, -24, 6, 26);
      ctx.strokeRect(-3, -24, 6, 26);
      // Striped barrier arm
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(-swing * 0.9);
      ctx.fillStyle = '#ffd34e';
      ctx.fillRect(0, -2.5, 32, 5);
      ctx.fillStyle = '#3a2822';
      for (var sx = 4; sx < 30; sx += 9) ctx.fillRect(sx, -2.5, 4, 5);
      ctx.strokeRect(0, -2.5, 32, 5);
      ctx.restore();
      // Blinking dual red warning lights
      for (var b = 0; b < 2; b++) {
        var on = (b === 0) ? blink : !blink;
        var lx = b === 0 ? -6 : 6;
        ctx.fillStyle = on ? '#ff4a4a' : '#6e2828';
        ctx.beginPath(); ctx.arc(lx, -22, 3, 0, TAU); ctx.fill();
        if (on && night) {
          var rg = ctx.createRadialGradient(lx, -22, 1, lx, -22, 14);
          rg.addColorStop(0, 'rgba(255, 80, 80, 0.7)');
          rg.addColorStop(1, 'rgba(255, 80, 80, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(lx, -22, 14, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    }

    function renderRoamers(ctx, state, layer) {
      var night = timeMode(state) !== 'day';
      for (var r = 0; r < roamers.length; r++) {
        var rm = roamers[r];
        if (rm.vis <= 0.01) continue;
        var isUnder = rm.kind === 'boat' || (rm.def && rm.def.layer === 'under');
        if (layer === 'under' && !isUnder && rm.kind !== 'seagull') continue;
        if (layer === 'over' && isUnder) continue;

        var pos = roamerPos(rm, 0);
        var alpha = rm.vis * pos.fade;
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        if (layer === 'under' && rm.kind === 'seagull') {
          // Soft shadow gliding beneath seagull
          ctx.fillStyle = 'rgba(30, 48, 66, 0.14)';
          ctx.beginPath(); ctx.ellipse(pos.x + 12, pos.y + 16, 10, 4, 0, 0, TAU); ctx.fill();
          ctx.restore();
          continue;
        }

        if (rm.kind === 'scooter' || rm.kind === 'bicycle') {
          drawScooter(ctx, pos.x, pos.y, pos.dx, pos.dy, rm.color, night);
        } else if (rm.kind === 'corgi') {
          drawCorgi(ctx, pos.x, pos.y, pos.dx, pos.dy, rm.color, time, rm.seed);
        } else if (rm.kind === 'cat') {
          drawCatRoamer(ctx, pos.x, pos.y, pos.dx, pos.dy, rm.color, time, rm.seed, night);
        } else if (rm.kind === 'train' || rm.kind === 'tram') {
          // 3 articulated commuter train cars along the spline!
          for (var c = 2; c >= 0; c--) {
            var cp = roamerPos(rm, c * 56);
            if (cp.fade <= 0.02) continue;
            ctx.save();
            ctx.globalAlpha = rm.vis * cp.fade;
            drawTrainCar(ctx, cp.x, cp.y, Math.atan2(cp.dy, cp.dx), rm.color, c === 0, night);
            ctx.restore();
          }
        } else if (rm.kind === 'boat') {
          drawBoat(ctx, pos.x, pos.y, pos.dx, pos.dy, rm.color, time, rm.seed);
        } else if (rm.kind === 'seagull' || rm.kind === 'bird') {
          drawSeagull(ctx, pos.x, pos.y, pos.dx, pos.dy, time, rm.seed);
        } else if (rm.kind === 'lantern_float') {
          drawLanternFloat(ctx, pos.x, pos.y, rm.color, time, rm.seed);
        } else if (rm.kind === 'tram_gate') {
          drawTramGate(ctx, pos.x, pos.y, time, rm.seed, night);
        } else {
          drawLanternFloat(ctx, pos.x, pos.y, rm.color || '#ffd27d', time, rm.seed);
        }
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // Dynamic Weather Engine (sunny / rain / snow) + Pedestrian Umbrellas
    // -------------------------------------------------------------------------
    function isPedestrianDef(def) {
      if (!def) return false;
      if (def.noUmbrella) return false;
      if (def.isPedestrian === true || def.hasUmbrella === true) return true;
      var id = String(def.id || '');
      if (id.indexOf('char_') !== 0) return false;
      if (def.isCat || def.toySound === 'cat' || def.toySound === 'dog') return false;
      if (id.indexOf('cat') !== -1 || id.indexOf('dog') !== -1 || id.indexOf('corgi') !== -1) return false;
      return true;
    }

    function updateWeather(dt, state) {
      var target = weatherOf(state);
      var rate = Math.min(1, dt * 2.2);
      mix.sunny = lerp(mix.sunny, target === 'sunny' ? 1 : 0, rate);
      mix.rain = lerp(mix.rain, target === 'rain' ? 1 : 0, rate);
      mix.snow = lerp(mix.snow, target === 'snow' ? 1 : 0, rate);

      // Sunny: dust motes + occasional butterflies
      if (mix.sunny > 0.02) {
        for (var m = 0; m < motes.length; m++) {
          var mt = motes[m];
          mt.ph += dt * 1.4;
          mt.x += (mt.vx + Math.sin(mt.ph) * 4) * dt;
          mt.y += (mt.vy + Math.cos(mt.ph * 0.8) * 3) * dt;
          if (mt.x < CARD.x) mt.x = CARD.x + CARD.w * 0.85;
          if (mt.x > CARD.x + CARD.w) mt.x = CARD.x;
          if (mt.y < CARD.y) mt.y = CARD.y + CARD.h * 0.8;
          if (mt.y > CARD.y + CARD.h * 0.85) mt.y = CARD.y;
        }
        if (timeMode(state) !== 'night') {
          butterflyTimer -= dt;
          if (butterflyTimer <= 0 && butterflies.length < 4) {
            butterflyTimer = rand(3.5, 7.5);
            var fromLeft = Math.random() < 0.5;
            butterflies.push({
              x: fromLeft ? CARD.x + 20 : CARD.x + CARD.w - 20,
              y: CARD.y + rand(140, CARD.h * 0.72),
              vx: fromLeft ? rand(26, 46) : -rand(26, 46),
              vy: rand(-12, 12),
              ph: rand(0, TAU),
              col: ['#ffe27a', '#ffacc7', '#9be2ff', '#fff4cc'][Math.floor(Math.random() * 4)],
              life: rand(12, 20)
            });
          }
        }
      }
      for (var bi = butterflies.length - 1; bi >= 0; bi--) {
        var bf = butterflies[bi];
        bf.life -= dt;
        bf.ph += dt * 13;
        bf.x += bf.vx * dt;
        bf.y += (bf.vy + Math.sin(bf.ph * 0.25) * 26) * dt;
        if (bf.life <= 0 || bf.x < CARD.x - 30 || bf.x > CARD.x + CARD.w + 30) butterflies.splice(bi, 1);
      }

      // Rain: diagonal streaks + street puddle ripples
      if (mix.rain > 0.02) {
        for (var r = 0; r < rainDrops.length; r++) {
          var rd = rainDrops[r];
          rd.x -= rd.spd * 0.24 * dt;
          rd.y += rd.spd * dt;
          if (rd.y > CARD.y + CARD.h + 40 || rd.x < CARD.x - 40) {
            rd.x = rand(CARD.x, CARD.x + CARD.w + 260);
            rd.y = CARD.y - rand(10, 90);
          }
        }
        rippleAcc += dt * (8 + mix.rain * 14);
        while (rippleAcc >= 1) {
          rippleAcc -= 1;
          if (ripples.length < 34 && puddles.length > 0) {
            var pd = puddles[Math.floor(Math.random() * puddles.length)];
            ripples.push({
              x: pd.x + rand(-pd.rx * 0.65, pd.rx * 0.65),
              y: pd.y + rand(-pd.rx * 0.3, pd.rx * 0.3),
              age: 0,
              life: rand(0.65, 1.15),
              maxR: rand(14, 28)
            });
          }
        }
      }
      for (var rp = ripples.length - 1; rp >= 0; rp--) {
        ripples[rp].age += dt;
        if (ripples[rp].age >= ripples[rp].life) ripples.splice(rp, 1);
      }

      // Snow: multi-depth drifting flakes
      if (mix.snow > 0.02) {
        for (var s = 0; s < snowFlakes.length; s++) {
          var sf = snowFlakes[s];
          sf.ph += dt * (0.9 + sf.layer * 0.35);
          sf.x += Math.sin(sf.ph) * sf.sway * dt - 6 * dt;
          sf.y += sf.spd * dt;
          if (sf.y > CARD.y + CARD.h + 12) {
            sf.y = CARD.y - 8;
            sf.x = rand(CARD.x, CARD.x + CARD.w);
          }
          if (sf.x < CARD.x - 10) sf.x = CARD.x + CARD.w + 8;
          if (sf.x > CARD.x + CARD.w + 10) sf.x = CARD.x - 8;
        }
      }
    }

    function renderWeatherUnder(ctx, state) {
      // Boat wake ripples
      for (var w = 0; w < wakes.length; w++) {
        var wk = wakes[w];
        var p = wk.age / wk.life;
        var a = (1 - p) * 0.42 * wk.a;
        if (a <= 0.01) continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.6 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(wk.x, wk.y, 7 + p * 22, 3 + p * 9, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // Rain wet sheen + puddle ripples beneath stickers
      if (mix.rain > 0.02) {
        ctx.save();
        ctx.fillStyle = 'rgba(54, 82, 118, ' + (0.09 * mix.rain).toFixed(3) + ')';
        ctx.fillRect(CARD.x, CARD.y, CARD.w, CARD.h);
        for (var p = 0; p < puddles.length; p++) {
          var pd = puddles[p];
          ctx.fillStyle = 'rgba(130, 175, 215, ' + (0.14 * mix.rain).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(pd.x, pd.y, pd.rx, pd.rx * 0.45, 0, 0, TAU);
          ctx.fill();
        }
        for (var r = 0; r < ripples.length; r++) {
          var rp = ripples[r];
          var k = rp.age / rp.life;
          var ra = (1 - k) * 0.6 * mix.rain;
          if (ra <= 0.01) continue;
          ctx.strokeStyle = 'rgba(220, 242, 255, ' + ra.toFixed(3) + ')';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, 2 + k * rp.maxR, (2 + k * rp.maxR) * 0.46, 0, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Snow subtle frosty air floor
      if (mix.snow > 0.02) {
        ctx.save();
        ctx.fillStyle = 'rgba(220, 238, 255, ' + (0.08 * mix.snow).toFixed(3) + ')';
        ctx.fillRect(CARD.x, CARD.y, CARD.w, CARD.h);
        ctx.restore();
      }
    }

    function renderUmbrellas(ctx, state) {
      if (mix.rain <= 0.05) return;
      var items = placedList(state);
      if (!items.length) return;
      ctx.save();
      ctx.globalAlpha = clamp(mix.rain * 1.15, 0, 1);
      for (var idx = 0; idx < items.length; idx++) {
        var it = items[idx];
        if (!isPedestrianDef(it.def)) continue;
        var pal = UMBRELLA_PALETTES[hashStr(it.sid) % UMBRELLA_PALETTES.length];
        var sc = clamp(it.scale, 0.65, 1.6);
        var ux = it.p.x + 2 * sc;
        var uy = it.p.y - num(it.def.h, 80) * 0.36 * sc + Math.sin(time * 3.5 + hashStr(it.sid)) * 1.3;
        var rad = 18 * sc;
        ctx.save();
        ctx.translate(ux, uy);
        // Handle shaft
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12 * sc); ctx.stroke();
        // Scalloped dome canopy
        ctx.fillStyle = pal[0];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, rad, Math.PI, TAU);
        ctx.quadraticCurveTo(rad * 0.5, 3 * sc, 0, 0);
        ctx.quadraticCurveTo(-rad * 0.5, 3 * sc, -rad, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Center light panel stripe
        ctx.fillStyle = pal[1];
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.quadraticCurveTo(-rad * 0.42, -rad * 0.35, -rad * 0.34, 0.5 * sc);
        ctx.lineTo(rad * 0.34, 0.5 * sc);
        ctx.quadraticCurveTo(rad * 0.42, -rad * 0.35, 0, -rad);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Ferrule tip
        ctx.beginPath(); ctx.moveTo(0, -rad); ctx.lineTo(0, -rad - 3.5 * sc); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function renderWeatherOver(ctx, state) {
      var tm = timeMode(state);
      var tilt = num(state && state.tiltX, 0);

      // 1. Sunny: Tyndall sunbeams + dust motes + butterflies
      if (mix.sunny > 0.02) {
        if (tm !== 'night') {
          ctx.save();
          setComposite(ctx, 'screen');
          var beamCol = tm === 'dusk' ? '255, 198, 132' : '255, 246, 204';
          var beamSpecs = [
            { x: 140, w: 185, a: 0.14 },
            { x: 430, w: 150, a: 0.11 },
            { x: 710, w: 205, a: 0.12 },
            { x: 960, w: 130, a: 0.09 }
          ];
          for (var b = 0; b < beamSpecs.length; b++) {
            var bs = beamSpecs[b];
            var pulse = 0.78 + 0.22 * Math.sin(time * 0.55 + b * 1.7);
            var bx = bs.x + tilt * 32 + Math.sin(time * 0.35 + b) * 14;
            var g = ctx.createLinearGradient(bx, CARD.y, bx + 260, CARD.y + 820);
            g.addColorStop(0, 'rgba(' + beamCol + ', ' + (bs.a * pulse * mix.sunny).toFixed(3) + ')');
            g.addColorStop(0.6, 'rgba(' + beamCol + ', ' + (bs.a * 0.4 * pulse * mix.sunny).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(' + beamCol + ', 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(bx, CARD.y);
            ctx.lineTo(bx + bs.w, CARD.y);
            ctx.lineTo(bx + bs.w + 320, CARD.y + 860);
            ctx.lineTo(bx + 260, CARD.y + 860);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        // Sunlit dust motes
        ctx.save();
        for (var m = 0; m < motes.length; m++) {
          var mt = motes[m];
          var ma = (0.25 + 0.55 * Math.abs(Math.sin(mt.ph))) * mix.sunny * (tm === 'night' ? 0.35 : 0.85);
          ctx.fillStyle = 'rgba(255, 247, 206, ' + ma.toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(mt.x, mt.y, mt.r, 0, TAU); ctx.fill();
        }
        ctx.restore();
        // Butterflies
        for (var bi = 0; bi < butterflies.length; bi++) {
          var bf = butterflies[bi];
          var wing = 0.35 + 0.65 * Math.abs(Math.sin(bf.ph));
          ctx.save();
          ctx.globalAlpha = mix.sunny * clamp(bf.life, 0, 1);
          ctx.translate(bf.x, bf.y);
          ctx.fillStyle = bf.col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.ellipse(-3.5 * wing, -1, 4.2 * wing, 3, -0.3, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(3.5 * wing, -1, 4.2 * wing, 3, 0.3, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Rain: pedestrian umbrellas + diagonal rain streaks
      if (mix.rain > 0.02) {
        renderUmbrellas(ctx, state);
        ctx.save();
        ctx.lineCap = 'round';
        for (var r = 0; r < rainDrops.length; r++) {
          var rd = rainDrops[r];
          var ra = (rd.near ? 0.42 : 0.22) * mix.rain;
          ctx.strokeStyle = tm === 'night'
            ? 'rgba(205, 232, 255, ' + ra.toFixed(3) + ')'
            : 'rgba(235, 248, 255, ' + ra.toFixed(3) + ')';
          ctx.lineWidth = rd.near ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.moveTo(rd.x, rd.y);
          ctx.lineTo(rd.x - rd.len * 0.24, rd.y + rd.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Snow: multi-depth flakes + upper snow-frost drift glow + sparkles
      if (mix.snow > 0.02) {
        ctx.save();
        // Soft frost glow along upper card edges
        var fg = ctx.createLinearGradient(0, CARD.y, 0, CARD.y + 115);
        fg.addColorStop(0, 'rgba(244, 251, 255, ' + (0.62 * mix.snow).toFixed(3) + ')');
        fg.addColorStop(0.5, 'rgba(226, 243, 255, ' + (0.24 * mix.snow).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(226, 243, 255, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(CARD.x, CARD.y, CARD.w, 115);
        // Frost sparkles
        for (var f = 0; f < frostSparkles.length; f++) {
          var fs = frostSparkles[f];
          var fa = Math.pow(Math.max(0, Math.sin(time * fs.sp + fs.ph)), 3) * 0.9 * mix.snow;
          if (fa <= 0.04) continue;
          ctx.fillStyle = 'rgba(255, 255, 255, ' + fa.toFixed(3) + ')';
          starPath(ctx, fs.x, fs.y, fs.r);
          ctx.fill();
        }
        // Snowflakes
        for (var s = 0; s < snowFlakes.length; s++) {
          var sf = snowFlakes[s];
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (sf.a * mix.snow).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(sf.x, sf.y, sf.r, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // Celebration Fireworks
    // -------------------------------------------------------------------------
    function spawnBurst(x, y, palette) {
      var pal = palette || FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      flashes.push({ x: x, y: y, r: 10, maxR: 78, age: 0, life: 0.32, col: pal[1] });
      var n = 34;
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * TAU + rand(-0.08, 0.08);
        var spd = rand(65, 210);
        sparks.push({
          x: x, y: y,
          px: x, py: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          age: 0,
          life: rand(0.75, 1.35),
          size: rand(2.0, 3.8),
          col: pal[i % pal.length]
        });
      }
    }

    function triggerFireworks(x, y, count) {
      var n = Math.max(1, Math.min(12, Math.round(num(count, 4))));
      var hasXY = isFinite(Number(x)) && isFinite(Number(y));
      for (var i = 0; i < n; i++) {
        var tx = hasXY
          ? clamp(Number(x) + (i === 0 ? 0 : rand(-140, 140)), CARD.x + 100, CARD.x + CARD.w - 100)
          : rand(CARD.x + 140, CARD.x + CARD.w - 140);
        var ty = hasXY
          ? clamp(Number(y) + (i === 0 ? 0 : rand(-90, 90)), CARD.y + 90, CARD.y + CARD.h * 0.48)
          : rand(CARD.y + 110, CARD.y + CARD.h * 0.42);
        var pal = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
        if (i === 0 && hasXY) {
          // Instant visible burst at (x,y) plus sound
          spawnBurst(tx, ty, pal);
          callAudio('playFirework');
        } else {
          rockets.push({
            x: tx + rand(-40, 40),
            y: CARD.y + CARD.h * 0.68,
            tx: tx,
            ty: ty,
            delay: i * 0.16,
            pal: pal,
            trail: []
          });
        }
      }
    }

    function updateFireworks(dt) {
      for (var r = rockets.length - 1; r >= 0; r--) {
        var rk = rockets[r];
        if (rk.delay > 0) { rk.delay -= dt; continue; }
        var dx = rk.tx - rk.x, dy = rk.ty - rk.y;
        var dist = Math.hypot(dx, dy);
        var step = 620 * dt;
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 10) rk.trail.shift();
        if (dist <= step + 8) {
          spawnBurst(rk.tx, rk.ty, rk.pal);
          callAudio('playFirework');
          rockets.splice(r, 1);
        } else {
          rk.x += (dx / dist) * step;
          rk.y += (dy / dist) * step;
        }
      }
      for (var f = flashes.length - 1; f >= 0; f--) {
        flashes[f].age += dt;
        if (flashes[f].age >= flashes[f].life) flashes.splice(f, 1);
      }
      for (var s = sparks.length - 1; s >= 0; s--) {
        var sp = sparks[s];
        sp.px = sp.x; sp.py = sp.y;
        sp.age += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.24, dt);
        sp.vy = sp.vy * Math.pow(0.24, dt) + 125 * dt;
        if (sp.age >= sp.life) sparks.splice(s, 1);
      }
      if (sparks.length > 420) sparks.splice(0, sparks.length - 420);
    }

    function renderFireworks(ctx) {
      if (!rockets.length && !flashes.length && !sparks.length) return;
      ctx.save();
      setComposite(ctx, 'lighter');
      for (var r = 0; r < rockets.length; r++) {
        var rk = rockets[r];
        if (rk.delay > 0 || rk.trail.length < 2) continue;
        ctx.strokeStyle = 'rgba(255, 232, 160, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(rk.trail[0].x, rk.trail[0].y);
        for (var t = 1; t < rk.trail.length; t++) ctx.lineTo(rk.trail[t].x, rk.trail[t].y);
        ctx.stroke();
      }
      for (var f = 0; f < flashes.length; f++) {
        var fl = flashes[f];
        var k = fl.age / fl.life;
        var rad = lerp(fl.r, fl.maxR, k);
        var g = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, rad);
        g.addColorStop(0, 'rgba(255, 255, 240, ' + ((1 - k) * 0.75).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255, 220, 140, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fl.x, fl.y, rad, 0, TAU); ctx.fill();
      }
      for (var s = 0; s < sparks.length; s++) {
        var sp = sparks[s];
        var a = clamp(1 - sp.age / sp.life, 0, 1);
        ctx.globalAlpha = a;
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = sp.size * (0.4 + 0.6 * a);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sp.px, sp.py); ctx.lineTo(sp.x, sp.y); ctx.stroke();
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Interactive Cat Petting (rising pink hearts & purr notes)
    // -------------------------------------------------------------------------
    var lastPetVisualAt = {};
    var lastCatSoundAt = 0;

    function spawnPetParticles(x, y, count) {
      var n = count || 3;
      for (var i = 0; i < n; i++) {
        var isHeart = i % 2 === 0;
        fxParticles.push({
          kind: isHeart ? 'heart' : 'note',
          x: x + rand(-18, 18),
          y: y + rand(-10, 6),
          vx: rand(-14, 14),
          vy: -rand(34, 58),
          age: 0,
          life: rand(0.95, 1.45),
          size: isHeart ? rand(9, 13) : rand(13, 16),
          col: isHeart ? (i % 4 === 0 ? '#ff6fa3' : '#ff9cc0') : '#ffd875',
          glyph: isHeart ? null : (Math.random() < 0.5 ? '♪' : '♫'),
          ph: rand(0, TAU)
        });
      }
    }

    function spawnStorySparkles(x, y) {
      for (var i = 0; i < 16; i++) {
        var ang = (i / 16) * TAU + rand(-0.15, 0.15);
        var spd = rand(40, 110);
        fxParticles.push({
          kind: 'star',
          x: x, y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          age: 0,
          life: rand(0.7, 1.15),
          size: rand(5, 9),
          col: i % 2 === 0 ? '#ffe47a' : '#ff9cc0',
          ph: rand(0, TAU)
        });
      }
    }

    function ensureMap(state, key) {
      if (!state) return {};
      if (!state[key] || typeof state[key] !== 'object' || Array.isArray(state[key])) {
        var map = {};
        if (Array.isArray(state[key])) {
          for (var i = 0; i < state[key].length; i++) map[state[key][i]] = true;
        }
        state[key] = map;
      }
      return state[key];
    }

    function petAt(wx, wy, state) {
      if (!state || !isFinite(wx) || !isFinite(wy)) return null;
      var items = placedList(state);
      var hit = null;
      for (var i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        if (!isCatDef(it.def)) continue;
        var hw = num(it.def.w, 64) * it.scale * 0.58;
        var hh = num(it.def.h, 64) * it.scale * 0.58;
        if (Math.abs(wx - it.p.x) <= hw && Math.abs(wy - it.p.y) <= hh) {
          hit = it;
          break;
        }
      }
      if (!hit) return null;

      var nowMs = Date.now();
      var foundCats = ensureMap(state, 'foundCats');
      var newlyFound = !foundCats[hit.sid];
      foundCats[hit.sid] = true;

      if (!lastPetVisualAt[hit.key] || nowMs - lastPetVisualAt[hit.key] >= 130) {
        lastPetVisualAt[hit.key] = nowMs;
        hit.p.bounce = Math.max(num(hit.p.bounce, 0), 0.55);
        spawnPetParticles(hit.p.x, hit.p.y - num(hit.def.h, 64) * hit.scale * 0.28, newlyFound ? 5 : 2);
      }
      if (newlyFound || nowMs - lastCatSoundAt >= 850) {
        lastCatSoundAt = nowMs;
        callAudio('playToyReaction', 'cat');
        callAudio('haptic', 10);
      }

      var unlocked = checkStories(state, {
        type: 'pet',
        stickerId: hit.sid,
        instanceId: hit.key,
        x: hit.p.x,
        y: hit.p.y,
        weather: weatherOf(state)
      });

      return {
        hit: true,
        stickerId: hit.sid,
        sticker: hit.def,
        placed: hit.p,
        newlyFound: newlyFound,
        unlockedStories: unlocked
      };
    }

    function updateFxParticles(dt) {
      for (var i = fxParticles.length - 1; i >= 0; i--) {
        var pt = fxParticles[i];
        pt.age += dt;
        pt.ph += dt * 5;
        pt.x += (pt.vx + (pt.kind !== 'star' ? Math.sin(pt.ph) * 12 : 0)) * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'star') {
          pt.vx *= Math.pow(0.25, dt);
          pt.vy = pt.vy * Math.pow(0.25, dt) + 35 * dt;
        }
        if (pt.age >= pt.life) fxParticles.splice(i, 1);
      }
      if (fxParticles.length > 160) fxParticles.splice(0, fxParticles.length - 160);
    }

    function renderFxParticles(ctx) {
      if (!fxParticles.length) return;
      ctx.save();
      for (var i = 0; i < fxParticles.length; i++) {
        var pt = fxParticles[i];
        var k = pt.age / pt.life;
        var a = k < 0.15 ? k / 0.15 : clamp(1 - (k - 0.15) / 0.85, 0, 1);
        ctx.globalAlpha = a;
        if (pt.kind === 'heart') {
          ctx.fillStyle = pt.col;
          heartPath(ctx, pt.x, pt.y, pt.size * (0.85 + 0.25 * Math.sin(k * Math.PI)));
          ctx.fill();
        } else if (pt.kind === 'star') {
          ctx.fillStyle = pt.col;
          starPath(ctx, pt.x, pt.y, pt.size * (1 - k * 0.4));
          ctx.fill();
        } else {
          ctx.fillStyle = pt.col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.font = '700 ' + Math.round(pt.size) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.strokeText(pt.glyph || '♪', pt.x, pt.y);
          ctx.fillText(pt.glyph || '♪', pt.x, pt.y);
        }
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Hidden Story Chains & Hide-and-Seek Cats Evaluator
    // -------------------------------------------------------------------------
    var storyChains = Array.isArray(pack.storyChains) ? pack.storyChains : [];

    function findPlacedMatches(items, stickerId) {
      var res = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].sid === stickerId) res.push(items[i]);
      }
      return res;
    }

    function extractPair(story) {
      var pr = (story && story.params) || {};
      var a = pr.stickerA || pr.a || story.stickerA || story.a;
      var b = pr.stickerB || pr.b || story.stickerB || story.b;
      if ((!a || !b) && Array.isArray(pr.stickers) && pr.stickers.length >= 2) { a = pr.stickers[0]; b = pr.stickers[1]; }
      if ((!a || !b) && Array.isArray(story.stickers) && story.stickers.length >= 2) { a = story.stickers[0]; b = story.stickers[1]; }
      if ((!a || !b) && Array.isArray(story.ids) && story.ids.length >= 2) { a = story.ids[0]; b = story.ids[1]; }
      return (a && b) ? [a, b] : null;
    }

    function checkStories(state, event) {
      var newlyUnlocked = [];
      if (!state) return newlyUnlocked;
      var unlockedMap = ensureMap(state, 'unlockedStories');
      var foundCats = ensureMap(state, 'foundCats');
      var ev = event || {};
      var items = placedList(state);

      // Clicking/petting any cat also marks it in state.foundCats
      var evSid = ev.stickerId || ev.id;
      if (evSid && (ev.type === 'click' || ev.type === 'interact' || ev.type === 'pet')) {
        var evDef = (state.stickerById && state.stickerById[evSid]) || stickerById[evSid];
        if (isCatDef(evDef)) foundCats[evSid] = true;
      }

      var curWeather = ev.weather || weatherOf(state);
      var curTime = ev.timeMode || timeMode(state);
      var catStats = null;

      for (var i = 0; i < storyChains.length; i++) {
        var st = storyChains[i];
        if (!st || !st.id || unlockedMap[st.id]) continue;
        var pr = st.params || {};
        var type = st.type || st.kind || st.trigger || '';
        var matched = false;
        var fxX = CARD.x + CARD.w * 0.5;
        var fxY = CARD.y + CARD.h * 0.38;

        if (type === 'proximity') {
          var pair = extractPair(st);
          if (pair) {
            var maxDist = num(pr.maxDist || st.maxDist || pr.dist || st.dist || pr.radius || st.radius, 180);
            var listA = findPlacedMatches(items, pair[0]);
            var listB = findPlacedMatches(items, pair[1]);
            for (var ia = 0; ia < listA.length && !matched; ia++) {
              for (var ib = 0; ib < listB.length && !matched; ib++) {
                var d = Math.hypot(listA[ia].p.x - listB[ib].p.x, listA[ia].p.y - listB[ib].p.y);
                if (d <= maxDist) {
                  matched = true;
                  fxX = (listA[ia].p.x + listB[ib].p.x) * 0.5;
                  fxY = (listA[ia].p.y + listB[ib].p.y) * 0.5;
                }
              }
            }
          }
        } else if (type === 'weather_click') {
          var reqSid = pr.stickerId || st.stickerId || pr.targetId || st.targetId || (Array.isArray(st.stickers) && st.stickers[0]);
          var reqWeather = pr.weather || st.weather;
          var reqTime = pr.timeMode || st.timeMode;
          var isClickEv = ev.type === 'click' || ev.type === 'interact' || ev.type === 'pet' || (!ev.type && !!evSid);
          if (isClickEv && reqSid && evSid === reqSid) {
            var wOk = !reqWeather || reqWeather === 'any' || curWeather === reqWeather ||
              (Array.isArray(reqWeather) && reqWeather.indexOf(curWeather) !== -1);
            var tOk = !reqTime || reqTime === 'any' || curTime === reqTime;
            if (wOk && tOk) {
              matched = true;
              if (isFinite(ev.x) && isFinite(ev.y)) { fxX = ev.x; fxY = ev.y; }
            }
          }
        } else if (type === 'zone_combo') {
          var zList = pr.zoneIds || st.zoneIds || pr.zones || st.zones;
          if (Array.isArray(zList) && zList.length > 0) {
            matched = true;
            for (var zi = 0; zi < zList.length; zi++) {
              if (!zoneAwake(state, zList[zi])) { matched = false; break; }
            }
          } else if (num(pr.count || st.count || st.minAwake, 0) > 0) {
            var need = num(pr.count || st.count || st.minAwake, 1);
            var awakeN = 0;
            var az = state.awakeZones || {};
            for (var zk in az) if (az[zk]) awakeN++;
            if (awakeN >= need) matched = true;
          } else if (allAwake(state)) {
            matched = true;
          }
        } else if (type === 'all_cats') {
          if (!catStats) catStats = getCatStats(state);
          var totalCats = catStats.total;
          var needCats = num(pr.count || st.count || st.minCats, totalCats);
          if (totalCats > 0 && needCats > 0) {
            if (pr.requirePet || st.requirePet) {
              matched = catStats.found >= needCats;
            } else {
              matched = catStats.found >= needCats || catStats.placed >= needCats;
            }
          }
        } else if (type === 'time_click') {
          var tSid = pr.stickerId || st.stickerId;
          var tReq = pr.timeMode || st.timeMode;
          if ((ev.type === 'click' || ev.type === 'interact') && tSid && evSid === tSid && (!tReq || curTime === tReq)) {
            matched = true;
          }
        }

        if (matched) {
          unlockedMap[st.id] = true;
          newlyUnlocked.push(st);
          spawnStorySparkles(fxX, fxY);
        }
      }

      return newlyUnlocked;
    }

    function getStoryStats(state) {
      var unlockedMap = (state && state.unlockedStories) || {};
      var list = [];
      var unlocked = 0;
      for (var i = 0; i < storyChains.length; i++) {
        var st = storyChains[i];
        if (!st || !st.id) continue;
        var isUnlocked = Array.isArray(unlockedMap)
          ? unlockedMap.indexOf(st.id) !== -1
          : !!unlockedMap[st.id];
        if (isUnlocked) unlocked++;
        list.push({
          id: st.id,
          title: st.title || st.name || st.id,
          icon: st.icon || '✨',
          desc: st.desc || st.description || st.rewardText || '',
          hint: st.hint || '',
          type: st.type || st.kind || '',
          unlocked: isUnlocked
        });
      }
      return {
        total: list.length,
        unlocked: unlocked,
        unlockedCount: unlocked,
        stories: list,
        list: list
      };
    }

    function getCatStats(state) {
      var items = placedList(state);
      var placedSet = {};
      for (var i = 0; i < items.length; i++) placedSet[items[i].sid] = true;
      var foundMap = (state && state.foundCats) || {};
      var cats = [];
      var placed = 0;
      var found = 0;
      for (var c = 0; c < catDefs.length; c++) {
        var cd = catDefs[c];
        var isPlaced = !!placedSet[cd.id];
        var isFound = Array.isArray(foundMap)
          ? foundMap.indexOf(cd.id) !== -1
          : !!foundMap[cd.id];
        if (isPlaced) placed++;
        if (isFound) found++;
        cats.push({
          id: cd.id,
          name: cd.name || cd.id,
          zoneId: cd.zoneId || '',
          placed: isPlaced,
          found: isFound,
          petted: isFound
        });
      }
      return {
        total: cats.length,
        placed: placed,
        found: found,
        petted: found,
        placedCount: placed,
        foundCount: found,
        cats: cats,
        list: cats
      };
    }

    // -------------------------------------------------------------------------
    // Main update & render entry points
    // -------------------------------------------------------------------------
    function update(dt, state) {
      var step = clamp(num(dt, 0.016), 0, 0.1);
      time += step;
      updateWeather(step, state);
      updateRoamers(step, state);
      updateFireworks(step);
      updateFxParticles(step);
    }

    function renderUnder(ctx, state) {
      if (!ctx) return;
      ctx.save();
      clipCard(ctx);
      renderWeatherUnder(ctx, state);
      renderRoamers(ctx, state, 'under');
      ctx.restore();
    }

    function renderOver(ctx, state) {
      if (!ctx) return;
      ctx.save();
      clipCard(ctx);
      renderRoamers(ctx, state, 'over');
      renderWeatherOver(ctx, state);
      renderFxParticles(ctx);
      renderFireworks(ctx);
      ctx.restore();
    }

    return {
      update: update,
      renderUnder: renderUnder,
      renderOver: renderOver,
      triggerFireworks: triggerFireworks,
      petAt: petAt,
      checkStories: checkStories,
      getStoryStats: getStoryStats,
      getCatStats: getCatStats
    };
  }

  SP.WorldFX = {
    createWorldFX: createWorldFX
  };
})(window);
