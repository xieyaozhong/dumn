/* 金色通道 · 即時合成配樂
   所有音樂皆為原創，由 WebAudio 在瀏覽器中即時合成，不使用任何錄音素材。 */
(function () {
  'use strict';
  const SCALES = {
    hijaz: [0, 1, 4, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11],
    major: [0, 2, 4, 5, 7, 9, 11]
  };
  // 每首主題：速度、主音(MIDI)、音階、每小節和弦（音階級數）、旋律 [小節, 步, 級數, 長度]
  const THEMES = {
    title: {
      name: '金色通道', bpm: 78, root: 50, scale: 'hijaz', chords: [0, 1, 0, 6], pad: 0.8, drone: 1, amb: 'wind', lead: 'lead',
      bass: [[0, 0, 8], [8, 2, 8]], arp: { every: 4, pat: [0, 1, 2, 1], inst: 'pluck', oct: 12 },
      drums: { doum: [0, 10], tak: [4, 12] },
      mel: [[0, 0, 4, 6], [0, 6, 5, 2], [0, 8, 4, 4], [0, 12, 3, 4], [1, 0, 2, 4], [1, 4, 1, 4], [1, 8, 2, 2], [1, 10, 1, 2], [1, 12, 0, 4],
        [2, 0, 0, 2], [2, 2, 2, 2], [2, 4, 4, 4], [2, 8, 6, 4], [2, 12, 5, 4], [3, 0, 4, 12], [3, 12, 2, 2], [3, 14, 1, 2]]
    },
    chronicle: {
      name: '編年史', gain: 1.15, bpm: 70, root: 57, scale: 'aeolian', chords: [0, 5, 2, 6], pad: 0.7, lead: 'bell', leadOct: 12, melEvery: 2,
      bass: [[0, 0, 8], [8, 2, 8]], arp: { every: 2, pat: [0, 2, 1, 3, 2, 4, 3, 2], inst: 'pluck', oct: 0 },
      mel: [[0, 0, 4, 8], [0, 8, 2, 8], [1, 0, 3, 4], [1, 4, 2, 4], [1, 8, 0, 8], [2, 0, 4, 8], [2, 8, 6, 8], [3, 0, 5, 12], [3, 12, 4, 4]]
    },
    legends: {
      name: '機器聖戰', bpm: 112, root: 52, scale: 'phrygian', chords: [0, 5, 3, 1], pad: 0.5, lead: 'lead', drumsFromLoop: 1,
      bass: [[0, 0, 2], [2, 0, 2], [4, 3, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 3, 2], [14, 2, 2]],
      arp: { every: 1, pat: [0, 2, 1, 3, 0, 2, 1, 4], inst: 'arp', oct: 12 },
      drums: { kick: [0, 8, 10], snare: [4, 12], hat: [2, 6, 10, 14] },
      mel: [[0, 0, 4, 8], [0, 8, 5, 4], [0, 12, 4, 4], [1, 0, 1, 12], [1, 12, 0, 4], [2, 0, 2, 4], [2, 4, 3, 4], [2, 8, 4, 8], [3, 0, 5, 8], [3, 8, 1, 8]]
    },
    schools: {
      name: '姊妹會的低語', bpm: 64, root: 50, scale: 'dorian', chords: [0, 3, 0, 6], pad: 1, choir: 1, lead: 'flute', drone: 1,
      arp: { every: 4, pat: [2, 1, 0, 1], inst: 'bell', oct: 12 }, drums: { doum: [0] },
      mel: [[0, 4, 4, 4], [0, 8, 5, 8], [1, 0, 4, 8], [1, 8, 3, 8], [2, 0, 2, 4], [2, 4, 4, 4], [2, 8, 7, 8], [3, 0, 6, 12], [3, 12, 5, 4]]
    },
    prelude: {
      name: '卡樂丹之海', bpm: 104, spb: 12, root: 55, scale: 'mixolydian', chords: [0, 6, 3, 0], pad: 0.6, lead: 'flute', amb: 'sea',
      bass: [[0, 0, 6], [6, 2, 6]], arp: { every: 2, pat: [0, 1, 2, 3, 2, 1], inst: 'pluck', oct: 0 }, drums: { doum: [0], riq: [6] },
      mel: [[0, 0, 4, 4], [0, 4, 5, 2], [0, 6, 4, 6], [1, 0, 3, 6], [1, 6, 1, 6], [2, 0, 7, 4], [2, 4, 6, 2], [2, 6, 4, 6], [3, 0, 2, 4], [3, 4, 1, 2], [3, 6, 0, 6]]
    },
    eve: {
      name: '阿拉吉斯前夜', bpm: 92, root: 47, scale: 'harmonic', chords: [0, 5, 3, 4], pad: 0.6, lead: 'lead', leadOct: 24,
      bass: [[0, 0, 2], [2, 0, 2], [4, 0, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 0, 2], [14, 0, 2]],
      arp: { every: 2, pat: [0, 2, 1, 2], inst: 'pluck', oct: 12 }, drums: { doum: [0, 7, 8], tak: [4, 12], hat: [2, 6, 10, 14] },
      mel: [[0, 0, 4, 4], [0, 4, 3, 4], [0, 8, 2, 8], [1, 0, 0, 4], [1, 4, 2, 4], [1, 8, 4, 8], [2, 0, 3, 6], [2, 6, 2, 2], [2, 8, 1, 4], [2, 12, 0, 4], [3, 0, 6, 8], [3, 8, 4, 8]]
    },
    muaddib: {
      name: '穆阿迪布', bpm: 96, root: 50, scale: 'hijaz', chords: [0, 0, 1, 6], pad: 0.5, drone: 1, amb: 'wind', lead: 'lead',
      bass: [[0, 0, 4], [6, 0, 2], [8, 2, 4], [12, 0, 4]], arp: { every: 2, pat: [0, 1, 2, 1], inst: 'pluck', oct: 12, vel: 0.6 },
      drums: { doum: [0, 8], tak: [2, 6, 12], riq: [4, 10, 14] },
      mel: [[0, 0, 0, 2], [0, 2, 1, 2], [0, 4, 2, 4], [0, 8, 3, 2], [0, 10, 4, 6], [1, 0, 5, 2], [1, 2, 4, 2], [1, 4, 3, 2], [1, 6, 4, 2], [1, 8, 2, 8],
        [2, 0, 4, 4], [2, 4, 6, 4], [2, 8, 5, 2], [2, 10, 4, 2], [2, 12, 3, 4], [3, 0, 2, 2], [3, 2, 1, 2], [3, 4, 0, 12]]
    },
    god: {
      name: '神帝', gain: 1.2, bpm: 54, root: 48, scale: 'phrygian', chords: [0, 1, 0, 6], pad: 1, drone: 1, lead: 'bell', leadOct: 12, drums: { doum: [0] },
      mel: [[0, 0, 4, 16], [1, 0, 5, 8], [1, 8, 1, 8], [2, 0, 4, 8], [2, 8, 3, 8], [3, 0, 2, 8], [3, 8, 1, 8]]
    },
    scatter: {
      name: '大離散', gain: 1.45, bpm: 78, root: 54, scale: 'aeolian', chords: [0, 5, 3, 6], pad: 0.9, detune: 18, lead: 'flute',
      arp: { every: 2, pat: [0, 2, 1, 3], inst: 'arp', oct: 12, vel: 0.5 }, drums: { kick: [0], hat: [6, 14] },
      mel: [[0, 0, 4, 8], [0, 8, 2, 8], [1, 0, 1, 4], [1, 4, 2, 4], [1, 8, 4, 8], [2, 0, 5, 12], [2, 12, 4, 4], [3, 0, 3, 8], [3, 8, 6, 8]]
    },
    ending: {
      name: '黎明', bpm: 72, root: 50, scale: 'major', chords: [0, 4, 5, 3], pad: 0.8, lead: 'flute', amb: 'wind',
      bass: [[0, 0, 8], [8, 2, 8]], arp: { every: 2, pat: [0, 1, 2, 3, 2, 1, 2, 1], inst: 'pluck', oct: 0 }, drums: { doum: [0, 8], tak: [12] },
      mel: [[0, 0, 4, 6], [0, 6, 5, 2], [0, 8, 4, 4], [0, 12, 2, 4], [1, 0, 1, 4], [1, 4, 2, 4], [1, 8, 4, 8], [2, 0, 5, 4], [2, 4, 7, 4], [2, 8, 6, 8], [3, 0, 7, 12], [3, 12, 4, 4]]
    },
    battle: {
      name: '戰役', gain: 0.85, bpm: 128, root: 50, scale: 'phrygian', chords: [0, 0, 5, 6, 0, 0, 3, 1], drone: 1, lead: 'lead', leadOct: 12, pad: 0.4,
      bass: [[0, 0, 2], [2, 0, 1], [3, 0, 1], [4, 0, 2], [6, 1, 2], [8, 0, 2], [10, 0, 1], [11, 0, 1], [12, 3, 2], [14, 2, 2]],
      arp: { every: 1, pat: [0, 2, 4, 2, 1, 3, 4, 3], inst: 'arp', oct: 12, vel: 0.45 },
      drums: { kick: [0, 6, 8, 11], snare: [4, 12], hat: [2, 6, 10, 14], doum: [0, 8], tak: [3, 7, 11, 15] },
      mel: [[0, 0, 4, 2], [0, 2, 5, 2], [0, 4, 4, 4], [0, 8, 2, 4], [0, 12, 1, 4], [1, 0, 0, 8], [1, 8, 1, 2], [1, 10, 2, 2], [1, 12, 4, 4],
        [2, 0, 7, 4], [2, 4, 6, 4], [2, 8, 5, 4], [2, 12, 4, 4], [3, 0, 2, 6], [3, 6, 1, 2], [3, 8, 0, 8],
        [4, 0, 4, 2], [4, 2, 5, 2], [4, 4, 7, 4], [4, 8, 8, 8], [5, 0, 7, 4], [5, 4, 5, 4], [5, 8, 4, 8], [6, 0, 2, 4], [6, 4, 4, 4], [6, 8, 5, 8], [7, 0, 4, 12], [7, 12, 1, 4]]
    },
    requiem: {
      name: '安魂', gain: 1.35, bpm: 52, root: 45, scale: 'aeolian', chords: [0, 5, 3, 4], pad: 1, choir: 1, drone: 1, lead: 'flute', amb: 'wind',
      arp: { every: 4, pat: [4, 2, 0, 2], inst: 'bell', oct: 12, vel: 0.5 }, drums: { doum: [0] },
      mel: [[0, 0, 4, 8], [0, 8, 3, 8], [1, 0, 2, 12], [1, 12, 0, 4], [2, 0, 2, 6], [2, 6, 3, 2], [2, 8, 4, 8], [3, 0, 1, 16]]
    },
    tension: {
      name: '試煉', gain: 0.7, bpm: 124, root: 50, scale: 'phrygian', chords: [0, 0, 1, 0], drone: 1, noMel: 1,
      bass: [[0, 0, 2], [2, 0, 2], [4, 0, 2], [6, 1, 2], [8, 0, 2], [10, 0, 2], [12, 0, 2], [14, 2, 2]],
      drums: { doum: [0, 3, 6, 8, 11, 14], tak: [4, 12], hat: [2, 6, 10, 14] }
    }
  };

  const st = { music: true, sfx: true, vol: 0.7, wanted: null, stack: [] };
  let ctx = null, master, musicBus, sfxBus, verb, noise, pul25, pul12, cur = null, timer = 0, listeners = [];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx && !ctx._offline) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    let c; try { c = new C(); } catch (e) { return false; }
    build(c);
    document.addEventListener('visibilitychange', () => { if (!ctx || ctx._offline) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    timer = setInterval(tick, 30);
    return true;
  }
  function build(c) {
    ctx = c;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    master = ctx.createGain(); master.gain.value = st.vol; master.connect(comp); comp.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(2.8, 2.6); verb.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = st.music ? 0.6 : 0; musicBus.connect(master);
    const mv = ctx.createGain(); mv.gain.value = 0.32; musicBus.connect(mv); mv.connect(verb);
    sfxBus = ctx.createGain(); sfxBus.gain.value = st.sfx ? 0.85 : 0; sfxBus.connect(master);
    const sv = ctx.createGain(); sv.gain.value = 0.22; sfxBus.connect(sv); sv.connect(verb);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    pul25 = pulse(0.25); pul12 = pulse(0.125);
  }
  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function pulse(duty) { const n = 48, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = 2 * Math.sin(Math.PI * k * duty) / (Math.PI * k); return ctx.createPeriodicWave(re, im); }
  function osc(type, f, t) { const o = ctx.createOscillator(); if (type === 'p25') o.setPeriodicWave(pul25); else if (type === 'p12') o.setPeriodicWave(pul12); else o.type = type; o.frequency.setValueAtTime(Math.min(18000, Math.max(10, f)), t); return o; }
  function gainEnv(t, a, d, s, r, dur, peak) {
    const g = ctx.createGain(), end = t + Math.max(a + d, dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * s), t + a + d);
    g.gain.setValueAtTime(Math.max(0.0001, peak * s), end); g.gain.exponentialRampToValueAtTime(0.0001, end + r);
    g._end = end + r + 0.05; return g;
  }
  function noiseSrc(t) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, Math.random()); return s; }
  function stopAll(nodes, t) { nodes.forEach(n => { try { n.stop(t); } catch (e) { /* 已停止 */ } }); }

  /* ---------- 樂器 ---------- */
  const INST = {
    lead(t, m, dur, v, out) {
      const o = osc('p25', mtof(m), t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
      const lfo = osc('sine', 5.3, t), lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.3 ? 9 : 0, t + Math.min(0.35, dur)); lfo.connect(lg); lg.connect(o.detune);
      const g = gainEnv(t, 0.012, 0.18, 0.7, 0.14, dur, 0.13 * v); o.connect(f); f.connect(g); g.connect(out); echo(g, out);
      o.start(t); lfo.start(t); stopAll([o, lfo], g._end);
    },
    flute(t, m, dur, v, out) {
      const o = osc('triangle', mtof(m), t), o2 = osc('sine', mtof(m) * 2, t), g2 = ctx.createGain(); g2.gain.value = 0.18;
      const lfo = osc('sine', 4.8, t), lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(dur > 0.3 ? 12 : 0, t + Math.min(0.45, dur)); lfo.connect(lg); lg.connect(o.detune);
      const g = gainEnv(t, 0.06, 0.2, 0.8, 0.22, dur, 0.22 * v); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); echo(g, out);
      const br = noiseSrc(t), bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = mtof(m) * 2; bf.Q.value = 3; const bg = gainEnv(t, 0.02, 0.12, 0.15, 0.1, dur, 0.04 * v); br.connect(bf); bf.connect(bg); bg.connect(out);
      o.start(t); o2.start(t); lfo.start(t); stopAll([o, o2, lfo, br], g._end);
    },
    pluck(t, m, dur, v, out) {
      const o = osc('sawtooth', mtof(m), t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.35);
      const g = gainEnv(t, 0.004, 0.55, 0.001, 0.05, 0.01, 0.11 * v); o.connect(f); f.connect(g); g.connect(out);
      o.start(t); o.stop(g._end);
    },
    bell(t, m, dur, v, out) {
      const f0 = mtof(m), nodes = [];
      [[1, 1], [2.76, 0.32], [5.4, 0.1], [8.9, 0.04]].forEach(([k, a]) => { const o = osc('sine', f0 * k, t), g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 / Math.sqrt(k)); o.connect(g); g.connect(out); o.start(t); nodes.push(o); });
      stopAll(nodes, t + 2.6);
    },
    bass(t, m, dur, v, out) {
      const o = osc('triangle', mtof(m), t), o2 = osc('p25', mtof(m), t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      const g2 = ctx.createGain(); g2.gain.value = 0.25; const g = gainEnv(t, 0.008, 0.2, 0.65, 0.08, dur, 0.26 * v);
      o.connect(g); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out); o.start(t); o2.start(t); stopAll([o, o2], g._end);
    },
    arp(t, m, dur, v, out) {
      const o = osc('p12', mtof(m), t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000;
      const g = gainEnv(t, 0.002, 0.07, 0.2, 0.04, 0.02, 0.06 * v); o.connect(f); f.connect(g); g.connect(out); echo(g, out, 0.18); o.start(t); o.stop(g._end);
    },
    pad(t, m, dur, v, out, opt) {
      const nodes = [], f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt && opt.choir ? 1300 : 850; f.Q.value = opt && opt.choir ? 4 : 0.6;
      const g = gainEnv(t, 0.9, 0.6, 0.8, 1.3, dur, 0.05 * v); f.connect(g); g.connect(out);
      const dt = (opt && opt.detune) || 8;
      [-dt, 0, dt].forEach(d => { const o = osc(opt && opt.choir ? 'triangle' : 'sawtooth', mtof(m), t); o.detune.value = d; o.connect(f); o.start(t); nodes.push(o); });
      stopAll(nodes, g._end);
    }
  };
  const ECHO = new WeakMap();
  function echo(src, out, amt) {
    let e = ECHO.get(out);
    if (!e) {
      const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); e = ctx.createGain();
      d.delayTime.value = 0.36; fb.gain.value = 0.3; lp.type = 'lowpass'; lp.frequency.value = 2000;
      e.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out); ECHO.set(out, e);
    }
    const w = ctx.createGain(); w.gain.value = amt || 0.26; src.connect(w); w.connect(e);
  }
  /* ---------- 鼓 ---------- */
  const DRUM = {
    doum(t, v, out) { const o = osc('sine', 110, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.18); const g = gainEnv(t, 0.003, 0.4, 0.001, 0.05, 0.01, 0.55 * v); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.6); },
    tak(t, v, out) { const n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.4; const g = gainEnv(t, 0.002, 0.06, 0.001, 0.02, 0.01, 0.28 * v); n.connect(f); f.connect(g); g.connect(out); n.stop(t + 0.15);
      const o = osc('sine', 430, t), g2 = gainEnv(t, 0.001, 0.03, 0.001, 0.01, 0.01, 0.1 * v); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.08); },
    hat(t, v, out) { const n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = gainEnv(t, 0.001, 0.035, 0.001, 0.01, 0.01, 0.07 * v); n.connect(f); f.connect(g); g.connect(out); n.stop(t + 0.08); },
    riq(t, v, out) { const n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8500; const g = gainEnv(t, 0.002, 0.12, 0.001, 0.03, 0.01, 0.05 * v); n.connect(f); f.connect(g); g.connect(out); n.stop(t + 0.2); },
    kick(t, v, out) { const o = osc('sine', 150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); const g = gainEnv(t, 0.002, 0.28, 0.001, 0.04, 0.01, 0.6 * v); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4); },
    snare(t, v, out) { const n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; const g = gainEnv(t, 0.002, 0.14, 0.001, 0.04, 0.01, 0.22 * v); n.connect(f); f.connect(g); g.connect(out); n.stop(t + 0.25);
      const o = osc('triangle', 190, t), g2 = gainEnv(t, 0.001, 0.08, 0.001, 0.02, 0.01, 0.1 * v); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.15); }
  };

  /* ---------- 音序器 ---------- */
  function degSemi(T, d) { const sc = SCALES[T.scale], n = sc.length; return sc[((d % n) + n) % n] + 12 * Math.floor(d / n); }
  function chordTone(T, c, i) { return degSemi(T, c + [0, 2, 4, 7, 9][i] ); }
  function startTheme(name, fadeIn) {
    const T = THEMES[name]; if (!T) return null;
    const bus = ctx.createGain(), t0 = ctx.currentTime + 0.08;
    bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.exponentialRampToValueAtTime(T.gain || 1, ctx.currentTime + (fadeIn || 1.4)); bus.connect(musicBus);
    const R = { name, T, bus, step: 0, bar: 0, loop: 0, next: t0, arpI: 0, held: [] };
    if (T.drone) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; const lfo = osc('sine', 0.08, t0), lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency);
      const g = ctx.createGain(); g.gain.value = 0.05; f.connect(g); g.connect(bus);
      [T.root - 12, T.root - 5].forEach(m => { const o = osc('sawtooth', mtof(m), t0); o.detune.value = Math.random() * 6 - 3; o.connect(f); o.start(t0); R.held.push(o); });
      lfo.start(t0); R.held.push(lfo);
    }
    if (T.amb) {
      const n = noiseSrc(t0), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = osc('sine', T.amb === 'sea' ? 0.11 : 0.06, t0), lg = ctx.createGain();
      f.type = T.amb === 'sea' ? 'lowpass' : 'bandpass'; f.frequency.value = T.amb === 'sea' ? 500 : 700; f.Q.value = 0.7;
      g.gain.value = T.amb === 'sea' ? 0.05 : 0.035; lg.gain.value = T.amb === 'sea' ? 0.045 : 0.03; lfo.connect(lg); lg.connect(g.gain);
      const lf2 = ctx.createGain(); lf2.gain.value = 260; lfo.connect(lf2); lf2.connect(f.frequency);
      n.connect(f); f.connect(g); g.connect(bus); lfo.start(t0); R.held.push(n, lfo);
    }
    return R;
  }
  function endTheme(R, fade) {
    if (!R) return; const t = ctx.currentTime, f = fade || 1.2;
    R.bus.gain.cancelScheduledValues(t); R.bus.gain.setValueAtTime(R.bus.gain.value || 0.0001, t); R.bus.gain.exponentialRampToValueAtTime(0.0001, t + f);
    stopAll(R.held, t + f + 0.1); setTimeout(() => { try { R.bus.disconnect(); } catch (e) { /* noop */ } }, (f + 3) * 1000);
  }
  function playStep(R, t) {
    const T = R.T, spb = T.spb || 16, sd = 60 / T.bpm / 4, s = R.step, bar = R.bar, c = T.chords[bar % T.chords.length], out = R.bus;
    const hum = () => 1 - Math.random() * 0.15;
    if (s === 0 && T.pad) for (let i = 0; i < 3; i++) INST.pad(t, T.root + chordTone(T, c, i), spb * sd * 0.98, T.pad, out, { choir: T.choir, detune: T.detune });
    if (T.bass) for (const [bs, i, len] of T.bass) if (bs === s) INST.bass(t, T.root - 12 + chordTone(T, c, i), len * sd * 0.9, hum(), out);
    if (T.arp && s % T.arp.every === 0) { const k = T.arp.pat[R.arpI++ % T.arp.pat.length]; INST[T.arp.inst || 'pluck'](t, T.root + (T.arp.oct || 0) + chordTone(T, c, k), sd * T.arp.every, (T.arp.vel || 0.8) * hum(), out); }
    if (T.drums && (!T.drumsFromLoop || R.loop >= T.drumsFromLoop)) for (const k in T.drums) if (T.drums[k].indexOf(s) >= 0) DRUM[k](t, (s === 0 ? 1 : 0.8) * hum(), out);
    const melOn = !T.noMel && R.loop > 0 && (!T.melEvery || R.loop % T.melEvery === 1);
    if (melOn && T.mel) for (const [mb, ms, d, len] of T.mel) if (mb === bar && ms === s) INST[T.lead || 'lead'](t, T.root + (T.leadOct || 12) + degSemi(T, d) + (R.loop % 4 === 3 && (T.leadOct || 12) < 24 ? 12 : 0), len * sd * 0.92, 0.9 * hum(), out);
    R.step++; if (R.step >= spb) { R.step = 0; R.bar++; if (R.bar >= T.chords.length) { R.bar = 0; R.loop++; } }
    R.next += sd;
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !cur) return;
    if (cur.next < ctx.currentTime - 0.5) cur.next = ctx.currentTime + 0.05; // 背景分頁回來時避免補拍
    while (cur.next < ctx.currentTime + 0.18) playStep(cur, cur.next);
  }
  function apply() {
    if (!ctx || ctx.state === 'closed') return;
    const name = st.stack.length ? st.stack[st.stack.length - 1] : st.wanted;
    if (!st.music || !name) { if (cur) { endTheme(cur, 1.0); cur = null; } emit(); return; }
    if (cur && cur.name === name) return;
    if (cur) endTheme(cur, 1.2);
    cur = startTheme(name, 1.6); emit();
  }
  function emit() { listeners.forEach(f => { try { f(); } catch (e) { /* noop */ } }); }

  /* ---------- 音效 ---------- */
  function curKey() { const T = cur ? cur.T : THEMES.title; return { T, c: cur ? T.chords[cur.bar % T.chords.length] : 0 }; }
  const SFX = {
    good() { const { T, c } = curKey(); [0, 1, 2, 3].forEach((i, k) => INST.bell(ctx.currentTime + k * 0.09, T.root + 24 + chordTone(T, c, i), 0.5, 0.9, sfxBus)); },
    bad() { const t = ctx.currentTime; [74, 72, 69].forEach((m, k) => { const o = osc('p25', mtof(m), t + k * 0.12), o2 = osc('p25', mtof(m) * 1.03, t + k * 0.12), g = gainEnv(t + k * 0.12, 0.01, 0.2, 0.4, 0.2, 0.2, 0.05); o.connect(g); o2.connect(g); g.connect(sfxBus); o.start(t + k * 0.12); o2.start(t + k * 0.12); stopAll([o, o2], g._end); }); SFX.whoosh(-1); },
    tick() { INST.bell(ctx.currentTime, 93, 0.1, 0.35, sfxBus); },
    hit() { const t = ctx.currentTime; INST.bell(t, 79, 0.3, 0.6, sfxBus); DRUM.tak(t, 0.8, sfxBus); },
    clank() { const t = ctx.currentTime, o = osc('square', 180, t), g = gainEnv(t, 0.001, 0.12, 0.001, 0.03, 0.01, 0.06); o.frequency.exponentialRampToValueAtTime(90, t + 0.12); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.2); },
    boom(amp) { const t = ctx.currentTime, k = Math.min(1, (amp || 2) / 3), n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(80, t + 1.2); const g = gainEnv(t, 0.005, 1.1, 0.001, 0.1, 0.01, 0.5 * k); n.connect(f); f.connect(g); g.connect(sfxBus); n.stop(t + 1.4); DRUM.kick(t, 0.9 * k, sfxBus); },
    zap() { const t = ctx.currentTime, o = osc('square', 1400, t), g = gainEnv(t, 0.002, 0.18, 0.001, 0.05, 0.01, 0.045); o.frequency.exponentialRampToValueAtTime(180, t + 0.22); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3); },
    whoosh(dir) { const t = ctx.currentTime, n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(dir < 0 ? 3000 : 300, t); f.frequency.exponentialRampToValueAtTime(dir < 0 ? 200 : 4000, t + 0.6); const g = gainEnv(t, 0.15, 0.4, 0.001, 0.1, 0.3, 0.12); n.connect(f); f.connect(g); g.connect(sfxBus); n.stop(t + 1); },
    chime() { const { T, c } = curKey(); INST.bell(ctx.currentTime, T.root + 36 + chordTone(T, c, 0), 0.4, 0.5, sfxBus); },
    crackle() { const t = ctx.currentTime, n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200; const g = gainEnv(t, 0.002, 0.3, 0.001, 0.05, 0.01, 0.1); n.connect(f); f.connect(g); g.connect(sfxBus); n.stop(t + 0.4); },
    rumble() { const t = ctx.currentTime, n = noiseSrc(t), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 130; const g = gainEnv(t, 0.3, 0.6, 0.6, 0.8, 1.2, 0.55); n.connect(f); f.connect(g); g.connect(sfxBus); n.stop(t + 2.6); },
    hum() { const t = ctx.currentTime, ns = [220, 330, 441].map(fq => { const o = osc('sine', fq, t); return o; }), g = gainEnv(t, 0.4, 0.5, 0.6, 0.8, 1.0, 0.05); ns.forEach(o => { o.connect(g); o.start(t); }); g.connect(sfxBus); stopAll(ns, g._end); },
    choir() { const { T, c } = curKey(); for (let i = 0; i < 3; i++) INST.pad(ctx.currentTime, T.root + 12 + chordTone(T, c, i), 1.8, 1.4, sfxBus, { choir: 1 }); },
    twinkle() { const { T, c } = curKey(); [0, 2, 3].forEach((i, k) => INST.bell(ctx.currentTime + k * 0.07, T.root + 36 + chordTone(T, c, i), 0.3, 0.45, sfxBus)); },
    shimmer() { const { T, c } = curKey(); for (let k = 0; k < 7; k++) INST.bell(ctx.currentTime + k * 0.11, T.root + 24 + chordTone(T, c, Math.floor(Math.random() * 5)), 0.3, 0.35, sfxBus); },
    glitch() { const t = ctx.currentTime; for (let k = 0; k < 8; k++) { const o = osc('square', 200 + Math.random() * 1800, t + k * 0.06), g = gainEnv(t + k * 0.06, 0.001, 0.04, 0.001, 0.01, 0.01, 0.035); o.connect(g); g.connect(sfxBus); o.start(t + k * 0.06); o.stop(t + k * 0.06 + 0.08); } },
    heart() { const t = ctx.currentTime; DRUM.doum(t, 0.7, sfxBus); DRUM.doum(t + 0.22, 0.5, sfxBus); }
  };
  // 像素演出步驟 → 音效
  function sceneStep(name, a) {
    switch (name) {
      case 'shake': if ((a[0] || 0) >= 2) SFX.boom(a[0]); break;
      case 'flash': SFX.whoosh(1); break;
      case 'beam': SFX.zap(); break;
      case 'burst': if (a[2] && a[2].n >= 20) SFX.crackle(); break;
      case 'ring': SFX.chime(); break;
      case 'dome': SFX.hum(); break;
      case 'ghosts': SFX.choir(); break;
      case 'star': SFX.twinkle(); break;
      case 'threads': SFX.shimmer(); break;
      case 'warp': SFX.whoosh(1); break;
      case 'glitch': SFX.glitch(); break;
      case 'breach': SFX.boom(3); break;
      case 'set': if (a[1] && (a[1].mode === 'rise' || a[1].mode === 'back')) SFX.rumble(); break;
      case 'path': SFX.shimmer(); break;
      case 'aura': SFX.chime(); break;
    }
  }

  window.Music = {
    THEMES,
    unlock() { if (!init()) return; if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); apply(); },
    setTheme(name) { st.wanted = name; apply(); },
    push(name) { st.stack.push(name); apply(); },
    pop() { st.stack.pop(); apply(); },
    rootFor(name) { return THEMES[name] ? THEMES[name].root : 50; },
    setTension(fromName) { const F = THEMES[fromName] || THEMES.title; THEMES.tension.root = F.root; THEMES.tension.scale = F.scale === 'major' ? 'aeolian' : F.scale; },
    setMusic(on) { st.music = !!on; if (ctx) { musicBus.gain.setTargetAtTime(st.music ? 0.6 : 0, ctx.currentTime, 0.2); apply(); } emit(); },
    setSfx(on) { st.sfx = !!on; if (ctx) sfxBus.gain.setTargetAtTime(st.sfx ? 0.85 : 0, ctx.currentTime, 0.05); },
    setVolume(v) { st.vol = Math.max(0, Math.min(1, v)); if (ctx) master.gain.setTargetAtTime(st.vol, ctx.currentTime, 0.05); },
    sfx(name, arg) { if (!ctx || !st.sfx || ctx.state !== 'running' || !SFX[name]) return; try { SFX[name](arg); } catch (e) { /* 音效失敗不影響遊戲 */ } },
    sceneStep(name, args) { if (!ctx || !st.sfx || ctx.state !== 'running') return; try { sceneStep(name, args || []); } catch (e) { /* noop */ } },
    nowPlaying() { return cur && st.music ? THEMES[cur.name].name : ''; },
    playing() { return !!(ctx && cur && st.music && ctx.state === 'running'); },
    onChange(f) { listeners.push(f); },
    state: st,
    async _offline(name, sec) { // 測試用：離線渲染一段主題
      const saved = { ctx, master, musicBus, sfxBus, verb, noise, pul25, pul12, cur };
      const oc = new OfflineAudioContext(2, Math.floor(44100 * sec), 44100); oc._offline = true; build(oc);
      const R = startTheme(name, 0.5); while (R.next < sec - 0.2) playStep(R, R.next);
      const buf = await oc.startRendering();
      ({ ctx, master, musicBus, sfxBus, verb, noise, pul25, pul12, cur } = saved);
      return buf;
    }
  };
})();
