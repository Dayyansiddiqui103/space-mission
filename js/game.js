/* ============================================================================
   SPACE ADVENTURE — Playable Planet Exploration Engine (All 8 Levels!)
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  let rafId = null;
  let running = false;
  let paused = false;
  let modalPaused = false;
  let state = null;
  let onReturnEarthCb = null;
  let onExitMapCb = null;
  let onExitHomeCb = null;

  const keys = {};
  const touchDir = { up: false, down: false, left: false, right: false };

  function clearInputs() {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    touchDir.up = false;
    touchDir.down = false;
    touchDir.left = false;
    touchDir.right = false;
  }

  function isEffectivelyPaused() {
    return paused || modalPaused || (SG.Poki && SG.Poki.isAdPlaying());
  }

  const canvas = () => document.getElementById('game-canvas');
  const miniCanvas = () => document.getElementById('minimap-canvas');

  // Helper distance & clamp
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function showToast(text, duration) {
    const el = document.getElementById('game-toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), duration || 2400);
  }

  function showWarning(text) {
    const el = document.getElementById('game-warning-banner');
    if (!text) {
      el.classList.add('hidden');
      return;
    }
    el.textContent = text;
    el.classList.remove('hidden');
  }

  // Spawn particles (sparkles, dust, confetti)
  function addBurst(x, y, color, count) {
    for (let i = 0; i < (count || 16); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 145;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 4.5,
        color,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1,
      });
    }
  }

  // Build unique level layouts for all 8 planets!
  function buildLevel(planet) {
    const { w, h } = planet.worldSize;
    const id = planet.id;
    const rocketPos = { x: 185, y: h * 0.5 };

    const lvl = {
      planet,
      w,
      h,
      rocketPos,
      player: {
        x: 270,
        y: h * 0.5,
        vx: 0,
        vy: 0,
        r: 20,
        facing: 1,
        moving: false,
        invuln: 0,
      },
      hearts: 3,
      maxHearts: 3,
      medkits: 1,
      score: 0,
      koCount: 0,
      time: 0,
      elapsedSeconds: 0,
      bonusStars: 0,
      bag: [],
      sampleCollected: false,
      puzzleSolved: false,
      puzzleRequired: false,
      holdingIcon: null,
      rocks: [],
      craters: [],
      pebbles: [],
      motes: [],
      icePatches: [],
      shadowDomes: [],
      pads: [],
      items: [], // sub-collectibles (crystals, energy orbs, lost objects, etc.)
      pickups: [], // dropped medkits / bonus stars from combat
      stars: [], // bonus stars
      enemies: [],
      lasers: [],
      floatingTexts: [],
      particles: [],
      scanWave: null,
      shake: 0,
      // Combat & ability timers
      fireCooldown: 0,
      firingAnim: 0,
      shieldTimer: 0,
      shieldCooldown: 0,
      boostTimer: 0,
      boostCooldown: 0,
      scanCooldown: 0,
      scanHighlightTimer: 0,
      samplePos: { x: w - 210, y: h * 0.5 },
      sampleUnlocked: true,
      sampleLabel: planet.actionLabel,
      // Environmental hazards
      flareTimer: 0,
      flareActive: false,
      flareWarn: false,
      windDir: 0,
    };

    // Decorative craters across planet
    for (let i = 0; i < 14; i++) {
      lvl.craters.push({
        x: 220 + Math.random() * (w - 380),
        y: 120 + Math.random() * (h - 240),
        rx: 28 + Math.random() * 44,
        ry: 16 + Math.random() * 24,
      });
    }

    // Realistic surface pebbles & dust specks
    for (let i = 0; i < 90; i++) {
      lvl.pebbles.push({
        x: 40 + Math.random() * (w - 80),
        y: 60 + Math.random() * (h - 100),
        r: 2 + Math.random() * 4.5,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    // Ambient floating dust motes / sparkle spores
    for (let i = 0; i < 34; i++) {
      lvl.motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 2.5,
        vx: 10 + Math.random() * 18,
        vy: -4 + Math.random() * 8,
        a: 0.2 + Math.random() * 0.45,
      });
    }

    // Bonus stars (3 per level)
    [
      { x: w * 0.36, y: h * 0.2 },
      { x: w * 0.62, y: h * 0.82 },
      { x: w * 0.8, y: h * 0.22 },
    ].forEach((p) => lvl.stars.push({ ...p, collected: false }));

    function addRock(x, y, r) {
      lvl.rocks.push({ x, y, r });
    }

    function addPatrol(type, x, y, tx, ty, speed, radius) {
      const hp = planet.level <= 2 ? 2 : planet.level <= 5 ? 3 : 4;
      lvl.enemies.push({
        type, x, y,
        sx: x, sy: y,
        tx, ty,
        speed,
        t: Math.random(),
        dir: 1,
        facing: 1,
        r: radius || 22,
        hp,
        maxHp: hp,
        hitFlash: 0,
        stun: 0,
        defeated: false,
      });
    }

    if (id === 'mars') {
      // LEVEL 1: Mars — Easy exploration, red rocks, alien skeletons & soil sample!
      addRock(480, 300, 44);
      addRock(480, 650, 46);
      addRock(780, 470, 52);
      addRock(1040, 260, 44);
      addRock(1040, 680, 46);
      // Friendly alien skeleton guards (2 wandering slowly)
      addPatrol('skeleton', 620, 220, 620, 720, 0.26, 22);
      addPatrol('skeleton', 920, 720, 920, 210, 0.3, 22);
      addPatrol('skeleton', 1170, 320, 1170, 660, 0.24, 22);
      lvl.samplePos = { x: w - 180, y: h * 0.5 };
      lvl.sampleUnlocked = true;
      lvl.puzzleRequired = false;
    } else if (id === 'jupiter') {
      // LEVEL 2: Jupiter — 3 Energy Relays + 4 Space Energy Orbs + Storms!
      lvl.sampleUnlocked = false;
      addRock(510, 320, 46);
      addRock(510, 700, 46);
      addRock(910, 500, 54);
      addRock(1210, 280, 46);
      addRock(1210, 720, 46);

      lvl.pads = [
        { x: 420, y: 210, r: 42, active: false, label: 'R1', color: '#ffd43b' },
        { x: 760, y: 780, r: 42, active: false, label: 'R2', color: '#ffd43b' },
        { x: 1120, y: 200, r: 42, active: false, label: 'R3', color: '#ffd43b' },
      ];
      lvl.items = [
        { x: 640, y: 210, icon: '⚡', name: 'Energy Orb', color: '#74c0fc', collected: false },
        { x: 660, y: 610, icon: '⚡', name: 'Energy Orb', color: '#74c0fc', collected: false },
        { x: 1020, y: 310, icon: '⚡', name: 'Energy Orb', color: '#74c0fc', collected: false },
        { x: 1040, y: 740, icon: '⚡', name: 'Energy Orb', color: '#74c0fc', collected: false },
      ];
      addPatrol('storm', 580, 180, 840, 380, 0.36, 24);
      addPatrol('storm', 820, 820, 1080, 620, 0.38, 24);
      addPatrol('storm', 1240, 360, 1240, 680, 0.42, 24);
      addPatrol('storm', 430, 760, 430, 340, 0.32, 24);
    } else if (id === 'saturn') {
      // LEVEL 3: Saturn — 5 Lost Space Objects + Comets + Ring Match Puzzle!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      addRock(470, 500, 48);
      addRock(760, 290, 42);
      addRock(760, 730, 42);
      addRock(1090, 510, 52);
      addRock(1320, 250, 44);
      addRock(1320, 770, 44);

      lvl.items = [
        { x: 420, y: 200, icon: '🛰️', name: 'Mini Satellite', color: '#ffd43b', collected: false },
        { x: 620, y: 800, icon: '🔧', name: 'Gold Wrench', color: '#ffa94d', collected: false },
        { x: 930, y: 220, icon: '📷', name: 'Space Camera', color: '#74c0fc', collected: false },
        { x: 1000, y: 820, icon: '🧭', name: 'Star Compass', color: '#8ce99a', collected: false },
        { x: 1290, y: 510, icon: '📻', name: 'Beacon Radio', color: '#da77f2', collected: false },
      ];
      addPatrol('comet', 360, 340, 960, 340, 0.34, 22);
      addPatrol('comet', 1120, 690, 440, 690, 0.36, 22);
      addPatrol('comet', 960, 170, 960, 860, 0.34, 22);
      addPatrol('comet', 1350, 320, 1350, 720, 0.42, 22);
    } else if (id === 'uranus') {
      // LEVEL 4: Uranus — Slippery Ice Patches + Frost Blobs + 3 Shards + Ice Sequence Puzzle!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      lvl.icePatches = [
        { x: 420, y: 260, w: 340, h: 240 },
        { x: 820, y: 520, w: 380, h: 260 },
        { x: 1080, y: 180, w: 320, h: 240 },
      ];
      addRock(590, 560, 44);
      addRock(880, 270, 48);
      addRock(1210, 740, 44);
      addRock(1320, 350, 42);

      lvl.items = [
        { x: 560, y: 220, icon: '💠', name: 'Frost Shard', color: '#99e9f2', collected: false },
        { x: 960, y: 780, icon: '💠', name: 'Frost Shard', color: '#99e9f2', collected: false },
        { x: 1280, y: 220, icon: '💠', name: 'Frost Shard', color: '#99e9f2', collected: false },
      ];
      addPatrol('frost', 460, 220, 760, 420, 0.42, 22);
      addPatrol('frost', 720, 760, 1100, 560, 0.45, 22);
      addPatrol('frost', 1100, 200, 1400, 420, 0.42, 22);
      addPatrol('frost', 650, 820, 650, 260, 0.36, 22);
      addPatrol('frost', 1350, 800, 1350, 300, 0.4, 22);
    } else if (id === 'neptune') {
      // LEVEL 5: Neptune — Wind Currents + 4 Star Keys + Wind Guards + 3-Dial Lock Puzzle!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      addRock(480, 300, 46);
      addRock(480, 760, 46);
      addRock(860, 540, 58);
      addRock(1180, 290, 48);
      addRock(1180, 790, 48);

      lvl.items = [
        { x: 460, y: 170, icon: '🔑', name: 'Star Key', color: '#ffd43b', collected: false },
        { x: 640, y: 890, icon: '🔑', name: 'Star Key', color: '#ffd43b', collected: false },
        { x: 1090, y: 170, icon: '🔑', name: 'Star Key', color: '#ffd43b', collected: false },
        { x: 1360, y: 860, icon: '🔑', name: 'Star Key', color: '#ffd43b', collected: false },
      ];
      addPatrol('wind', 380, 450, 740, 200, 0.48, 22);
      addPatrol('wind', 760, 860, 1140, 620, 0.52, 22);
      addPatrol('wind', 980, 180, 1380, 520, 0.5, 22);
      addPatrol('wind', 1380, 260, 1380, 840, 0.46, 22);
      addPatrol('wind', 600, 680, 600, 200, 0.42, 22);
    } else if (id === 'mercury') {
      // LEVEL 6: Mercury — Solar Flare Waves + Cooling Shadow Domes + 3 Switches + 4 Crystals!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      lvl.hasSolarFlares = true;
      lvl.shadowDomes = [
        { x: 230, y: h * 0.5, r: 92 },
        { x: 740, y: 310, r: 86 },
        { x: 960, y: 780, r: 86 },
        { x: 1380, y: 480, r: 92 },
      ];
      addRock(500, 470, 46);
      addRock(820, 560, 48);
      addRock(1160, 320, 46);
      addRock(1160, 760, 46);

      lvl.pads = [
        { x: 520, y: 210, r: 42, active: false, label: 'C1', color: '#63e6be' },
        { x: 860, y: 900, r: 42, active: false, label: 'C2', color: '#63e6be' },
        { x: 1290, y: 210, r: 42, active: false, label: 'C3', color: '#63e6be' },
      ];
      lvl.items = [
        { x: 460, y: 840, icon: '💎', name: 'Space Crystal', color: '#da77f2', collected: false },
        { x: 760, y: 180, icon: '💎', name: 'Space Crystal', color: '#da77f2', collected: false },
        { x: 1120, y: 540, icon: '💎', name: 'Space Crystal', color: '#da77f2', collected: false },
        { x: 1410, y: 840, icon: '💎', name: 'Space Crystal', color: '#da77f2', collected: false },
      ];
      addPatrol('spark', 420, 320, 920, 320, 0.44, 21);
      addPatrol('spark', 920, 720, 420, 720, 0.46, 21);
      addPatrol('spark', 1240, 220, 1240, 900, 0.48, 21);
      addPatrol('spark', 1480, 260, 1480, 860, 0.44, 21);
    } else if (id === 'venus') {
      // LEVEL 7: Venus — Golden Fog + 3 Radar Scanners + Cloud Code Puzzle + Bubbles!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      lvl.fogClouds = true;
      addRock(480, 340, 46);
      addRock(520, 780, 46);
      addRock(900, 560, 54);
      addRock(1260, 310, 48);
      addRock(1260, 820, 48);

      lvl.pads = [
        { x: 520, y: 190, r: 44, active: false, label: '📡1', color: '#63e6be' },
        { x: 900, y: 920, r: 44, active: false, label: '📡2', color: '#63e6be' },
        { x: 1420, y: 200, r: 44, active: false, label: '📡3', color: '#63e6be' },
      ];
      lvl.items = [
        { x: 700, y: 360, icon: '🧪', name: 'Cloud Sample', color: '#a9e34b', collected: false },
        { x: 1120, y: 740, icon: '🧪', name: 'Cloud Sample', color: '#a9e34b', collected: false },
        { x: 1490, y: 820, icon: '🧪', name: 'Cloud Sample', color: '#a9e34b', collected: false },
      ];
      addPatrol('bubble', 400, 220, 840, 420, 0.46, 22);
      addPatrol('bubble', 640, 860, 1140, 660, 0.5, 22);
      addPatrol('bubble', 1020, 190, 1460, 480, 0.48, 22);
      addPatrol('bubble', 1320, 880, 1320, 260, 0.52, 22);
      addPatrol('drone', 780, 220, 780, 920, 0.48, 22);
    } else if (id === 'earth') {
      // LEVEL 8: EARTH GRAND FINALE — 5 Power Cells + 4 Beacon Pads + Drones + Grand Harmony Puzzle!
      lvl.sampleUnlocked = false;
      lvl.puzzleRequired = true;
      addRock(520, 320, 48);
      addRock(520, 820, 48);
      addRock(960, 580, 60);
      addRock(1320, 320, 48);
      addRock(1320, 840, 48);

      lvl.pads = [
        { x: 460, y: 180, r: 42, active: false, label: 'B1', color: '#ffd43b' },
        { x: 460, y: 980, r: 42, active: false, label: 'B2', color: '#ffd43b' },
        { x: 1380, y: 180, r: 42, active: false, label: 'B3', color: '#ffd43b' },
        { x: 1380, y: 980, r: 42, active: false, label: 'B4', color: '#ffd43b' },
      ];
      lvl.items = [
        { x: 680, y: 200, icon: '🔋', name: 'Power Cell', color: '#63e6be', collected: false },
        { x: 700, y: 960, icon: '🔋', name: 'Power Cell', color: '#63e6be', collected: false },
        { x: 960, y: 210, icon: '🔋', name: 'Power Cell', color: '#63e6be', collected: false },
        { x: 1180, y: 950, icon: '🔋', name: 'Power Cell', color: '#63e6be', collected: false },
        { x: 1560, y: 580, icon: '🔋', name: 'Power Cell', color: '#63e6be', collected: false },
      ];
      addPatrol('drone', 380, 360, 920, 360, 0.56, 22);
      addPatrol('drone', 920, 820, 380, 820, 0.58, 22);
      addPatrol('drone', 1100, 180, 1100, 980, 0.58, 22);
      addPatrol('drone', 1520, 220, 1520, 940, 0.6, 22);
      addPatrol('comet', 660, 480, 1340, 480, 0.45, 22);
      addPatrol('wind', 1340, 680, 660, 680, 0.48, 22);
    }

    return lvl;
  }

  function addFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x, y, text, color: color || '#ffd43b', life: 0.9, maxLife: 0.9,
    });
  }

  function fireLaser(targetX, targetY) {
    if (!state || isEffectivelyPaused() || !running || state.fireCooldown > 0) return;
    state.fireCooldown = 0.28;
    state.firingAnim = 0.2;
    state.shake = Math.max(state.shake, 3.5);

    const prefs = SG.Storage.get().suit || { blaster: 'cyan' };
    const color = SG.Sprites.BLASTER_COLORS[prefs.blaster] || '#4cc9f0';

    let ang = state.player.facing >= 0 ? 0 : Math.PI;
    if (typeof targetX === 'number' && typeof targetY === 'number') {
      ang = Math.atan2(targetY - state.player.y, targetX - state.player.x);
      state.player.facing = Math.cos(ang) >= 0 ? 1 : -1;
    } else {
      // Friendly auto-aim assist toward closest active enemy within 440px
      let closest = null;
      let bestD = 440;
      state.enemies.forEach((en) => {
        if (en.defeated) return;
        const d = dist(state.player.x, state.player.y, en.x, en.y);
        if (d < bestD) { bestD = d; closest = en; }
      });
      if (closest) {
        ang = Math.atan2(closest.y - state.player.y, closest.x - state.player.x);
        state.player.facing = Math.cos(ang) >= 0 ? 1 : -1;
      }
    }

    const speed = 640;
    state.lasers.push({
      x: state.player.x + Math.cos(ang) * 26,
      y: state.player.y + Math.sin(ang) * 26,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      color,
      life: 1.05,
    });
    addBurst(state.player.x + Math.cos(ang) * 26, state.player.y + Math.sin(ang) * 26, color, 6);
    SG.Audio.playLaser();
  }

  function activateShield() {
    if (!state || isEffectivelyPaused() || !running || state.shieldCooldown > 0) return;
    state.shieldTimer = 3.5;
    state.shieldCooldown = 9.0;
    SG.Audio.playShield();
    addBurst(state.player.x, state.player.y, '#4cc9f0', 18);
    addFloatingText(state.player.x, state.player.y - 42, '🛡️ SHIELD ON!', '#99e9f2');
  }

  function activateBoost() {
    if (!state || isEffectivelyPaused() || !running || state.boostCooldown > 0) return;
    state.boostTimer = 2.6;
    state.boostCooldown = 7.0;
    SG.Audio.playBoost();
    addBurst(state.player.x, state.player.y, '#ffd43b', 18);
    addFloatingText(state.player.x, state.player.y - 42, '⚡ TURBO BOOST!', '#ffe066');
  }

  function activateScan() {
    if (!state || isEffectivelyPaused() || !running || state.scanCooldown > 0) return;
    state.scanCooldown = 6.0;
    state.scanHighlightTimer = 4.2;
    state.scanWave = { x: state.player.x, y: state.player.y, r: 20, maxR: 720, life: 0.9 };
    SG.Audio.playScan();
    const leftItems = state.items.filter((i) => !i.collected).length;
    const leftPads = state.pads.filter((p) => !p.active).length;
    const leftEnemies = state.enemies.filter((e) => !e.defeated).length;
    showToast(`📡 Radar: ${leftItems} items • ${leftPads} pads • ${leftEnemies} foes`, 2200);
  }

  function activateHeal() {
    if (!state || isEffectivelyPaused() || !running) return;
    if (state.medkits <= 0) {
      SG.Audio.playBump();
      showToast('No Med-Kits left! Defeat obstacles to find more! 💊', 1800);
      return;
    }
    if (state.hearts >= state.maxHearts) {
      showToast('Hearts are already full! ❤️', 1400);
      return;
    }
    state.medkits -= 1;
    state.hearts = Math.min(state.maxHearts, state.hearts + 1);
    SG.Audio.playHeal();
    addBurst(state.player.x, state.player.y, '#69db7c', 22);
    addFloatingText(state.player.x, state.player.y - 42, '+1 ❤️ HEALED!', '#8ce99a');
    updateHUD();
  }

  function updateHUD() {
    if (!state) return;
    const p = state.planet;
    document.getElementById('hud-planet-icon').textContent = p.emoji;
    document.getElementById('hud-planet-name').textContent = p.name;
    const lvlBadge = document.getElementById('hud-level-badge');
    if (lvlBadge) lvlBadge.textContent = `LEVEL ${p.level}`;
    document.getElementById('hud-hearts').textContent = '❤️'.repeat(state.hearts) + '🤍'.repeat(Math.max(0, state.maxHearts - state.hearts));
    document.getElementById('hud-stars-count').textContent = String(state.bonusStars);
    document.getElementById('hud-score-count').textContent = String(state.score);
    document.getElementById('hud-ko-count').textContent = String(state.koCount);
    document.getElementById('heal-count').textContent = String(state.medkits);
    const mins = String(Math.floor(state.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.elapsedSeconds % 60)).padStart(2, '0');
    document.getElementById('hud-timer').textContent = `${mins}:${secs}`;

    // Build dynamic objective checklist
    const objs = [];
    if (state.pads.length > 0) {
      const done = state.pads.filter((pd) => pd.active).length;
      objs.push({ text: `Activate Pads (${done}/${state.pads.length})`, done: done === state.pads.length });
    }
    if (state.items.length > 0) {
      const done = state.items.filter((it) => it.collected).length;
      objs.push({ text: `Collect ${state.items[0].name}s (${done}/${state.items.length})`, done: done === state.items.length });
    }
    if (state.puzzleRequired) {
      objs.push({ text: 'Solve the Space Puzzle', done: state.puzzleSolved });
    }
    objs.push({
      text: p.id === 'mars' ? 'Collect the Mars Soil Sample' : `Collect ${p.sampleName}`,
      done: state.sampleCollected,
    });
    if (p.id !== 'earth') {
      objs.push({ text: 'Return safely to Earth', done: false });
    }

    const list = document.getElementById('hud-objectives');
    list.innerHTML = objs
      .map((o) => `<li class="${o.done ? 'done' : ''}">${o.done ? '✅' : '⬜'} ${o.text}</li>`)
      .join('');

    const bagEl = document.getElementById('hud-bag-items');
    bagEl.textContent = state.bag.length ? state.bag.join(' ') : 'Empty';
  }

  function areTasksReady() {
    const padsOk = state.pads.every((pd) => pd.active);
    const itemsOk = state.items.every((it) => it.collected);
    return padsOk && itemsOk;
  }

  function triggerSampleAction() {
    if (!state || state.sampleCollected) return;
    if (!areTasksReady()) {
      SG.Audio.playBump();
      showToast('Complete the mission tasks first! 🧭', 2000);
      return;
    }
    if (state.puzzleRequired && !state.puzzleSolved) {
      modalPaused = true;
      clearInputs();
      if (SG.Poki) SG.Poki.gameplayStop();
      SG.Puzzles.openForPlanet(
        state.planet.id,
        () => {
          modalPaused = false;
          state.puzzleSolved = true;
          state.sampleUnlocked = true;
          addBurst(state.samplePos.x, state.samplePos.y, '#ffd43b', 28);
          showToast('Puzzle Solved! Now collect it! ✨', 2200);
          updateHUD();
          if (running && !paused && SG.Poki) SG.Poki.gameplayStart();
        },
        () => {
          // Player clicked Close without solving: unpause cleanly (fixes soft-lock!)
          modalPaused = false;
          if (running && !paused && SG.Poki) SG.Poki.gameplayStart();
        }
      );
      return;
    }

    // Collect the main sample!
    state.sampleCollected = true;
    state.holdingIcon = state.planet.sampleIcon;
    state.bag.push(`${state.planet.sampleIcon} ${state.planet.sampleName}`);
    SG.Audio.playCollect();
    addBurst(state.samplePos.x, state.samplePos.y, '#51cf66', 32);
    addBurst(state.player.x, state.player.y - 24, '#ffd43b', 24);
    showToast(state.planet.collectedToast, 3200);
    document.getElementById('btn-collect-action').classList.add('hidden');
    document.getElementById('btn-return-earth').textContent =
      state.planet.id === 'earth' ? '🏆 FINISH ADVENTURE!' : '🚀 RETURN TO EARTH';
    document.getElementById('btn-return-earth').classList.remove('hidden');
    updateHUD();
  }

  function isPlayerInShadow() {
    return state.shadowDomes.some((d) => dist(state.player.x, state.player.y, d.x, d.y) < d.r);
  }

  function isPlayerOnIce() {
    return state.icePatches.some(
      (ip) => state.player.x >= ip.x && state.player.x <= ip.x + ip.w && state.player.y >= ip.y && state.player.y <= ip.y + ip.h
    );
  }

  function damagePlayer(reason) {
    if (state.player.invuln > 0) return;
    if (state.shieldTimer > 0) {
      SG.Audio.playShield();
      addBurst(state.player.x, state.player.y, '#74c0fc', 10);
      addFloatingText(state.player.x, state.player.y - 38, 'BLOCKED!', '#99e9f2');
      state.player.invuln = 0.6;
      return;
    }
    state.hearts -= 1;
    state.player.invuln = 1.9;
    state.shake = Math.max(state.shake, 9);
    SG.Audio.playBump();
    addBurst(state.player.x, state.player.y, '#ff6b6b', 18);
    showToast(reason || 'Ouch! Watch out! 💫', 1600);
    updateHUD();

    if (state.hearts <= 0) {
      running = false;
      clearInputs();
      if (SG.Poki) SG.Poki.gameplayStop();
      document.getElementById('retry-message').textContent =
        reason || 'Your spacesuit bounced safely back! Ready to try again?';
      const reviveBtn = document.getElementById('btn-retry-revive');
      if (reviveBtn) {
        reviveBtn.classList.toggle('hidden', !(SG.Poki && SG.Poki.canShowRewarded()));
      }
      document.getElementById('overlay-retry').classList.remove('hidden');
    }
  }

  function revivePlayer() {
    if (!state) return;
    document.getElementById('overlay-retry').classList.add('hidden');
    state.hearts = state.maxHearts;
    state.player.invuln = 3.0;
    paused = false;
    modalPaused = false;
    running = true;
    addBurst(state.player.x, state.player.y, '#69db7c', 26);
    addFloatingText(state.player.x, state.player.y - 42, '❤️ REVIVED!', '#8ce99a');
    updateHUD();
    lastFrame = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    if (SG.Poki) SG.Poki.gameplayStart();
  }

  function update(dt) {
    if (!state || isEffectivelyPaused()) return;
    state.time += dt;
    state.elapsedSeconds += dt;

    // Input direction
    let ix = 0;
    let iy = 0;
    if (keys['ArrowLeft'] || keys['KeyA'] || touchDir.left) ix -= 1;
    if (keys['ArrowRight'] || keys['KeyD'] || touchDir.right) ix += 1;
    if (keys['ArrowUp'] || keys['KeyW'] || touchDir.up) iy -= 1;
    if (keys['ArrowDown'] || keys['KeyS'] || touchDir.down) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      if (ix !== 0) state.player.facing = ix > 0 ? 1 : -1;
      state.player.moving = true;
    } else {
      state.player.moving = false;
    }

    // Ability cooldown ticks
    if (state.fireCooldown > 0) state.fireCooldown -= dt;
    if (state.firingAnim > 0) state.firingAnim -= dt;
    if (state.shieldTimer > 0) state.shieldTimer -= dt;
    if (state.shieldCooldown > 0) state.shieldCooldown -= dt;
    if (state.boostTimer > 0) state.boostTimer -= dt;
    if (state.boostCooldown > 0) state.boostCooldown -= dt;
    if (state.scanCooldown > 0) state.scanCooldown -= dt;
    if (state.scanHighlightTimer > 0) state.scanHighlightTimer -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    // Update deck button cooldown visuals
    const setCd = (btnId, cdId, cd, maxCd) => {
      const btn = document.getElementById(btnId);
      const fill = document.getElementById(cdId);
      if (btn && fill) {
        fill.style.height = cd > 0 ? `${Math.round((cd / maxCd) * 100)}%` : '0%';
        btn.classList.toggle('on-cooldown', cd > 0);
      }
    };
    setCd('btn-shield', 'cd-shield', state.shieldCooldown, 9.0);
    setCd('btn-boost', 'cd-boost', state.boostCooldown, 7.0);
    setCd('btn-scan', 'cd-scan', state.scanCooldown, 6.0);

    const baseSpeed = (state.planet.id === 'mars' ? 245 : 265) * (state.boostTimer > 0 ? 1.65 : 1);
    const onIce = isPlayerOnIce();

    if (onIce) {
      // Fun slippery glide physics on Uranus!
      state.player.vx += ix * 520 * dt;
      state.player.vy += iy * 520 * dt;
      state.player.vx *= Math.pow(0.28, dt);
      state.player.vy *= Math.pow(0.28, dt);
      const sp = Math.hypot(state.player.vx, state.player.vy);
      if (sp > 315) {
        state.player.vx = (state.player.vx / sp) * 315;
        state.player.vy = (state.player.vy / sp) * 315;
      }
    } else {
      state.player.vx = ix * baseSpeed;
      state.player.vy = iy * baseSpeed;
    }

    // Gentle wind current on Neptune
    if (state.planet.id === 'neptune') {
      state.windDir = Math.sin(state.time * 0.65);
      state.player.vy += state.windDir * 42;
    }

    const nextX = clamp(state.player.x + state.player.vx * dt, 42, state.w - 42);
    const nextY = clamp(state.player.y + state.player.vy * dt, 42, state.h - 42);

    // Rock collision push-out
    let px = nextX;
    let py = nextY;
    state.rocks.forEach((rk) => {
      const d = dist(px, py, rk.x, rk.y);
      const minD = rk.r + state.player.r;
      if (d < minD && d > 0.01) {
        px = rk.x + ((px - rk.x) / d) * minD;
        py = rk.y + ((py - rk.y) / d) * minD;
      }
    });
    state.player.x = px;
    state.player.y = py;

    if (state.player.invuln > 0) state.player.invuln -= dt;

    // Mercury Solar Flare cycle
    if (state.hasSolarFlares) {
      state.flareTimer = (state.flareTimer + dt) % 13.5;
      state.flareWarn = state.flareTimer >= 8.0 && state.flareTimer < 10.5;
      state.flareActive = state.flareTimer >= 10.5 && state.flareTimer < 12.6;
      if (state.flareWarn) {
        showWarning('☀️ SOLAR FLARE INCOMING! Hide inside a blue shadow dome!');
      } else if (state.flareActive) {
        showWarning('🔥 SOLAR FLARE! Stay inside a cool blue dome!');
        if (!isPlayerInShadow()) {
          damagePlayer('Too hot! Hide inside a cool blue shadow dome! ☀️');
        }
      } else {
        showWarning('');
      }
    } else {
      showWarning('');
    }

    // Activate switch pads
    state.pads.forEach((pd) => {
      if (!pd.active && dist(state.player.x, state.player.y, pd.x, pd.y) < pd.r + 12) {
        pd.active = true;
        SG.Audio.playSwitch();
        addBurst(pd.x, pd.y, '#51cf66', 20);
        showToast('Switch Activated! ✓', 1300);
        if (areTasksReady() && !state.puzzleRequired) {
          state.sampleUnlocked = true;
          showToast('All tasks ready! Go collect the sample! ✨', 2400);
        }
        updateHUD();
      }
    });

    // Collect mission items
    state.items.forEach((it) => {
      if (!it.collected && dist(state.player.x, state.player.y, it.x, it.y) < 38) {
        it.collected = true;
        SG.Audio.playCollect();
        addBurst(it.x, it.y, it.color || '#ffd43b', 18);
        showToast(`${it.icon} ${it.name} Found!`, 1400);
        if (areTasksReady()) {
          if (state.puzzleRequired) {
            showToast('Great job! Reach the target to unlock the puzzle! 🧩', 2500);
          } else {
            state.sampleUnlocked = true;
            showToast('All items found! Collect the main sample! ✨', 2500);
          }
        }
        updateHUD();
      }
    });

    // Collect bonus stars
    state.stars.forEach((st) => {
      if (!st.collected && dist(state.player.x, state.player.y, st.x, st.y) < 36) {
        st.collected = true;
        state.bonusStars += 1;
        state.score += 50;
        SG.Audio.playStar();
        addBurst(st.x, st.y, '#ffd43b', 16);
        addFloatingText(st.x, st.y - 20, '+50 ⭐', '#ffd43b');
        showToast('⭐ Bonus Star!', 1100);
        updateHUD();
      }
    });

    // Combat loot pickups (medkits & bonus stars dropped by enemies)
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const pk = state.pickups[i];
      if (dist(state.player.x, state.player.y, pk.x, pk.y) < 36) {
        if (pk.kind === 'medkit') {
          state.medkits += 1;
          SG.Audio.playHeal();
          addFloatingText(pk.x, pk.y - 18, '+1 💊 MED-KIT!', '#8ce99a');
        } else {
          state.bonusStars += 1;
          state.score += 75;
          SG.Audio.playStar();
          addFloatingText(pk.x, pk.y - 18, '+75 ⭐', '#ffd43b');
        }
        addBurst(pk.x, pk.y, pk.kind === 'medkit' ? '#51cf66' : '#ffd43b', 14);
        state.pickups.splice(i, 1);
        updateHUD();
      }
    }

    // Laser bolt updates & enemy hit detection
    for (let i = state.lasers.length - 1; i >= 0; i--) {
      const lz = state.lasers[i];
      lz.x += lz.vx * dt;
      lz.y += lz.vy * dt;
      lz.life -= dt;
      let hit = false;

      if (state.rocks.some((rk) => dist(lz.x, lz.y, rk.x, rk.y) < rk.r)) {
        addBurst(lz.x, lz.y, lz.color, 8);
        hit = true;
      } else {
        for (const en of state.enemies) {
          if (en.defeated) continue;
          if (dist(lz.x, lz.y, en.x, en.y) < en.r + 12) {
            en.hp -= 1;
            en.hitFlash = 0.22;
            en.stun = 0.25;
            state.shake = Math.max(state.shake, 5.5);
            addBurst(en.x, en.y, lz.color, 12);
            if (en.hp <= 0) {
              en.defeated = true;
              state.koCount += 1;
              state.score += 100;
              SG.Audio.playEnemyDefeat();
              addBurst(en.x, en.y, '#ffd43b', 28);
              addBurst(en.x, en.y, '#ff6b6b', 18);
              addFloatingText(en.x, en.y - 26, 'KO! +100 💥', '#ffe066');
              if (Math.random() < 0.45) {
                state.pickups.push({
                  x: en.x, y: en.y,
                  kind: state.hearts < state.maxHearts ? 'medkit' : 'star',
                });
              }
              updateHUD();
            } else {
              SG.Audio.playHit();
              addFloatingText(en.x, en.y - 24, 'POW! -1', '#ff8787');
            }
            hit = true;
            break;
          }
        }
      }

      if (hit || lz.life <= 0 || lz.x < 0 || lz.x > state.w || lz.y < 0 || lz.y > state.h) {
        state.lasers.splice(i, 1);
      }
    }

    // Enemy patrol updates & collisions
    state.enemies.forEach((en) => {
      if (en.defeated) return;
      if (en.hitFlash > 0) en.hitFlash -= dt;
      if (en.stun > 0) {
        en.stun -= dt;
        return;
      }
      en.t += en.speed * dt * en.dir;
      if (en.t >= 1) { en.t = 1; en.dir = -1; }
      if (en.t <= 0) { en.t = 0; en.dir = 1; }
      const nx = en.sx + (en.tx - en.sx) * en.t;
      const ny = en.sy + (en.ty - en.sy) * en.t;
      en.facing = nx >= en.x ? 1 : -1;
      en.x = nx;
      en.y = ny;

      if (dist(state.player.x, state.player.y, en.x, en.y) < en.r + state.player.r - 4) {
        const msg = state.planet.id === 'mars'
          ? 'Whoa! Alien Skeleton! Fight back with [F]! 🦴'
          : 'Bonked! Press FIGHT [F] or SHIELD [E]! 💫';
        damagePlayer(msg);
      }
    });

    // Expanding radar scan ring
    if (state.scanWave) {
      state.scanWave.r += 780 * dt;
      state.scanWave.life -= dt;
      if (state.scanWave.life <= 0) state.scanWave = null;
    }

    // Floating ambient dust motes
    state.motes.forEach((m) => {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > state.w + 10) m.x = -10;
      if (m.y < -10) m.y = state.h + 10;
      if (m.y > state.h + 10) m.y = -10;
    });

    // Floating text popups
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Boost exhaust trail
    if (state.boostTimer > 0 && Math.random() < 0.7) {
      state.particles.push({
        x: state.player.x - state.player.facing * 12,
        y: state.player.y + 10,
        vx: (Math.random() - 0.5) * 40,
        vy: 30 + Math.random() * 40,
        r: 4 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#4cc9f0' : '#ffd43b',
        life: 0.32,
        maxLife: 0.32,
      });
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Show interactive Collect / Puzzle button when near sample
    const ctaBtn = document.getElementById('btn-collect-action');
    if (!state.sampleCollected) {
      const near = dist(state.player.x, state.player.y, state.samplePos.x, state.samplePos.y) < 92;
      if (near && areTasksReady()) {
        ctaBtn.textContent = state.puzzleRequired && !state.puzzleSolved
          ? '🧩 SOLVE PUZZLE'
          : `${state.planet.sampleIcon} ${state.planet.actionLabel}`;
        ctaBtn.classList.remove('hidden');
      } else {
        ctaBtn.classList.add('hidden');
      }
    }

    // Periodic timer HUD refresh
    if (Math.floor(state.time * 4) !== Math.floor((state.time - dt) * 4)) {
      const mins = String(Math.floor(state.elapsedSeconds / 60)).padStart(2, '0');
      const secs = String(Math.floor(state.elapsedSeconds % 60)).padStart(2, '0');
      document.getElementById('hud-timer').textContent = `${mins}:${secs}`;
    }
  }

  function render() {
    if (!state) return;
    const c = canvas();
    const ctx = c.getContext('2d');
    const vw = c.width;
    const vh = c.height;
    const p = state.planet.palette;

    // Camera follows astronaut smoothly
    const camX = clamp(state.player.x - vw / 2, 0, Math.max(0, state.w - vw));
    const camY = clamp(state.player.y - vh / 2, 0, Math.max(0, state.h - vh));

    // Background space border if screen larger than world
    ctx.fillStyle = '#0d0b2b';
    ctx.fillRect(0, 0, vw, vh);

    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 2 : 0;

    ctx.save();
    ctx.translate(
      -camX + shakeX + (vw > state.w ? (vw - state.w) / 2 : 0),
      -camY + shakeY + (vh > state.h ? (vh - state.h) / 2 : 0)
    );

    // Planet ground gradient with realistic directional sunlight
    const gGrad = ctx.createRadialGradient(state.w * 0.2, state.h * 0.15, 60, state.w * 0.5, state.h * 0.5, state.w * 0.9);
    gGrad.addColorStop(0, p.skyGlow + 'cc');
    gGrad.addColorStop(0.28, p.groundTop);
    gGrad.addColorStop(1, p.groundBottom);
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, 0, state.w, state.h);

    // Subtle realistic terrain pebbles & regolith grain
    state.pebbles.forEach((pb) => {
      ctx.fillStyle = `rgba(30, 18, 12, ${pb.alpha * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(pb.x, pb.y, pb.r * 1.25, pb.r * 0.72, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 250, 240, ${pb.alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(pb.x - pb.r * 0.3, pb.y - pb.r * 0.25, pb.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle cartoon horizon mountains along top edge
    ctx.fillStyle = p.rockMain + '66';
    ctx.beginPath();
    ctx.moveTo(0, 120);
    for (let x = 0; x <= state.w; x += 140) {
      ctx.lineTo(x + 70, 28 + Math.sin(x * 0.01) * 26);
      ctx.lineTo(x + 140, 118);
    }
    ctx.lineTo(state.w, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Craters / surface patterns
    state.craters.forEach((cr) => {
      ctx.fillStyle = p.groundPattern + 'aa';
      ctx.beginPath();
      ctx.ellipse(cr.x, cr.y, cr.rx, cr.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.rockLight + '55';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cr.x, cr.y + 3, cr.rx * 0.85, cr.ry * 0.72, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    });

    // Slippery ice patches (Uranus)
    state.icePatches.forEach((ip) => {
      ctx.fillStyle = 'rgba(205, 249, 255, 0.52)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ip.x, ip.y, ip.w, ip.h, 36);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 13px "Fredoka", sans-serif';
      ctx.fillStyle = '#0b7285';
      ctx.textAlign = 'center';
      ctx.fillText('❄️ SLIPPERY ICE', ip.x + ip.w / 2, ip.y + 24);
    });

    // Cool shadow domes (Mercury)
    state.shadowDomes.forEach((d) => {
      ctx.fillStyle = 'rgba(56, 152, 255, 0.28)';
      ctx.strokeStyle = '#74c0fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 12px "Fredoka", sans-serif';
      ctx.fillStyle = '#e7f5ff';
      ctx.textAlign = 'center';
      ctx.fillText('🛡️ COOL SHADE', d.x, d.y + d.r - 14);
    });

    // Soft dashed guiding border
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(12, 12, state.w - 24, state.h - 24);
    ctx.setLineDash([]);

    // Switch Pads
    state.pads.forEach((pd) => SG.Sprites.drawPad(ctx, pd.x, pd.y, pd.r, pd.active, pd.label, pd.color, state.time));

    // Parked Cartoon Rocket at start pad!
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.ellipse(state.rocketPos.x, state.rocketPos.y + 38, 62, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    SG.Sprites.drawRocket(ctx, state.rocketPos.x, state.rocketPos.y - 10, 0.92, 0, {
      thrust: state.sampleCollected ? 0.3 : 0,
      time: state.time,
    });

    // Rocks / boulders
    state.rocks.forEach((rk) => {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(rk.x, rk.y + rk.r * 0.56, rk.r * 0.98, rk.r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.rockMain;
      ctx.strokeStyle = '#251a17';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rk.x, rk.y, rk.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p.rockLight + 'bb';
      ctx.beginPath();
      ctx.arc(rk.x - rk.r * 0.28, rk.y - rk.r * 0.28, rk.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bonus stars
    state.stars.forEach((st) => {
      if (!st.collected) {
        SG.Sprites.drawCollectible(ctx, st.x, st.y, '⭐', '#ffd43b', state.time, null, 18);
      }
    });

    // Mission items
    state.items.forEach((it) => {
      if (!it.collected) {
        SG.Sprites.drawCollectible(ctx, it.x, it.y, it.icon, it.color, state.time, it.name, 22);
      }
    });

    // Main planet sample / puzzle beacon
    if (!state.sampleCollected) {
      const ready = areTasksReady();
      const label = !ready
        ? 'LOCKED — FINISH TASKS'
        : state.puzzleRequired && !state.puzzleSolved
        ? 'PUZZLE LOCK!'
        : state.planet.sampleName;
      const icon = state.puzzleRequired && !state.puzzleSolved ? '🧩' : state.planet.sampleIcon;
      SG.Sprites.drawCollectible(
        ctx,
        state.samplePos.x,
        state.samplePos.y,
        icon,
        ready ? '#51cf66' : '#adb5bd',
        state.time,
        label,
        30
      );
    }

    // Combat pickups
    state.pickups.forEach((pk) => {
      SG.Sprites.drawCollectible(
        ctx, pk.x, pk.y,
        pk.kind === 'medkit' ? '💊' : '⭐',
        pk.kind === 'medkit' ? '#51cf66' : '#ffd43b',
        state.time,
        pk.kind === 'medkit' ? 'Med-Kit' : null,
        18
      );
    });

    // Radar scan highlight rings
    if (state.scanHighlightTimer > 0) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.9)';
      ctx.lineWidth = 3;
      const pulseR = 32 + Math.sin(state.time * 8) * 6;
      state.items.forEach((it) => {
        if (!it.collected) {
          ctx.beginPath();
          ctx.arc(it.x, it.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      state.pads.forEach((pd) => {
        if (!pd.active) {
          ctx.beginPath();
          ctx.arc(pd.x, pd.y, pd.r + 12 + Math.sin(state.time * 8) * 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    }

    // Expanding radar wave
    if (state.scanWave) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, state.scanWave.life);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(state.scanWave.x, state.scanWave.y, state.scanWave.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Enemies with HP bars & hurt flash
    state.enemies.forEach((en) => {
      if (en.defeated) return;
      ctx.save();
      if (en.hitFlash > 0) ctx.filter = 'brightness(2.2)';
      SG.Sprites.drawEnemy(ctx, en.x, en.y, en.type, state.time, en.facing);
      ctx.restore();

      // HP bar above enemy
      const bw = 40;
      const bh = 6;
      const bx = en.x - bw / 2;
      const by = en.y - 44;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.roundRect(bx - 1, by - 1, bw + 2, bh + 2, 4);
      ctx.fill();
      ctx.fillStyle = en.hp / en.maxHp > 0.5 ? '#51cf66' : en.hp > 1 ? '#ffd43b' : '#ff6b6b';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * (en.hp / en.maxHp), bh, 3);
      ctx.fill();
    });

    // Laser bolts
    state.lasers.forEach((lz) => SG.Sprites.drawLaserBolt(ctx, lz.x, lz.y, lz.vx, lz.vy, lz.color));

    // Player astronaut with suit customizer, shield & boost FX!
    SG.Sprites.drawAstronaut(ctx, state.player.x, state.player.y, 1.0, {
      time: state.time,
      moving: state.player.moving,
      facing: state.player.facing,
      blink: state.player.invuln > 0,
      holdingIcon: state.holdingIcon,
      celebrate: state.sampleCollected,
      shieldActive: state.shieldTimer > 0,
      boosting: state.boostTimer > 0,
      firing: state.firingAnim > 0,
    });

    // Floating ambient dust motes
    state.motes.forEach((m) => {
      ctx.fillStyle = `rgba(255, 250, 225, ${m.a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Floating combat popups
    state.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '800 18px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#140c2b';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    // Particles
    state.particles.forEach((pt) => {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Gentle golden clouds drifting over Venus
    if (state.fogClouds) {
      ctx.fillStyle = 'rgba(255, 232, 150, 0.24)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 360 + state.time * 32) % (state.w + 260)) - 130;
        const cy = 170 + (i % 3) * 320;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 130, 52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Solar flare warm tint overlay on Mercury
    if (state.flareActive) {
      ctx.fillStyle = 'rgba(255, 110, 40, 0.24)';
      ctx.fillRect(0, 0, vw, vh);
    }

    // Draw direction arrow toward target objective!
    const target = state.sampleCollected
      ? state.rocketPos
      : state.items.find((it) => !it.collected) ||
        state.pads.find((pd) => !pd.active) ||
        state.samplePos;
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    if (Math.hypot(dx, dy) > 160) {
      const ang = Math.atan2(dy, dx);
      const ax = vw / 2 + Math.cos(ang) * Math.min(vw, vh) * 0.36;
      const ay = vh / 2 + Math.sin(ang) * Math.min(vw, vh) * 0.34;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = state.sampleCollected ? '#51cf66' : '#ffd43b';
      ctx.strokeStyle = '#1d1438';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    renderMinimap();
  }

  function renderMinimap() {
    const mc = miniCanvas();
    const mctx = mc.getContext('2d');
    const mw = mc.width;
    const mh = mc.height;
    const sx = mw / state.w;
    const sy = mh / state.h;

    mctx.fillStyle = state.planet.palette.groundBottom;
    mctx.fillRect(0, 0, mw, mh);

    // Rocket dot
    mctx.fillStyle = '#4cc9f0';
    mctx.beginPath();
    mctx.arc(state.rocketPos.x * sx, state.rocketPos.y * sy, 4, 0, Math.PI * 2);
    mctx.fill();

    // Pads & items
    state.pads.forEach((pd) => {
      if (!pd.active) {
        mctx.fillStyle = '#63e6be';
        mctx.fillRect(pd.x * sx - 2.5, pd.y * sy - 2.5, 5, 5);
      }
    });
    state.items.forEach((it) => {
      if (!it.collected) {
        mctx.fillStyle = '#ffd43b';
        mctx.beginPath();
        mctx.arc(it.x * sx, it.y * sy, 2.8, 0, Math.PI * 2);
        mctx.fill();
      }
    });

    // Main sample
    if (!state.sampleCollected) {
      mctx.fillStyle = '#51cf66';
      mctx.beginPath();
      mctx.arc(state.samplePos.x * sx, state.samplePos.y * sy, 4.5, 0, Math.PI * 2);
      mctx.fill();
    }

    // Enemies
    state.enemies.forEach((en) => {
      if (en.defeated) return;
      mctx.fillStyle = '#ff6b6b';
      mctx.beginPath();
      mctx.arc(en.x * sx, en.y * sy, 2.5, 0, Math.PI * 2);
      mctx.fill();
    });

    // Player dot
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(state.player.x * sx, state.player.y * sy, 3.8, 0, Math.PI * 2);
    mctx.fill();
  }

  let lastFrame = 0;
  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastFrame) / 1000);
    lastFrame = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function resizeCanvas() {
    const c = canvas();
    c.width = window.innerWidth;
    c.height = window.innerHeight;
  }

  function bindGlobalInputs() {
    if (bindGlobalInputs.done) return;
    bindGlobalInputs.done = true;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (running) e.preventDefault();
      }
      keys[e.code] = true;
      if (e.code === 'Space' && running && !isEffectivelyPaused()) {
        if (!document.getElementById('btn-collect-action').classList.contains('hidden')) {
          triggerSampleAction();
        } else if (!document.getElementById('btn-return-earth').classList.contains('hidden')) {
          document.getElementById('btn-return-earth').click();
        } else {
          fireLaser();
        }
      }
      if ((e.code === 'KeyF' || e.code === 'KeyJ') && running && !isEffectivelyPaused()) {
        fireLaser();
      }
      if (e.code === 'KeyE' && running && !isEffectivelyPaused()) activateShield();
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && running && !isEffectivelyPaused()) activateBoost();
      if (e.code === 'KeyQ' && running && !isEffectivelyPaused()) activateScan();
      if (e.code === 'KeyH' && running && !isEffectivelyPaused()) activateHeal();
      if (e.code === 'Escape' && running && !modalPaused) {
        togglePause();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    // Clear stuck inputs & auto-pause when tab/window loses focus (Poki QA requirement)
    const handleFocusLoss = () => {
      clearInputs();
      if (running && !paused && !modalPaused && !(SG.Poki && SG.Poki.isAdPlaying())) {
        togglePause(true);
      }
    };
    window.addEventListener('blur', handleFocusLoss);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) handleFocusLoss();
    });

    window.addEventListener('resize', resizeCanvas);

    // Touch D-Pad bindings
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const setOn = (e) => { e.preventDefault(); touchDir[dir] = true; };
      const setOff = (e) => { e.preventDefault(); touchDir[dir] = false; };
      btn.addEventListener('pointerdown', setOn);
      btn.addEventListener('pointerup', setOff);
      btn.addEventListener('pointercancel', setOff);
      btn.addEventListener('pointerleave', setOff);
    });

    // Click directly on canvas to fire blaster toward cursor!
    canvas().addEventListener('pointerdown', (e) => {
      if (!running || isEffectivelyPaused() || !state) return;
      const rect = canvas().getBoundingClientRect();
      const vw = canvas().width;
      const vh = canvas().height;
      const camX = clamp(state.player.x - vw / 2, 0, Math.max(0, state.w - vw));
      const camY = clamp(state.player.y - vh / 2, 0, Math.max(0, state.h - vh));
      const offsetX = vw > state.w ? (vw - state.w) / 2 : 0;
      const offsetY = vh > state.h ? (vh - state.h) / 2 : 0;
      const wx = e.clientX - rect.left + camX - offsetX;
      const wy = e.clientY - rect.top + camY - offsetY;
      fireLaser(wx, wy);
    });

    // Action Deck buttons
    document.getElementById('btn-fight').addEventListener('click', () => fireLaser());
    document.getElementById('btn-shield').addEventListener('click', () => activateShield());
    document.getElementById('btn-boost').addEventListener('click', () => activateBoost());
    document.getElementById('btn-scan').addEventListener('click', () => activateScan());
    document.getElementById('btn-heal').addEventListener('click', () => activateHeal());

    document.getElementById('btn-collect-action').addEventListener('click', triggerSampleAction);
    document.getElementById('btn-return-earth').addEventListener('click', () => {
      if (!state) return;
      SG.Audio.playClick();
      const result = {
        planet: state.planet,
        timeSeconds: Math.max(1, Math.round(state.elapsedSeconds)),
        bonusStars: state.bonusStars,
        score: state.score,
        defeated: state.koCount,
        hearts: state.hearts,
        holdingIcon: state.holdingIcon,
      };
      stop();
      if (onReturnEarthCb) onReturnEarthCb(result);
    });

    document.getElementById('btn-game-pause').addEventListener('click', () => {
      SG.Audio.playClick();
      togglePause();
    });
    document.getElementById('btn-pause-resume').addEventListener('click', () => {
      SG.Audio.playClick();
      togglePause(false);
    });
    const restartWithAd = () => {
      if (!state) return;
      const targetPlanet = state.planet;
      document.getElementById('overlay-pause').classList.add('hidden');
      document.getElementById('overlay-retry').classList.add('hidden');
      stop();
      const doRestart = () => start(targetPlanet, {
        onReturnEarth: onReturnEarthCb,
        onExitMap: onExitMapCb,
        onExitHome: onExitHomeCb,
      });
      if (SG.Poki) {
        SG.Poki.commercialBreak().then(doRestart);
      } else {
        doRestart();
      }
    };

    document.getElementById('btn-game-restart').addEventListener('click', () => {
      SG.Audio.playClick();
      restartWithAd();
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      SG.Audio.playClick();
      restartWithAd();
    });
    document.getElementById('btn-retry-mission').addEventListener('click', () => {
      SG.Audio.playClick();
      restartWithAd();
    });
    document.getElementById('btn-retry-revive')?.addEventListener('click', () => {
      SG.Audio.playClick();
      if (!SG.Poki) return;
      SG.Poki.rewardedBreak().then((rewarded) => {
        if (rewarded) {
          revivePlayer();
        } else {
          showToast('Watch the full ad to revive! 💫', 1800);
        }
      });
    });
    const goMap = () => {
      SG.Audio.playClick();
      stop();
      if (onExitMapCb) onExitMapCb();
    };
    const goHome = () => {
      SG.Audio.playClick();
      stop();
      if (onExitHomeCb) onExitHomeCb();
    };
    document.getElementById('btn-game-map').addEventListener('click', goMap);
    document.getElementById('btn-pause-map').addEventListener('click', goMap);
    document.getElementById('btn-retry-map').addEventListener('click', goMap);
    document.getElementById('btn-game-home').addEventListener('click', goHome);
    document.getElementById('btn-pause-home').addEventListener('click', goHome);
  }

  function togglePause(forceState) {
    paused = typeof forceState === 'boolean' ? forceState : !paused;
    document.getElementById('overlay-pause').classList.toggle('hidden', !paused);
    if (paused) {
      clearInputs();
      if (SG.Poki) SG.Poki.gameplayStop();
    } else if (running && !modalPaused) {
      lastFrame = performance.now();
      if (SG.Poki) SG.Poki.gameplayStart();
    }
  }

  function setModalPaused(flag) {
    modalPaused = Boolean(flag);
    if (modalPaused) {
      clearInputs();
      if (running && SG.Poki) SG.Poki.gameplayStop();
    } else if (running && !paused) {
      lastFrame = performance.now();
      if (SG.Poki) SG.Poki.gameplayStart();
    }
  }

  function start(planet, callbacks) {
    bindGlobalInputs();
    onReturnEarthCb = callbacks.onReturnEarth;
    onExitMapCb = callbacks.onExitMap;
    onExitHomeCb = callbacks.onExitHome;

    state = buildLevel(planet);
    paused = false;
    modalPaused = false;
    running = true;
    clearInputs();
    resizeCanvas();

    document.getElementById('overlay-pause').classList.add('hidden');
    document.getElementById('overlay-retry').classList.add('hidden');
    document.getElementById('btn-collect-action').classList.add('hidden');
    document.getElementById('btn-return-earth').classList.add('hidden');
    SG.Puzzles.close();
    showWarning('');
    updateHUD();

    lastFrame = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    if (SG.Poki) SG.Poki.gameplayStart();
  }

  function stop() {
    running = false;
    paused = false;
    modalPaused = false;
    clearInputs();
    if (SG.Poki) SG.Poki.gameplayStop();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    document.getElementById('overlay-pause').classList.add('hidden');
    document.getElementById('overlay-retry').classList.add('hidden');
    SG.Puzzles.close();
    showWarning('');
  }

  SG.Game = { start, stop, setModalPaused };
})(window.SpaceGame);
