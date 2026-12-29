/*
 * Diorama Sticker Studio — Procedural Web Audio Studio Mixer
 * window.StickerPlatform.Audio
 *
 * Bus graph:
 *   sfx voices ───────────────► sfxBus ──┐
 *   ambience beds + events ───► ambBus ──┼──► masterGain ─► compressor ─► destination
 *   music voices ─► warmFilter ► tremolo ► musicBus ──┘
 *   vinyl crackle ─────────────► vinylGain ► musicBus
 *
 * Zero dependencies. Everything is synthesised in real time.
 */
(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var sfxBus = null;
  var ambBus = null;
  var musicBus = null;
  var musicIn = null; // music voice input (pre warm filter)
  var warmFilter = null;
  var tremoloGain = null;
  var tremoloLfo = null;
  var vinylGain = null;
  var noiseBuffer = null;
  var crackleBuffer = null;

  var enabled = true;
  var pageVisible = true;
  var awakeZonesCount = 0;

  var lastPeelGrainTime = 0;
  var lastWasteGrainTime = 0;
  var lastSqueegeeTime = 0;
  var lastToyTime = {};

  var MASTER_LEVEL = 0.5;
  var STORE_KEY = 'sticker_platform_mixer_v1';

  var mixer = {
    musicVol: 0.55,
    ambienceVol: 0.6,
    sfxVol: 0.9,
    musicOn: true,
    vinylOn: true
  };

  var theme = 'town'; // 'town' | 'night_market' | 'coastal'
  var weather = 'sunny'; // 'sunny' | 'rain' | 'snow'
  var peelTexture = 'pet'; // 'pet' | 'washi' | 'resin'

  // Ambience beds (persistent looped sources)
  var beds = {};
  var ambienceTimer = null;
  var musicTimer = null;
  var music = {
    nextTime: 0,
    step: 0,
    bar: 0,
    running: false,
    lastMelodyIdx: 0
  };

  function clamp01(v) {
    v = Number(v);
    if (!isFinite(v)) return 0;
    return Math.max(0, Math.min(1, v));
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Persist mixer preferences (guarded — storage may be unavailable)
  function loadMixerPrefs() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (typeof d.musicVol === 'number') mixer.musicVol = clamp01(d.musicVol);
      if (typeof d.ambienceVol === 'number') mixer.ambienceVol = clamp01(d.ambienceVol);
      if (typeof d.sfxVol === 'number') mixer.sfxVol = clamp01(d.sfxVol);
      if (typeof d.musicOn === 'boolean') mixer.musicOn = d.musicOn;
      if (typeof d.vinylOn === 'boolean') mixer.vinylOn = d.vinylOn;
      if (d.peelTexture === 'pet' || d.peelTexture === 'washi' || d.peelTexture === 'resin') peelTexture = d.peelTexture;
    } catch (e) {}
  }

  function saveMixerPrefs() {
    try {
      if (!global.localStorage) return;
      var d = {
        musicVol: mixer.musicVol,
        ambienceVol: mixer.ambienceVol,
        sfxVol: mixer.sfxVol,
        musicOn: mixer.musicOn,
        vinylOn: mixer.vinylOn,
        peelTexture: peelTexture
      };
      global.localStorage.setItem(STORE_KEY, JSON.stringify(d));
    } catch (e) {}
  }

  loadMixerPrefs();

  // ---------------------------------------------------------------------------
  // Context + graph
  // ---------------------------------------------------------------------------
  function ensureContext() {
    if (!enabled || !pageVisible) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        buildGraph();
        buildNoiseBuffer();
        buildCrackleBuffer();
        buildAmbienceBeds();
        applyMixer(true);
        applyAmbienceTargets(true);
        startAmbienceLoop();
        startMusicScheduler();
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended' && ctx.resume) {
      try {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      } catch (e2) {}
    }
    return ctx;
  }

  // Returns the context only if it is already alive & audible (used by schedulers).
  function liveContext() {
    if (!ctx || !enabled || !pageVisible) return null;
    if (ctx.state && ctx.state !== 'running') return null;
    return ctx;
  }

  function buildGraph() {
    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? MASTER_LEVEL : 0.0001;

    if (ctx.createDynamicsCompressor) {
      compressor = ctx.createDynamicsCompressor();
      try {
        compressor.threshold.value = -16;
        compressor.knee.value = 14;
        compressor.ratio.value = 3.2;
        compressor.attack.value = 0.006;
        compressor.release.value = 0.22;
      } catch (e) {}
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    sfxBus = ctx.createGain();
    ambBus = ctx.createGain();
    musicBus = ctx.createGain();
    sfxBus.connect(masterGain);
    ambBus.connect(masterGain);
    musicBus.connect(masterGain);

    // Music chain: voices -> warm lowpass -> gentle tremolo -> musicBus
    musicIn = ctx.createGain();
    musicIn.gain.value = 1;
    warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 2600;
    warmFilter.Q.value = 0.5;
    tremoloGain = ctx.createGain();
    tremoloGain.gain.value = 0.92;
    musicIn.connect(warmFilter);
    warmFilter.connect(tremoloGain);
    tremoloGain.connect(musicBus);

    try {
      tremoloLfo = ctx.createOscillator();
      tremoloLfo.type = 'sine';
      tremoloLfo.frequency.value = 4.2;
      var lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.07;
      tremoloLfo.connect(lfoDepth);
      lfoDepth.connect(tremoloGain.gain);
      tremoloLfo.start();
    } catch (e3) {}

    vinylGain = ctx.createGain();
    vinylGain.gain.value = 0;
    vinylGain.connect(musicBus);
  }

  function buildNoiseBuffer() {
    var len = Math.floor(ctx.sampleRate * 2.0);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    // Slightly pink-weighted white noise
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      var pink = (b0 + b1 + b2 + w * 0.25) * 0.65;
      data[i] = Math.max(-1, Math.min(1, pink));
    }
  }

  // Vinyl crackle: soft hiss bed + sparse decaying clicks + occasional pops
  function buildCrackleBuffer() {
    var sr = ctx.sampleRate;
    var len = Math.floor(sr * 4.0);
    crackleBuffer = ctx.createBuffer(1, len, sr);
    var data = crackleBuffer.getChannelData(0);
    var click = 0;
    var lp = 0;
    for (var i = 0; i < len; i++) {
      var hiss = (Math.random() * 2 - 1) * 0.018;
      if (Math.random() < 0.00055) click = (Math.random() < 0.5 ? -1 : 1) * rand(0.25, 0.85);
      if (Math.random() < 0.00004) click = (Math.random() < 0.5 ? -1 : 1) * 1.0; // rare pop
      click *= 0.86;
      lp = lp * 0.6 + (hiss + click) * 0.4;
      data[i] = Math.max(-1, Math.min(1, lp));
    }
  }

  // ---------------------------------------------------------------------------
  // Low-level schedulable voices (absolute time, explicit destination)
  // ---------------------------------------------------------------------------
  function schedTone(dest, when, freq, type, dur, peak, attack, endFreq, detune) {
    if (!ctx || !dest) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(30, freq), when);
    if (detune) {
      try { osc.detune.setValueAtTime(detune, when); } catch (e) {}
    }
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), when + dur);
    }
    var a = Math.max(0.002, attack || 0.012);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak || 0.1), when + a);
    g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(a + 0.01, dur));
    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function schedNoise(dest, when, dur, filterType, fStart, fEnd, q, peak, attack) {
    if (!ctx || !noiseBuffer || !dest) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.Q.value = q || 1.5;
    filter.frequency.setValueAtTime(Math.max(40, fStart || 1500), when);
    if (fEnd && fEnd !== fStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), when + dur);
    }
    var g = ctx.createGain();
    var a = attack || Math.min(0.015, dur * 0.25);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak || 0.1), when + a);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(when, Math.random() * 1.5, dur + 0.05);
  }

  // Back-compatible SFX helpers (route to the SFX bus)
  function playNoiseBurst(duration, filterType, freqStart, freqEnd, q, peakGain, delay, dest) {
    var c = ensureContext();
    if (!c || !noiseBuffer) return;
    var now = c.currentTime + (delay || 0);
    schedNoise(dest || sfxBus, now, duration, filterType, freqStart, freqEnd, q || 2.0, peakGain || 0.16);
  }

  function playTone(freq, type, duration, peakGain, endFreq, delay, dest) {
    var c = ensureContext();
    if (!c) return;
    var now = c.currentTime + (delay || 0);
    schedTone(dest || sfxBus, now, freq, type, duration, peakGain || 0.12, 0.012, endFreq);
  }

  // Ambient-bus one-shots (never create a context on their own)
  function ambTone(freq, type, dur, peak, endFreq, delay, attack) {
    var c = liveContext();
    if (!c) return;
    schedTone(ambBus, c.currentTime + (delay || 0), freq, type, dur, peak, attack || 0.01, endFreq);
  }

  function ambNoise(dur, type, f0, f1, q, peak, delay, attack) {
    var c = liveContext();
    if (!c) return;
    schedNoise(ambBus, c.currentTime + (delay || 0), dur, type, f0, f1, q, peak, attack);
  }

  // ---------------------------------------------------------------------------
  // Music instruments
  // ---------------------------------------------------------------------------
  // Warm electric-piano (Rhodes-like) note: sine body + soft tine bark + gentle detuned chorus
  function rhodesNote(when, midi, dur, vel) {
    var f = midiToFreq(midi);
    var v = (vel || 1) * 0.05;
    schedTone(musicIn, when, f, 'sine', dur, v, 0.008);
    schedTone(musicIn, when, f, 'sine', dur * 0.9, v * 0.45, 0.012, null, 7);
    schedTone(musicIn, when, f * 2, 'triangle', Math.min(0.5, dur * 0.35), v * 0.22, 0.004);
    schedTone(musicIn, when, f * 4.01, 'sine', 0.16, v * 0.16, 0.002);
  }

  // Music-box tine: bright high sine with metallic inharmonic partial & quick decay
  function musicBoxNote(when, midi, vel) {
    var f = midiToFreq(midi);
    var v = (vel || 1) * 0.045;
    schedTone(musicIn, when, f, 'sine', 1.4, v, 0.003);
    schedTone(musicIn, when, f * 2.756, 'sine', 0.35, v * 0.28, 0.002);
    schedTone(musicIn, when, f * 5.404, 'sine', 0.12, v * 0.12, 0.002);
  }

  // Soft round sub-bass pulse
  function bassNote(when, midi, dur, vel) {
    var f = midiToFreq(midi);
    var v = (vel || 1) * 0.085;
    schedTone(musicIn, when, f, 'sine', dur, v, 0.02);
    schedTone(musicIn, when, f * 2, 'triangle', dur * 0.5, v * 0.18, 0.015);
  }

  // Dusty lo-fi drum textures (very quiet, filtered)
  function lofiKick(when, vel) {
    schedTone(musicIn, when, 120, 'sine', 0.22, 0.09 * (vel || 1), 0.003, 48);
  }

  function lofiHat(when, vel) {
    schedNoise(musicIn, when, 0.05, 'highpass', 6500, 7000, 0.8, 0.018 * (vel || 1), 0.002);
  }

  function lofiSnare(when, vel) {
    schedNoise(musicIn, when, 0.16, 'bandpass', 1800, 1200, 0.9, 0.035 * (vel || 1), 0.003);
    schedTone(musicIn, when, 210, 'triangle', 0.07, 0.02 * (vel || 1), 0.002, 160);
  }

  function shaker(when, vel) {
    schedNoise(musicIn, when, 0.07, 'bandpass', 5200, 4800, 1.4, 0.014 * (vel || 1), 0.012);
  }

  // ---------------------------------------------------------------------------
  // Theme progressions (MIDI). Each chord is one bar of 8 eighth-notes.
  // ---------------------------------------------------------------------------
  var THEMES = {
    // 小镇一角: sunny lo-fi Rhodes (Fmaj7 – Em7 – Dm7 – Cmaj7/G) with light boom-bap
    town: {
      bpm: 78,
      swing: 0.14,
      filter: 2600,
      lead: 'rhodes',
      drums: 'boom',
      chords: [
        { root: 41, notes: [57, 60, 64, 65] },
        { root: 40, notes: [55, 59, 62, 64] },
        { root: 38, notes: [53, 57, 60, 64] },
        { root: 43, notes: [52, 55, 59, 60] }
      ],
      scale: [72, 74, 76, 79, 81, 84, 86]
    },
    // 深夜千灯美食街: smoky late-night (Am9 – Fmaj7 – Dm9 – E7sus4)
    night_market: {
      bpm: 68,
      swing: 0.18,
      filter: 1900,
      lead: 'rhodes',
      drums: 'brush',
      chords: [
        { root: 45, notes: [55, 59, 60, 64] },
        { root: 41, notes: [57, 60, 64, 67] },
        { root: 38, notes: [57, 60, 64, 65] },
        { root: 40, notes: [56, 59, 62, 64] }
      ],
      scale: [69, 72, 74, 76, 79, 81, 84]
    },
    // 蔚蓝灯塔与海边书店: breezy music-box waltz-feel (Cmaj7 – Am7 – Fmaj9 – G6)
    coastal: {
      bpm: 88,
      swing: 0.06,
      filter: 3600,
      lead: 'musicbox',
      drums: 'shaker',
      chords: [
        { root: 36, notes: [60, 64, 67, 71] },
        { root: 45, notes: [60, 64, 67, 69] },
        { root: 41, notes: [60, 64, 67, 69] },
        { root: 43, notes: [59, 62, 64, 67] }
      ],
      scale: [76, 79, 81, 83, 84, 88, 91]
    }
  };

  function currentTheme() {
    return THEMES[theme] || THEMES.town;
  }

  // ---------------------------------------------------------------------------
  // Look-ahead music scheduler
  // ---------------------------------------------------------------------------
  function scheduleStep(step, t) {
    var th = currentTheme();
    var chord = th.chords[music.bar % th.chords.length];
    var beat = 60 / th.bpm;
    var barDur = beat * 4;
    var hum = function () { return 0.82 + Math.random() * 0.22; };

    if (th.lead === 'rhodes') {
      if (step === 0) {
        // Gentle strum, lowest note first
        for (var i = 0; i < chord.notes.length; i++) {
          rhodesNote(t + i * 0.014, chord.notes[i], barDur * 0.96, 0.9 * hum());
        }
      } else if (step === 5 && Math.random() < 0.55) {
        rhodesNote(t, chord.notes[2], beat * 1.4, 0.45 * hum());
        rhodesNote(t + 0.01, chord.notes[3], beat * 1.4, 0.42 * hum());
      }
      // Sparse noodling melody
      if ((step === 2 || step === 3 || step === 6 || step === 7) && Math.random() < 0.32) {
        var mi = music.lastMelodyIdx + pick([-2, -1, 1, 1, 2]);
        mi = Math.max(0, Math.min(th.scale.length - 1, mi));
        music.lastMelodyIdx = mi;
        if (theme === 'night_market' && Math.random() < 0.45) {
          musicBoxNote(t, th.scale[mi], 0.55 * hum());
        } else {
          rhodesNote(t, th.scale[mi], beat * 0.9, 0.5 * hum());
        }
      }
      // Bass pulse
      if (step === 0) bassNote(t, chord.root, beat * 1.6, hum());
      else if (step === 3 && Math.random() < 0.55) bassNote(t, chord.root, beat * 0.5, 0.6 * hum());
      else if (step === 4) bassNote(t, chord.root + (Math.random() < 0.5 ? 7 : 12), beat * 1.2, 0.75 * hum());
      else if (step === 7 && Math.random() < 0.3) bassNote(t, chord.root + 5, beat * 0.45, 0.5 * hum());
    } else {
      // Music-box: broken-chord arpeggio over a soft Rhodes pad
      var pattern = [0, 1, 2, 3, 2, 1, 2, 3];
      musicBoxNote(t, chord.notes[pattern[step]] + 12, (step === 0 ? 0.85 : 0.55) * hum());
      if (step === 0) {
        for (var j = 0; j < chord.notes.length; j++) {
          rhodesNote(t + j * 0.02, chord.notes[j] - 12, barDur, 0.38 * hum());
        }
        bassNote(t, chord.root, beat * 2.2, 0.8 * hum());
      } else if (step === 4) {
        bassNote(t, chord.root + 7, beat * 1.6, 0.55 * hum());
      }
      if ((step === 3 || step === 7) && Math.random() < 0.4) {
        var mj = music.lastMelodyIdx + pick([-1, 1, 2, -2]);
        mj = Math.max(0, Math.min(th.scale.length - 1, mj));
        music.lastMelodyIdx = mj;
        musicBoxNote(t + beat * 0.25, th.scale[mj], 0.6 * hum());
      }
    }

    // Dusty drums
    if (th.drums === 'boom') {
      if (step === 0 || (step === 5 && Math.random() < 0.5)) lofiKick(t, hum());
      if (step === 2 || step === 6) lofiSnare(t, 0.8 * hum());
      lofiHat(t, (step % 2 === 0 ? 1 : 0.55) * hum());
    } else if (th.drums === 'brush') {
      if (step === 0) lofiKick(t, 0.8 * hum());
      if (step === 2 || step === 6) lofiSnare(t, 0.55 * hum());
      if (step % 2 === 1) lofiHat(t, 0.6 * hum());
    } else {
      shaker(t, (step % 2 === 0 ? 1 : 0.6) * hum());
      if (step === 0) lofiKick(t, 0.55 * hum());
    }
  }

  function musicTick() {
    var c = liveContext();
    if (!c || !mixer.musicOn || !musicIn) {
      music.running = false;
      return;
    }
    var th = currentTheme();
    var stepDur = 60 / th.bpm / 2;
    if (!music.running || music.nextTime < c.currentTime - 0.12) {
      music.running = true;
      music.nextTime = c.currentTime + 0.08;
      music.step = 0;
    }
    var guard = 0;
    while (music.nextTime < c.currentTime + 0.28 && guard++ < 16) {
      var swingOffset = (music.step % 2 === 1) ? th.swing * stepDur : 0;
      try {
        scheduleStep(music.step, music.nextTime + swingOffset);
      } catch (e) {}
      music.nextTime += stepDur;
      music.step++;
      if (music.step >= 8) {
        music.step = 0;
        music.bar++;
      }
    }
  }

  function startMusicScheduler() {
    if (musicTimer) return;
    musicTimer = global.setInterval(musicTick, 60);
  }

  // ---------------------------------------------------------------------------
  // Ambience beds (persistent filtered noise loops)
  // ---------------------------------------------------------------------------
  function makeBed(chain) {
    var src = ctx.createBufferSource();
    src.buffer = chain.buffer || noiseBuffer;
    src.loop = true;
    var node = src;
    var filters = [];
    for (var i = 0; i < chain.filters.length; i++) {
      var fd = chain.filters[i];
      var f = ctx.createBiquadFilter();
      f.type = fd.type;
      f.frequency.value = fd.freq;
      f.Q.value = fd.q || 0.7;
      node.connect(f);
      node = f;
      filters.push(f);
    }
    var g = ctx.createGain();
    g.gain.value = 0;
    node.connect(g);
    g.connect(chain.dest || ambBus);
    try {
      src.start(0, Math.random() * 1.8);
    } catch (e) {
      src.start(0);
    }
    return { src: src, filters: filters, gain: g };
  }

  function addLfo(target, rate, depth) {
    try {
      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = rate;
      var d = ctx.createGain();
      d.gain.value = depth;
      lfo.connect(d);
      d.connect(target);
      lfo.start();
      return { osc: lfo, depth: d };
    } catch (e) {
      return null;
    }
  }

  function buildAmbienceBeds() {
    // Steady soft rain patter (airy hiss) + low body rumble
    beds.rain = makeBed({ filters: [{ type: 'highpass', freq: 1100, q: 0.5 }, { type: 'lowpass', freq: 7200, q: 0.4 }] });
    beds.rainBody = makeBed({ filters: [{ type: 'lowpass', freq: 420, q: 0.6 }] });
    // Wind / snow hush with slowly wandering filter
    beds.wind = makeBed({ filters: [{ type: 'bandpass', freq: 460, q: 0.6 }] });
    beds.windLfo = addLfo(beds.wind.filters[0].frequency, 0.07, 180);
    // Ocean swells: lowpassed noise with slow amplitude LFO
    beds.waves = makeBed({ filters: [{ type: 'lowpass', freq: 650, q: 0.3 }] });
    beds.wavesLfo = addLfo(beds.waves.gain.gain, 0.085, 0);
    beds.wavesFoamLfo = addLfo(beds.waves.filters[0].frequency, 0.085, 260);
    // Distant crowd murmur
    beds.crowd = makeBed({ filters: [{ type: 'bandpass', freq: 520, q: 0.9 }, { type: 'lowpass', freq: 1200, q: 0.4 }] });
    // Food-stall griddle sizzle
    beds.sizzle = makeBed({ filters: [{ type: 'highpass', freq: 4300, q: 0.7 }] });
    beds.sizzleLfo = addLfo(beds.sizzle.gain.gain, 0.6, 0);
    // Vinyl crackle loop -> music bus (follows music volume)
    beds.vinyl = makeBed({ buffer: crackleBuffer, filters: [{ type: 'highpass', freq: 520, q: 0.5 }], dest: vinylGain });
    beds.vinyl.gain.gain.value = 1;
  }

  function setGainTarget(param, v, immediate) {
    if (!param || !ctx) return;
    try {
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(v, ctx.currentTime, immediate ? 0.01 : 1.1);
    } catch (e) {
      param.value = v;
    }
  }

  function applyAmbienceTargets(immediate) {
    if (!ctx || !beds.rain) return;
    var rain = weather === 'rain';
    var snow = weather === 'snow';
    var awake = Math.min(6, awakeZonesCount);

    setGainTarget(beds.rain.gain.gain, rain ? 0.17 : 0, immediate);
    setGainTarget(beds.rainBody.gain.gain, rain ? 0.12 : 0, immediate);
    setGainTarget(beds.wind.gain.gain, snow ? 0.075 : (theme === 'coastal' ? 0.03 : 0.012), immediate);

    var waves = theme === 'coastal' ? (rain ? 0.12 : 0.15) : 0;
    setGainTarget(beds.waves.gain.gain, waves, immediate);
    if (beds.wavesLfo) setGainTarget(beds.wavesLfo.depth.gain, waves * 0.8, immediate);

    var crowd = 0;
    if (theme === 'night_market') crowd = 0.03 + awake * 0.006;
    else if (theme === 'town') crowd = 0.008 + awake * 0.004;
    if (rain) crowd *= 0.55;
    if (snow) crowd *= 0.5;
    setGainTarget(beds.crowd.gain.gain, crowd, immediate);

    var sizzle = theme === 'night_market' ? 0.01 + awake * 0.002 : 0;
    setGainTarget(beds.sizzle.gain.gain, sizzle, immediate);
    if (beds.sizzleLfo) setGainTarget(beds.sizzleLfo.depth.gain, sizzle * 0.7, immediate);

    // Music gets muffled (heard through the window) during rain
    if (warmFilter) {
      var th = currentTheme();
      setGainTarget(warmFilter.frequency, th.filter * (rain ? 0.62 : (snow ? 0.8 : 1)), immediate);
    }
  }

  function applyMixer(immediate) {
    if (!ctx || !musicBus) return;
    setGainTarget(musicBus.gain, mixer.musicOn ? Math.max(0.0001, mixer.musicVol * 0.9) : 0, immediate);
    setGainTarget(ambBus.gain, mixer.ambienceVol, immediate);
    setGainTarget(sfxBus.gain, mixer.sfxVol, immediate);
    setGainTarget(vinylGain.gain, mixer.musicOn && mixer.vinylOn ? 0.55 : 0, immediate);
  }

  // ---------------------------------------------------------------------------
  // Ambient one-shot events (theme/weather/zone-aware)
  // ---------------------------------------------------------------------------
  function seagullCall(delay, dist) {
    var v = 0.024 * (dist || 1);
    var f = rand(1250, 1500);
    ambTone(f, 'triangle', 0.2, v, f * 1.38, delay, 0.03);
    ambTone(f * 1.35, 'triangle', 0.32, v * 0.85, f * 0.88, (delay || 0) + 0.2, 0.02);
    if (Math.random() < 0.6) {
      ambTone(f * 1.1, 'triangle', 0.16, v * 0.7, f * 1.42, (delay || 0) + 0.62, 0.02);
      ambTone(f * 1.4, 'triangle', 0.24, v * 0.6, f * 0.92, (delay || 0) + 0.78, 0.02);
    }
  }

  function windChimes(count) {
    var notes = [84, 86, 88, 91, 93, 96, 98];
    var n = count || (3 + Math.floor(Math.random() * 3));
    for (var i = 0; i < n; i++) {
      var m = pick(notes);
      var f = midiToFreq(m);
      var d = i * rand(0.09, 0.2);
      ambTone(f, 'sine', 1.6, 0.014, null, d, 0.003);
      ambTone(f * 2.76, 'sine', 0.4, 0.004, null, d, 0.002);
    }
  }

  function birdChirp() {
    var f = rand(2600, 3400);
    ambTone(f, 'sine', 0.07, 0.016, f * 1.3);
    ambTone(f * 1.1, 'sine', 0.06, 0.013, f * 0.8, 0.09);
    if (Math.random() < 0.5) ambTone(f * 1.2, 'sine', 0.05, 0.011, f * 1.5, 0.2);
  }

  function ambienceTick() {
    var c = liveContext();
    if (!c || mixer.ambienceVol <= 0.001) return;
    var rain = weather === 'rain';
    var snow = weather === 'snow';
    var activity = 0.22 + Math.min(0.45, awakeZonesCount * 0.08);

    // Weather layers
    if (rain) {
      if (Math.random() < 0.6) {
        var df = rand(2200, 4400);
        ambTone(df, 'sine', 0.03, 0.016, df * 0.55, rand(0, 0.5), 0.002);
      }
      if (Math.random() < 0.18) {
        // gutter drip "plonk"
        ambTone(rand(700, 950), 'sine', 0.08, 0.02, rand(1300, 1600), rand(0, 0.4), 0.003);
      }
    } else if (snow) {
      if (Math.random() < 0.14) {
        var sm = pick([96, 98, 100, 103]);
        ambTone(midiToFreq(sm), 'sine', 0.9, 0.008, null, 0, 0.004);
        ambTone(midiToFreq(sm + 7), 'sine', 0.7, 0.005, null, 0.12, 0.004);
      }
    }

    // Theme layers
    if (theme === 'coastal') {
      if (Math.random() < (rain ? 0.05 : 0.13)) seagullCall(0, rand(0.5, 1));
      if (Math.random() < 0.035) {
        // distant buoy bell
        ambTone(415, 'sine', 2.8, 0.018, null, 0, 0.004);
        ambTone(1140, 'sine', 1.2, 0.006, null, 0, 0.003);
      }
      if (!rain && Math.random() < 0.08) windChimes(2);
    } else if (theme === 'night_market') {
      if (Math.random() < activity * 0.45) windChimes();
      if (Math.random() < activity * 0.35) ambNoise(rand(0.25, 0.6), 'highpass', 3800, 5200, 0.8, 0.02, 0, 0.04);
      if (Math.random() < 0.045) {
        // distant railway crossing bell
        for (var k = 0; k < 6; k++) {
          ambTone(k % 2 === 0 ? 880 : 740, 'triangle', 0.18, 0.008, null, k * 0.32, 0.004);
        }
      }
    } else {
      if (!rain && !snow && Math.random() < activity * 0.5) birdChirp();
      if (Math.random() < activity * 0.22) {
        // shop-door chime
        ambTone(1046.5, 'sine', 0.5, 0.014, 1042);
        ambTone(1318.5, 'sine', 0.6, 0.012, 1315, 0.16);
      }
      if (Math.random() < activity * 0.12) {
        // bicycle bell
        ambTone(2093, 'sine', 0.22, 0.012, null, 0, 0.002);
        ambTone(2093, 'sine', 0.3, 0.01, null, 0.14, 0.002);
      }
      if (Math.random() < 0.15) ambNoise(0.8, 'bandpass', 700, 420, 1.2, 0.016, 0, 0.3);
    }
  }

  function startAmbienceLoop() {
    if (ambienceTimer) return;
    ambienceTimer = global.setInterval(function () {
      try { ambienceTick(); } catch (e) {}
    }, 1100);
  }

  // ---------------------------------------------------------------------------
  // Peel textures
  // ---------------------------------------------------------------------------
  // Velocity-reactive sticky peel grain (ASMR!) — texture-aware
  function playPeelGrain(speedPx) {
    var nowMs = Date.now();
    var sp = Number(speedPx) || 0;
    var minGap = peelTexture === 'resin' ? (sp > 14 ? 48 : 70) : (sp > 14 ? 32 : 52);
    if (nowMs - lastPeelGrainTime < minGap) return;
    lastPeelGrainTime = nowMs;
    var s = Math.max(0.2, Math.min(2.5, sp / 10));

    if (peelTexture === 'washi') {
      // Papery fibrous rip: broadband mid crinkle + tiny fibre ticks
      var wf = 900 + s * 520 + (Math.random() - 0.5) * 260;
      playNoiseBurst(0.055 + 0.02 / s, 'bandpass', wf, wf * 1.45, 1.1, 0.07 + s * 0.035);
      playNoiseBurst(0.022, 'highpass', 3200, 4600, 1.0, 0.035 + s * 0.012, 0.012);
      if (Math.random() < 0.55) playNoiseBurst(0.01, 'highpass', 5200, 6000, 2.2, 0.03, Math.random() * 0.03);
    } else if (peelTexture === 'resin') {
      // Thick tacky epoxy pull: low gooey suction + sticky "tack" pops
      var rf = 380 + s * 220 + (Math.random() - 0.5) * 80;
      playNoiseBurst(0.09 + 0.03 / s, 'bandpass', rf, rf * 0.62, 3.2, 0.1 + s * 0.035);
      if (Math.random() < 0.6) playTone(190 + Math.random() * 80, 'sine', 0.05, 0.05, 85);
      if (Math.random() < 0.3) playNoiseBurst(0.035, 'lowpass', 1100, 500, 1.4, 0.05, 0.02);
    } else {
      // Crisp high-frequency PET vinyl
      var fStart = 2100 + s * 1300 + (Math.random() - 0.5) * 450;
      var fEnd = fStart * (0.82 + Math.random() * 0.3);
      playNoiseBurst(0.045 + 0.025 / s, 'bandpass', fStart, fEnd, 3.6, 0.08 + s * 0.04);
      if (Math.random() < 0.45) playTone(900 + Math.random() * 700, 'triangle', 0.024, 0.03, 480);
    }
  }

  // Release pop when sticker lifts fully off the backing
  function playPeelRelease() {
    if (peelTexture === 'washi') {
      playNoiseBurst(0.14, 'bandpass', 1100, 2600, 1.2, 0.14);
      playTone(260, 'sine', 0.07, 0.07, 420);
      playTone(740, 'triangle', 0.05, 0.035, 900, 0.03);
    } else if (peelTexture === 'resin') {
      playNoiseBurst(0.12, 'lowpass', 900, 300, 1.6, 0.14);
      playTone(130, 'sine', 0.14, 0.13, 320);
      playTone(520, 'sine', 0.08, 0.04, 660, 0.05);
    } else {
      playNoiseBurst(0.085, 'highpass', 2400, 4800, 1.4, 0.16);
      playTone(340, 'sine', 0.075, 0.11, 690);
      playTone(880, 'triangle', 0.045, 0.05, 1180, 0.025);
    }
  }

  function setPeelTexture(t) {
    if (t === 'pet' || t === 'washi' || t === 'resin') {
      peelTexture = t;
      saveMixerPrefs();
    }
    return peelTexture;
  }

  // ---------------------------------------------------------------------------
  // Classic SFX (preserved)
  // ---------------------------------------------------------------------------
  function playWasteGrain(speedPx) {
    var nowMs = Date.now();
    if (nowMs - lastWasteGrainTime < 36) return;
    lastWasteGrainTime = nowMs;
    var s = Math.max(0.3, Math.min(2.6, (Number(speedPx) || 0) / 12));
    var f = 1750 + s * 1150 + (Math.random() - 0.5) * 320;
    playNoiseBurst(0.06, 'bandpass', f, f * 1.18, 2.4, 0.1 + s * 0.035);
    if (Math.random() < 0.35) playNoiseBurst(0.03, 'highpass', 3800, 5200, 1.8, 0.06);
  }

  function playWasteComplete() {
    playNoiseBurst(0.22, 'bandpass', 2200, 5400, 1.5, 0.22);
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 'triangle', 0.24, 0.09, notes[i] * 1.005, i * 0.055);
    }
  }

  function playStickPress(isWellPlaced, needsSqueegee) {
    var resin = peelTexture === 'resin';
    playTone(resin ? 140 : 170, 'sine', 0.08, 0.14, resin ? 70 : 92);
    playNoiseBurst(0.055, 'lowpass', peelTexture === 'washi' ? 1900 : 1400, 620, 1.2, 0.11);
    if (isWellPlaced && !needsSqueegee) {
      playTone(659.25, 'sine', 0.18, 0.065, 662, 0.03);
      playTone(987.77, 'triangle', 0.22, 0.05, 990, 0.085);
    } else if (needsSqueegee) {
      playTone(440, 'sine', 0.09, 0.05, 480, 0.02);
    }
  }

  function playSqueegee(finished) {
    var nowMs = Date.now();
    if (!finished && nowMs - lastSqueegeeTime < 75) return;
    lastSqueegeeTime = nowMs;
    playNoiseBurst(0.11, 'bandpass', 1200, 3200, 2.2, 0.13);
    if (finished) {
      playTone(587.33, 'sine', 0.18, 0.08, 592, 0.04);
      playTone(880, 'triangle', 0.25, 0.085, 886, 0.1);
      playTone(1174.66, 'sine', 0.28, 0.06, 1180, 0.16);
    }
  }

  function playTweezersLift() {
    playTone(1650, 'triangle', 0.032, 0.07, 1220);
    playNoiseBurst(0.06, 'highpass', 2600, 4200, 2.0, 0.09, 0.02);
  }

  function playSheetFlip() {
    playNoiseBurst(0.13, 'bandpass', 1600, 3400, 1.4, 0.14);
    playNoiseBurst(0.09, 'highpass', 3000, 1800, 1.1, 0.07, 0.06);
  }

  function playZoneAwake(zoneIndex) {
    var chords = [
      [523.25, 659.25, 783.99, 1046.5],
      [587.33, 739.99, 880.0, 1174.66],
      [440.0, 554.37, 659.25, 880.0],
      [493.88, 622.25, 739.99, 987.77],
      [523.25, 659.25, 783.99, 1174.66],
      [587.33, 783.99, 987.77, 1318.51]
    ];
    var idx = Math.abs(Math.floor(Number(zoneIndex) || 0));
    var chord = chords[idx % chords.length];
    for (var i = 0; i < chord.length; i++) {
      playTone(chord[i], 'triangle', 0.42, 0.11, chord[i] * 1.003, i * 0.075);
      playTone(chord[i] * 2, 'sine', 0.28, 0.035, chord[i] * 2.005, i * 0.075 + 0.02);
    }
  }

  function purr(duration, level) {
    var c = ensureContext();
    if (!c) return;
    var dur = duration || 0.6;
    var rate = 24;
    var n = Math.floor(dur * rate);
    for (var i = 0; i < n; i++) {
      schedNoise(sfxBus, c.currentTime + i / rate, 0.05, 'lowpass', 220, 160, 1.2, (level || 0.07) * (0.7 + 0.3 * Math.sin(i * 0.9)), 0.008);
    }
  }

  function playToyReaction(kind) {
    var k = kind || 'default';
    var nowMs = Date.now();
    if (lastToyTime[k] && nowMs - lastToyTime[k] < 70) return;
    lastToyTime[k] = nowMs;

    if (k === 'cat') {
      playTone(620, 'sine', 0.22, 0.09, 440);
      playTone(540, 'triangle', 0.16, 0.05, 690, 0.05);
      if (Math.random() < 0.5) purr(0.45, 0.05);
    } else if (k === 'purr') {
      purr(0.7, 0.07);
    } else if (k === 'dog') {
      playTone(320, 'sawtooth', 0.075, 0.06, 210);
      playTone(360, 'sawtooth', 0.08, 0.06, 230, 0.11);
    } else if (k === 'excavator') {
      playTone(95, 'sawtooth', 0.22, 0.07, 72);
      playNoiseBurst(0.18, 'lowpass', 480, 260, 1.5, 0.1);
    } else if (k === 'sizzle') {
      playNoiseBurst(0.28, 'highpass', 3200, 4800, 1.2, 0.11);
    } else if (k === 'slide') {
      playTone(760, 'sine', 0.26, 0.085, 360);
    } else if (k === 'bell' || k === 'chime') {
      playTone(1318.5, 'sine', 0.6, 0.07, 1316);
      playTone(1975.5, 'sine', 0.5, 0.04, 1972, 0.08);
    } else if (k === 'train') {
      for (var i = 0; i < 4; i++) playTone(i % 2 ? 740 : 880, 'triangle', 0.16, 0.05, null, i * 0.2);
    } else if (k === 'boat' || k === 'horn') {
      playTone(196, 'sawtooth', 0.7, 0.05, 192);
      playTone(247, 'triangle', 0.7, 0.04, 244);
    } else if (k === 'seagull' || k === 'bird') {
      var c = ensureContext();
      if (c) {
        var f = k === 'bird' ? 2900 : 1400;
        schedTone(sfxBus, c.currentTime, f, 'triangle', 0.2, 0.06, 0.02, f * 1.35);
        schedTone(sfxBus, c.currentTime + 0.2, f * 1.3, 'triangle', 0.3, 0.05, 0.02, f * 0.85);
      }
    } else if (k === 'lantern' || k === 'sparkle') {
      playTone(1568, 'sine', 0.35, 0.05, 1572);
      playTone(2349, 'sine', 0.3, 0.03, 2352, 0.06);
      playNoiseBurst(0.3, 'highpass', 6000, 8000, 0.8, 0.03);
    } else if (k === 'water' || k === 'splash') {
      playNoiseBurst(0.25, 'bandpass', 900, 400, 1.2, 0.1);
      playTone(520, 'sine', 0.08, 0.05, 1100, 0.02);
    } else {
      playTone(660, 'sine', 0.12, 0.08, 880);
    }
  }

  // ---------------------------------------------------------------------------
  // New celebratory / tactile SFX
  // ---------------------------------------------------------------------------
  // Magical sparkle arpeggio + warm pad when a hidden story chain unlocks
  function playStoryUnlock() {
    var c = ensureContext();
    if (!c) return;
    var t = c.currentTime;
    var arp = [72, 76, 79, 84, 88, 91, 96];
    for (var i = 0; i < arp.length; i++) {
      var f = midiToFreq(arp[i]);
      schedTone(sfxBus, t + i * 0.07, f, 'triangle', 0.5, 0.06, 0.004);
      schedTone(sfxBus, t + i * 0.07 + 0.01, f * 2, 'sine', 0.35, 0.02, 0.003);
    }
    var pad = [60, 64, 67, 71];
    for (var j = 0; j < pad.length; j++) {
      schedTone(sfxBus, t + 0.05, midiToFreq(pad[j]), 'sine', 1.6, 0.035, 0.15);
    }
    schedNoise(sfxBus, t, 1.1, 'highpass', 5200, 9000, 0.7, 0.04, 0.4);
  }

  // 3D card flip: air whoosh + cardstock "thwap"
  function playCardFlip() {
    var c = ensureContext();
    if (!c) return;
    var t = c.currentTime;
    schedNoise(sfxBus, t, 0.22, 'bandpass', 600, 2600, 1.1, 0.1, 0.09);
    schedNoise(sfxBus, t + 0.2, 0.07, 'lowpass', 1800, 700, 1.0, 0.14, 0.003);
    schedTone(sfxBus, t + 0.2, 210, 'sine', 0.09, 0.1, 0.003, 110);
  }

  // Firework: rising whistle -> deep boom -> glittering crackle tail
  function playFirework() {
    var c = ensureContext();
    if (!c) return;
    var t = c.currentTime;
    var boomAt = t + rand(0.45, 0.6);
    schedTone(sfxBus, t, rand(520, 680), 'sine', boomAt - t, 0.022, 0.05, rand(1700, 2100));
    schedNoise(sfxBus, t, boomAt - t, 'highpass', 3000, 5000, 1.0, 0.018, 0.1);
    schedTone(sfxBus, boomAt, 95, 'sine', 0.7, 0.16, 0.004, 38);
    schedNoise(sfxBus, boomAt, 0.9, 'lowpass', 1100, 180, 0.8, 0.16, 0.006);
    for (var i = 0; i < 10; i++) {
      schedNoise(sfxBus, boomAt + 0.18 + Math.random() * 0.9, 0.018, 'highpass', 4500, 6500, 1.5, 0.03 + Math.random() * 0.03, 0.002);
    }
  }

  // Elastic half-peel snap-back: springy boing + PET slap
  function playSnapBack() {
    var c = ensureContext();
    if (!c) return;
    var t = c.currentTime;
    schedTone(sfxBus, t, 540, 'sine', 0.1, 0.07, 0.004, 260);
    schedTone(sfxBus, t + 0.08, 300, 'sine', 0.09, 0.05, 0.004, 430);
    schedTone(sfxBus, t + 0.16, 410, 'sine', 0.08, 0.03, 0.004, 350);
    schedNoise(sfxBus, t + 0.02, 0.05, 'bandpass', 2400, 1600, 1.8, 0.1, 0.002);
  }

  // Safe haptic feedback wrapper
  function haptic(ms) {
    if (!enabled) return false;
    try {
      var nav = global.navigator;
      if (!nav || typeof nav.vibrate !== 'function') return false;
      var pattern = ms;
      if (Array.isArray(ms)) {
        pattern = ms.map(function (v) { return Math.max(0, Math.min(400, Math.round(Number(v) || 0))); });
      } else {
        pattern = Math.max(1, Math.min(400, Math.round(Number(ms) || 12)));
      }
      return !!nav.vibrate(pattern);
    } catch (e) {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Public controls
  // ---------------------------------------------------------------------------
  function setTheme(t) {
    var next = THEMES[t] ? t : 'town';
    if (next !== theme) {
      theme = next;
      music.lastMelodyIdx = 2;
      // Soft duck so the new progression enters gracefully on the next bar
      if (ctx && musicBus && mixer.musicOn) {
        try {
          var now = ctx.currentTime;
          musicBus.gain.cancelScheduledValues(now);
          musicBus.gain.setTargetAtTime(0.0001, now, 0.12);
          musicBus.gain.setTargetAtTime(Math.max(0.0001, mixer.musicVol * 0.9), now + 0.6, 0.5);
        } catch (e) {}
        music.running = false; // restart scheduler on a fresh downbeat
        music.bar = 0;
      }
      applyAmbienceTargets(false);
    }
    return theme;
  }

  function setWeather(w) {
    var next = (w === 'rain' || w === 'snow') ? w : 'sunny';
    if (next !== weather) {
      weather = next;
      applyAmbienceTargets(false);
    }
    return weather;
  }

  function setMixer(opts) {
    if (!opts || typeof opts !== 'object') return getMixer();
    if (opts.musicVol !== undefined) mixer.musicVol = clamp01(opts.musicVol);
    if (opts.ambienceVol !== undefined) mixer.ambienceVol = clamp01(opts.ambienceVol);
    if (opts.sfxVol !== undefined) mixer.sfxVol = clamp01(opts.sfxVol);
    if (opts.musicOn !== undefined) mixer.musicOn = !!opts.musicOn;
    if (opts.vinylOn !== undefined) mixer.vinylOn = !!opts.vinylOn;
    if (opts.peelTexture !== undefined) setPeelTexture(opts.peelTexture);
    if (opts.theme !== undefined) setTheme(opts.theme);
    if (opts.weather !== undefined) setWeather(opts.weather);
    applyMixer(false);
    saveMixerPrefs();
    return getMixer();
  }

  function getMixer() {
    return {
      musicVol: mixer.musicVol,
      ambienceVol: mixer.ambienceVol,
      sfxVol: mixer.sfxVol,
      musicOn: mixer.musicOn,
      vinylOn: mixer.vinylOn,
      theme: theme,
      weather: weather,
      peelTexture: peelTexture,
      enabled: enabled,
      running: !!(ctx && ctx.state === 'running')
    };
  }

  function setEnabled(val) {
    enabled = !!val;
    if (masterGain && ctx) {
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(enabled ? MASTER_LEVEL : 0.0001, ctx.currentTime, 0.04);
      } catch (e) {}
      if (enabled && ctx.state === 'suspended' && pageVisible && ctx.resume) {
        try {
          var p = ctx.resume();
          if (p && p.catch) p.catch(function () {});
        } catch (e2) {}
      }
    }
  }

  function setAwakeZonesCount(n) {
    var v = Math.max(0, Math.floor(Number(n) || 0));
    if (v !== awakeZonesCount) {
      awakeZonesCount = v;
      applyAmbienceTargets(false);
    }
  }

  function setPageVisible(v) {
    pageVisible = !!v;
    if (!ctx) return;
    try {
      var p = null;
      if (!pageVisible && ctx.state === 'running' && ctx.suspend) p = ctx.suspend();
      else if (pageVisible && enabled && ctx.state === 'suspended' && ctx.resume) p = ctx.resume();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    if (pageVisible) music.running = false;
  }

  function unlock() {
    ensureContext();
  }

  SP.Audio = {
    // preserved API
    unlock: unlock,
    setEnabled: setEnabled,
    setAwakeZonesCount: setAwakeZonesCount,
    setPageVisible: setPageVisible,
    playPeelGrain: playPeelGrain,
    playPeelRelease: playPeelRelease,
    playWasteGrain: playWasteGrain,
    playWasteComplete: playWasteComplete,
    playStickPress: playStickPress,
    playSqueegee: playSqueegee,
    playTweezersLift: playTweezersLift,
    playSheetFlip: playSheetFlip,
    playZoneAwake: playZoneAwake,
    playToyReaction: playToyReaction,
    // studio mixer
    setTheme: setTheme,
    getTheme: function () { return theme; },
    setWeather: setWeather,
    getWeather: function () { return weather; },
    setPeelTexture: setPeelTexture,
    getPeelTexture: function () { return peelTexture; },
    setMixer: setMixer,
    getMixer: getMixer,
    // extra SFX
    playStoryUnlock: playStoryUnlock,
    playCardFlip: playCardFlip,
    playFirework: playFirework,
    playSnapBack: playSnapBack,
    playPurr: function (d) { purr(d || 0.7, 0.07); },
    haptic: haptic,
    THEMES: ['town', 'night_market', 'coastal'],
    PEEL_TEXTURES: ['pet', 'washi', 'resin']
  };
})(window);
