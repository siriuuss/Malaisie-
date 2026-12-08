/* Depth Driller: steer a drill toward the planet's core, collect gems, upgrade it in the garage.
   Easy to upgrade, hard to reach the core (5000 m). */
(function () {
  'use strict';

  const t = (k, v) => I18N.t(k, v);
  const TAU = Math.PI * 2;
  const STEP = 1 / 120;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- Design constants ---------- */
  const PX = 10;                 // world pixels per metre
  const FIELD_W = 600;           // width of the diggable field (world px)
  const GOAL = 5000;             // metres to the core
  const TIP_R = 20;
  const DOUBLE_COOLDOWN = 120;
  const STEER_LIMIT = FIELD_W / 2 - 34;

  const ORES = [
    { v: 1, c: '#e8894a', hi: '#ffd0a8' },   // copper
    { v: 3, c: '#cfdbe8', hi: '#ffffff' },   // silver
    { v: 6, c: '#ffc928', hi: '#fff4b0' },   // gold
    { v: 12, c: '#2fe089', hi: '#c8ffe3' },  // emerald
    { v: 18, c: '#ff3b5c', hi: '#ffc2cd' },  // ruby
    { v: 30, c: '#7ff0ff', hi: '#ffffff' }   // diamond
  ];
  const LAYERS = [
    { start: 0, resist: 1.0, ores: [0], tier: 1, c: ['#8a5a33', '#6b4226', '#a87346'], lava: false },
    { start: 300, resist: 0.85, ores: [0, 1], tier: 2, c: ['#a05b3c', '#7a412a', '#c27a55'], lava: false },
    { start: 1000, resist: 0.7, ores: [1, 2], tier: 3, c: ['#6d717c', '#50545e', '#8f939e'], lava: false },
    { start: 2000, resist: 0.56, ores: [2, 3], tier: 4, c: ['#3c4357', '#2a2f3f', '#59617a'], lava: true },
    { start: 3200, resist: 0.42, ores: [3, 4], tier: 5, c: ['#4a1d17', '#32110d', '#7a2e1f'], lava: true },
    { start: 4500, resist: 0.33, ores: [4, 5], tier: 6, c: ['#6e2b0d', '#4a1a05', '#a8501a'], lava: true }
  ];
  const ROCK_COLORS = ['#8b7d6b', '#9a8a7c', '#7d8696', '#5b6175', '#463a52', '#2e2436', '#22202e'];
  const BIT_COLORS = ['#9aa3ad', '#c9d1d9', '#e0ad46', '#eef0ff', '#ff7a45', '#7ff0ff', '#c59bff'];

  /* Upgrades: cost = base * growth^level (or a fixed list). Tuned with an economy simulation:
     early levels are cheap, the core needs many runs. */
  const UP = {
    fuel:    { base: 10, g: 1.5, max: 30, eff: (l) => (14 + 3 * l) + ' s' },
    speed:   { base: 12, g: 1.52, max: 30, eff: (l) => (8 + 1.2 * l).toFixed(1) + ' m/s' },
    hull:    { base: 15, g: 1.6, max: 15, eff: (l) => String(3 + l) },
    power:   { list: [40, 400, 2500, 12000, 45000, 150000], max: 6, eff: (l) => t('tier', { n: l }) },
    cooling: { list: [2000, 9000, 30000, 80000, 200000], max: 5, unlock: 1800, eff: (l) => '-' + (18 * l) + '%' },
    magnet:  { base: 20, g: 1.7, max: 10, eff: (l) => (2.5 * l).toFixed(1) + ' m' },
    value:   { base: 25, g: 1.62, max: 25, eff: (l) => '+' + (15 * l) + '%' },
    steer:   { base: 8, g: 1.7, max: 8, eff: (l) => '+' + (17 * l) + '%' }
  };
  const UP_ORDER = ['fuel', 'speed', 'hull', 'power', 'value', 'magnet', 'steer', 'cooling'];
  const UP_ICON = {
    fuel: '<path d="M7 5h7l3 3v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="#ff5a3a"/><path d="M9 3h4v2H9z" fill="#ccc"/><path d="M12 9l-3 5h2.5l-1 4 3.5-5.5H11.5z" fill="#ffe14d"/>',
    speed: '<circle cx="12" cy="13" r="8" fill="#3a2a20" stroke="#ffb52e" stroke-width="2"/><path d="M12 13l4-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="13" r="1.8" fill="#ffb52e"/>',
    hull: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="#2fd27a"/><path d="M12 5l5 2v4c0 3.4-2.2 6.2-5 7.6z" fill="#8dffb9"/>',
    power: '<path d="M5 4h14l-7 17z" fill="#c9d1d9"/><path d="M8 8l8 2M9.5 12l5 1.3" stroke="#6a737d" stroke-width="1.6"/>',
    cooling: '<path d="M12 2v20M3.5 7l17 10M3.5 17l17-10" stroke="#8fe3ff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="#fff"/>',
    magnet: '<path d="M5 3h5v9a2 2 0 0 0 4 0V3h5v9a7 7 0 0 1-14 0z" fill="#ff4d5e"/><path d="M5 3h5v3H5zM14 3h5v3h-5z" fill="#e9eef5"/>',
    value: '<path d="M6 4h12l4 5-10 12L2 9z" fill="#2fe089"/><path d="M6 4l6 17L18 4M2 9h20" stroke="#c8ffe3" stroke-width="1.3" fill="none"/>',
    steer: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#ffcc33" stroke-width="2.6"/><circle cx="12" cy="12" r="2.4" fill="#ffcc33"/><path d="M3.5 12h6M14.5 12h6M12 14.5v6" stroke="#ffcc33" stroke-width="2.4"/>'
  };

  const DAILY_MULT = [1, 1.2, 1.4, 1.7, 2, 2.5, 3];

  /* ---------- DOM ---------- */
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const hud = $('hud'), hudCoins = $('hud-coins'), hudDepth = $('hud-depth'), hudLayer = $('hud-layer');
  const barFuel = $('bar-fuel'), barHull = $('bar-hull');
  const hint = $('hint'), overlay = $('overlay'), panel = $('panel'), blocker = $('blocker'), toastEl = $('toast');
  const btnMute = $('btn-mute'), btnPause = $('btn-pause');

  const ICON = {
    coin: '<svg class="ico coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" stroke="#7a4a00" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    video: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h9A2.5 2.5 0 0 1 17 6.5v2.1l4-2.6v12l-4-2.6v2.1a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 17.5z"/></svg>',
    gift: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h18v4H3zM5 13h14v8H5z"/><path d="M12 9v12" stroke="#6a4019" stroke-width="2"/><path d="M12 9C9 9 7 4 9.5 4S12 9 12 9zm0 0c3 0 5-5 2.5-5S12 9 12 9z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    drill: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 2h12v9H6z"/><path d="M7 11h10l-5 11z"/></svg>',
    garage: '<svg class="ico" viewBox="0 0 24 24"><path d="M2 10l10-7 10 7v11H2z"/><path d="M6 13h12v8H6z" fill="#6a4019"/><path d="M6 15.5h12M6 18h12" stroke="currentColor" stroke-width="1.2"/></svg>',
    pause: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    play: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    soundOn: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    soundOff: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    stop: '<svg class="ico" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
  };

  /* ---------- Save ---------- */
  const SAVE_KEY = 'depthdriller_save_v1';
  const DEFAULT_SAVE = {
    coins: 0, best: 0, runs: 0, coreReached: false, maxLayer: 0, lastDaily: '', streak: 0, muted: false,
    garageHint: false, rockHint: false,
    up: { fuel: 0, speed: 0, hull: 0, power: 0, cooling: 0, magnet: 0, value: 0, steer: 0 }
  };
  let save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
  function loadSave() {
    const raw = CG.getItem(SAVE_KEY);
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      save = Object.assign({}, DEFAULT_SAVE, d);
      save.up = Object.assign({}, DEFAULT_SAVE.up, d.up || {});
    } catch (e) { /* keep defaults */ }
  }
  let saveTimer = null;
  function persist(now) {
    if (now) { clearTimeout(saveTimer); saveTimer = null; CG.setItem(SAVE_KEY, JSON.stringify(save)); return; }
    if (saveTimer) return;
    saveTimer = setTimeout(() => { saveTimer = null; CG.setItem(SAVE_KEY, JSON.stringify(save)); }, 600);
  }

  /* ---------- Derived stats ---------- */
  const L = (k) => save.up[k];
  const maxFuel = () => 14 + 3 * L('fuel');
  const baseSpeed = () => 8 + 1.2 * L('speed');
  const maxHull = () => 3 + L('hull');
  const steerSpeed = () => 300 * (1 + 0.17 * L('steer'));
  const valueMult = () => 1 + 0.15 * L('value');
  const magnetR = () => 25 * L('magnet');
  const lavaDps = () => 2 * (1 - 0.18 * L('cooling'));
  function upCost(k) {
    const u = UP[k], l = L(k);
    if (l >= u.max) return null;
    if (u.list) return u.list[l];
    const raw = u.base * Math.pow(u.g, l);
    const mag = raw > 10000 ? 100 : raw > 1000 ? 10 : 1;
    return Math.round(raw / mag) * mag;
  }
  function layerAt(m) {
    let i = 0;
    for (let k = 0; k < LAYERS.length; k++) if (m >= LAYERS[k].start) i = k;
    return i;
  }
  function fmt(n) {
    n = Math.floor(n);
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M';
    if (n >= 1e5) return Math.round(n / 1000) + 'k';
    return n.toLocaleString('en-US');
  }

  /* ---------- View ---------- */
  let W = 0, H = 0, DPR = 1, zoom = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    zoom = Math.min(W / 640, H / 880);
  }

  /* ---------- Textures ---------- */
  const tiles = [];
  function buildTiles() {
    LAYERS.forEach((ly, i) => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = ly.c[0]; g.fillRect(0, 0, 256, 256);
      // strata
      for (let s = 0; s < 4; s++) {
        g.strokeStyle = ly.c[1]; g.globalAlpha = 0.35; g.lineWidth = rand(3, 8);
        g.beginPath();
        const y0 = rand(0, 256);
        for (let x = 0; x <= 256; x += 16) g.lineTo(x, y0 + Math.sin(x / 40 + s) * 6);
        g.stroke();
      }
      g.globalAlpha = 1;
      // pebbles and specks (wrapped so the tile repeats seamlessly)
      for (let p = 0; p < 140; p++) {
        const x = rand(0, 256), y = rand(0, 256), r = rand(0.8, p < 20 ? 6 : 2.2);
        g.fillStyle = Math.random() < 0.5 ? ly.c[1] : ly.c[2];
        g.globalAlpha = rand(0.4, 0.9);
        for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
          g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.75, 0, 0, TAU); g.fill();
        }
      }
      g.globalAlpha = 1;
      if (i >= 4) {
        // glowing magma veins
        g.strokeStyle = i === 5 ? '#ffb347' : '#ff6a2a'; g.lineWidth = 2; g.globalAlpha = 0.55;
        for (let v = 0; v < 5; v++) {
          g.beginPath();
          let x = rand(0, 256), y = rand(0, 256);
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) { x += rand(-30, 30); y += rand(-30, 30); g.lineTo(x, y); }
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      tiles[i] = c;
    });
  }

  const glowCache = new Map();
  function glow(color) {
    let c = glowCache.get(color);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, hexA(color, 0.9)); grd.addColorStop(0.3, hexA(color, 0.35)); grd.addColorStop(1, hexA(color, 0));
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    glowCache.set(color, c);
    return c;
  }
  function hexA(hex, a) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function drawGlow(color, x, y, r, a) {
    ctx.globalAlpha = a === undefined ? 1 : a;
    ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /* ---------- State ---------- */
  let state = 'boot';     // boot | run | ending | panel | paused
  let run = null;
  let ores = [], rocks = [], lavas = [], fuels = [], particles = [], floaters = [], tunnel = [];
  let genY = 0, nextOre = 0, nextRock = 0, nextLava = 0, nextFuel = 0;
  let camY = 0, shake = 0, flash = 0;
  let targetX = 0, keyDir = 0, pointerActive = false, isTouch = false;
  let totalPlay = 0, runsThisSession = 0, lastOfferRun = -10, skipNextMidgame = false;
  let rewardReadyAt = 0;
  let time = 0;
  let endReason = '';
  let endT = 0;
  let panelKind = '', panelShownAt = 0;
  let manual = false;

  function newRun() {
    run = {
      depth: -1.2, x: 0, prevX: 0, tilt: 0, fuel: maxFuel(), hull: maxHull(), inv: 0, slow: 0,
      coins: 0, gems: [0, 0, 0, 0, 0, 0], rocksBroken: 0, refueled: false, doubled: false,
      time: 0, sizzleT: 0, warnT: 0, startBest: save.best, layer: 0
    };
    ores = []; rocks = []; lavas = []; fuels = []; particles = []; floaters = []; tunnel = [];
    genY = 0; nextOre = 60; nextRock = 150 + 15 * PX; nextLava = 0; nextFuel = 380;
    targetX = 0; keyDir = 0;
    camY = run.depth * PX - viewH() * 0.3;
  }
  const viewH = () => H / zoom;

  /* ---------- World generation ---------- */
  const randX = () => rand(-FIELD_W / 2 + 30, FIELD_W / 2 - 30);
  function generate(untilY) {
    while (genY < untilY) {
      genY += 20;
      const m = genY / PX;
      const ly = LAYERS[layerAt(m)];
      if (genY >= nextRock) {
        nextRock += rand(12, 30) * PX;
        const tier = Math.min(7, ly.tier + (Math.random() < 0.25 ? 1 : 0));
        const r = rand(34, 58);
        const pts = [];
        for (let i = 0; i < 9; i++) pts.push(r * rand(0.8, 1.08));
        rocks.push({ x: randX(), y: genY, r, tier, pts, rot: rand(0, TAU), hit: 0 });
      }
      if (ly.lava && genY >= nextLava) {
        nextLava += rand(25, 50) * PX;
        if (Math.random() < 0.6) lavas.push({ x: randX(), y: genY, rx: rand(60, 120), ry: rand(22, 38), ph: rand(0, TAU) });
      }
      if (genY >= nextFuel) {
        nextFuel += rand(35, 60) * PX;
        fuels.push({ x: randX(), y: genY, taken: false });
      }
      while (genY >= nextOre) {
        nextOre += 3 * PX * rand(0.6, 1.4);
        const type = ly.ores[Math.random() < 0.7 ? 0 : ly.ores.length - 1];
        const o = { x: randX(), y: nextOre, type, taken: false, tw: rand(0, TAU) };
        if (o.y < 80) continue;
        if (rocks.some((k) => Math.hypot(k.x - o.x, k.y - o.y) < k.r + 18)) continue;
        if (lavas.some((k) => Math.abs(k.x - o.x) < k.rx && Math.abs(k.y - o.y) < k.ry + 10)) continue;
        ores.push(o);
      }
    }
  }

  /* ---------- Run lifecycle ---------- */
  function startRun() {
    newRun();
    state = 'run';
    hideOverlay();
    hud.classList.remove('hidden');
    if (save.runs === 0) showHint(); else hideHint();
    SFX.startRumble();
    CG.gameplayStart();
    updateHUD(true);
  }

  function endRun(reason) {
    if (state !== 'run') return;
    endReason = reason;
    state = 'ending';
    endT = 1.2;
    hideHint();
    SFX.stopRumble();
    if (reason === 'broken') {
      SFX.explode();
      burst(run.x, run.depth * PX - 20, '#ffb52e', 50, 320, 1.1);
      burst(run.x, run.depth * PX - 20, '#555', 30, 200, 1.2);
      shake = 16;
    } else {
      SFX.sputter();
    }
    CG.gameplayStop();
  }

  function afterRun() {
    runsThisSession++;
    const adOk = CG.canRewarded();
    const cost = refuelCost();
    const eligible = endReason === 'fuel' && !run.refueled && run.depth > 80 &&
      runsThisSession - lastOfferRun >= 2 && (adOk || save.coins >= cost);
    if (eligible) { lastOfferRun = runsThisSession; showRefuel(); }
    else finishRun();
  }
  const refuelCost = () => Math.round(15 + Math.max(run ? run.depth : 0, 0) * 0.25);

  function refuel() {
    run.refueled = true;
    run.fuel = maxFuel();
    skipNextMidgame = true;
    state = 'run';
    hideOverlay();
    SFX.fuel();
    SFX.startRumble();
    toast('+' + Math.round(maxFuel()) + ' s');
    CG.gameplayStart();
  }

  function finishRun() {
    const depth = Math.max(0, Math.floor(run.depth));
    const newBest = depth > save.best;
    if (newBest) save.best = depth;
    save.runs++;
    persist(true);
    showResults(newBest);
  }

  function victory() {
    save.coreReached = true;
    const bonus = 5000;
    save.coins += bonus;
    run.coins += bonus;
    persist(true);
    state = 'panel';
    SFX.stopRumble();
    SFX.victory();
    CG.gameplayStop();
    CG.happytime();
    showPanel('victory',
      '<h2>' + t('victoryTitle') + '</h2>' +
      '<p class="sub">' + t('victorySub') + '</p>' +
      '<div class="earned">' + t('victoryBonus') + ': ' + ICON.coin + ' +' + fmt(bonus) + '</div>' +
      '<div class="btns"><button class="btn go" data-act="keep">' + ICON.drill + t('keepDrilling') + '</button></div>');
  }

  /* ---------- Update ---------- */
  function update(dt) {
    run.time += dt;
    totalPlay += dt;
    if (run.inv > 0) run.inv -= dt;
    if (run.slow > 0) run.slow -= dt;

    // fuel
    run.fuel -= dt;
    if (run.fuel < 4 && run.fuel > 0) {
      run.warnT -= dt;
      if (run.warnT <= 0) { run.warnT = 0.5; SFX.warn(); }
    }

    // steering
    if (keyDir) targetX = run.x + keyDir * 200;
    const tx = clamp(targetX, -STEER_LIMIT, STEER_LIMIT);
    const maxStep = steerSpeed() * dt;
    run.prevX = run.x;
    run.x += clamp(tx - run.x, -maxStep, maxStep);
    const lateral = (run.x - run.prevX) / dt;
    run.tilt += (clamp(lateral / steerSpeed(), -1, 1) - run.tilt) * Math.min(1, dt * 10);

    // descent
    const li = layerAt(Math.max(run.depth, 0));
    const ly = LAYERS[li];
    const v = baseSpeed() * ly.resist * (run.slow > 0 ? 0.4 : 1);
    run.depth += v * dt;
    SFX.setRumble(clamp(v / 30, 0, 1));
    if (li > run.layer) {
      run.layer = li;
      if (li > save.maxLayer) { save.maxLayer = li; persist(); SFX.layer(); toast(t('newLayer', { name: t('layers')[li] })); }
    }

    const tipX = run.x, tipY = run.depth * PX;

    // tunnel
    const lastT = tunnel[tunnel.length - 1];
    if (!lastT || tipY - lastT.y > 6) { tunnel.push({ x: tipX, y: tipY - 18 }); if (tunnel.length > 220) tunnel.shift(); }

    // dirt spray
    if (Math.random() < 0.6 && tipY > 0) {
      particles.push({ x: tipX + rand(-14, 14), y: tipY - 8, vx: rand(-90, 90), vy: rand(-140, -40), life: rand(0.3, 0.6), max: 0.6, color: ly.c[2], size: rand(1.5, 3.5), grav: 400 });
    }

    // rocks
    for (const k of rocks) {
      if (k.dead) continue;
      const d = Math.hypot(k.x - tipX, k.y - tipY);
      if (d < k.r + TIP_R) {
        if (k.tier <= L('power')) {
          k.dead = true;
          run.rocksBroken++;
          const gain = Math.round(2 * (li + 1) * valueMult());
          addCoins(gain);
          floater(k.x, k.y - 10, '+' + gain, '#ffcc33');
          burst(k.x, k.y, ROCK_COLORS[k.tier - 1] || '#777', 26, 240, 0.8);
          run.slow = Math.max(run.slow, 0.18);
          shake = Math.max(shake, 5);
          SFX.breakRock();
        } else if (run.inv <= 0) {
          run.hull -= 1;
          run.inv = 1.0;
          run.slow = 0.6;
          k.hit = 0.4;
          const side = tipX >= k.x ? 1 : -1;
          run.x = clamp(k.x + side * (k.r + TIP_R + 6), -STEER_LIMIT, STEER_LIMIT);
          if (Math.abs(run.x - k.x) < k.r + TIP_R) run.x = clamp(k.x - side * (k.r + TIP_R + 6), -STEER_LIMIT, STEER_LIMIT);
          shake = 12; flash = 0.35;
          burst(tipX, tipY, '#ffe08a', 16, 260, 0.4);
          SFX.hit();
          if (!save.rockHint) { save.rockHint = true; persist(); toast(t('rockHint')); }
        }
      }
    }

    // lava
    for (const lv of lavas) {
      const nx = (tipX - lv.x) / lv.rx, ny = (tipY - lv.y) / lv.ry;
      if (nx * nx + ny * ny < 1) {
        run.hull -= lavaDps() * dt;
        flash = Math.max(flash, 0.15);
        run.sizzleT -= dt;
        if (run.sizzleT <= 0) { run.sizzleT = 0.25; SFX.sizzle(); burst(tipX, tipY - 10, '#ff8a2a', 4, 120, 0.4); }
      }
    }

    // gems
    const mr = magnetR();
    for (const o of ores) {
      if (o.taken) continue;
      const dx = tipX - o.x, dy = tipY - 10 - o.y, d = Math.hypot(dx, dy);
      if (mr && d < mr + 30 && d > 1) { o.x += (dx / d) * 420 * dt; o.y += (dy / d) * 420 * dt; }
      if (d < TIP_R + 16) {
        o.taken = true;
        const gain = Math.max(1, Math.round(ORES[o.type].v * valueMult()));
        run.gems[o.type]++;
        addCoins(gain);
        floater(o.x, o.y - 12, '+' + gain, ORES[o.type].c);
        burst(o.x, o.y, ORES[o.type].c, 8, 150, 0.4);
        SFX.gem(o.type);
      }
    }

    // fuel cans
    for (const f of fuels) {
      if (f.taken) continue;
      if (Math.hypot(f.x - tipX, f.y - (tipY - 10)) < TIP_R + 18) {
        f.taken = true;
        run.fuel = Math.min(maxFuel(), run.fuel + 4);
        floater(f.x, f.y - 14, '+4 s', '#ffd400');
        burst(f.x, f.y, '#ffd400', 10, 150, 0.5);
        SFX.fuel();
      }
    }

    // stream the world
    generate(tipY + viewH() * 1.2);
    const top = camY - 300;
    if (ores.length > 300 || rocks.length > 60) {
      ores = ores.filter((o) => !o.taken && o.y > top);
      rocks = rocks.filter((k) => !k.dead && k.y > top);
      lavas = lavas.filter((k) => k.y + k.ry > top);
      fuels = fuels.filter((f) => !f.taken && f.y > top);
    }

    if (!save.coreReached && run.depth >= GOAL) { victory(); return; }
    if (run.hull <= 0) { run.hull = 0; endRun('broken'); return; }
    if (run.fuel <= 0) { run.fuel = 0; endRun('fuel'); return; }
  }

  function addCoins(n) {
    run.coins += n;
    save.coins += n;
    persist();
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grav) p.vy += p.grav * dt;
      p.vx *= 1 - 1.5 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
    if (particles.length > 600) particles.splice(0, particles.length - 600);
    for (const f of floaters) { f.y -= 50 * dt; f.life -= dt; }
    floaters = floaters.filter((f) => f.life > 0);
    for (const k of rocks) if (k.hit > 0) k.hit -= dt;
    shake = Math.max(0, shake - dt * 30);
    flash = Math.max(0, flash - dt * 1.5);
    if (run) {
      const target = run.depth * PX - viewH() * 0.3;
      camY += (target - camY) * Math.min(1, dt * 8);
    }
  }

  function burst(x, y, color, n, speed, life) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), s = rand(0.3, 1) * speed;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.5, 1) * life, max: life, color, size: rand(1.5, 4), grav: 200 });
    }
  }
  function floater(x, y, text, color) { floaters.push({ x, y, text, color, life: 0.9 }); }

  /* ---------- Render ---------- */
  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#1a0f08';
    ctx.fillRect(0, 0, W, H);
    if (!run) { renderIdle(); return; }
    const sx = shake ? rand(-shake, shake) : 0, sy = shake ? rand(-shake, shake) : 0;
    ctx.save();
    ctx.translate(W / 2 + sx, sy);
    ctx.scale(zoom, zoom);
    ctx.translate(0, -camY);
    const vw = W / zoom, vh = viewH();
    const top = camY, bottom = camY + vh;

    drawGround(top, bottom, vw);
    drawTunnel();
    for (const lv of lavas) if (lv.y + lv.ry > top && lv.y - lv.ry < bottom) drawLava(lv);
    for (const o of ores) if (!o.taken && o.y > top - 20 && o.y < bottom + 20) drawOre(o);
    for (const f of fuels) if (!f.taken && f.y > top - 20 && f.y < bottom + 20) drawFuel(f);
    for (const k of rocks) if (!k.dead && k.y > top - 80 && k.y < bottom + 80) drawRock(k);
    if (state !== 'ending' || endReason !== 'broken') drawDrill();
    drawParticles();
    drawFloaters();
    drawEdges(top, bottom, vw);
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = 'rgba(255,60,30,' + (flash * 0.5) + ')'; ctx.fillRect(0, 0, W, H); }
    drawGauge();
  }

  function renderIdle() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a1a10'); g.addColorStop(1, '#120a05');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function drawGround(top, bottom, vw) {
    const left = -vw / 2, right = vw / 2;
    if (top < 0) {
      // surface: sky, sun and hills
      const sky = ctx.createLinearGradient(0, top, 0, 0);
      sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#ffd9a0');
      ctx.fillStyle = sky; ctx.fillRect(left, top, vw, -top);
      drawGlow('#fff3b0', 180, -200, 120, 0.9);
      ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(180, -200, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6a9a4a';
      ctx.beginPath(); ctx.moveTo(left, 0);
      for (let x = left; x <= right; x += 40) ctx.lineTo(x, -40 - Math.sin(x / 120) * 26 - Math.sin(x / 47) * 8);
      ctx.lineTo(right, 0); ctx.closePath(); ctx.fill();
    }
    const y0 = Math.max(0, top);
    if (bottom <= 0) return;
    // layers
    for (let i = 0; i < LAYERS.length; i++) {
      const a = LAYERS[i].start * PX, b = i + 1 < LAYERS.length ? LAYERS[i + 1].start * PX : Infinity;
      const s = Math.max(a, y0), e = Math.min(b, bottom);
      if (s >= e) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(left, s, vw, e - s); ctx.clip();
      const tile = tiles[i];
      const startX = Math.floor(left / 256) * 256, startY = Math.floor(s / 256) * 256;
      for (let ty = startY; ty < e; ty += 256) for (let tx = startX; tx < right; tx += 256) ctx.drawImage(tile, tx, ty);
      ctx.restore();
      if (a > y0 && a < bottom) {
        // jagged boundary between layers
        ctx.strokeStyle = LAYERS[i].c[2]; ctx.lineWidth = 6; ctx.globalAlpha = 0.8;
        ctx.beginPath();
        for (let x = left; x <= right; x += 24) ctx.lineTo(x, a + Math.sin(x * 0.07 + i) * 5);
        ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    if (top < 6) {
      ctx.fillStyle = '#4caf50'; ctx.fillRect(left, -4, vw, 10);
      ctx.fillStyle = '#7bd36a'; ctx.fillRect(left, -6, vw, 4);
    }
    // depth markers every 100 m on the field's left edge
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '700 16px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'left';
    const first = Math.ceil(Math.max(top, 1) / (100 * PX)) * 100;
    for (let m = first; m * PX < bottom; m += 100) {
      ctx.fillRect(-FIELD_W / 2, m * PX, 18, 2);
      ctx.fillText(m + ' m', -FIELD_W / 2 + 22, m * PX + 6);
    }
    // goal line
    const gy = GOAL * PX;
    if (gy > top - 60 && gy < bottom + 60) {
      drawGlow('#ffd36a', 0, gy, 420, 0.6);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(-FIELD_W / 2, gy - 3, FIELD_W, 6);
      ctx.font = '900 28px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(t('goal').toUpperCase() + ' • ' + GOAL + ' m', 0, gy - 14);
    }
  }

  function drawEdges(top, bottom, vw) {
    // bedrock walls outside the field
    const half = FIELD_W / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-vw / 2, Math.max(top, 0), vw / 2 - half, bottom);
    ctx.fillRect(half, Math.max(top, 0), vw / 2 - half, bottom);
    const g1 = ctx.createLinearGradient(-half - 30, 0, -half, 0);
    g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g1; ctx.fillRect(-half - 30, Math.max(top, 0), 30, bottom);
    const g2 = ctx.createLinearGradient(half, 0, half + 30, 0);
    g2.addColorStop(0, 'rgba(0,0,0,0.45)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(half, Math.max(top, 0), 30, bottom);
  }

  function drawTunnel() {
    if (tunnel.length < 2) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(15,8,3,0.55)'; ctx.lineWidth = 58;
    ctx.beginPath();
    tunnel.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.lineTo(run.x, run.depth * PX - 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 40; ctx.stroke();
  }

  function drawLava(lv) {
    drawGlow('#ff6a00', lv.x, lv.y, lv.rx * 1.6, 0.55);
    const g = ctx.createRadialGradient(lv.x, lv.y, 2, lv.x, lv.y, lv.rx);
    g.addColorStop(0, '#fff2a0'); g.addColorStop(0.35, '#ffb020'); g.addColorStop(0.8, '#ff5a00'); g.addColorStop(1, '#a81c00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(lv.x, lv.y, lv.rx, lv.ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,0.8)';
    for (let i = 0; i < 4; i++) {
      const k = (time * 0.7 + i * 0.25 + lv.ph) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath(); ctx.arc(lv.x + Math.sin(i * 2.3 + lv.ph) * lv.rx * 0.6, lv.y + Math.cos(i * 1.7) * lv.ry * 0.4, 2 + k * 5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOre(o) {
    const ore = ORES[o.type];
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.arc(o.x, o.y + 2, 15, 0, TAU); ctx.fill();
    drawGlow(ore.c, o.x, o.y, 30, 0.55);
    ctx.fillStyle = ore.c;
    ctx.beginPath();
    ctx.moveTo(o.x - 9, o.y - 7); ctx.lineTo(o.x + 9, o.y - 7); ctx.lineTo(o.x + 13, o.y - 1);
    ctx.lineTo(o.x, o.y + 12); ctx.lineTo(o.x - 13, o.y - 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ore.hi; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.moveTo(o.x - 9, o.y - 7); ctx.lineTo(o.x - 2, o.y - 7); ctx.lineTo(o.x - 6, o.y - 1); ctx.lineTo(o.x - 13, o.y - 1); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    const tw = Math.sin(time * 3 + o.tw);
    if (tw > 0.85) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.globalAlpha = (tw - 0.85) * 6;
      ctx.beginPath(); ctx.moveTo(o.x + 6, o.y - 14); ctx.lineTo(o.x + 6, o.y - 4); ctx.moveTo(o.x + 1, o.y - 9); ctx.lineTo(o.x + 11, o.y - 9); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawFuel(f) {
    drawGlow('#ffd400', f.x, f.y, 34, 0.5);
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.fillStyle = '#e8352a';
    roundRect(-11, -13, 22, 27, 4); ctx.fill();
    ctx.fillStyle = '#b8231a'; ctx.fillRect(-11, 5, 22, 4);
    ctx.fillStyle = '#ccc'; ctx.fillRect(-4, -17, 8, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(-5, 2); ctx.lineTo(0, 2); ctx.lineTo(-2, 10); ctx.lineTo(6, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawRock(k) {
    const breakable = k.tier <= L('power');
    if (!breakable) drawGlow('#ff2a2a', k.x, k.y, k.r * 1.5, 0.35 + (k.hit > 0 ? 0.4 : 0));
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.rot);
    const col = ROCK_COLORS[Math.min(k.tier, ROCK_COLORS.length) - 1];
    const g = ctx.createRadialGradient(-k.r * 0.3, -k.r * 0.35, k.r * 0.1, 0, 0, k.r);
    g.addColorStop(0, shade(col, 40)); g.addColorStop(1, shade(col, -30));
    ctx.fillStyle = g;
    ctx.beginPath();
    k.pts.forEach((r, i) => { const a = (i / k.pts.length) * TAU; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); });
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = breakable ? 2 : 4;
    ctx.strokeStyle = breakable ? 'rgba(0,0,0,0.35)' : '#ff4a3a';
    ctx.stroke();
    if (breakable) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-k.r * 0.5, -k.r * 0.2); ctx.lineTo(0, 0); ctx.lineTo(k.r * 0.2, k.r * 0.5); ctx.moveTo(0, 0); ctx.lineTo(k.r * 0.5, -k.r * 0.3); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.arc(k.x, k.y, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = breakable ? '#9fffb0' : '#ff6a5a';
    ctx.font = '900 17px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(k.tier), k.x, k.y + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(((n >> 16) & 255) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawDrill() {
    const x = run.x, y = run.depth * PX;
    if (run.inv > 0 && Math.floor(time * 14) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y - 40);
    ctx.rotate(-run.tilt * 0.22);
    const hl = L('hull');
    // treads
    ctx.fillStyle = '#2b2b30';
    roundRect(-33, -44, 12, 50, 5); ctx.fill();
    roundRect(21, -44, 12, 50, 5); ctx.fill();
    ctx.strokeStyle = '#55555e'; ctx.lineWidth = 2;
    const off = (time * 60) % 8;
    for (let k = -44 + off; k < 6; k += 8) { ctx.beginPath(); ctx.moveTo(-33, k); ctx.lineTo(-21, k); ctx.moveTo(21, k); ctx.lineTo(33, k); ctx.stroke(); }
    // body
    const bg = ctx.createLinearGradient(-24, 0, 24, 0);
    bg.addColorStop(0, '#e08a12'); bg.addColorStop(0.5, '#ffc23a'); bg.addColorStop(1, '#d07a10');
    ctx.fillStyle = bg;
    roundRect(-24, -52, 48, 56, 10); ctx.fill();
    // hull plates get darker armour stripes with upgrades
    if (hl > 0) {
      ctx.fillStyle = 'rgba(60,30,0,0.35)';
      const n = Math.min(4, 1 + Math.floor(hl / 4));
      for (let i = 0; i < n; i++) ctx.fillRect(-24, -6 - i * 7, 48, 3);
    }
    // cockpit
    ctx.fillStyle = '#1b2a3a'; roundRect(-15, -46, 30, 20, 7); ctx.fill();
    const wg = ctx.createLinearGradient(0, -46, 0, -26);
    wg.addColorStop(0, '#8fe3ff'); wg.addColorStop(1, '#2a7fb0');
    ctx.fillStyle = wg; roundRect(-13, -44, 26, 16, 6); ctx.fill();
    ctx.fillStyle = '#ffd7b0'; ctx.beginPath(); ctx.arc(0, -35, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(0, -37, 5.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-10, -43, 4, 8);
    // exhaust
    ctx.fillStyle = '#555'; ctx.fillRect(12, -62, 7, 12);
    if (Math.random() < 0.3 && state === 'run') particles.push({ x: x + 15 + run.tilt * 6, y: y - 40 - 64, vx: rand(-20, 20), vy: rand(-80, -40), life: 0.8, max: 0.8, color: '#8a8a8a', size: rand(3, 6), grav: -20 });
    // drill bit
    const bc = BIT_COLORS[Math.min(L('power'), BIT_COLORS.length - 1)];
    const bitG = ctx.createLinearGradient(-22, 0, 22, 0);
    bitG.addColorStop(0, shade(bc, -50)); bitG.addColorStop(0.5, bc); bitG.addColorStop(1, shade(bc, -60));
    ctx.fillStyle = bitG;
    ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(22, 4); ctx.lineTo(0, 40); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
    const sp = state === 'run' ? (time * 90) % 12 : 0;
    for (let k = -12; k < 44; k += 12) { ctx.beginPath(); ctx.moveTo(-24, k + sp); ctx.lineTo(24, k + sp + 10); ctx.stroke(); }
    ctx.restore();
    if (L('power') >= 5) drawGlow(bc, 0, 24, 30, 0.5);
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
  function drawFloaters() {
    ctx.textAlign = 'center';
    ctx.font = '900 22px "Trebuchet MS", system-ui, sans-serif';
    for (const f of floaters) {
      ctx.globalAlpha = clamp(f.life / 0.5, 0, 1);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  /* Depth gauge on the right: whole planet, current depth, best depth, core. */
  function drawGauge() {
    const fieldPx = FIELD_W * zoom;
    const room = (W - fieldPx) / 2;
    const wide = room > 90;
    const w = wide ? 16 : 8;
    const x = wide ? W - room / 2 - w / 2 : W - w - 4;
    const y0 = Math.max(80, H * 0.16), y1 = H - 30;
    const hh = y1 - y0;
    const maxM = Math.max(GOAL, save.best, run ? run.depth : 0);
    LAYERS.forEach((ly, i) => {
      const a = ly.start / maxM, b = (i + 1 < LAYERS.length ? LAYERS[i + 1].start : maxM) / maxM;
      ctx.fillStyle = ly.c[2];
      ctx.fillRect(x, y0 + a * hh, w, (b - a) * hh);
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y0 + 0.5, w - 1, hh - 1);
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath(); ctx.arc(x + w / 2, y0 + (GOAL / maxM) * hh, w * 0.7, 0, TAU); ctx.fill();
    if (save.best > 0) {
      const by = y0 + (save.best / maxM) * hh;
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, by - 1, w + 12, 3);
      if (wide) { ctx.font = '700 12px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(t('best'), x - 8, by + 4); }
    }
    if (run) {
      const cy = y0 + (clamp(run.depth, 0, maxM) / maxM) * hh;
      ctx.fillStyle = '#ffb52e';
      ctx.beginPath(); ctx.moveTo(x - 4, cy); ctx.lineTo(x - 14, cy - 7); ctx.lineTo(x - 14, cy + 7); ctx.closePath(); ctx.fill();
    }
    if (wide) {
      ctx.font = '800 12px "Trebuchet MS", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8';
      ctx.fillText(t('goal'), x + w / 2, y1 + 18);
    }
  }

  /* ---------- HUD ---------- */
  let lastHud = '';
  function updateHUD(force) {
    if (!run) return;
    const key = Math.floor(run.depth) + '|' + Math.floor(run.coins) + '|' + Math.round(run.fuel * 10) + '|' + Math.round(run.hull * 20) + '|' + run.layer + '|' + save.muted;
    if (!force && key === lastHud) return;
    lastHud = key;
    hudDepth.textContent = Math.max(0, Math.floor(run.depth)) + ' m';
    hudLayer.textContent = t('layers')[run.layer];
    hudCoins.textContent = fmt(save.coins);
    const fk = clamp(run.fuel / maxFuel(), 0, 1);
    barFuel.style.width = (fk * 100) + '%';
    barFuel.classList.toggle('low', run.fuel < 4);
    barHull.style.width = (clamp(run.hull / maxHull(), 0, 1) * 100) + '%';
    btnMute.innerHTML = save.muted ? ICON.soundOff : ICON.soundOn;
  }

  function showHint() {
    hint.innerHTML = (isTouch ? t('hintTouch') : t('hintDesktop')) + '<small>' + t('hintGoal') + '</small>';
    hint.classList.remove('hidden');
    setTimeout(hideHint, 7000);
  }
  function hideHint() { hint.classList.add('hidden'); }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ---------- Panels ---------- */
  function showPanel(kind, html, cls) {
    panelKind = kind;
    panel.className = 'panel' + (cls ? ' ' + cls : '');
    panel.innerHTML = html;
    overlay.classList.remove('hidden');
    panelShownAt = performance.now();
    if (state !== 'paused') state = 'panel';
  }
  function hideOverlay() { overlay.classList.add('hidden'); panelKind = ''; }

  function fmtTime(s) {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + ':' + String(sec).padStart(2, '0');
  }

  function rewardButton(act, label) {
    if (CG.adblock && CG.sdk) return '<p class="notice">' + t('adblockNotice') + '</p>';
    if (!CG.canRewarded()) return '';
    const wait = (rewardReadyAt - Date.now()) / 1000;
    if (wait > 0) return '<button class="btn" disabled data-timer="1">' + ICON.video + '<span>' + t('availableIn', { t: fmtTime(wait) }) + '</span></button>';
    return '<button class="btn" data-act="' + act + '">' + ICON.video + label + '</button>';
  }

  function showRefuel() {
    const cost = refuelCost();
    let html = '<h2>' + t('outOfFuel') + '</h2><div class="big">' + Math.floor(run.depth) + ' m</div>' +
      '<p class="sub">' + t('refuelSub') + '</p><div class="btns">';
    if (CG.canRewarded()) html += '<button class="btn" data-act="refuel-ad">' + ICON.video + t('watchAd') + '</button>';
    html += '<button class="btn" data-act="refuel-pay"' + (save.coins >= cost ? '' : ' disabled') + '>' + ICON.coin + t('payCoins', { n: fmt(cost) }) + '</button>';
    html += '<button class="btn" data-act="refuel-no">' + t('noThanks') + '</button></div>';
    if (CG.adblock && CG.sdk) html += '<p class="notice">' + t('adblockNotice') + '</p>';
    showPanel('refuel', html);
  }

  function gemsHtml() {
    let s = '<div class="gems">';
    run.gems.forEach((n, i) => { if (n) s += '<span><span class="gem-dot" style="background:' + ORES[i].c + '"></span>' + n + '</span>'; });
    return s + '</div>';
  }

  function showResults(newBest) {
    const depth = Math.max(0, Math.floor(run.depth));
    let html = '<p class="sub">' + (endReason === 'broken' ? t('destroyed') : t('outOfFuel')) + '</p>' +
      '<div class="muted">' + t('depth') + '</div><div class="big">' + depth + ' m</div>' +
      (newBest && depth > 0 ? '<div class="badge">' + t('newBest') + '</div>' : '<div class="muted">' + t('best') + ': ' + save.best + ' m</div>') +
      gemsHtml() +
      '<div class="earned">' + ICON.coin + ' +' + fmt(run.coins) + '</div><div class="btns">';
    if (run.coins > 0 && !run.doubled) html += rewardButton('double', t('doubleCoins', { n: fmt(run.coins) }) + ICON.coin);
    html += '<button class="btn" data-act="garage">' + ICON.garage + t('toGarage') + '</button></div>';
    showPanel('results', html);
    hud.classList.add('hidden');
  }

  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function yesterday() {
    const d = new Date(); d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const dailyReady = () => save.lastDaily !== today();
  function nextStreak() { return save.lastDaily === yesterday() ? Math.min(save.streak + 1, 99) : 1; }
  function dailyAmount(streak) { return Math.round((30 + save.best * 0.5) * DAILY_MULT[Math.min(streak, 7) - 1]); }
  function secondsToMidnight() { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return (m - d) / 1000; }

  function showDaily() {
    const streak = nextStreak(), n = dailyAmount(streak);
    let html = '<h2>' + t('daily') + '</h2>' +
      '<div class="earned">' + ICON.gift + ' +' + fmt(n) + '</div>' +
      '<div class="gems">' + DAILY_MULT.map((m, i) => '<span style="opacity:' + (i < streak ? 1 : 0.4) + '">' + (i + 1) + (i < streak ? '✓' : '') + '</span>').join('') + '</div>' +
      '<div class="btns">' +
      '<button class="btn" data-act="daily-take">' + ICON.coin + '+' + fmt(n) + '</button>';
    if (CG.canRewarded()) html += '<button class="btn" data-act="daily-ad">' + ICON.video + t('dailyDouble') + '</button>';
    html += '</div>';
    if (CG.adblock && CG.sdk) html += '<p class="notice">' + t('adblockNotice') + '</p>';
    showPanel('daily', html);
  }
  function claimDaily(mult) {
    const streak = nextStreak(), n = dailyAmount(streak) * mult;
    save.streak = streak; save.lastDaily = today(); save.coins += n;
    persist(true); SFX.coins();
    toast(t('dailyClaimed', { d: streak, n: fmt(n) }));
    showGarage();
  }

  function showGarage() {
    hud.classList.add('hidden');
    run = null;
    const maxM = GOAL;
    let prog = '<div class="progress"><div class="progress-track">';
    LAYERS.forEach((ly, i) => {
      const end = i + 1 < LAYERS.length ? LAYERS[i + 1].start : maxM;
      prog += '<div style="width:' + ((end - ly.start) / maxM * 100) + '%;background:' + ly.c[2] + '" title="' + t('layers')[i] + '"></div>';
    });
    prog += '<div class="progress-mark" style="left:calc(' + (Math.min(save.best, maxM) / maxM * 100) + '% - 1px)"></div></div>' +
      '<div class="progress-labels"><span>' + t('best') + ': ' + save.best + ' m</span><span>' + t('goal') + ': ' + GOAL + ' m' + (save.coreReached ? ' ✓' : '') + '</span></div></div>';

    let cards = '<div class="ugrid">';
    for (const k of UP_ORDER) {
      const u = UP[k], lvl = L(k), cost = upCost(k);
      const locked = u.unlock && save.best < u.unlock && lvl === 0;
      const can = !locked && cost !== null && save.coins >= cost;
      let btn;
      if (locked) btn = '<button class="btn" disabled>' + t('locked', { n: u.unlock }) + '</button>';
      else if (cost === null) btn = '<button class="btn" disabled>' + t('max') + '</button>';
      else btn = '<button class="btn" data-act="buy" data-k="' + k + '"' + (can ? '' : ' disabled') + '>' + ICON.coin + fmt(cost) + '</button>';
      const eff = cost === null ? u.eff(lvl) : u.eff(lvl) + ' → ' + u.eff(lvl + 1);
      cards += '<div class="ucard' + (can ? ' can' : '') + '"><div class="top"><svg class="uico" viewBox="0 0 24 24">' + UP_ICON[k] + '</svg>' +
        '<div><div class="name">' + t('up')[k] + '</div><div class="lvl">' + t('lvl', { n: lvl }) + '</div></div></div>' +
        '<div class="eff">' + eff + '</div>' + btn + '</div>';
    }
    cards += '</div>';

    let dailyBtn;
    if (dailyReady()) dailyBtn = '<button class="btn" data-act="daily">' + ICON.gift + t('dailyReady', { n: fmt(dailyAmount(nextStreak())) }) + '</button>';
    else dailyBtn = '<button class="btn" disabled data-daily="1">' + ICON.gift + '<span>' + t('dailyDone', { t: fmtTime(secondsToMidnight()) }) + '</span></button>';

    const html = '<div class="g-head"><h2>' + t('garage') + '</h2><div class="wallet">' + ICON.coin + fmt(save.coins) + '</div></div>' +
      prog + cards +
      '<div class="g-actions">' + dailyBtn +
      '<button class="btn" data-act="sound">' + (save.muted ? ICON.soundOff + t('soundOff') : ICON.soundOn + t('soundOn')) + '</button>' +
      '<button class="btn go" data-act="drill">' + ICON.drill + t('drill') + '</button></div>';
    showPanel('garage', html, 'garage');
    if (!save.garageHint) { save.garageHint = true; persist(); toast(t('upgradeHint')); }
  }

  function showPause() {
    showPanel('pause', '<h2>' + t('paused') + '</h2><div class="btns">' +
      '<button class="btn" data-act="resume">' + ICON.play + t('resume') + '</button>' +
      '<button class="btn" data-act="sound">' + (save.muted ? ICON.soundOff + t('soundOff') : ICON.soundOn + t('soundOn')) + '</button>' +
      '<button class="btn" data-act="quit">' + ICON.stop + t('quit') + '</button></div>');
  }

  /* ---------- Actions ---------- */
  async function onAction(act, el) {
    if (performance.now() - panelShownAt < 250) return;
    SFX.ensure();
    SFX.click();
    switch (act) {
      case 'buy': {
        const k = el.dataset.k, cost = upCost(k);
        if (cost !== null && save.coins >= cost) {
          save.coins -= cost; save.up[k]++; persist(true); SFX.buy(); showGarage();
        } else toast(t('notEnough'));
        break;
      }
      case 'drill': await goDrill(); break;
      case 'daily': showDaily(); break;
      case 'daily-take': claimDaily(1); break;
      case 'daily-ad': {
        blocker.classList.remove('hidden');
        const r = await CG.requestAd('rewarded');
        blocker.classList.add('hidden');
        if (r.ok) { skipNextMidgame = true; claimDaily(2); } else { toast(t('adNotAvailable')); showDaily(); }
        break;
      }
      case 'garage': showGarage(); break;
      case 'double': {
        blocker.classList.remove('hidden');
        const r = await CG.requestAd('rewarded');
        blocker.classList.add('hidden');
        if (r.ok) {
          save.coins += run.coins; run.doubled = true; skipNextMidgame = true;
          rewardReadyAt = Date.now() + DOUBLE_COOLDOWN * 1000;
          persist(true); SFX.coins(); toast(t('reward', { n: fmt(run.coins) }));
        } else toast(t('adNotAvailable'));
        showResults(false);
        break;
      }
      case 'refuel-ad': {
        blocker.classList.remove('hidden');
        const r = await CG.requestAd('rewarded');
        blocker.classList.add('hidden');
        if (r.ok) refuel(); else { toast(t('adNotAvailable')); showRefuel(); }
        break;
      }
      case 'refuel-pay': {
        const cost = refuelCost();
        if (save.coins >= cost) { save.coins -= cost; persist(true); refuel(); }
        break;
      }
      case 'refuel-no': finishRun(); break;
      case 'keep':
        hideOverlay(); state = 'run'; SFX.startRumble(); CG.gameplayStart();
        break;
      case 'resume': resume(); break;
      case 'quit':
        hideOverlay(); state = 'run'; CG.gameplayStart(); endRun('fuel'); run.refueled = true;
        break;
      case 'sound':
        toggleMute();
        if (panelKind === 'pause') showPause(); else if (panelKind === 'garage') showGarage();
        break;
    }
  }

  async function goDrill() {
    // Midgame ad at a natural break (before a new run). The SDK limits frequency itself;
    // we also wait for real play time and never chain it after a rewarded ad.
    if (CG.canMidgame() && !skipNextMidgame && totalPlay > 60) {
      blocker.classList.remove('hidden');
      await CG.requestAd('midgame');
      blocker.classList.add('hidden');
    }
    skipNextMidgame = false;
    startRun();
  }

  function pause() {
    if (state !== 'run') return;
    state = 'paused';
    SFX.stopRumble();
    CG.gameplayStop();
    showPause();
  }
  function resume() {
    hideOverlay();
    state = 'run';
    SFX.startRumble();
    CG.gameplayStart();
  }
  function toggleMute() {
    save.muted = !save.muted;
    SFX.setUserMuted(save.muted);
    persist(true);
    updateHUD(true);
  }

  /* ---------- Input ---------- */
  function screenToWorldX(sx) { return (sx - W / 2) / zoom; }
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || pointerActive) { keyDir = 0; targetX = screenToWorldX(e.clientX); }
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') isTouch = true;
    try { window.focus(); } catch (err) { /* ignore */ }
    SFX.ensure();
    pointerActive = true; keyDir = 0;
    targetX = screenToWorldX(e.clientX);
  });
  const endPointer = () => { pointerActive = false; };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchend', () => SFX.ensure(), { passive: true });

  const LEFT = ['ArrowLeft', 'KeyA', 'KeyQ'], RIGHT = ['ArrowRight', 'KeyD'];
  const held = new Set();
  function syncKeys() { keyDir = (RIGHT.some((k) => held.has(k)) ? 1 : 0) - (LEFT.some((k) => held.has(k)) ? 1 : 0); if (!keyDir && run) targetX = run.x; }
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    SFX.ensure();
    if (LEFT.includes(e.code) || RIGHT.includes(e.code)) { held.add(e.code); syncKeys(); return; }
    if (e.repeat) return;
    if (e.code === 'KeyP') { if (state === 'run') pause(); else if (state === 'paused' && panelKind === 'pause') resume(); return; }
    if (e.code === 'KeyM') { toggleMute(); if (panelKind === 'pause') showPause(); return; }
    if ((e.code === 'Space' || e.code === 'Enter') && state === 'panel') {
      if (panelKind === 'garage') onAction('drill');
      else if (panelKind === 'results') onAction('garage');
    }
  });
  window.addEventListener('keyup', (e) => { if (held.delete(e.code)) syncKeys(); });
  window.addEventListener('blur', () => { held.clear(); keyDir = 0; });

  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    onAction(b.dataset.act, b);
  });
  btnPause.innerHTML = ICON.pause;
  btnPause.addEventListener('click', (e) => { e.stopPropagation(); SFX.ensure(); if (state === 'run') pause(); else if (state === 'paused') resume(); });
  btnMute.addEventListener('click', (e) => { e.stopPropagation(); SFX.ensure(); toggleMute(); });
  [btnPause, btnMute].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));

  document.addEventListener('visibilitychange', () => {
    SFX.setHidden(document.hidden);
    // Tab switch: freeze without sending gameplayStop (CrazyGames handles focus itself).
    if (document.hidden && state === 'run') { state = 'paused'; SFX.stopRumble(); showPause(); }
  });

  setInterval(() => {
    const b = panel.querySelector('[data-timer]');
    if (b) {
      const wait = (rewardReadyAt - Date.now()) / 1000;
      if (wait <= 0 && panelKind === 'results') showResults(false);
      else if (wait > 0) b.querySelector('span').textContent = t('availableIn', { t: fmtTime(wait) });
    }
    const d = panel.querySelector('[data-daily]');
    if (d && panelKind === 'garage') {
      if (dailyReady()) showGarage();
      else d.querySelector('span').textContent = t('dailyDone', { t: fmtTime(secondsToMidnight()) });
    }
  }, 1000);

  /* ---------- Main loop ---------- */
  let acc = 0, last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (!manual) tick(dt);
    requestAnimationFrame(frame);
  }
  function tick(dt) {
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;
    time += dt;
    if (state === 'run') {
      acc += dt;
      while (acc >= STEP && state === 'run') { update(STEP); acc -= STEP; }
      updateHUD();
    } else {
      acc = 0;
      if (state === 'ending') {
        endT -= dt;
        if (endT <= 0) { state = 'panel'; afterRun(); }
      }
    }
    updateFx(dt);
    render();
  }

  /* ---------- Boot ---------- */
  async function boot() {
    resize();
    window.addEventListener('resize', resize);
    buildTiles();
    await CG.init();
    CG.loadingStart();
    const info = CG.systemInfo();
    I18N.setLocale((info && info.locale) || navigator.language || 'en');
    const dev = info && info.device && info.device.type;
    if (dev) isTouch = dev === 'mobile' || dev === 'tablet';
    else isTouch = !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    $('lbl-fuel').textContent = t('fuel');
    $('lbl-hull').textContent = t('hull');

    loadSave();
    SFX.userMuted = !!save.muted;
    SFX.sdkMuted = !!CG.settings.muteAudio;
    CG.onSettings = (s) => SFX.setSdkMuted(!!s.muteAudio);
    CG.onAdAudio = (playing) => SFX.setAdMuted(playing);
    CG.loadingStop();

    requestAnimationFrame((n) => { last = n; requestAnimationFrame(frame); });
    // New players land straight in a run; returning players get the garage (one click to play).
    if (save.runs === 0) startRun(); else showGarage();
  }

  // test & capture hooks (harmless in production)
  window.__depthDriller = {
    get state() { return state; },
    get run() { return run; },
    get save() { return save; },
    get rocks() { return rocks; },
    get ores() { return ores; },
    get lavas() { return lavas; },
    get fuels() { return fuels; },
    setTarget(x) { keyDir = 0; targetX = x; },
    setManual(v) { manual = !!v; },
    step(dt) { tick(dt); },
    action(a) { return onAction(a, panel.querySelector('[data-act="' + a + '"]') || panel); },
    reload() { loadSave(); }
  };

  boot();
})();
