/* Thin, defensive wrapper around the CrazyGames HTML5 SDK v3.
   The game works the same when the SDK is missing (e.g. opened from disk or another host):
   ads are simply hidden and progress is saved in localStorage instead. */
(function () {
  'use strict';

  const CG = {
    sdk: null,
    env: 'none',            // 'crazygames' | 'local' | 'disabled' | 'none'
    adblock: false,
    adsUnavailable: false,  // set when the SDK answers 'adsDisabled' (Basic Launch, kids mode...)
    adPlaying: false,
    inGameplay: false,
    settings: { muteAudio: false },
    onSettings: null,       // (settings) => void
    onAdAudio: null,        // (adIsPlaying:boolean) => void
    dataBroken: false
  };

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
    ]);
  }

  CG.init = async function () {
    const g = window.CrazyGames && window.CrazyGames.SDK;
    if (!g) return;
    try {
      await withTimeout(g.init(), 8000);
    } catch (e) {
      console.warn('[CrazyGames] SDK init failed:', e);
      return;
    }
    CG.env = g.environment || 'crazygames';
    if (CG.env === 'disabled') return;
    CG.sdk = g;

    try {
      if (g.game.settings) CG.settings = Object.assign({}, g.game.settings);
      g.game.addSettingsChangeListener((s) => {
        CG.settings = Object.assign({}, s);
        if (CG.onSettings) CG.onSettings(CG.settings);
      });
    } catch (e) { /* older SDK: no settings */ }

    try {
      CG.adblock = !!(await withTimeout(g.ad.hasAdblock(), 4000));
    } catch (e) { CG.adblock = false; }
  };

  CG.systemInfo = function () {
    try { return (CG.sdk && CG.sdk.user && CG.sdk.user.systemInfo) || null; } catch (e) { return null; }
  };

  /* ---------- Game events ---------- */
  CG.loadingStart = function () { try { CG.sdk && CG.sdk.game.loadingStart(); } catch (e) {} };
  CG.loadingStop = function () { try { CG.sdk && CG.sdk.game.loadingStop(); } catch (e) {} };

  CG.gameplayStart = function () {
    if (CG.inGameplay) return;
    CG.inGameplay = true;
    try { CG.sdk && CG.sdk.game.gameplayStart(); } catch (e) {}
  };
  CG.gameplayStop = function () {
    if (!CG.inGameplay) return;
    CG.inGameplay = false;
    try { CG.sdk && CG.sdk.game.gameplayStop(); } catch (e) {}
  };
  CG.happytime = function () { try { CG.sdk && CG.sdk.game.happytime(); } catch (e) {} };

  /* ---------- Save data (Data module, localStorage fallback) ---------- */
  function useSdkData() { return !!(CG.sdk && CG.sdk.data) && !CG.dataBroken; }

  CG.getItem = function (key) {
    if (useSdkData()) {
      try { return CG.sdk.data.getItem(key); } catch (e) { CG.dataBroken = true; console.warn('[CrazyGames] data module:', e); }
    }
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  };
  CG.setItem = function (key, value) {
    if (useSdkData()) {
      try { CG.sdk.data.setItem(key, value); return; } catch (e) { CG.dataBroken = true; console.warn('[CrazyGames] data module:', e); }
    }
    try { window.localStorage.setItem(key, value); } catch (e) {}
  };

  /* ---------- Video ads ---------- */
  CG.canRewarded = function () { return !!CG.sdk && !CG.adsUnavailable && !CG.adblock; };
  CG.canMidgame = function () { return !!CG.sdk && !CG.adsUnavailable; };

  /* Resolves {ok:true} when the ad finished, {ok:false, code} otherwise.
     Never rejects, so the game always continues. */
  CG.requestAd = function (type) {
    return new Promise((resolve) => {
      if (!CG.sdk) { resolve({ ok: false, code: 'noSdk' }); return; }
      let done = false;
      let started = false;
      const finish = (result) => {
        if (done) return;
        done = true;
        CG.adPlaying = false;
        if (CG.onAdAudio) CG.onAdAudio(false);
        resolve(result);
      };
      // Safety net: if nothing at all happens, never leave the player stuck.
      setTimeout(() => { if (!started) finish({ ok: false, code: 'timeout' }); }, 25000);
      try {
        CG.sdk.ad.requestAd(type, {
          adStarted: () => {
            started = true;
            CG.adPlaying = true;
            if (CG.onAdAudio) CG.onAdAudio(true);
          },
          adFinished: () => finish({ ok: true }),
          adError: (err) => {
            const code = (err && err.code) || 'other';
            if (code === 'adsDisabled' || code === 'adsDisabledBasicLaunch') CG.adsUnavailable = true;
            if (code === 'adblock') CG.adblock = true;
            finish({ ok: false, code });
          }
        });
      } catch (e) {
        finish({ ok: false, code: 'other' });
      }
    });
  };

  window.CG = CG;
})();
