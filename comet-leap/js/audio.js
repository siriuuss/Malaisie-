/* All sounds and music are synthesized with WebAudio: no audio files to download. */
(function () {
  'use strict';

  const SFX = {
    ctx: null,
    master: null,
    sfxGain: null,
    musicGain: null,
    noiseBuf: null,
    userMuted: false,
    sdkMuted: false,
    adMuted: false,
    hidden: false,
    musicTimer: null,
    nextNoteTime: 0,
    step: 0,
    lastCoinT: 0,
    coinStreak: 0
  };

  SFX.ensure = function () {
    if (SFX.ctx) {
      if (SFX.ctx.state !== 'running') SFX.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { SFX.ctx = new AC(); } catch (e) { return; }
    const c = SFX.ctx;
    SFX.master = c.createGain();
    SFX.master.gain.value = 0;
    SFX.master.connect(c.destination);
    SFX.sfxGain = c.createGain();
    SFX.sfxGain.gain.value = 0.55;
    SFX.sfxGain.connect(SFX.master);

    // Music bus with a soft echo
    SFX.musicGain = c.createGain();
    SFX.musicGain.gain.value = 0.16;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1800;
    const delay = c.createDelay(1.0); delay.delayTime.value = 0.36;
    const fb = c.createGain(); fb.gain.value = 0.32;
    SFX.musicGain.connect(lp);
    lp.connect(SFX.master);
    lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(SFX.master);

    const len = c.sampleRate * 0.6;
    SFX.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = SFX.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    SFX.apply(true);
    SFX.startMusic();
  };

  SFX.isMuted = function () {
    return SFX.userMuted || SFX.sdkMuted || SFX.adMuted || SFX.hidden;
  };

  SFX.apply = function (instant) {
    if (!SFX.ctx) return;
    const target = SFX.isMuted() ? 0 : 1;
    const g = SFX.master.gain;
    const now = SFX.ctx.currentTime;
    g.cancelScheduledValues(now);
    if (instant) g.setValueAtTime(target, now);
    else g.setTargetAtTime(target, now, 0.06);
  };

  SFX.setUserMuted = function (m) { SFX.userMuted = !!m; SFX.apply(); };
  SFX.setSdkMuted = function (m) { SFX.sdkMuted = !!m; SFX.apply(); };
  SFX.setAdMuted = function (m) { SFX.adMuted = !!m; SFX.apply(true); };
  SFX.setHidden = function (h) { SFX.hidden = !!h; SFX.apply(true); };

  function canPlay() { return SFX.ctx && SFX.ctx.state === 'running' && !SFX.isMuted(); }

  function tone(freq, dur, opts) {
    if (!canPlay()) return;
    const o = opts || {};
    const c = SFX.ctx;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    const vol = o.vol !== undefined ? o.vol : 0.3;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.bus || SFX.sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, opts) {
    if (!canPlay()) return;
    const o = opts || {};
    const c = SFX.ctx;
    const t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = SFX.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(o.vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(SFX.sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  SFX.leap = function () {
    tone(320, 0.18, { type: 'triangle', to: 760, vol: 0.22 });
    noise(0.12, { filter: 'bandpass', freq: 2500, to: 5000, vol: 0.08 });
  };
  SFX.capture = function (gain) {
    const base = 520 + Math.min(gain - 1, 4) * 90;
    tone(base, 0.16, { type: 'sine', vol: 0.25 });
    tone(base * 1.5, 0.22, { type: 'sine', vol: 0.18, delay: 0.06 });
    if (gain > 1) tone(base * 2, 0.3, { type: 'triangle', vol: 0.14, delay: 0.13 });
  };
  SFX.softCapture = function () { tone(400, 0.12, { type: 'sine', vol: 0.15 }); };
  SFX.coin = function (big) {
    if (!SFX.ctx) return;
    const now = SFX.ctx.currentTime;
    SFX.coinStreak = now - SFX.lastCoinT < 0.5 ? Math.min(SFX.coinStreak + 1, 10) : 0;
    SFX.lastCoinT = now;
    const f = 880 * Math.pow(2, (SFX.coinStreak * 2) / 12);
    tone(f, 0.12, { type: 'square', vol: 0.07 });
    tone(f * 1.5, 0.14, { type: 'sine', vol: 0.12, delay: 0.04 });
    if (big) { tone(f * 2, 0.35, { type: 'triangle', vol: 0.14, delay: 0.09 }); }
  };
  SFX.death = function () {
    tone(300, 0.6, { type: 'sawtooth', to: 50, vol: 0.18 });
    noise(0.7, { freq: 1800, to: 120, vol: 0.35 });
  };
  SFX.warn = function () { tone(240, 0.08, { type: 'square', vol: 0.05 }); };
  SFX.click = function () { tone(660, 0.06, { type: 'triangle', vol: 0.12 }); };
  SFX.buy = function () {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.16, delay: i * 0.07 }));
  };
  SFX.revive = function () {
    tone(260, 0.5, { type: 'sine', to: 1040, vol: 0.2 });
    tone(390, 0.5, { type: 'triangle', to: 1560, vol: 0.1, delay: 0.05 });
  };
  SFX.record = function () {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.15, delay: i * 0.09 }));
  };

  /* ---------- Generative ambient music (pentatonic arpeggios) ---------- */
  const CHORDS = [
    [57, 60, 64, 67, 72], // Am7-ish
    [53, 57, 60, 64, 69], // Fmaj7
    [55, 59, 62, 67, 71], // G
    [52, 55, 59, 64, 67]  // Em
  ];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  SFX.startMusic = function () {
    if (SFX.musicTimer) return;
    SFX.nextNoteTime = SFX.ctx.currentTime + 0.1;
    SFX.musicTimer = setInterval(scheduleMusic, 100);
  };

  function scheduleMusic() {
    const c = SFX.ctx;
    if (!c || c.state !== 'running') return;
    const beat = 0.27;
    while (SFX.nextNoteTime < c.currentTime + 0.3) {
      const t = SFX.nextNoteTime;
      const bar = Math.floor(SFX.step / 16) % CHORDS.length;
      const chord = CHORDS[bar];
      const s = SFX.step % 16;
      if (s === 0) musicNote(midi(chord[0] - 12), t, beat * 15, 'sine', 0.5);
      if (s % 2 === 0 && Math.random() < 0.8) {
        const idx = [0, 2, 1, 3, 2, 4, 3, 1][(s / 2) % 8];
        musicNote(midi(chord[idx] + 12), t, beat * 1.6, 'triangle', 0.16);
      }
      if (s === 8 && Math.random() < 0.5) musicNote(midi(chord[4] + 12), t, beat * 6, 'sine', 0.12);
      SFX.step++;
      SFX.nextNoteTime += beat;
    }
  }

  function musicNote(freq, t0, dur, type, vol) {
    const c = SFX.ctx;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(SFX.musicGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  window.SFX = SFX;
})();
