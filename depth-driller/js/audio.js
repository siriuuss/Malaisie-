/* All sounds and music are synthesized with WebAudio: no audio files to download. */
(function () {
  'use strict';

  const SFX = {
    ctx: null, master: null, sfxGain: null, musicGain: null, noiseBuf: null,
    userMuted: false, sdkMuted: false, adMuted: false, hidden: false,
    rumble: null, musicTimer: null, nextNoteTime: 0, step: 0
  };

  SFX.ensure = function () {
    if (SFX.ctx) { if (SFX.ctx.state !== 'running') SFX.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { SFX.ctx = new AC(); } catch (e) { return; }
    const c = SFX.ctx;
    SFX.master = c.createGain(); SFX.master.gain.value = 0; SFX.master.connect(c.destination);
    SFX.sfxGain = c.createGain(); SFX.sfxGain.gain.value = 0.5; SFX.sfxGain.connect(SFX.master);
    SFX.musicGain = c.createGain(); SFX.musicGain.gain.value = 0.14;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    const delay = c.createDelay(1.0); delay.delayTime.value = 0.42;
    const fb = c.createGain(); fb.gain.value = 0.28;
    SFX.musicGain.connect(lp); lp.connect(SFX.master); lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(SFX.master);
    const len = c.sampleRate * 1.0;
    SFX.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = SFX.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SFX.apply(true);
    SFX.startMusic();
  };

  SFX.isMuted = () => SFX.userMuted || SFX.sdkMuted || SFX.adMuted || SFX.hidden;
  SFX.apply = function (instant) {
    if (!SFX.ctx) return;
    const target = SFX.isMuted() ? 0 : 1;
    const g = SFX.master.gain, now = SFX.ctx.currentTime;
    g.cancelScheduledValues(now);
    if (instant) g.setValueAtTime(target, now); else g.setTargetAtTime(target, now, 0.06);
  };
  SFX.setUserMuted = (m) => { SFX.userMuted = !!m; SFX.apply(); };
  SFX.setSdkMuted = (m) => { SFX.sdkMuted = !!m; SFX.apply(); };
  SFX.setAdMuted = (m) => { SFX.adMuted = !!m; SFX.apply(true); };
  SFX.setHidden = (h) => { SFX.hidden = !!h; SFX.apply(true); };

  const canPlay = () => SFX.ctx && SFX.ctx.state === 'running' && !SFX.isMuted();

  function tone(freq, dur, o) {
    o = o || {};
    if (!canPlay()) return;
    const c = SFX.ctx, t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol !== undefined ? o.vol : 0.3, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(SFX.sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, o) {
    o = o || {};
    if (!canPlay()) return;
    const c = SFX.ctx, t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource(); src.buffer = SFX.noiseBuf;
    const f = c.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(o.vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(SFX.sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  /* Continuous drill rumble while digging */
  SFX.startRumble = function () {
    if (!SFX.ctx || SFX.rumble) return;
    const c = SFX.ctx;
    const src = c.createBufferSource(); src.buffer = SFX.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 180; f.Q.value = 0.8;
    const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 55;
    const og = c.createGain(); og.gain.value = 0.05;
    const g = c.createGain(); g.gain.value = 0.0001;
    src.connect(f); f.connect(g); osc.connect(og); og.connect(g); g.connect(SFX.sfxGain);
    src.start(); osc.start();
    g.gain.setTargetAtTime(0.35, c.currentTime, 0.2);
    SFX.rumble = { src, osc, f, g };
  };
  SFX.setRumble = function (speedK) {
    if (!SFX.rumble) return;
    const now = SFX.ctx.currentTime;
    SFX.rumble.f.frequency.setTargetAtTime(150 + speedK * 260, now, 0.2);
    SFX.rumble.osc.frequency.setTargetAtTime(45 + speedK * 40, now, 0.2);
  };
  SFX.stopRumble = function () {
    if (!SFX.rumble) return;
    const r = SFX.rumble, now = SFX.ctx.currentTime;
    r.g.gain.setTargetAtTime(0.0001, now, 0.15);
    setTimeout(() => { try { r.src.stop(); r.osc.stop(); } catch (e) {} }, 800);
    SFX.rumble = null;
  };

  SFX.gem = function (tier) {
    const f = 700 * Math.pow(2, tier * 3 / 12);
    tone(f, 0.12, { type: 'triangle', vol: 0.16 });
    tone(f * 1.5, 0.16, { type: 'sine', vol: 0.12, delay: 0.05 });
  };
  SFX.breakRock = function () {
    noise(0.35, { freq: 900, to: 150, vol: 0.5 });
    tone(120, 0.25, { type: 'square', to: 60, vol: 0.08 });
  };
  SFX.hit = function () {
    tone(90, 0.3, { type: 'sawtooth', to: 40, vol: 0.25 });
    noise(0.25, { freq: 500, to: 100, vol: 0.4 });
  };
  SFX.sizzle = function () { noise(0.3, { filter: 'highpass', freq: 3000, vol: 0.12 }); };
  SFX.fuel = function () { tone(300, 0.3, { type: 'triangle', to: 900, vol: 0.18 }); };
  SFX.warn = function () { tone(880, 0.08, { type: 'square', vol: 0.06 }); };
  SFX.sputter = function () {
    for (let i = 0; i < 4; i++) noise(0.12, { freq: 400, vol: 0.3, delay: i * 0.18 });
    tone(110, 0.8, { type: 'sawtooth', to: 30, vol: 0.12 });
  };
  SFX.explode = function () {
    noise(1.0, { freq: 1800, to: 80, vol: 0.55 });
    tone(160, 0.8, { type: 'sawtooth', to: 30, vol: 0.2 });
  };
  SFX.click = function () { tone(620, 0.05, { type: 'triangle', vol: 0.12 }); };
  SFX.buy = function () { [523, 659, 784].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.15, delay: i * 0.06 })); };
  SFX.coins = function () { for (let i = 0; i < 8; i++) tone(1200 + Math.random() * 800, 0.1, { type: 'square', vol: 0.04, delay: i * 0.05 }); };
  SFX.layer = function () { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.14, delay: i * 0.09 })); };
  SFX.victory = function () { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.16, delay: i * 0.12 })); };

  /* Generative music: slow, warm arpeggios */
  const CHORDS = [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [48, 55, 60, 64, 67], [45, 52, 57, 60, 64]];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  SFX.startMusic = function () {
    if (SFX.musicTimer) return;
    SFX.nextNoteTime = SFX.ctx.currentTime + 0.1;
    SFX.musicTimer = setInterval(() => {
      const c = SFX.ctx;
      if (!c || c.state !== 'running') return;
      const beat = 0.3;
      while (SFX.nextNoteTime < c.currentTime + 0.3) {
        const t = SFX.nextNoteTime, chord = CHORDS[Math.floor(SFX.step / 16) % CHORDS.length], s = SFX.step % 16;
        if (s === 0) note(midi(chord[0] - 12), t, beat * 15, 'sine', 0.5);
        if (s % 2 === 0 && Math.random() < 0.75) note(midi(chord[[0, 2, 1, 3, 2, 4, 3, 1][(s / 2) % 8]] + 12), t, beat * 1.5, 'triangle', 0.15);
        SFX.step++; SFX.nextNoteTime += beat;
      }
    }, 100);
  };
  function note(freq, t0, dur, type, vol) {
    const c = SFX.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(SFX.musicGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  window.SFX = SFX;
})();
