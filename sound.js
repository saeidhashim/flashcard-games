/* sound.js — Flashcard GP sounds: all synthesized with WebAudio, zero assets.
   Engine hum, drift screech, countdown, correct/wrong, boost whoosh, fanfare.
   M toggles mute (persisted). Audio unlocks on the first user gesture. */
(function () {
  let ctx = null, master = null, engine = null, screechNode = null;
  let muted = localStorage.getItem('fcg_muted') === '1';
  let unlocked = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function unlock() {
    if (unlocked) return;
    if (!ensure()) return;
    unlocked = true;
    startEngine();
    startScreech();
  }

  function setMuted(m) {
    muted = m;
    localStorage.setItem('fcg_muted', m ? '1' : '0');
    if (master) master.gain.value = m ? 0 : 0.55;
  }

  // ----- engine: two detuned saws through a lowpass, pitch follows speed -----
  function startEngine() {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 2;
    const g = ctx.createGain(); g.gain.value = 0;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master);
    o1.start(); o2.start();
    engine = { o1, o2, lp, g };
  }

  // ----- drift screech: filtered noise, gain driven per frame -----
  function startScreech() {
    const len = ctx.sampleRate * 1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 3;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start();
    screechNode = { g };
  }

  // per-frame: speedRatio 0..1+, throttle 0/1, drift 0..1
  // 5-gear box: rpm sweeps inside each gear's speed band, steps down on upshift
  const GEAR_TOP = [0.32, 0.55, 0.74, 0.88, 1.0];
  function engineTick(speedRatio, throttle, drift) {
    if (!unlocked || muted) return;
    if (engine) {
      let g = 1; while (g < 5 && speedRatio > GEAR_TOP[g - 1]) g++;
      const lo = g === 1 ? 0 : GEAR_TOP[g - 2], hi = GEAR_TOP[g - 1];
      const pos = hi === lo ? 1 : (speedRatio - lo) / (hi - lo);
      const rpm = 0.25 + Math.max(0, Math.min(1, pos)) * 0.75;
      const f = 55 + 195 * rpm;
      const t = ctx.currentTime;
      engine.o1.frequency.setTargetAtTime(f, t, 0.05);
      engine.o2.frequency.setTargetAtTime(f * 0.5 + 2, t, 0.05);
      engine.lp.frequency.setTargetAtTime(320 + rpm * 900 + (throttle ? 250 : 0), t, 0.08);
      engine.g.gain.setTargetAtTime(0.05 + (throttle ? 0.05 : 0.015) + rpm * 0.04, t, 0.08);
    }
    if (screechNode) {
      screechNode.g.gain.setTargetAtTime(Math.min(0.16, drift * 0.2), ctx.currentTime, 0.05);
    }
  }

  // ----- one-shots -----
  function tone(freq, dur, type, vol, when, slideTo) {
    if (!unlocked || muted) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.25, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, freqFrom, freqTo) {
    if (!unlocked || muted) return;
    const t = ctx.currentTime;
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(freqFrom, t);
    bp.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t);
  }

  // ---------- race-day atmosphere: crowd ambience + commentator ----------
  let crowdSrc = null, crowdGain = null, crowdLFO = null, commentOn = false;
  function crowdStart() {
    if (!unlocked || muted || crowdSrc) return;
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 850;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.23;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.02;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(); lfo.start();
    crowdSrc = src; crowdGain = g; crowdLFO = lfo; commentOn = true;
  }
  function crowdStop() {
    if (!crowdSrc) return;
    try { crowdSrc.stop(); crowdLFO.stop(); } catch (e) {}
    crowdSrc = null; crowdGain = null; crowdLFO = null; commentOn = false;
  }
  function crowdCheer(big) {
    if (!crowdSrc) return;
    noiseBurst(big ? 1.6 : 0.9, big ? 0.5 : 0.3, 700, 1400);
    if (crowdGain) {
      crowdGain.gain.setTargetAtTime(0.14, ctx.currentTime, 0.1);
      crowdGain.gain.setTargetAtTime(0.05, ctx.currentTime + 0.9, 0.6);
    }
  }
  // commentator voice: pick the liveliest English voice the device has,
  // then push rate and pitch up for broadcast energy
  let voicePick = null;
  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = window.speechSynthesis.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang));
    if (!vs.length) return;
    const score = v => {
      const n = (v.name || '').toLowerCase(); let s = 0;
      if (/natural|neural|online/.test(n)) s += 4;
      if (/google/.test(n)) s += 3;
      if (/aria|guy|andrew|brian|samantha|zira|male/.test(n)) s += 1;
      if (v.default) s += 1;
      return s;
    };
    voicePick = vs.slice().sort((a, b) => score(b) - score(a))[0];
  }
  if (window.speechSynthesis) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }
  function comment(text) {
    if (!commentOn || muted || !window.speechSynthesis) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      if (voicePick) u.voice = voicePick;
      u.rate = 1.22; u.pitch = 1.15; u.volume = 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // Recorded studio commentary clips (voice/<id>.mp3). Falls back to the
  // browser voice for any clip that is missing, so nothing ever goes silent.
  const clipCache = {}; // id -> Audio | 'missing'
  let clipJson = null, clipJsonTried = false;
  function b64BlobUrl(b64) {
    const bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
    for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([u8], { type: 'audio/mpeg' }));
  }
  function loadClipJson() {
    if (clipJsonTried) return;
    clipJsonTried = true;
    clipJson = {};
    ['voice1.json', 'voice2.json', 'voice3.json'].forEach(u =>
      fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); })
        .then(j => { Object.assign(clipJson, j); }).catch(() => {}));
  }
  loadClipJson();
  function commentClip(id, text) {
    if (!commentOn || muted) return;
    loadClipJson();
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    let a = clipCache[id];
    if (a === 'missing') {
      if (clipJson && clipJson[id]) { delete clipCache[id]; a = undefined; }
      else { comment(text); return; }
    }
    if (!a) {
      let src = 'voice/' + id + '.mp3';
      if (clipJson && clipJson[id]) { try { src = b64BlobUrl(clipJson[id]); } catch (e) {} }
      a = new Audio(src);
      a.onerror = () => { clipCache[id] = 'missing'; };
      clipCache[id] = a;
    }
    try {
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { comment(text); }
  }

  const S = {
    unlock,
    crowdStart, crowdStop, crowdCheer, comment, commentClip,
    engineTick,
    isMuted: () => muted,
    toggleMute: () => { setMuted(!muted); return muted; },
    countTick: () => tone(440, 0.12, 'square', 0.22),
    countGo: () => { tone(660, 0.3, 'square', 0.28); tone(880, 0.42, 'square', 0.2, 0.06); },
    correct: (streak) => {
      const base = 520 * Math.pow(1.12, Math.min(streak || 0, 6));
      tone(base, 0.12, 'triangle', 0.3);
      tone(base * 1.5, 0.22, 'triangle', 0.3, 0.09);
    },
    wrong: () => tone(150, 0.32, 'sawtooth', 0.26, 0, 82),
    boost: () => noiseBurst(0.55, 0.4, 300, 2600),
    wall: () => { noiseBurst(0.16, 0.3, 1500, 350); tone(95, 0.14, 'sine', 0.4); },
    blast: () => { noiseBurst(0.5, 0.55, 160, 45); tone(72, 0.55, 'sine', 0.5, 0, 30); noiseBurst(0.9, 0.2, 900, 120); },
    lap: () => { tone(587, 0.1, 'square', 0.2); tone(880, 0.18, 'square', 0.2, 0.08); },
    overtake: () => tone(740, 0.09, 'triangle', 0.18),
    fanfare: () => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.3, i * 0.13));
    },
    click: () => tone(660, 0.05, 'square', 0.12)
  };

  window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'm') S.toggleMute();
  });

  window.FCG_sound = S;
})();
