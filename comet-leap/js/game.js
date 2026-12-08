/* Comet Leap: a one-button space arcade game.
   Orbit a planet, leap at the right moment, land on the next planet before yours collapses. */
(function () {
  'use strict';

  const t = (k, v) => I18N.t(k, v);
  const TAU = Math.PI * 2;
  const STEP = 1 / 120;                 // fixed physics step: same game at 60, 144 or 165 Hz
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  /* ---------- Tuning ---------- */
  const HOLE_G = 7.5e6;
  const HOLE_PULL = 240;
  const HOLE_CORE = 18;
  const CONTINUE_COST = 40;
  const DOUBLE_COOLDOWN = 120;          // seconds between optional rewarded bonuses
  const SHOP_REWARD = 30;
  const MAX_FLIGHT = 1.9;               // seconds in empty space before being lost

  const SKINS = [
    { price: 0, core: '#ffffff', glow: '#5fe3ff', trail: ['#5fe3ff', '#2a6dff'] },
    { price: 100, core: '#fff3e0', glow: '#ff9a3c', trail: ['#ffb347', '#ff3d3d'] },
    { price: 150, core: '#f0fff6', glow: '#4dffb0', trail: ['#6dffc1', '#00a884'] },
    { price: 250, core: '#fff0f7', glow: '#ff6fb5', trail: ['#ff8fc8', '#b0306f'] },
    { price: 400, core: '#fffbe6', glow: '#ffd34d', trail: ['#ffe680', '#ff9f1c'] },
    { price: 600, core: '#f6eeff', glow: '#a875ff', trail: ['#c39bff', '#5b2bd6'] },
    { price: 900, core: '#ffffff', glow: '#9cf', trail: 'rainbow' },
    { price: 1200, core: '#1b1030', glow: '#d06bff', trail: ['#e0a0ff', '#1b0a2e'] }
  ];
  const UPGRADES = {
    magnet: { prices: [60, 150, 320], icon: '<svg class="up-svg" viewBox="0 0 48 48"><path d="M10 8h9v16a5 5 0 0 0 10 0V8h9v16a14 14 0 0 1-28 0z" fill="#ff5e6c"/><path d="M10 8h9v6h-9zM29 8h9v6h-9z" fill="#e8ecff"/></svg>' },
    stability: { prices: [80, 180, 360], icon: '<svg class="up-svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="11" fill="#7ef0c8"/><ellipse cx="24" cy="24" rx="21" ry="7" fill="none" stroke="#ffd34d" stroke-width="3" transform="rotate(-20 24 24)"/></svg>' }
  };
  const MAGNET_RADIUS = [0, 55, 85, 120];

  const PLANET_STYLES = {
    normal: [
      { a: '#7ef0c8', b: '#1c8a7a', band: 'rgba(255,255,255,0.12)', ring: '#7ef0c8' },
      { a: '#8fb6ff', b: '#2b3fa8', band: 'rgba(255,255,255,0.12)', ring: '#9fc0ff' },
      { a: '#ffb0de', b: '#9b3b84', band: 'rgba(255,255,255,0.14)', ring: '#ffb0de' },
      { a: '#ffe09a', b: '#c0702c', band: 'rgba(120,40,0,0.18)', ring: '#ffd27a' }
    ],
    ice: [{ a: '#ffffff', b: '#5cc6f0', band: 'rgba(255,255,255,0.35)', ring: '#bff0ff' }],
    lava: [{ a: '#ffb050', b: '#7a1410', band: 'rgba(255,90,20,0.5)', ring: '#ff7a3a' }]
  };

  /* ---------- DOM ---------- */
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const el = (id) => document.getElementById(id);
  const hudStars = el('hud-stars');
  const hudScore = el('hud-score');
  const hudBest = el('hud-best');
  const hint = el('hint');
  const overlay = el('overlay');
  const panel = el('panel');
  const blocker = el('blocker');
  const toastEl = el('toast');
  const btnMute = el('btn-mute');
  const btnPause = el('btn-pause');

  const ICON = {
    star: '<svg class="ico star" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>',
    video: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h9A2.5 2.5 0 0 1 17 6.5v2.1l4-2.6v12l-4-2.6v2.1a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 3 17.5z"/></svg>',
    play: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    cart: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 3h2.6l2.3 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.4L22 7H7"/><circle cx="10" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/></svg>',
    pause: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    soundOn: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    soundOff: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    back: '<svg class="ico" viewBox="0 0 24 24"><path d="M14.5 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- Save ---------- */
  const SAVE_KEY = 'cometleap_save_v1';
  const DEFAULT_SAVE = { stars: 0, best: 0, skins: [0], skin: 0, magnet: 0, stability: 0, tutorial: false, muted: false, runs: 0 };
  let save = Object.assign({}, DEFAULT_SAVE);

  function loadSave() {
    const raw = CG.getItem(SAVE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      save = Object.assign({}, DEFAULT_SAVE, data);
      if (!Array.isArray(save.skins) || !save.skins.includes(0)) save.skins = [0];
    } catch (e) { /* corrupted save: keep defaults */ }
  }
  let saveTimer = null;
  function persist(now) {
    if (now) { clearTimeout(saveTimer); saveTimer = null; CG.setItem(SAVE_KEY, JSON.stringify(save)); return; }
    if (saveTimer) return;
    saveTimer = setTimeout(() => { saveTimer = null; CG.setItem(SAVE_KEY, JSON.stringify(save)); }, 500);
  }

  /* ---------- View ---------- */
  let W = 0, H = 0, DPR = 1, zoom = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    zoom = Math.min(H / 720, W / 580);
    buildBackground();
  }

  /* ---------- Glow sprites (pre-rendered: cheap on Chromebooks) ---------- */
  const glowCache = new Map();
  function glow(color, size) {
    const key = color + size;
    let c = glowCache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = size * 2;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size, size, 0, size, size, size);
    grd.addColorStop(0, color);
    grd.addColorStop(0.25, hexA(color, 0.45));
    grd.addColorStop(1, hexA(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, size * 2, size * 2);
    glowCache.set(key, c);
    return c;
  }
  function hexA(hex, a) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function drawGlow(color, x, y, radius, alpha) {
    const img = glow(color, 64);
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }

  /* ---------- Background ---------- */
  let stars = [];
  let nebulas = [];
  function buildBackground() {
    stars = [];
    const count = Math.round((W * H) / 4500);
    for (let i = 0; i < count; i++) {
      const layer = Math.random();
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        f: layer < 0.6 ? 0.05 : layer < 0.9 ? 0.12 : 0.25,
        s: layer < 0.6 ? 1 : layer < 0.9 ? 1.5 : 2.2,
        tw: Math.random() * TAU
      });
    }
    nebulas = [
      { x: 0.2, y: 0.3, r: 0.55, c: '#6b2bd6' },
      { x: 0.8, y: 0.7, r: 0.6, c: '#1f6fd6' },
      { x: 1.4, y: 0.2, r: 0.5, c: '#d62b8a' }
    ];
  }
  function drawBackground(time) {
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#070a1f');
    grd.addColorStop(1, '#140a2a');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    const span = Math.max(W, H);
    for (const n of nebulas) {
      const px = (((n.x * span - cam.x * zoom * 0.03) % (span * 1.6)) + span * 1.6) % (span * 1.6) - span * 0.3;
      drawGlow(n.c, px, n.y * H - cam.y * zoom * 0.03, n.r * span, 0.22);
    }
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      const x = (((s.x - cam.x * zoom * s.f) % W) + W) % W;
      const y = (((s.y - cam.y * zoom * s.f) % H) + H) % H;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.5 + s.tw);
      ctx.fillRect(x, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- World state ---------- */
  let planets = [], coins = [], holes = [], particles = [], floaters = [];
  let player = null;
  let run = null;
  let nextIdx = 0;
  let lastPlanet = null;
  const cam = { x: 0, y: 0, shake: 0 };
  let state = 'boot';            // boot | play | dying | panel | paused
  let dyingT = 0;
  let deathReason = '';
  let inputQueued = false;
  let totalPlay = 0;             // seconds of gameplay this session
  let runsThisSession = 0;
  let lastOfferRun = -10;
  let skipNextMidgame = false;
  let rewardReadyAt = 0;         // Date.now() ms when the next optional rewarded bonus is allowed
  let happyDone = false;
  let isTouch = false;
  let time = 0;

  const diff = (idx) => clamp(idx / 60, 0, 1);
  const orbitSpeed = (p) => (190 + 70 * diff(run.maxIdx)) * (p.type === 'ice' ? 1.4 : 1);
  const launchSpeed = () => 440 + 100 * diff(run.maxIdx);
  const lifeTime = (p) => (5.0 - 1.7 * diff(p.idx) + 0.8 * save.stability) * (p.type === 'lava' ? 0.6 : 1);

  function spawnPlanet() {
    const idx = nextIdx++;
    const d = diff(idx);
    let type = 'normal';
    if (idx >= 4) {
      const r = Math.random();
      if (r < 0.17) type = 'ice';
      else if (idx >= 9 && r < 0.32) type = 'lava';
    }
    const r = idx === 0 ? 42 : rand(lerp(30, 22, d), lerp(46, 34, d));
    const R = r + (idx === 0 ? 52 : rand(36, 48));
    let x = 0, y = 0;
    if (lastPlanet) {
      const gap = rand(lerp(60, 100, d), lerp(120, 175, d));
      y = clamp(lastPlanet.y + rand(-1, 1) * lerp(110, 200, d), -190, 190);
      const need = lastPlanet.R + R + gap;
      const dy = y - lastPlanet.y;
      const dx = Math.sqrt(Math.max(need * need - dy * dy, 0));
      x = lastPlanet.x + Math.max(dx, lastPlanet.R * 0.5 + R * 0.5 + 70);
    }
    const styles = PLANET_STYLES[type];
    const p = {
      idx, x, y, r, R, type,
      style: styles[Math.floor(Math.random() * styles.length)],
      life: Infinity, maxLife: 0, visited: false, collapsed: false, coinsMade: false,
      rot: rand(0, TAU), spin: rand(-0.35, 0.35), seed: Math.random(), asteroid: null,
      craters: Array.from({ length: 3 }, () => ({ a: rand(0, TAU), d: rand(0.2, 0.65), s: rand(0.12, 0.22) }))
    };
    if (idx >= 8 && Math.random() < lerp(0.25, 0.5, d)) {
      p.asteroid = { a: rand(0, TAU), w: (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 0.8) };
    }
    planets.push(p);
    if (lastPlanet && idx >= 11 && Math.random() < lerp(0.2, 0.42, d)) spawnHole(lastPlanet, p);
    lastPlanet = p;
  }

  function spawnHole(a, b) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    const side = Math.random() < 0.5 ? -1 : 1;
    const off = rand(110, 160) * side;
    const hx = mx - (dy / L) * off, hy = my + (dx / L) * off;
    for (const p of planets) if (Math.hypot(p.x - hx, p.y - hy) < p.R + 80) return;
    for (const h of holes) if (Math.hypot(h.x - hx, h.y - hy) < 300) return;
    holes.push({ x: hx, y: hy, rot: rand(0, TAU) });
    if (Math.random() < 0.6) {
      // risky big star near the black hole
      const ang = Math.atan2(my - hy, mx - hx);
      coins.push({ x: hx + Math.cos(ang) * 62, y: hy + Math.sin(ang) * 62, v: 5, t: rand(0, TAU), taken: false, appear: 1, delay: 0 });
    }
  }

  /* Stars are laid out on the real trajectory that reaches the next planet,
     computed once the player's orbit direction is known. */
  function makeCoinPath(a) {
    if (a.coinsMade) return;
    a.coinsMade = true;
    const b = planets.find((p) => p.idx === a.idx + 1);
    if (!b || Math.random() < 0.15) return;
    const s = player.dir;
    let ux = b.x - a.x, uy = b.y - a.y, L = Math.hypot(ux, uy);
    ux /= L; uy /= L;
    let px = a.x, py = a.y;
    for (let k = 0; k < 3; k++) {
      const nx = s > 0 ? uy : -uy, ny = s > 0 ? -ux : ux;
      px = a.x + nx * a.R; py = a.y + ny * a.R;
      ux = b.x - px; uy = b.y - py; L = Math.hypot(ux, uy); ux /= L; uy /= L;
    }
    // simulate the flight with the same physics as the game
    const sp = launchSpeed();
    let x = px, y = py, vx = ux * sp, vy = uy * sp, dist = 0, nextDrop = 34;
    const pts = [];
    for (let i = 0; i < 600; i++) {
      for (const h of holes) {
        const hx = h.x - x, hy = h.y - y, d2 = hx * hx + hy * hy;
        if (d2 < HOLE_PULL * HOLE_PULL) {
          const dd = Math.sqrt(d2), acc = HOLE_G / Math.max(d2, 900);
          vx += (hx / dd) * acc * STEP; vy += (hy / dd) * acc * STEP;
          if (dd < HOLE_CORE + 20) return;
        }
      }
      const ox = x, oy = y;
      x += vx * STEP; y += vy * STEP;
      dist += Math.hypot(x - ox, y - oy);
      if (Math.hypot(x - b.x, y - b.y) < b.R + 16) break;
      if (dist > nextDrop) { pts.push([x, y]); nextDrop += 34; }
      if (i === 599) return; // trajectory misses: no stars
    }
    if (pts.length < 2) return;
    pts.slice(0, 8).forEach((q, i) => coins.push({ x: q[0], y: q[1], v: 1, t: i * 0.6, taken: false, appear: 0, delay: i * 0.05 }));
  }

  /* ---------- Run lifecycle ---------- */
  function startRun() {
    planets = []; coins = []; holes = []; particles = []; floaters = [];
    nextIdx = 0; lastPlanet = null;
    for (let i = 0; i < 7; i++) spawnPlanet();
    const p0 = planets[0];
    p0.visited = true;
    run = { score: 0, stars: 0, maxIdx: 0, continued: false, doubled: false, time: 0, leaps: 0 };
    player = { mode: 'orbit', planet: p0, from: null, ang: -Math.PI / 2, dir: 1, x: p0.x, y: p0.y - p0.R, vx: 0, vy: 0, flyT: 0, inv: 0, trail: [] };
    cam.x = p0.x + Math.min(150, W / zoom / 2 - 140); cam.y = 0; cam.shake = 0;
    makeCoinPath(p0);
    inputQueued = false;
    state = 'play';
    hideOverlay();
    showTutorialHint();
    updateHUD();
    CG.gameplayStart();
  }

  function leap() {
    const p = player.planet;
    const sp = launchSpeed();
    player.vx = -Math.sin(player.ang) * player.dir * sp;
    player.vy = Math.cos(player.ang) * player.dir * sp;
    player.mode = 'fly';
    player.from = p;
    player.flyT = 0;
    if (p.life === Infinity) { p.life = p.maxLife = lifeTime(p); }
    run.leaps++;
    burst(player.x, player.y, SKINS[save.skin].glow, 10, 120, 0.35);
    SFX.leap();
  }

  function capture(p) {
    player.mode = 'orbit';
    player.planet = p;
    player.ang = Math.atan2(player.y - p.y, player.x - p.x);
    const cross = (player.x - p.x) * player.vy - (player.y - p.y) * player.vx;
    player.dir = cross >= 0 ? 1 : -1;
    player.x = p.x + Math.cos(player.ang) * p.R;
    player.y = p.y + Math.sin(player.ang) * p.R;
    if (!p.visited) { p.visited = true; p.life = p.maxLife = lifeTime(p); }
    armAsteroid(p);

    if (p.idx > run.maxIdx) {
      const gain = p.idx - run.maxIdx;
      run.score += gain;
      run.maxIdx = p.idx;
      floater(player.x, player.y - 26, gain > 1 ? t('skip', { n: gain }) : '+1', gain > 1 ? '#ffd34d' : '#ffffff', gain > 1 ? 30 : 24);
      burst(player.x, player.y, p.style.ring, 18, 200, 0.6);
      SFX.capture(gain);
      if (!save.tutorial) { save.tutorial = true; persist(); hideHint(); }
    } else {
      SFX.softCapture();
    }
    makeCoinPath(p);
    updateHUD();
  }

  /* The asteroid starts on the opposite side of the ring and chases the comet,
     slightly faster than it: a readable "leave before it catches you" threat. */
  function armAsteroid(p) {
    if (!p.asteroid) return;
    const w = orbitSpeed(p) / p.R;
    p.asteroid.a = player.ang - player.dir * Math.PI;
    p.asteroid.w = player.dir * w * lerp(1.25, 1.5, diff(p.idx));
  }

  function die(reason) {
    if (state !== 'play') return;
    state = 'dying';
    dyingT = 1.0;
    deathReason = reason;
    if (reason === 'collapse') {
      const p = player.planet;
      p.collapsed = true;
      burst(p.x, p.y, p.style.ring, 50, 260, 1.1);
    }
    burst(player.x, player.y, SKINS[save.skin].glow, 40, 320, 1.0);
    burst(player.x, player.y, '#ffffff', 16, 180, 0.6);
    cam.shake = 14;
    player.mode = 'dead';
    SFX.death();
    hideHint();
    CG.gameplayStop();
  }

  function afterDeath() {
    runsThisSession++;
    const adOk = CG.canRewarded();
    const eligible = !run.continued && run.score >= 5 && runsThisSession - lastOfferRun >= 2 && (adOk || save.stars >= CONTINUE_COST);
    if (eligible) {
      lastOfferRun = runsThisSession;
      showContinue();
    } else {
      finishRun();
    }
  }

  function revive() {
    let p = player.planet;
    if (!p || planets.indexOf(p) < 0) p = planets.find((q) => q.idx === run.maxIdx) || planets[0];
    p.collapsed = false;
    p.life = p.maxLife = lifeTime(p);
    run.continued = true;
    skipNextMidgame = true; // never chain a midgame ad right after a rewarded continue
    player.mode = 'orbit';
    player.planet = p;
    player.trail = [];
    player.inv = 2.0;
    armAsteroid(p);
    player.x = p.x + Math.cos(player.ang) * p.R;
    player.y = p.y + Math.sin(player.ang) * p.R;
    burst(player.x, player.y, '#ffffff', 30, 220, 0.8);
    SFX.revive();
    toast(t('revived'));
    hideOverlay();
    state = 'play';
    CG.gameplayStart();
  }

  function finishRun() {
    const newBest = run.score > save.best;
    if (newBest) save.best = run.score;
    save.runs++;
    persist(true);
    if (newBest && run.score >= 25 && !happyDone) {
      happyDone = true;
      CG.happytime();
      SFX.record();
    }
    showResults(newBest);
  }

  /* ---------- Update ---------- */
  function update(dt) {
    run.time += dt;
    totalPlay += dt;
    for (const p of planets) {
      p.rot += p.spin * dt;
      if (p.asteroid) p.asteroid.a += p.asteroid.w * dt;
    }
    for (const h of holes) h.rot += dt * 1.6;
    if (player.inv > 0) player.inv -= dt;

    if (inputQueued) {
      inputQueued = false;
      if (player.mode === 'orbit') leap();
    }

    if (player.mode === 'orbit') {
      const p = player.planet;
      player.ang += (player.dir * orbitSpeed(p) / p.R) * dt;
      player.x = p.x + Math.cos(player.ang) * p.R;
      player.y = p.y + Math.sin(player.ang) * p.R;
      if (p.life !== Infinity) {
        const before = p.life;
        p.life -= dt;
        if (p.life < 1.5 && Math.floor(before * 4) !== Math.floor(p.life * 4)) SFX.warn();
        if (p.life <= 0) { die('collapse'); return; }
      }
    } else if (player.mode === 'fly') {
      for (const h of holes) {
        const hx = h.x - player.x, hy = h.y - player.y, d2 = hx * hx + hy * hy;
        if (d2 < HOLE_PULL * HOLE_PULL) {
          const dd = Math.sqrt(d2);
          if (dd < HOLE_CORE) { die('hole'); return; }
          const acc = HOLE_G / Math.max(d2, 900);
          player.vx += (hx / dd) * acc * dt;
          player.vy += (hy / dd) * acc * dt;
        }
      }
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.flyT += dt;
      for (const p of planets) {
        if (p.collapsed) continue;
        if (p === player.from && player.flyT < 0.3) continue;
        const dx = player.x - p.x, dy = player.y - p.y;
        if (dx * dx + dy * dy <= p.R * p.R) { capture(p); break; }
      }
      if (player.mode === 'fly') {
        const viewHalfW = W / zoom / 2;
        if (player.flyT > MAX_FLIGHT || Math.abs(player.y) > 520 || player.x < cam.x - viewHalfW - 60) { die('lost'); return; }
      }
    }

    // asteroids
    if (player.inv <= 0) {
      for (const p of planets) {
        if (!p.asteroid || p.collapsed) continue;
        const ax = p.x + Math.cos(p.asteroid.a) * p.R, ay = p.y + Math.sin(p.asteroid.a) * p.R;
        if (Math.hypot(ax - player.x, ay - player.y) < 14) { die('asteroid'); return; }
      }
    }

    // stars
    const magnet = MAGNET_RADIUS[save.magnet];
    for (const c of coins) {
      if (c.taken) continue;
      const dx = player.x - c.x, dy = player.y - c.y, d = Math.hypot(dx, dy);
      if (magnet && d < magnet && d > 1) { c.x += (dx / d) * 520 * dt; c.y += (dy / d) * 520 * dt; }
      if (d < (c.v > 1 ? 26 : 21)) {
        c.taken = true;
        run.stars += c.v;
        save.stars += c.v;
        persist();
        burst(c.x, c.y, '#ffd34d', c.v > 1 ? 18 : 6, 140, 0.4);
        if (c.v > 1) floater(c.x, c.y - 20, '+' + c.v, '#ffd34d', 26);
        SFX.coin(c.v > 1);
        updateHUD();
      }
    }

    // trail
    player.trail.push(player.x, player.y);
    if (player.trail.length > 44) player.trail.splice(0, 2);

    // stream the world
    const viewHalfW = W / zoom / 2;
    while (lastPlanet.x < cam.x + viewHalfW + 900) spawnPlanet();
    const left = cam.x - viewHalfW - 400;
    planets = planets.filter((p) => p.x + p.R > left || p === player.planet);
    coins = coins.filter((c) => !c.taken && c.x > left);
    holes = holes.filter((h) => h.x > left);
  }

  function updateCamera(dt) {
    if (!player) return;
    let tx, ty;
    // look ahead, but keep the current planet on screen on narrow (portrait) views
    const ahead = Math.min(150, W / zoom / 2 - 140);
    if (player.mode === 'orbit') { tx = player.planet.x + ahead; ty = player.planet.y * 0.55; }
    else { tx = player.x + ahead - 20; ty = player.y * 0.55; }
    const k = Math.min(1, dt * 2.6);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * Math.min(1, dt * 2);
    cam.shake = Math.max(0, cam.shake - dt * 30);
  }

  function updateFx(dt) {
    for (const p of particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt; p.vy *= 1 - 2.2 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const f of floaters) { f.y -= 40 * dt; f.life -= dt; }
    floaters = floaters.filter((f) => f.life > 0);
    for (const c of coins) {
      c.t += dt * 3;
      if (c.appear < 1) { if (c.delay > 0) c.delay -= dt; else c.appear = Math.min(1, c.appear + dt * 4); }
    }
  }

  function burst(x, y, color, n, speed, life) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), s = rand(0.3, 1) * speed;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.5, 1) * life, max: life, color, size: rand(1.5, 3.5) });
    }
    if (particles.length > 500) particles.splice(0, particles.length - 500);
  }
  function floater(x, y, text, color, size) {
    floaters.push({ x, y, text, color, size, life: 0.9 });
  }

  /* ---------- Render ---------- */
  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawBackground(time);
    if (!player) return;
    const sx = cam.shake ? rand(-cam.shake, cam.shake) : 0;
    const sy = cam.shake ? rand(-cam.shake, cam.shake) : 0;
    ctx.save();
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-cam.x, -cam.y);

    for (const h of holes) drawHole(h);
    for (const p of planets) drawPlanet(p);
    for (const c of coins) drawCoin(c);
    drawPlayer();

    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of floaters) {
      ctx.globalAlpha = clamp(f.life / 0.5, 0, 1);
      ctx.font = '900 ' + f.size + 'px "Trebuchet MS", system-ui, sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawPlanet(p) {
    if (p.collapsed) return;
    const st = p.style;
    let shakeX = 0, shakeY = 0;
    if (p.visited && p.life < 1.2) { shakeX = rand(-2, 2); shakeY = rand(-2, 2); }
    const x = p.x + shakeX, y = p.y + shakeY;

    // orbit ring
    const isNext = run && p.idx === run.maxIdx + 1;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 9]);
    ctx.lineDashOffset = -time * 20;
    ctx.strokeStyle = hexA(st.ring, isNext ? 0.45 + 0.25 * Math.sin(time * 5) : 0.28);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.R, 0, TAU); ctx.stroke();
    ctx.restore();

    // life arc
    if (p.visited && p.life !== Infinity && p.maxLife > 0) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      const col = k > 0.5 ? '#7dffb0' : k > 0.25 ? '#ffd34d' : '#ff4d4d';
      const flash = k < 0.25 ? 0.5 + 0.5 * Math.sin(time * 20) : 1;
      ctx.strokeStyle = hexA(col, 0.85 * flash);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.R + 7, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
      ctx.lineCap = 'butt';
    }

    drawGlow(st.ring, x, y, p.r * 2.6, p.type === 'lava' ? 0.55 : 0.35);

    // body
    const grd = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.4, p.r * 0.1, x, y, p.r);
    grd.addColorStop(0, st.a);
    grd.addColorStop(1, st.b);
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.clip();
    ctx.translate(x, y); ctx.rotate(p.rot);
    ctx.fillStyle = st.band;
    if (p.type === 'lava') {
      ctx.strokeStyle = st.band; ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const a = p.seed * 10 + i * 1.6;
        ctx.moveTo(Math.cos(a) * p.r * 0.1, Math.sin(a) * p.r * 0.1);
        ctx.lineTo(Math.cos(a + 0.3) * p.r * 0.6, Math.sin(a + 0.3) * p.r * 0.6);
        ctx.lineTo(Math.cos(a - 0.1) * p.r * 1.1, Math.sin(a - 0.1) * p.r * 1.1);
        ctx.stroke();
      }
    } else {
      for (let i = -2; i <= 2; i++) ctx.fillRect(-p.r, i * p.r * 0.38 - p.r * 0.08, p.r * 2, p.r * 0.16);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (const c of p.craters) {
        ctx.beginPath(); ctx.arc(Math.cos(c.a) * p.r * c.d, Math.sin(c.a) * p.r * c.d, p.r * c.s, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    // terminator shading
    const sh = ctx.createRadialGradient(x - p.r * 0.5, y - p.r * 0.5, p.r * 0.2, x, y, p.r * 1.05);
    sh.addColorStop(0, 'rgba(255,255,255,0.18)');
    sh.addColorStop(0.6, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, TAU); ctx.fill();

    if (p.type === 'ice') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 3; i++) {
        const a = p.rot + i * 2.1;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * p.r * 0.5, y + Math.sin(a) * p.r * 0.5, 2, 0, TAU); ctx.fill();
      }
    }

    // asteroid
    if (p.asteroid) {
      const ax = p.x + Math.cos(p.asteroid.a) * p.R, ay = p.y + Math.sin(p.asteroid.a) * p.R;
      drawGlow('#ff6a3a', ax, ay, 26, 0.5);
      ctx.save();
      ctx.translate(ax, ay); ctx.rotate(time * 2);
      ctx.fillStyle = '#8a7768';
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU, rr = 9 * (0.75 + 0.25 * Math.sin(i * 2.3 + p.seed * 9));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.arc(2, 1, 3, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawHole(h) {
    drawGlow('#7a3cff', h.x, h.y, 130, 0.45);
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.rot);
    ctx.lineCap = 'round';
    const arcs = [[44, '#c08bff', 3], [34, '#ff7ad9', 2.5], [27, '#8fd3ff', 2]];
    arcs.forEach((a, i) => {
      ctx.strokeStyle = a[1]; ctx.lineWidth = a[2];
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(0, 0, a[0], i * 2, i * 2 + 2.4); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, a[0], i * 2 + Math.PI, i * 2 + Math.PI + 1.6); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(h.x, h.y, HOLE_CORE + 4, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,255,0.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(h.x, h.y, HOLE_CORE + 4, 0, TAU); ctx.stroke();
  }

  function starPath(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function drawCoin(c) {
    if (c.taken || c.appear <= 0) return;
    const big = c.v > 1;
    const r = (big ? 14 : 8) * c.appear * (1 + 0.1 * Math.sin(c.t * 2));
    drawGlow('#ffd34d', c.x, c.y, r * 3, big ? 0.7 : 0.5);
    ctx.fillStyle = big ? '#fff1a8' : '#ffd34d';
    starPath(c.x, c.y, r, Math.sin(c.t) * 0.4);
    ctx.fill();
  }

  function drawPlayer() {
    if (player.mode === 'dead') return;
    const skin = SKINS[save.skin];
    const tr = player.trail;
    const n = tr.length / 2;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = i / n;
      let col;
      if (skin.trail === 'rainbow') col = 'hsl(' + ((time * 120 + i * 9) % 360) + ',100%,65%)';
      else col = k > 0.5 ? skin.trail[0] : skin.trail[1];
      ctx.globalAlpha = k * 0.55;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tr[i * 2], tr[i * 2 + 1], 1 + k * 7, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const blink = player.inv > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) return;
    drawGlow(skin.glow, player.x, player.y, 34, 0.9);
    ctx.fillStyle = skin.core;
    ctx.beginPath(); ctx.arc(player.x, player.y, 7.5, 0, TAU); ctx.fill();
    if (save.skin === 7) { ctx.strokeStyle = '#e0a0ff'; ctx.lineWidth = 2; ctx.stroke(); }
  }

  /* ---------- HUD & UI ---------- */
  function updateHUD() {
    hudStars.textContent = save.stars;
    hudScore.textContent = run ? run.score : 0;
    hudBest.textContent = save.best > 0 ? t('best') + ' ' + save.best : '';
    btnMute.innerHTML = save.muted ? ICON.soundOff : ICON.soundOn;
  }

  function showTutorialHint() {
    if (save.tutorial) { hideHint(); return; }
    hint.innerHTML = (isTouch ? t('hintTouch') : t('hintDesktop')) + '<br><small style="font-size:.75em;opacity:.8">' + t('hintGoal') + '</small>';
    hint.style.borderRadius = '18px';
    hint.style.textAlign = 'center';
    hint.classList.remove('hidden');
  }
  function hideHint() { hint.classList.add('hidden'); }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  let panelShownAt = 0;
  let panelKind = '';
  let shopReturn = 'results';
  let shopTab = 'skins';
  function showPanel(kind, html, wide) {
    panelKind = kind;
    panel.className = 'panel' + (wide ? ' wide' : '');
    panel.innerHTML = html;
    overlay.classList.remove('hidden');
    panelShownAt = performance.now();
    if (state !== 'paused') state = 'panel';
  }
  function hideOverlay() { overlay.classList.add('hidden'); panelKind = ''; }

  function reasonText() {
    return { collapse: t('reasonCollapse'), lost: t('reasonLost'), asteroid: t('reasonAsteroid'), hole: t('reasonHole') }[deathReason] || '';
  }

  function showContinue() {
    const adOk = CG.canRewarded();
    const canPay = save.stars >= CONTINUE_COST;
    let html = '<h2>' + t('continueQ') + '</h2>' +
      '<p class="sub">' + reasonText() + '</p>' +
      '<div class="score-big">' + run.score + '</div>' +
      '<div class="btns">';
    if (adOk) html += '<button class="btn" data-act="cont-ad">' + ICON.video + t('watchAd') + '</button>';
    html += '<button class="btn" data-act="cont-pay"' + (canPay ? '' : ' disabled') + '>' + ICON.star + t('payStars', { n: CONTINUE_COST }) + '</button>';
    html += '<button class="btn" data-act="cont-no">' + t('noThanks') + '</button></div>';
    if (CG.adblock) html += '<p class="notice">' + t('adblockNotice') + '</p>';
    showPanel('continue', html);
  }

  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function rewardButton(act, label) {
    if (CG.adblock && CG.sdk) return '<p class="notice">' + t('adblockNotice') + '</p>';
    if (!CG.canRewarded()) return '';
    const wait = (rewardReadyAt - Date.now()) / 1000;
    if (wait > 0) return '<button class="btn" disabled data-timer="1">' + ICON.video + '<span>' + t('availableIn', { t: fmtTime(wait) }) + '</span></button>';
    return '<button class="btn" data-act="' + act + '">' + ICON.video + label + '</button>';
  }

  function showResults(newBest) {
    let html = '<p class="sub">' + reasonText() + '</p>' +
      '<div class="label">' + t('score') + '</div>' +
      '<div class="score-big">' + run.score + '</div>' +
      (newBest && run.score > 0 ? '<div class="badge">' + t('newBest') + '</div>' : '<div class="best">' + t('best') + ': ' + save.best + '</div>') +
      '<div class="earned">' + ICON.star + ' +' + run.stars + '</div>' +
      '<div class="btns row">' +
      '<button class="btn" data-act="again">' + ICON.play + t('playAgain') + '</button>' +
      '<button class="btn" data-act="shop">' + ICON.cart + t('shop') + '</button>' +
      '</div>';
    if (run.stars > 0 && !run.doubled) {
      const b = rewardButton('double', t('doubleStars', { n: run.stars }) + ICON.star);
      if (b) html += '<div class="btns">' + b + '</div>';
    }
    showPanel('results', html);
    updateHUD();
  }

  function showPause() {
    const html = '<h2>' + t('paused') + '</h2><div class="btns">' +
      '<button class="btn" data-act="resume">' + ICON.play + t('resume') + '</button>' +
      '<button class="btn" data-act="shop">' + ICON.cart + t('shop') + '</button>' +
      '<button class="btn" data-act="sound">' + (save.muted ? ICON.soundOff + t('soundOff') : ICON.soundOn + t('soundOn')) + '</button>' +
      '</div>';
    showPanel('pause', html);
  }

  function skinSwatch(i) {
    const s = SKINS[i];
    const tr = s.trail === 'rainbow' ? 'conic-gradient(#ff5e5e,#ffd34d,#6dffc1,#5fe3ff,#a875ff,#ff5e5e)' :
      'radial-gradient(circle at 35% 35%,' + s.core + ' 0 18%,' + s.trail[0] + ' 45%,' + s.trail[1] + ' 100%)';
    return '<div class="swatch" style="background:' + tr + ';box-shadow:0 0 16px ' + s.glow + '"></div>';
  }

  function showShop() {
    let html = '<div class="shop-head"><h2>' + t('shop') + '</h2><div class="wallet">' + ICON.star + save.stars + '</div></div>' +
      '<div class="tabs">' +
      '<button class="tab' + (shopTab === 'skins' ? ' active' : '') + '" data-act="tab-skins">' + t('comets') + '</button>' +
      '<button class="tab' + (shopTab === 'up' ? ' active' : '') + '" data-act="tab-up">' + t('upgrades') + '</button>' +
      '</div><div class="grid' + (shopTab === 'up' ? ' two' : '') + '">';
    if (shopTab === 'skins') {
      const names = t('skins');
      SKINS.forEach((s, i) => {
        const owned = save.skins.includes(i);
        const eq = save.skin === i;
        let btn;
        if (eq) btn = '<button class="btn" disabled>' + t('equipped') + '</button>';
        else if (owned) btn = '<button class="btn" data-act="equip" data-i="' + i + '">' + t('equip') + '</button>';
        else btn = '<button class="btn" data-act="buyskin" data-i="' + i + '"' + (save.stars < s.price ? ' disabled' : '') + '>' + ICON.star + s.price + '</button>';
        html += '<div class="card' + (eq ? ' equipped' : '') + '">' + skinSwatch(i) + '<div class="name">' + names[i] + '</div>' + btn + '</div>';
      });
    } else {
      ['magnet', 'stability'].forEach((key) => {
        const u = UPGRADES[key];
        const lvl = save[key];
        let pips = '<div class="pips">';
        for (let i = 0; i < u.prices.length; i++) pips += '<div class="pip' + (i < lvl ? ' on' : '') + '"></div>';
        pips += '</div>';
        const price = u.prices[lvl];
        const btn = lvl >= u.prices.length ? '<button class="btn" disabled>' + t('max') + '</button>' :
          '<button class="btn" data-act="buyup" data-k="' + key + '"' + (save.stars < price ? ' disabled' : '') + '>' + ICON.star + price + '</button>';
        html += '<div class="card"><div class="up-ico">' + u.icon + '</div><div class="name">' + t(key) + '</div><div class="desc">' + t(key + 'Desc') + '</div>' + pips + btn + '</div>';
      });
    }
    html += '</div><div class="btns">';
    const fb = rewardButton('freestars', t('freeStars', { n: SHOP_REWARD }) + ICON.star);
    if (fb) html += fb;
    html += '<button class="btn" data-act="back">' + ICON.back + t('back') + '</button></div>';
    showPanel('shop', html, true);
  }

  /* ---------- Actions ---------- */
  async function onAction(act, target) {
    if (performance.now() - panelShownAt < 250) return; // avoid accidental double taps
    SFX.ensure();
    SFX.click();
    switch (act) {
      case 'cont-ad': {
        blocker.classList.remove('hidden');
        const r = await CG.requestAd('rewarded');
        blocker.classList.add('hidden');
        if (r.ok) revive();
        else { toast(t('adNotAvailable')); showContinue(); }
        break;
      }
      case 'cont-pay':
        if (save.stars >= CONTINUE_COST) { save.stars -= CONTINUE_COST; persist(true); updateHUD(); revive(); }
        break;
      case 'cont-no':
        finishRun();
        break;
      case 'again':
        await playAgain();
        break;
      case 'shop':
        shopReturn = panelKind === 'pause' ? 'pause' : 'results';
        showShop();
        break;
      case 'back':
        if (shopReturn === 'pause') showPause(); else showResults(false);
        break;
      case 'tab-skins': shopTab = 'skins'; showShop(); break;
      case 'tab-up': shopTab = 'up'; showShop(); break;
      case 'equip':
        save.skin = +target.dataset.i; persist(true); showShop();
        break;
      case 'buyskin': {
        const i = +target.dataset.i;
        if (save.stars >= SKINS[i].price && !save.skins.includes(i)) {
          save.stars -= SKINS[i].price; save.skins.push(i); save.skin = i;
          persist(true); SFX.buy(); toast(t('bought')); updateHUD(); showShop();
        } else toast(t('notEnough'));
        break;
      }
      case 'buyup': {
        const k = target.dataset.k;
        const price = UPGRADES[k].prices[save[k]];
        if (price !== undefined && save.stars >= price) {
          save.stars -= price; save[k]++;
          persist(true); SFX.buy(); updateHUD(); showShop();
        } else toast(t('notEnough'));
        break;
      }
      case 'double':
      case 'freestars': {
        blocker.classList.remove('hidden');
        const r = await CG.requestAd('rewarded');
        blocker.classList.add('hidden');
        if (r.ok) {
          const n = act === 'double' ? run.stars : SHOP_REWARD;
          save.stars += n;
          if (act === 'double') run.doubled = true;
          rewardReadyAt = Date.now() + DOUBLE_COOLDOWN * 1000;
          skipNextMidgame = true;
          persist(true); SFX.buy(); toast(t('rewardStars', { n })); updateHUD();
        } else {
          toast(t('adNotAvailable'));
        }
        if (act === 'double') showResults(false); else showShop();
        break;
      }
      case 'resume':
        resume();
        break;
      case 'sound':
        toggleMute();
        showPause();
        break;
    }
  }

  async function playAgain() {
    // Midgame ad at a natural break (between runs). The SDK itself limits the frequency;
    // we additionally wait for some real gameplay and never chain it after a rewarded ad.
    if (CG.canMidgame() && !skipNextMidgame && totalPlay > 45) {
      blocker.classList.remove('hidden');
      await CG.requestAd('midgame');
      blocker.classList.add('hidden');
    }
    skipNextMidgame = false;
    startRun();
  }

  function pause() {
    if (state !== 'play') return;
    state = 'paused';
    CG.gameplayStop();
    showPause();
  }
  function resume() {
    hideOverlay();
    state = 'play';
    inputQueued = false;
    CG.gameplayStart();
  }

  function toggleMute() {
    save.muted = !save.muted;
    SFX.setUserMuted(save.muted);
    persist(true);
    updateHUD();
  }

  /* ---------- Input ---------- */
  function press() {
    SFX.ensure();
    if (state === 'play') inputQueued = true;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') isTouch = true;
    // keep keyboard focus inside the game iframe on CrazyGames
    try { window.focus(); } catch (err) { /* ignore */ }
    press();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchend', () => SFX.ensure(), { passive: true }); // iOS audio resume

  const LEAP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'Enter', 'NumpadEnter'];
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyP') {
      if (state === 'play') pause(); else if (state === 'paused' && panelKind === 'pause') resume();
      return;
    }
    if (e.code === 'KeyM') { SFX.ensure(); toggleMute(); if (panelKind === 'pause') showPause(); return; }
    if (LEAP_KEYS.includes(e.code)) {
      if (state === 'play') { press(); return; }
      // keyboard shortcut on the results screen only
      if (state === 'panel' && panelKind === 'results' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        onAction('again');
      }
    }
  });

  overlay.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    onAction(b.dataset.act, b);
  });
  btnPause.innerHTML = ICON.pause;
  btnPause.addEventListener('click', (e) => { e.stopPropagation(); SFX.ensure(); if (state === 'play') pause(); else if (state === 'paused') resume(); });
  btnMute.addEventListener('click', (e) => { e.stopPropagation(); SFX.ensure(); toggleMute(); if (panelKind === 'pause') showPause(); });
  [btnPause, btnMute].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));

  document.addEventListener('visibilitychange', () => {
    SFX.setHidden(document.hidden);
    // Tab switch: freeze the game but do not send gameplayStop (CrazyGames handles focus itself).
    if (document.hidden && state === 'play') { state = 'paused'; showPause(); }
  });

  // live countdown on disabled "bonus ready in" buttons
  setInterval(() => {
    const b = panel.querySelector('[data-timer]');
    if (!b) return;
    const wait = (rewardReadyAt - Date.now()) / 1000;
    if (wait <= 0) { if (panelKind === 'results') showResults(false); else if (panelKind === 'shop') showShop(); }
    else b.querySelector('span').textContent = t('availableIn', { t: fmtTime(wait) });
  }, 1000);

  /* ---------- Main loop ---------- */
  let acc = 0;
  let last = performance.now();
  let manual = false; // tools only: step the game frame by frame (video capture)
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (!manual) tick(dt);
    requestAnimationFrame(frame);
  }
  function tick(dt) {
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;
    time += dt;
    if (state === 'play') {
      acc += dt;
      while (acc >= STEP && state === 'play') { update(STEP); acc -= STEP; }
    } else {
      acc = 0;
      if (state === 'dying') {
        dyingT -= dt;
        if (dyingT <= 0) { state = 'panel'; afterDeath(); }
      }
    }
    if (state === 'play' || state === 'dying') updateCamera(dt);
    updateFx(dt);
    render();
  }

  /* ---------- Boot ---------- */
  async function boot() {
    resize();
    window.addEventListener('resize', resize);
    await CG.init();
    CG.loadingStart();

    const info = CG.systemInfo();
    I18N.setLocale((info && info.locale) || navigator.language || 'en');
    const devType = info && info.device && info.device.type;
    if (devType) isTouch = devType === 'mobile' || devType === 'tablet';
    else isTouch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    loadSave();
    SFX.userMuted = !!save.muted;
    SFX.sdkMuted = !!CG.settings.muteAudio;
    CG.onSettings = (s) => SFX.setSdkMuted(!!s.muteAudio);
    CG.onAdAudio = (playing) => SFX.setAdMuted(playing);

    CG.loadingStop();
    requestAnimationFrame((n) => { last = n; requestAnimationFrame(frame); });
    startRun(); // land the player straight into gameplay
    canvas.focus();
  }

  // test hooks (harmless in production)
  window.__cometLeap = {
    get state() { return state; },
    get run() { return run; },
    get player() { return player; },
    get planets() { return planets; },
    get holes() { return holes; },
    get save() { return save; },
    press,
    setManual(v) { manual = !!v; },
    step(dt) { tick(dt); }
  };

  boot();
})();
