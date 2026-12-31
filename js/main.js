/* ============================================================================
   SPACE ADVENTURE — Screen Controller, Home Art, Solar Map & Fireworks
   ============================================================================ */
(function (SG) {
  let activeScreen = 'home';
  let homeRaf = null;
  let letterRaf = null;
  let solarRaf = null;
  let fwRaf = null;
  let homeResize = null;
  let letterResize = null;
  let solarResize = null;
  let fwResize = null;
  let hasLaunchedOnce = false;
  let selectedLetterPlanet = SG.PLANETS.mars;
  let selectedMapPlanetId = 'mars';

  function showScreen(name) {
    activeScreen = name;
    document.querySelectorAll('.screen').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `screen-${name}`);
    });
    // Hide floating audio button on game screen because game HUD has its own audio button
    document.getElementById('global-audio-btn').classList.toggle('hidden', name === 'game');
    document.getElementById('audio-popover').classList.add('hidden');
    if (name !== 'game' && SG.Poki) SG.Poki.gameplayStop();

    if (name === 'home') {
      SG.Audio.setMood('space');
      refreshHomeButtons();
      startHomeCanvas();
    } else {
      stopHomeCanvas();
    }

    if (name === 'mission-letter') {
      startLetterCanvas();
    } else {
      stopLetterCanvas();
    }

    if (name === 'solar-system') {
      SG.Audio.setMood('space');
      renderSolarSystem();
      startSolarCanvas();
    } else {
      stopSolarCanvas();
    }

    if (name === 'completion') {
      SG.Audio.setMood('victory');
      startFireworksCanvas();
    } else {
      stopFireworksCanvas();
    }
  }

  // ---- HOME CANVAS (Twinkling stars, colorful planets, moving astronauts, rocket!) ----
  function startHomeCanvas() {
    stopHomeCanvas();
    const c = document.getElementById('home-canvas');
    const ctx = c.getContext('2d');
    homeResize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    homeResize();
    window.addEventListener('resize', homeResize);

    const stars = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 2.4,
      p: Math.random() * Math.PI * 2,
      s: 1.5 + Math.random() * 2.8,
    }));

    const comets = Array.from({ length: 3 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 500,
      vx: 220 + Math.random() * 160,
      vy: 60 + Math.random() * 50,
    }));

    const t0 = performance.now();
    function frame(ts) {
      if (activeScreen !== 'home') return;
      const t = (ts - t0) / 1000;
      const w = c.width;
      const h = c.height;

      // Colorful deep space nebula background
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bg.addColorStop(0, '#3a2485');
      bg.addColorStop(0.45, '#19144a');
      bg.addColorStop(1, '#090b24');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft glowing nebulae clouds
      [
        [0.18, 0.28, 220, 'rgba(76, 201, 240, 0.14)'],
        [0.84, 0.68, 260, 'rgba(255, 107, 107, 0.14)'],
        [0.72, 0.22, 190, 'rgba(255, 212, 59, 0.10)'],
      ].forEach(([nx, ny, nr, col]) => {
        const g = ctx.createRadialGradient(w * nx, h * ny, 10, w * nx, h * ny, nr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * nx, h * ny, nr, 0, Math.PI * 2);
        ctx.fill();
      });

      // Twinkling stars
      stars.forEach((s) => {
        const alpha = 0.35 + Math.abs(Math.sin(t * s.s + s.p)) * 0.65;
        ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Shooting stars
      comets.forEach((cm) => {
        cm.x += cm.vx * 0.016;
        cm.y += cm.vy * 0.016;
        if (cm.x > w + 120 || cm.y > h + 80) {
          cm.x = -120 - Math.random() * 200;
          cm.y = Math.random() * h * 0.45;
        }
        const tail = ctx.createLinearGradient(cm.x, cm.y, cm.x - 65, cm.y - 18);
        tail.addColorStop(0, 'rgba(255, 248, 196, 0.9)');
        tail.addColorStop(1, 'rgba(255, 248, 196, 0)');
        ctx.strokeStyle = tail;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cm.x, cm.y);
        ctx.lineTo(cm.x - 65, cm.y - 18);
        ctx.stroke();
      });

      // Colorful floating planets around the hero
      SG.Sprites.drawPlanet(ctx, w * 0.13, h * 0.28 + Math.sin(t * 0.9) * 10, Math.min(w, h) * 0.095, SG.PLANETS.saturn, t);
      SG.Sprites.drawPlanet(ctx, w * 0.87, h * 0.26 + Math.cos(t * 0.8) * 11, Math.min(w, h) * 0.08, SG.PLANETS.mars, t);
      SG.Sprites.drawPlanet(ctx, w * 0.14, h * 0.78 + Math.cos(t * 1.1) * 9, Math.min(w, h) * 0.075, SG.PLANETS.earth, t);
      SG.Sprites.drawPlanet(ctx, w * 0.86, h * 0.77 + Math.sin(t * 0.75) * 10, Math.min(w, h) * 0.068, SG.PLANETS.jupiter, t);
      SG.Sprites.drawPlanet(ctx, w * 0.3, h * 0.14 + Math.sin(t * 1.3) * 6, 22, SG.PLANETS.uranus, t);
      SG.Sprites.drawPlanet(ctx, w * 0.72, h * 0.88 + Math.cos(t * 1.2) * 7, 24, SG.PLANETS.neptune, t);

      // Cute flying cartoon rocket cruising in a gentle arc!
      const rx = w * 0.77 + Math.sin(t * 0.9) * 32;
      const ry = h * 0.54 + Math.cos(t * 1.4) * 26;
      SG.Sprites.drawRocket(ctx, rx, ry, 0.95, 0.45 + Math.sin(t * 1.2) * 0.14, {
        thrust: 0.9,
        time: t,
        hasPilot: true,
      });

      // Moving cartoon astronauts waving cheerfully!
      SG.Sprites.drawAstronaut(ctx, w * 0.24 + Math.sin(t * 0.7) * 24, h * 0.57 + Math.cos(t * 1.2) * 16, 1.05, {
        time: t,
        moving: false,
        celebrate: true,
        facing: 1,
      });
      SG.Sprites.drawAstronaut(ctx, w * 0.67 + Math.cos(t * 0.8) * 20, h * 0.2 + Math.sin(t * 1.1) * 10, 0.7, {
        time: t + 1.5,
        facing: -1,
      });

      // Orbiting fun space objects
      ctx.font = '28px "Segoe UI Emoji", sans-serif';
      ctx.fillText('🛰️', w * 0.31 + Math.cos(t * 0.7) * 18, h * 0.84 + Math.sin(t * 1.1) * 10);
      ctx.fillText('✨', w * 0.76 + Math.sin(t * 1.4) * 10, h * 0.4 + Math.cos(t * 1.2) * 10);

      homeRaf = requestAnimationFrame(frame);
    }
    homeRaf = requestAnimationFrame(frame);
  }
  function stopHomeCanvas() {
    if (homeRaf) { cancelAnimationFrame(homeRaf); homeRaf = null; }
    if (homeResize) { window.removeEventListener('resize', homeResize); homeResize = null; }
  }

  // ---- LETTER STARS ----
  function startLetterCanvas() {
    stopLetterCanvas();
    const c = document.getElementById('letter-stars-canvas');
    const ctx = c.getContext('2d');
    letterResize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    letterResize();
    window.addEventListener('resize', letterResize);
    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2,
      p: Math.random() * 6,
    }));
    const t0 = performance.now();
    function frame(ts) {
      if (activeScreen !== 'mission-letter') return;
      const t = (ts - t0) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);
      stars.forEach((s) => {
        ctx.fillStyle = `rgba(255,255,235,${0.3 + Math.abs(Math.sin(t * 2 + s.p)) * 0.65})`;
        ctx.beginPath();
        ctx.arc(s.x * c.width, s.y * c.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
      letterRaf = requestAnimationFrame(frame);
    }
    letterRaf = requestAnimationFrame(frame);
  }
  function stopLetterCanvas() {
    if (letterRaf) { cancelAnimationFrame(letterRaf); letterRaf = null; }
    if (letterResize) { window.removeEventListener('resize', letterResize); letterResize = null; }
  }

  // ---- SOLAR SYSTEM BACKGROUND CANVAS ----
  function startSolarCanvas() {
    stopSolarCanvas();
    const c = document.getElementById('solar-canvas');
    const ctx = c.getContext('2d');
    solarResize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    solarResize();
    window.addEventListener('resize', solarResize);
    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2,
      p: Math.random() * 6,
    }));
    const t0 = performance.now();
    function frame(ts) {
      if (activeScreen !== 'solar-system') return;
      const t = (ts - t0) / 1000;
      const w = c.width;
      const h = c.height;
      const bg = ctx.createRadialGradient(0, h * 0.5, 40, w * 0.45, h * 0.5, w * 0.95);
      bg.addColorStop(0, '#5a2d0c');
      bg.addColorStop(0.22, '#28185d');
      bg.addColorStop(0.65, '#120f3c');
      bg.addColorStop(1, '#07081e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm glowing Sun arc peeking on the far left!
      const sunGrad = ctx.createRadialGradient(-30, h * 0.5, 20, -30, h * 0.5, 165);
      sunGrad.addColorStop(0, '#fff3bf');
      sunGrad.addColorStop(0.38, '#ffd43b');
      sunGrad.addColorStop(0.7, 'rgba(255, 120, 0, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 120, 0, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(-30, h * 0.5, 165, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed orbital line
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(20, h * 0.46);
      ctx.quadraticCurveTo(w * 0.5, h * 0.37, w - 20, h * 0.46);
      ctx.stroke();
      ctx.setLineDash([]);

      stars.forEach((s) => {
        ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.abs(Math.sin(t * 2 + s.p)) * 0.6})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      solarRaf = requestAnimationFrame(frame);
    }
    solarRaf = requestAnimationFrame(frame);
  }
  function stopSolarCanvas() {
    if (solarRaf) { cancelAnimationFrame(solarRaf); solarRaf = null; }
    if (solarResize) { window.removeEventListener('resize', solarResize); solarResize = null; }
  }

  // ---- FIREWORKS ON COMPLETION SCREEN ----
  function startFireworksCanvas() {
    stopFireworksCanvas();
    const c = document.getElementById('fireworks-canvas');
    const ctx = c.getContext('2d');
    fwResize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    fwResize();
    window.addEventListener('resize', fwResize);
    const sparks = [];
    const colors = ['#ffd43b', '#ff6b6b', '#4cc9f0', '#51cf66', '#da77f2', '#fff9db'];

    function boom() {
      const x = 90 + Math.random() * (c.width - 180);
      const y = 70 + Math.random() * (c.height * 0.55);
      const col = colors[Math.floor(Math.random() * colors.length)];
      SG.Audio.playFirework();
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + Math.random() * 0.2;
        const sp = 70 + Math.random() * 190;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 2.5 + Math.random() * 3, col, life: 1.15 });
      }
    }

    boom();
    let timer = 0;
    let last = performance.now();
    function frame(ts) {
      if (activeScreen !== 'completion') return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      timer += dt;
      if (timer > 0.72) {
        timer = 0;
        boom();
      }
      ctx.fillStyle = 'rgba(10, 9, 34, 0.22)';
      ctx.fillRect(0, 0, c.width, c.height);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      fwRaf = requestAnimationFrame(frame);
    }
    fwRaf = requestAnimationFrame(frame);
  }
  function stopFireworksCanvas() {
    if (fwRaf) { cancelAnimationFrame(fwRaf); fwRaf = null; }
    if (fwResize) { window.removeEventListener('resize', fwResize); fwResize = null; }
  }

  // ---- HOME BUTTON STATE & BELOW-PLAY QUICK MISSION CARDS ----
  function refreshHomeButtons() {
    const done = SG.Storage.getCompletedCount();
    const resetBtn = document.getElementById('btn-reset-save');
    const progEl = document.getElementById('home-progress-count');
    if (progEl) progEl.textContent = String(done);
    if (resetBtn) resetBtn.classList.toggle('hidden', done === 0);

    const grid = document.getElementById('home-mission-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const currentId = SG.Storage.getCurrentMissionId();
    SG.SOLAR_ORDER.forEach((id) => {
      const p = SG.PLANETS[id];
      const unlocked = SG.Storage.isUnlocked(id);
      const completed = SG.Storage.isCompleted(id);
      const isCurrent = id === currentId && !completed;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `home-mission-card ${completed ? 'completed' : isCurrent ? 'current' : unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="hmc-emoji">${p.emoji}</div>
        <div class="hmc-level">LEVEL ${p.level}</div>
        <div class="hmc-name">${p.name}</div>
        <div class="hmc-sample">${p.sampleIcon} ${p.sampleName}</div>
        <div class="hmc-status">${completed ? '✓ Completed' : isCurrent ? '▶ Play Next!' : unlocked ? 'Ready' : '🔒 Locked'}</div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          try { SG.Audio.unlock(); SG.Audio.playClick(); } catch (_) {}
          openMissionLetter(p);
        });
      } else {
        card.disabled = true;
      }
      grid.appendChild(card);
    });
  }

  // ---- REAL SCIENCE FACTS FOR MISSION LOG ----
  const PLANET_FACTS = {
    mercury: 'Mercury is the closest planet to the Sun and zips around it in just 88 Earth days!',
    venus: 'Venus is the hottest planet in our Solar System because thick golden clouds trap heat.',
    earth: 'Earth is our home planet and the only known world with liquid oceans and life!',
    mars: 'Mars is called the Red Planet because its dusty soil is rich in iron oxide (rust).',
    jupiter: 'Jupiter is the biggest planet — more than 1,300 Earths could fit inside it!',
    saturn: 'Saturn has sparkling rings made of billions of chunks of ice and rock.',
    uranus: 'Uranus is an icy blue-green giant that spins sideways like a rolling ball!',
    neptune: 'Neptune has the fastest winds in the Solar System — over 1,200 mph!',
  };

  // ---- SUIT & BLASTER CUSTOMIZER LAB ----
  let suitPreviewRaf = null;
  let suitTestBeam = 0;

  function renderSuitPreview() {
    const c = document.getElementById('suit-preview-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const prefs = SG.Storage.get().suit;

    document.querySelectorAll('[data-suit-color]').forEach((b) =>
      b.classList.toggle('active', b.dataset.suitColor === prefs.color)
    );
    document.querySelectorAll('[data-visor]').forEach((b) =>
      b.classList.toggle('active', b.dataset.visor === prefs.visor)
    );
    document.querySelectorAll('[data-blaster]').forEach((b) =>
      b.classList.toggle('active', b.dataset.blaster === prefs.blaster)
    );

    if (suitPreviewRaf) cancelAnimationFrame(suitPreviewRaf);
    const t0 = performance.now();
    function frame(ts) {
      if (document.getElementById('overlay-suit').classList.contains('hidden')) {
        suitPreviewRaf = null;
        return;
      }
      const t = (ts - t0) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);

      // Floor platform glow
      const g = ctx.createRadialGradient(105, 162, 10, 105, 162, 72);
      g.addColorStop(0, 'rgba(76, 201, 240, 0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(105, 162, 72, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      SG.Sprites.drawAstronaut(ctx, 94, 118, 1.8, {
        time: t,
        facing: 1,
        firing: suitTestBeam > 0,
        suit: SG.Storage.get().suit,
      });

      if (suitTestBeam > 0) {
        suitTestBeam -= 0.016;
        const beamCol = SG.Sprites.BLASTER_COLORS[SG.Storage.get().suit.blaster] || '#4cc9f0';
        const bx = 138 + (0.45 - suitTestBeam) * 180;
        SG.Sprites.drawLaserBolt(ctx, bx, 128, 1, 0, beamCol);
      }

      suitPreviewRaf = requestAnimationFrame(frame);
    }
    suitPreviewRaf = requestAnimationFrame(frame);
  }

  function openSuitLab() {
    if (activeScreen === 'game' && SG.Game && SG.Game.setModalPaused) {
      SG.Game.setModalPaused(true);
    }
    document.getElementById('overlay-suit').classList.remove('hidden');
    renderSuitPreview();
  }

  function openSpaceLog() {
    const save = SG.Storage.get();
    document.getElementById('log-missions').textContent = `${SG.Storage.getCompletedCount()}/8`;
    document.getElementById('log-stars').textContent = String(SG.Storage.getTotalStars());
    document.getElementById('log-score').textContent = String(save.totalScore || 0);
    document.getElementById('log-ko').textContent = String(save.totalDefeated || 0);

    const grid = document.getElementById('log-planet-facts');
    grid.innerHTML = '';
    SG.SOLAR_ORDER.forEach((id) => {
      const p = SG.PLANETS[id];
      const done = SG.Storage.isCompleted(id);
      const card = document.createElement('div');
      card.className = `log-fact-card ${done ? 'done' : ''}`;
      card.innerHTML = `
        <div class="log-fact-title">${p.emoji} ${p.name} ${done ? '✓' : ''}</div>
        <div class="log-fact-text">${PLANET_FACTS[id]}</div>
      `;
      grid.appendChild(card);
    });
    document.getElementById('overlay-log').classList.remove('hidden');
  }

  // ---- MISSION LETTER ----
  function openMissionLetter(planet) {
    selectedLetterPlanet = planet;
    const diffEl = document.getElementById('letter-difficulty');
    if (diffEl) diffEl.textContent = planet.difficultyLabel;
    document.getElementById('letter-mission-title').textContent = planet.letterTitle;
    document.getElementById('letter-planet-emoji').textContent = planet.emoji;
    document.getElementById('letter-signoff').textContent = planet.letterSignoff;

    const body = document.getElementById('letter-body');
    const paras = planet.letterParagraphs.map((p) => `<p>${p}</p>`).join('');
    const steps = planet.letterSteps.map((s) => `<li>${s}</li>`).join('');
    body.innerHTML = `
      <p><strong>${planet.letterGreeting}</strong></p>
      ${paras}
      <div class="mission-list-heading">Your mission:</div>
      <ol>${steps}</ol>
    `;

    SG.Audio.playPaper();
    showScreen('mission-letter');
  }

  // ---- START FULL MISSION FLOW (Rocket Earth -> Planet -> Gameplay -> Return Earth -> Completion) ----
  function launchMission(planet) {
    SG.Audio.playClick();
    const runLaunch = () => {
      hasLaunchedOnce = true;
      SG.Audio.setMood('mission');
      showScreen('rocket');

      const startSurface = () => {
        showScreen('game');
        SG.Game.start(planet, {
          onReturnEarth(result) {
            showScreen('rocket');
            SG.Rocket.start({
              fromPlanet: planet,
              toPlanet: SG.PLANETS.earth,
              holdingIcon: result.holdingIcon,
              isReturn: true,
              onDone: () => showCompletion(result),
            });
          },
          onExitMap: () => showScreen('solar-system'),
          onExitHome: () => showScreen('home'),
        });
      };

      if (planet.id === 'earth') {
        // Earth finale starts right at Earth's orbital park after a short celebratory launch!
        SG.Rocket.start({
          fromPlanet: SG.PLANETS.earth,
          toPlanet: SG.PLANETS.earth,
          isReturn: false,
          onDone: startSurface,
        });
      } else {
        SG.Rocket.start({
          fromPlanet: SG.PLANETS.earth,
          toPlanet: planet,
          isReturn: false,
          onDone: startSurface,
        });
      }
    };

    // Poki rule: commercialBreak only on subsequent missions heading back into gameplay (never before first play)
    if (hasLaunchedOnce && SG.Poki) {
      SG.Poki.commercialBreak().then(runLaunch);
    } else {
      runLaunch();
    }
  }

  function showCompletion(result) {
    const p = result.planet;
    const starsEarned = Math.min(3, Math.max(1, result.hearts));
    const newlyUnlocked = SG.Storage.markCompleted(p.id, {
      stars: starsEarned,
      timeSeconds: result.timeSeconds,
      bonusStars: result.bonusStars,
      score: result.score || 0,
      defeated: result.defeated || 0,
    });

    const starEls = document.querySelectorAll('#completion-stars .c-star');
    starEls.forEach((el, idx) => {
      el.classList.toggle('earned', idx < starsEarned);
    });

    document.getElementById('completion-message').textContent = p.completionMessage;
    document.getElementById('completion-sample-icon').textContent = p.sampleIcon;
    document.getElementById('completion-sample-name').textContent = p.sampleName;
    const mins = String(Math.floor(result.timeSeconds / 60)).padStart(2, '0');
    const secs = String(result.timeSeconds % 60).padStart(2, '0');
    document.getElementById('completion-time').textContent = `${mins}:${secs}`;
    document.getElementById('completion-bonus').textContent = String(result.bonusStars);
    document.getElementById('completion-hearts').textContent = `${result.hearts}/3`;

    const unlockBanner = document.getElementById('completion-unlock-banner');
    if (newlyUnlocked) {
      const nextP = SG.PLANETS[newlyUnlocked];
      unlockBanner.textContent = `🎉 NEW MISSION UNLOCKED: ${nextP.emoji} ${nextP.name} (Level ${nextP.level})!`;
      unlockBanner.classList.remove('hidden');
      selectedMapPlanetId = newlyUnlocked;
    } else if (p.id === 'earth') {
      unlockBanner.textContent = '👑 ALL 8 PLANET MISSIONS COMPLETED! YOU ARE A SPACE LEGEND!';
      unlockBanner.classList.remove('hidden');
    } else {
      unlockBanner.classList.add('hidden');
    }

    SG.Audio.playVictory();
    showScreen('completion');
  }

  // ---- SOLAR SYSTEM SELECTION SCREEN ----
  function renderSolarSystem() {
    const strip = document.getElementById('planet-strip');
    strip.innerHTML = '';

    const completedCount = SG.Storage.getCompletedCount();
    const totalStars = SG.Storage.getTotalStars();
    const currentId = SG.Storage.getCurrentMissionId();

    document.getElementById('solar-progress-fill').style.width = `${(completedCount / 8) * 100}%`;
    document.getElementById('solar-progress-text').textContent = `${completedCount} / 8 Missions Complete`;
    document.getElementById('solar-total-stars').textContent = String(totalStars);

    if (!selectedMapPlanetId) selectedMapPlanetId = currentId;

    SG.SOLAR_ORDER.forEach((id) => {
      const planet = SG.PLANETS[id];
      const unlocked = SG.Storage.isUnlocked(id);
      const completed = SG.Storage.isCompleted(id);
      const stars = SG.Storage.getStars(id);
      const isCurrent = id === currentId && !completed;

      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'planet-node';
      if (completed) node.classList.add('completed');
      else if (isCurrent) node.classList.add('current');
      else if (!unlocked) node.classList.add('locked');
      if (id === selectedMapPlanetId) node.classList.add('selected');

      const pc = document.createElement('canvas');
      const sz = planet.id === 'jupiter' ? 92 : planet.id === 'saturn' ? 104 : 76;
      pc.width = sz;
      pc.height = 84;
      const pctx = pc.getContext('2d');
      const rad = planet.id === 'jupiter' ? 32 : planet.id === 'saturn' ? 23 : planet.id === 'mercury' ? 20 : 25;
      SG.Sprites.drawPlanet(pctx, sz / 2, 42, rad, planet, 0.5);

      const orderEl = document.createElement('div');
      orderEl.className = 'planet-node-order';
      orderEl.textContent = `#${planet.orderNumber} • LVL ${planet.level}`;

      const nameEl = document.createElement('div');
      nameEl.className = 'planet-node-name';
      nameEl.textContent = planet.name;

      const statusEl = document.createElement('div');
      statusEl.className = 'planet-node-status ' + (completed ? 'status-completed' : unlocked ? 'status-current' : 'status-locked');
      statusEl.textContent = completed ? '✓ Done' : isCurrent ? 'Current' : unlocked ? 'Ready' : 'Locked';

      const starsEl = document.createElement('div');
      starsEl.className = 'planet-node-stars';
      starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      node.append(pc, orderEl, nameEl, statusEl, starsEl);

      if (!unlocked) {
        const lock = document.createElement('span');
        lock.className = 'planet-lock-badge';
        lock.textContent = '🔒';
        node.appendChild(lock);
      }

      node.addEventListener('click', () => {
        SG.Audio.playClick();
        selectedMapPlanetId = id;
        renderSolarSystem();
      });

      strip.appendChild(node);
    });

    // Update detail card
    const sel = SG.PLANETS[selectedMapPlanetId] || SG.PLANETS.mars;
    const unlocked = SG.Storage.isUnlocked(sel.id);
    const completed = SG.Storage.isCompleted(sel.id);
    const stars = SG.Storage.getStars(sel.id);

    document.getElementById('detail-emoji').textContent = sel.emoji;
    const lvlTag = document.getElementById('detail-level-tag');
    if (lvlTag) lvlTag.textContent = `LEVEL ${sel.level}`;
    const sTag = document.getElementById('detail-status-tag');
    if (sTag) {
      sTag.className = 'tag-pill ' + (completed ? 'status-completed' : unlocked ? 'status-current' : 'status-locked');
      sTag.textContent = completed ? 'MISSION COMPLETED ✓' : unlocked ? 'READY TO PLAY' : 'LOCKED';
    }
    const starsTag = document.getElementById('detail-stars-tag');
    if (starsTag) starsTag.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('detail-name').textContent = `${sel.name} — ${sel.missionCode}`;
    document.getElementById('detail-desc').textContent = unlocked
      ? sel.tagline
      : `Complete the earlier mission to unlock ${sel.name}!`;

    const launchBtn = document.getElementById('btn-detail-launch');
    if (unlocked) {
      launchBtn.disabled = false;
      launchBtn.style.opacity = '1';
      launchBtn.textContent = completed ? '🔁 REPLAY MISSION' : '🚀 OPEN MISSION';
      launchBtn.onclick = () => openMissionLetter(sel);
    } else {
      const prevIdx = Math.max(0, SG.MISSION_ORDER.indexOf(sel.id) - 1);
      const prevPlanet = SG.PLANETS[SG.MISSION_ORDER[prevIdx]];
      launchBtn.disabled = true;
      launchBtn.style.opacity = '0.6';
      launchBtn.textContent = `🔒 Finish ${prevPlanet.name} First`;
      launchBtn.onclick = null;
    }
  }

  function openTrophyRoom() {
    const grid = document.getElementById('trophy-grid');
    grid.innerHTML = '';
    SG.SOLAR_ORDER.forEach((id) => {
      const p = SG.PLANETS[id];
      const earned = SG.Storage.isCompleted(id);
      const card = document.createElement('div');
      card.className = `trophy-card ${earned ? 'earned' : ''}`;
      card.innerHTML = `
        <div class="t-icon">${p.sampleIcon}</div>
        <div class="t-planet">${p.emoji} ${p.name}</div>
        <div class="t-name">${earned ? p.sampleName : 'Not collected yet'}</div>
      `;
      grid.appendChild(card);
    });
    document.getElementById('overlay-trophies').classList.remove('hidden');
  }

  // ---- AUDIO UI SYNC ----
  function syncAudioControls() {
    const s = SG.Storage.get().settings;
    ['music-volume', 'pause-music-volume'].forEach((id) => {
      document.getElementById(id).value = Math.round(s.musicVolume * 100);
    });
    ['sfx-volume', 'pause-sfx-volume'].forEach((id) => {
      document.getElementById(id).value = Math.round(s.sfxVolume * 100);
    });
    document.getElementById('global-audio-icon').textContent = s.muted ? '🔇' : '🔊';
    const gameAudioBtn = document.getElementById('btn-game-audio');
    if (gameAudioBtn) gameAudioBtn.textContent = s.muted ? '🔇' : '🔊';
    document.getElementById('toggle-mute-btn').textContent = s.muted ? 'Unmute All' : 'Mute All';
  }

  function wireEvents() {
    // First user click unlocks procedural Web Audio
    document.addEventListener('pointerdown', () => SG.Audio.unlock(), { once: true });

    // Home page PLAY button -> Official NASA Mission 01 Mars letter!
    document.getElementById('btn-play')?.addEventListener('click', () => {
      try { SG.Audio.unlock(); SG.Audio.playClick(); } catch (_) {}
      const targetId = SG.Storage.getCurrentMissionId();
      openMissionLetter(SG.PLANETS[targetId] || SG.PLANETS.mars);
    });

    document.getElementById('btn-home-map').addEventListener('click', () => {
      SG.Audio.unlock();
      SG.Audio.playClick();
      showScreen('solar-system');
    });

    document.getElementById('btn-home-suit').addEventListener('click', () => {
      SG.Audio.unlock();
      SG.Audio.playClick();
      openSuitLab();
    });

    document.getElementById('btn-home-log').addEventListener('click', () => {
      SG.Audio.unlock();
      SG.Audio.playClick();
      openSpaceLog();
    });

    document.getElementById('btn-home-trophies').addEventListener('click', () => {
      SG.Audio.unlock();
      SG.Audio.playClick();
      showScreen('solar-system');
      openTrophyRoom();
    });

    document.getElementById('btn-home-controls')?.addEventListener('click', () => {
      SG.Audio.unlock();
      SG.Audio.playClick();
      document.getElementById('overlay-controls')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-controls')?.addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-controls')?.classList.add('hidden');
    });

    document.getElementById('btn-game-audio')?.addEventListener('click', () => {
      SG.Audio.unlock();
      document.getElementById('audio-popover')?.classList.toggle('hidden');
    });

    document.getElementById('btn-game-suit').addEventListener('click', () => {
      SG.Audio.playClick();
      openSuitLab();
    });

    document.getElementById('btn-solar-suit').addEventListener('click', () => {
      SG.Audio.playClick();
      openSuitLab();
    });

    document.getElementById('btn-solar-random').addEventListener('click', () => {
      SG.Audio.playClick();
      const unlocked = SG.SOLAR_ORDER.filter((id) => SG.Storage.isUnlocked(id));
      const pick = unlocked[Math.floor(Math.random() * unlocked.length)] || 'mars';
      selectedMapPlanetId = pick;
      renderSolarSystem();
    });

    // Scroll-down & Quick Buttons underneath PLAY on Home Page
    document.getElementById('btn-scroll-more')?.addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('home-more-section')?.scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('btn-back-top')?.addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('screen-home')?.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('btn-more-play')?.addEventListener('click', () => {
      document.getElementById('btn-play')?.click();
    });
    document.getElementById('btn-more-map')?.addEventListener('click', () => {
      document.getElementById('btn-home-map')?.click();
    });
    document.getElementById('btn-more-suit')?.addEventListener('click', () => {
      document.getElementById('btn-home-suit')?.click();
    });
    document.getElementById('btn-more-log')?.addEventListener('click', () => {
      document.getElementById('btn-home-log')?.click();
    });
    document.getElementById('btn-more-trophies')?.addEventListener('click', () => {
      document.getElementById('btn-home-trophies')?.click();
    });
    document.getElementById('btn-more-audio')?.addEventListener('click', () => {
      SG.Audio.unlock();
      document.getElementById('audio-popover')?.classList.toggle('hidden');
    });

    // Suit Lab swatches & buttons
    document.querySelectorAll('[data-suit-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SG.Audio.playSwitch();
        SG.Storage.updateSuit({ color: btn.dataset.suitColor });
        renderSuitPreview();
      });
    });
    document.querySelectorAll('[data-visor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SG.Audio.playSwitch();
        SG.Storage.updateSuit({ visor: btn.dataset.visor });
        renderSuitPreview();
      });
    });
    document.querySelectorAll('[data-blaster]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SG.Audio.playSwitch();
        SG.Storage.updateSuit({ blaster: btn.dataset.blaster });
        suitTestBeam = 0.45;
        SG.Audio.playLaser();
        renderSuitPreview();
      });
    });
    document.getElementById('btn-test-laser').addEventListener('click', () => {
      suitTestBeam = 0.45;
      SG.Audio.playLaser();
    });
    document.getElementById('btn-close-suit').addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-suit').classList.add('hidden');
      if (activeScreen === 'game' && SG.Game && SG.Game.setModalPaused) {
        SG.Game.setModalPaused(false);
      }
    });
    document.getElementById('btn-close-log').addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-log').classList.add('hidden');
    });

    document.getElementById('btn-reset-save')?.addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-reset-confirm')?.classList.remove('hidden');
    });
    document.getElementById('btn-reset-confirm-yes')?.addEventListener('click', () => {
      SG.Storage.reset();
      selectedMapPlanetId = 'mars';
      refreshHomeButtons();
      document.getElementById('overlay-reset-confirm')?.classList.add('hidden');
      SG.Audio.playClick();
    });
    document.getElementById('btn-reset-confirm-no')?.addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-reset-confirm')?.classList.add('hidden');
    });

    // Mission Letter buttons
    document.getElementById('btn-letter-back')?.addEventListener('click', () => {
      try { SG.Audio.playClick(); } catch (_) {}
      showScreen(SG.Storage.getCompletedCount() > 0 ? 'solar-system' : 'home');
    });
    document.getElementById('btn-start-mission')?.addEventListener('click', () => {
      try { SG.Audio.unlock(); } catch (_) {}
      launchMission(selectedLetterPlanet || SG.PLANETS.mars);
    });

    // Completion screen CONTINUE -> Solar System Map!
    document.getElementById('btn-completion-continue').addEventListener('click', () => {
      SG.Audio.playClick();
      showScreen('solar-system');
    });

    // Solar System header buttons
    document.getElementById('btn-solar-home').addEventListener('click', () => {
      SG.Audio.playClick();
      showScreen('home');
    });
    document.getElementById('btn-solar-trophies').addEventListener('click', () => {
      SG.Audio.playClick();
      openTrophyRoom();
    });
    document.getElementById('btn-close-trophies').addEventListener('click', () => {
      SG.Audio.playClick();
      document.getElementById('overlay-trophies').classList.add('hidden');
    });

    // Audio popover & sliders
    const pop = document.getElementById('audio-popover');
    document.getElementById('global-audio-btn').addEventListener('click', () => {
      SG.Audio.unlock();
      pop.classList.toggle('hidden');
    });
    document.getElementById('close-audio-btn').addEventListener('click', () => pop.classList.add('hidden'));
    document.getElementById('toggle-mute-btn').addEventListener('click', () => {
      const s = SG.Storage.get().settings;
      SG.Storage.updateSettings({ muted: !s.muted });
      SG.Audio.applyVolumes();
      syncAudioControls();
    });

    ['music-volume', 'pause-music-volume'].forEach((id) => {
      document.getElementById(id).addEventListener('input', (e) => {
        SG.Storage.updateSettings({ musicVolume: Number(e.target.value) / 100, muted: false });
        SG.Audio.applyVolumes();
        syncAudioControls();
      });
    });
    ['sfx-volume', 'pause-sfx-volume'].forEach((id) => {
      document.getElementById(id).addEventListener('input', (e) => {
        SG.Storage.updateSettings({ sfxVolume: Number(e.target.value) / 100, muted: false });
        SG.Audio.applyVolumes();
        syncAudioControls();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncAudioControls();
    wireEvents();
    selectedMapPlanetId = SG.Storage.getCurrentMissionId();
    refreshHomeButtons();
    startHomeCanvas();

    // Initialize Poki SDK and report loading finished as soon as the title screen is ready
    if (SG.Poki) {
      SG.Poki.init().then(() => {
        SG.Poki.gameLoadingFinished();
      });
    }
  });
})(window.SpaceGame);
