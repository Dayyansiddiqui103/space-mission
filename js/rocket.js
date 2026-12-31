/* ============================================================================
   SPACE ADVENTURE — Animated Rocket Journey (Launch / Flight / Land)
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  let rafId = null;
  let stopped = false;

  const canvas = () => document.getElementById('rocket-canvas');
  const phaseText = () => document.getElementById('rocket-phase-text');
  const countdownEl = () => document.getElementById('rocket-countdown');
  const routeFrom = () => document.getElementById('route-from-label');
  const routeTo = () => document.getElementById('route-to-label');
  const routeFill = () => document.getElementById('route-fill');
  const routeIcon = () => document.getElementById('route-rocket-icon');

  function makeStars(count, w, h) {
    return Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2,
      speed: 0.4 + Math.random() * 1.8,
      twinkle: Math.random() * Math.PI * 2,
    }));
  }

  function start({ fromPlanet, toPlanet, holdingIcon, isReturn, onDone }) {
    stop();
    stopped = false;

    const c = canvas();
    const ctx = c.getContext('2d');
    const resize = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    routeFrom().textContent = `${fromPlanet.emoji} ${fromPlanet.name}`;
    routeTo().textContent = `${toPlanet.emoji} ${toPlanet.name}`;
    routeFill().style.width = '0%';
    routeIcon().style.left = '0%';

    const skipBtn = document.getElementById('btn-skip-journey');
    const finish = () => {
      if (stopped) return;
      stop();
      window.removeEventListener('resize', resize);
      if (onDone) onDone();
    };
    skipBtn.onclick = () => {
      SG.Audio.playClick();
      finish();
    };

    const stars = makeStars(140, c.width, c.height);
    const puffs = [];
    const passingPlanets = SG.SOLAR_ORDER
      .filter((id) => id !== fromPlanet.id && id !== toPlanet.id)
      .slice(0, 4)
      .map((id, i) => ({
        planet: SG.PLANETS[id],
        x: c.width * (0.25 + i * 0.25),
        y: c.height * (0.22 + (i % 2) * 0.45),
        r: 22 + (i % 3) * 14,
      }));

    // Snappy timeline (~5.4 seconds, quick time-to-play for Poki!)
    const T_BOARD = 1.1;
    const T_COUNT = 2.4;
    const T_LAUNCH = 3.3;
    const T_CRUISE = 4.5;
    const T_LAND = 5.5;

    let elapsed = 0;
    let lastTs = performance.now();
    let lastCountVal = '';
    let launchedSound = false;

    function drawSurfaceHorizon(w, h, planet, liftY) {
      const p = planet.palette;
      ctx.save();
      ctx.translate(0, liftY);
      // Atmosphere glow
      const atmo = ctx.createRadialGradient(w * 0.5, h * 1.42, h * 0.55, w * 0.5, h * 1.42, h * 0.85);
      atmo.addColorStop(0, p.skyGlow + 'aa');
      atmo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 1.42, h * 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Ground sphere
      const groundGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
      groundGrad.addColorStop(0, p.groundTop);
      groundGrad.addColorStop(1, p.groundBottom);
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 1.42, h * 0.72, 0, Math.PI * 2);
      ctx.fill();

      // Launch pad platform
      ctx.fillStyle = '#495057';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 78, h * 0.705, 156, 18, 9);
      ctx.fill();
      ctx.stroke();

      // Cute flag
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + 100, h * 0.72);
      ctx.lineTo(w * 0.5 + 100, h * 0.63);
      ctx.stroke();
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + 100, h * 0.63);
      ctx.lineTo(w * 0.5 + 132, h * 0.648);
      ctx.lineTo(w * 0.5 + 100, h * 0.665);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    function frame(ts) {
      if (stopped) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      const w = c.width;
      const h = c.height;
      const progress = Math.min(1, elapsed / T_LAND);
      routeFill().style.width = `${Math.round(progress * 100)}%`;
      routeIcon().style.left = `${Math.round(progress * 100)}%`;

      // Sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#090b28');
      bg.addColorStop(0.55, '#1d1654');
      bg.addColorStop(1, '#311b6e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Stars (streak horizontally during cruise!)
      const isCruise = elapsed >= T_LAUNCH && elapsed < T_CRUISE;
      const starSpeed = isCruise ? 420 : elapsed >= T_COUNT ? 120 : 12;
      stars.forEach((s) => {
        if (isCruise) {
          s.x -= starSpeed * s.speed * dt;
          if (s.x < -10) s.x = w + 10;
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = s.r;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x + 18 * s.speed, s.y);
          ctx.stroke();
        } else {
          const alpha = 0.45 + Math.sin(elapsed * 4 + s.twinkle) * 0.4;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      const cdEl = countdownEl();

      if (elapsed < T_BOARD) {
        // PHASE 1: Astronaut boards rocket on origin planet!
        const p = elapsed / T_BOARD;
        phaseText().textContent = isReturn
          ? `Boarding rocket on ${fromPlanet.name} with your sample!`
          : `Boarding rocket on ${fromPlanet.name}...`;
        cdEl.classList.add('hidden');
        drawSurfaceHorizon(w, h, fromPlanet, 0);
        const rx = w * 0.5;
        const ry = h * 0.705 - 52;
        SG.Sprites.drawRocket(ctx, rx, ry, 1.35, 0, { thrust: 0, time: elapsed, hasPilot: p > 0.85 });
        if (p < 0.85) {
          const ax = rx - 150 + p * 175;
          const ay = h * 0.705 - 16;
          SG.Sprites.drawAstronaut(ctx, ax, ay, 0.92, {
            time: elapsed,
            moving: true,
            facing: 1,
            holdingIcon: isReturn ? holdingIcon : null,
          });
        }
      } else if (elapsed < T_COUNT) {
        // PHASE 2: Countdown 3..2..1!
        const rem = Math.ceil((T_COUNT - elapsed) / 0.66);
        const val = rem >= 3 ? '3' : rem === 2 ? '2' : '1';
        if (val !== lastCountVal) {
          lastCountVal = val;
          SG.Audio.playCountdown(false);
          cdEl.textContent = val;
          cdEl.classList.remove('hidden');
        }
        phaseText().textContent = `Engines warming up! Get ready for ${toPlanet.name}!`;
        drawSurfaceHorizon(w, h, fromPlanet, 0);
        const shake = Math.sin(elapsed * 55) * 3;
        SG.Sprites.drawRocket(ctx, w * 0.5 + shake, h * 0.705 - 52, 1.35, 0, {
          thrust: 0.45,
          time: elapsed,
          hasPilot: true,
        });
        if (Math.random() < 0.45) {
          puffs.push({ x: w * 0.5 + (Math.random() - 0.5) * 56, y: h * 0.705, r: 10 + Math.random() * 14, vx: (Math.random() - 0.5) * 90, vy: -15 - Math.random() * 25, a: 0.85 });
        }
      } else if (elapsed < T_LAUNCH) {
        // PHASE 3: Blast off upward!
        if (!launchedSound) {
          launchedSound = true;
          SG.Audio.playCountdown(true);
          SG.Audio.playRocketLaunch();
          cdEl.textContent = 'BLAST OFF!';
          cdEl.style.fontSize = 'clamp(2.8rem, 8vw, 5.2rem)';
        }
        const p = (elapsed - T_COUNT) / (T_LAUNCH - T_COUNT);
        phaseText().textContent = `🚀 Blasting off toward ${toPlanet.name}!`;
        drawSurfaceHorizon(w, h, fromPlanet, p * p * h * 0.9);
        const ry = h * 0.705 - 52 - Math.pow(p, 1.6) * h * 0.78;
        SG.Sprites.drawRocket(ctx, w * 0.5 + Math.sin(elapsed * 45) * 2, ry, 1.35, 0, {
          thrust: 1.25,
          time: elapsed,
          hasPilot: true,
        });
        if (Math.random() < 0.7) {
          puffs.push({ x: w * 0.5 + (Math.random() - 0.5) * 40, y: ry + 56, r: 10 + Math.random() * 18, vx: (Math.random() - 0.5) * 60, vy: 50 + Math.random() * 40, a: 0.8 });
        }
      } else if (elapsed < T_CRUISE) {
        // PHASE 4: Deep space cruise past colorful planets!
        cdEl.classList.add('hidden');
        cdEl.style.fontSize = '';
        const p = (elapsed - T_LAUNCH) / (T_CRUISE - T_LAUNCH);
        phaseText().textContent = isReturn
          ? `✨ Zooming safely back home to Earth!`
          : `✨ Flying through space to ${toPlanet.name}!`;

        // Passing planets
        passingPlanets.forEach((pp) => {
          pp.x -= 160 * dt;
          if (pp.x < -80) pp.x = w + 100;
          SG.Sprites.drawPlanet(ctx, pp.x, pp.y, pp.r, pp.planet, elapsed);
        });

        // Target planet grows in the distance
        SG.Sprites.drawPlanet(ctx, w * (0.95 - p * 0.12), h * 0.48, 28 + p * 75, toPlanet, elapsed);

        // Flying rocket horizontally tilted
        const rx = w * (0.28 + p * 0.25);
        const ry = h * 0.5 + Math.sin(elapsed * 4) * 18;
        SG.Sprites.drawRocket(ctx, rx, ry, 1.22, Math.PI * 0.46, {
          thrust: 1.1,
          time: elapsed,
          hasPilot: true,
        });
      } else if (elapsed < T_LAND) {
        // PHASE 5: Gentle landing on target planet!
        cdEl.classList.add('hidden');
        const p = (elapsed - T_CRUISE) / (T_LAND - T_CRUISE);
        const ease = 1 - Math.pow(1 - p, 3);
        phaseText().textContent = `Touchdown on ${toPlanet.name}!`;
        drawSurfaceHorizon(w, h, toPlanet, (1 - ease) * h * 0.55);
        const ry = h * 0.08 + ease * (h * 0.705 - 52 - h * 0.08);
        SG.Sprites.drawRocket(ctx, w * 0.5, ry, 1.35, 0, {
          thrust: p < 0.88 ? 0.72 * (1 - p * 0.5) : 0,
          time: elapsed,
          hasPilot: p < 0.9,
        });
        if (p > 0.82 && p < 0.94 && Math.random() < 0.65) {
          puffs.push({ x: w * 0.5 + (Math.random() - 0.5) * 65, y: h * 0.705, r: 9 + Math.random() * 14, vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 20, a: 0.75 });
        }
        if (p >= 0.9) {
          SG.Sprites.drawAstronaut(ctx, w * 0.5 - 58, h * 0.705 - 16, 0.92, {
            time: elapsed,
            celebrate: true,
            holdingIcon: isReturn ? holdingIcon : null,
          });
        }
      } else {
        finish();
        return;
      }

      // Draw smoke puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i];
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.r += 22 * dt;
        pf.a -= 0.75 * dt;
        if (pf.a <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255, 250, 240, ${pf.a})`;
        ctx.beginPath();
        ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    stopped = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  SG.Rocket = { start, stop };
})(window.SpaceGame);
