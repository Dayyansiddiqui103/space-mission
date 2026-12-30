/* ============================================================================
   SHIZA'S SPACE ADVENTURE — Cartoon Canvas Sprites & Art Helpers
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  const SUIT_PALETTES = {
    white: { main: '#f8fafc', shade: '#cbd5e1', trim: '#ff6b6b', pack: '#dfe7ef' },
    pink:  { main: '#ffc2e2', shade: '#f06595', trim: '#7048e8', pack: '#f8a5c2' },
    blue:  { main: '#a5d8ff', shade: '#339af0', trim: '#ffd43b', pack: '#74c0fc' },
    gold:  { main: '#ffec99', shade: '#f59f00', trim: '#ff4d4f', pack: '#ffd43b' },
    mint:  { main: '#b2f2bb', shade: '#37b24d', trim: '#4cc9f0', pack: '#8ce99a' },
  };

  const VISOR_PALETTES = {
    gold:    ['#fff3bf', '#f59f00', '#663800'],
    cyan:    ['#e3fafc', '#22b8cf', '#0b4f5c'],
    purple:  ['#f3d9fa', '#845ef7', '#2b1366'],
    emerald: ['#d3f9d8', '#37b24d', '#0b4a1e'],
  };

  const BLASTER_COLORS = {
    cyan: '#4cc9f0',
    pink: '#ff4d94',
    lime: '#94d82d',
    gold: '#ffd43b',
  };

  function getSuitPrefs() {
    return (SG.Storage && SG.Storage.get().suit) || { color: 'white', visor: 'gold', blaster: 'cyan' };
  }

  function drawPlanet(ctx, x, y, r, planet, time) {
    const p = planet.palette;
    const t = time || 0;
    ctx.save();
    ctx.translate(x, y);

    // Back ring half (Saturn / Uranus)
    if (planet.hasRing) {
      ctx.save();
      ctx.rotate(planet.thinRing ? -0.45 : -0.26);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.9, r * (planet.thinRing ? 0.34 : 0.48), 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = planet.thinRing ? 'rgba(195, 250, 255, 0.72)' : '#ffe099';
      ctx.lineWidth = planet.thinRing ? r * 0.12 : r * 0.28;
      ctx.stroke();
      if (!planet.thinRing) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.62, r * 0.41, 0, Math.PI, Math.PI * 2);
        ctx.strokeStyle = '#d49d4a';
        ctx.lineWidth = r * 0.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft outer glow
    const glow = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.48);
    glow.addColorStop(0, p.planetMain + '66');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Base sphere clipped
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r * 1.15);
    grad.addColorStop(0, p.planetAccent);
    grad.addColorStop(0.45, p.planetMain);
    grad.addColorStop(1, p.planetShade);
    ctx.fillStyle = grad;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Unique planet details
    if (planet.id === 'earth') {
      ctx.fillStyle = '#52d669';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.18, r * 0.36, r * 0.26, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.34, r * 0.22, r * 0.34, r * 0.28, 0.4, 0, Math.PI * 2);
      ctx.ellipse(r * 0.05, -r * 0.56, r * 0.28, r * 0.16, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Clouds
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      const drift = Math.sin(t * 0.6) * r * 0.08;
      ctx.beginPath();
      ctx.ellipse(-r * 0.1 + drift, -r * 0.34, r * 0.3, r * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.2 - drift, r * 0.05, r * 0.26, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.id === 'jupiter') {
      const bands = ['#c77a4a', '#fff0d4', '#b86234', '#f2caa0', '#a65029'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(-r, -r * 0.72 + i * r * 0.32, r * 2, r * 0.18);
      });
      ctx.globalAlpha = 1;
      // Great red spot
      ctx.fillStyle = '#d9534f';
      ctx.beginPath();
      ctx.ellipse(r * 0.24, r * 0.22, r * 0.26, r * 0.15, 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.id === 'venus' || planet.id === 'neptune' || planet.id === 'saturn') {
      ctx.fillStyle = p.planetAccent;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.16);
      ctx.fillRect(-r, r * 0.12, r * 2, r * 0.18);
      ctx.globalAlpha = 1;
    } else if (planet.id === 'mars' || planet.id === 'mercury') {
      ctx.fillStyle = p.planetShade;
      ctx.globalAlpha = 0.5;
      [[-0.3, -0.2, 0.2], [0.32, 0.18, 0.24], [-0.08, 0.45, 0.15], [0.22, -0.42, 0.14]].forEach(([cx, cy, cr]) => {
        ctx.beginPath();
        ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else if (planet.id === 'uranus') {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-r, -r * 0.28, r * 2, r * 0.14);
      ctx.fillRect(-r, r * 0.2, r * 2, r * 0.12);
    }

    // Specular rim shine + realistic day/night terminator shadow
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.38, r * 0.3, r * 0.16, -0.65, 0, Math.PI * 2);
    ctx.fill();

    // Realistic sunlit crescent & deep space shadow on bottom-right side
    const term = ctx.createRadialGradient(-r * 0.42, -r * 0.42, r * 0.25, r * 0.28, r * 0.28, r * 1.45);
    term.addColorStop(0, 'rgba(255, 255, 240, 0.18)');
    term.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
    term.addColorStop(0.76, 'rgba(8, 10, 32, 0.42)');
    term.addColorStop(1, 'rgba(4, 5, 20, 0.72)');
    ctx.fillStyle = term;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    ctx.restore();

    // Atmospheric rim scatter halo
    ctx.strokeStyle = p.skyGlow + '88';
    ctx.lineWidth = Math.max(2, r * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Front ring half
    if (planet.hasRing) {
      ctx.save();
      ctx.rotate(planet.thinRing ? -0.45 : -0.26);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.9, r * (planet.thinRing ? 0.34 : 0.48), 0, 0, Math.PI);
      ctx.strokeStyle = planet.thinRing ? 'rgba(195, 250, 255, 0.88)' : '#ffe599';
      ctx.lineWidth = planet.thinRing ? r * 0.12 : r * 0.28;
      ctx.stroke();
      if (!planet.thinRing) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.62, r * 0.41, 0, 0, Math.PI);
        ctx.strokeStyle = '#e0aa4c';
        ctx.lineWidth = r * 0.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawRocket(ctx, x, y, scale, angle, options) {
    const opts = options || {};
    const thrust = opts.thrust || 0;
    const t = opts.time || 0;
    const hasPilot = opts.hasPilot || false;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    ctx.scale(scale || 1, scale || 1);

    // Exhaust flame
    if (thrust > 0) {
      const flicker = 0.86 + Math.sin(t * 36) * 0.18;
      const len = 56 * thrust * flicker;
      // Outer orange flame
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(-16, 40);
      ctx.quadraticCurveTo(0, 42 + len * 1.15, 16, 40);
      ctx.closePath();
      ctx.fill();
      // Mid yellow flame
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(-11, 40);
      ctx.quadraticCurveTo(0, 42 + len * 0.8, 11, 40);
      ctx.closePath();
      ctx.fill();
      // Inner white core
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.moveTo(-6, 40);
      ctx.quadraticCurveTo(0, 42 + len * 0.45, 6, 40);
      ctx.closePath();
      ctx.fill();
    }

    // Bottom nozzle
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(-13, 34);
    ctx.lineTo(13, 34);
    ctx.lineTo(17, 44);
    ctx.lineTo(-17, 44);
    ctx.closePath();
    ctx.fill();

    // Side fins
    ctx.fillStyle = '#ff4d4f';
    ctx.strokeStyle = '#7a1618';
    ctx.lineWidth = 2.5;
    // Left fin
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.quadraticCurveTo(-46, 20, -40, 44);
    ctx.lineTo(-20, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right fin
    ctx.beginPath();
    ctx.moveTo(22, 8);
    ctx.quadraticCurveTo(46, 20, 40, 44);
    ctx.lineTo(20, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body fuselage
    const bodyGrad = ctx.createLinearGradient(-26, 0, 26, 0);
    bodyGrad.addColorStop(0, '#dfe7f5');
    bodyGrad.addColorStop(0.42, '#ffffff');
    bodyGrad.addColorStop(1, '#c3d0e6');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#33415c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.quadraticCurveTo(32, -28, 25, 34);
    ctx.lineTo(-25, 34);
    ctx.quadraticCurveTo(-32, -28, 0, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red nosecone tip
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.quadraticCurveTo(32, -28, 25, 34);
    ctx.lineTo(-25, 34);
    ctx.quadraticCurveTo(-32, -28, 0, -64);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(-36, -68, 72, 36);
    // Decorative stripe
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-36, 20, 72, 8);
    ctx.restore();

    // Porthole window
    ctx.fillStyle = '#4cc9f0';
    ctx.strokeStyle = '#33415c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (hasPilot) {
      // Cute astronaut helmet inside window
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.roundRect(-6, -10, 12, 7, 4);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(-2.5, -6.5, 1.3, 0, Math.PI * 2);
      ctx.arc(2.5, -6.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Shine arc
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-2, -10, 7, Math.PI * 1.1, Math.PI * 1.65);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawAstronaut(ctx, x, y, scale, opts) {
    const o = opts || {};
    const t = o.time || 0;
    const moving = Boolean(o.moving);
    const facing = o.facing || 1;
    const bob = moving ? Math.abs(Math.sin(t * 14)) * -5 : Math.sin(t * 3.5) * -2;
    const swing = moving ? Math.sin(t * 14) * 0.45 : Math.sin(t * 2.5) * 0.1;
    const celebrate = Boolean(o.celebrate);
    const prefs = o.suit || getSuitPrefs();
    const sp = SUIT_PALETTES[prefs.color] || SUIT_PALETTES.white;
    const vp = VISOR_PALETTES[prefs.visor] || VISOR_PALETTES.gold;
    const beamCol = BLASTER_COLORS[prefs.blaster] || BLASTER_COLORS.cyan;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale((scale || 1) * facing, scale || 1);

    // Invulnerability blink
    if (o.blink && Math.floor(t * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Soft realistic directional ground shadow (draw unbobbled)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(4, 27 - bob, 19, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Backpack jetpack with metallic shading
    const packGrad = ctx.createLinearGradient(-22, -6, -9, 18);
    packGrad.addColorStop(0, sp.main);
    packGrad.addColorStop(1, sp.shade);
    ctx.fillStyle = packGrad;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-21, -6, 12, 24, 5);
    ctx.fill();
    ctx.stroke();
    if (moving || o.boosting) {
      const fLen = o.boosting ? 22 + Math.random() * 10 : 9 + Math.random() * 6;
      ctx.fillStyle = o.boosting ? '#4cc9f0' : '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(-18, 18);
      ctx.lineTo(-15, 18 + fLen);
      ctx.lineTo(-12, 18);
      ctx.closePath();
      ctx.fill();
      if (o.boosting) {
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.moveTo(-16.5, 18);
        ctx.lineTo(-15, 18 + fLen * 0.55);
        ctx.lineTo(-13.5, 18);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Legs / Boots
    ctx.save();
    ctx.translate(-6, 16);
    ctx.rotate(-swing * 0.65);
    ctx.fillStyle = sp.shade;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-5, -2, 10, 11, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sp.trim;
    ctx.beginPath();
    ctx.roundRect(-6, 6, 13, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(6, 16);
    ctx.rotate(swing * 0.65);
    ctx.fillStyle = sp.main;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-5, -2, 10, 11, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sp.trim;
    ctx.beginPath();
    ctx.roundRect(-6, 6, 13, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back arm
    ctx.save();
    ctx.translate(-12, 2);
    ctx.rotate(celebrate ? -2.2 : swing);
    ctx.fillStyle = sp.shade;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Torso with 3D gradient shading
    const torsoGrad = ctx.createLinearGradient(-13, -6, 13, 18);
    torsoGrad.addColorStop(0, sp.main);
    torsoGrad.addColorStop(0.65, sp.main);
    torsoGrad.addColorStop(1, sp.shade);
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-13, -6, 26, 24, 9);
    ctx.fill();
    ctx.stroke();

    // Chest control unit
    ctx.fillStyle = '#252a45';
    ctx.beginPath();
    ctx.roundRect(-7, -1, 14, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(-5, 1, 4, 5);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(0, 1, 2.5, 5);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(3.5, 1, 2.5, 5);

    // Front arm + cool Plasma Blaster!
    ctx.save();
    ctx.translate(12, 2);
    const aiming = Boolean(o.firing);
    ctx.rotate(celebrate || o.holdingIcon ? -2.1 : aiming ? -1.45 : -swing);
    ctx.fillStyle = sp.main;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 14, 4);
    ctx.fill();
    ctx.stroke();

    if (!celebrate && !o.holdingIcon) {
      // Draw compact sci-fi blaster attached to glove
      ctx.save();
      ctx.translate(0, 12);
      ctx.rotate(Math.PI * 0.5);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-2, -6, 15, 7, 2.5);
      ctx.fill();
      ctx.stroke();
      // Glowing energy core barrel
      ctx.fillStyle = beamCol;
      ctx.fillRect(4, -4, 7, 3);
      if (aiming) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(15, -2.5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    // Helmet with realistic glass shading
    const helmGrad = ctx.createRadialGradient(-6, -26, 3, 0, -19, 18);
    helmGrad.addColorStop(0, '#ffffff');
    helmGrad.addColorStop(0.55, sp.main);
    helmGrad.addColorStop(1, sp.shade);
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -19, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Antenna
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(0, -45);
    ctx.stroke();
    ctx.fillStyle = sp.trim;
    ctx.beginPath();
    ctx.arc(0, -47, 4, 0, Math.PI * 2);
    ctx.fill();

    // Visor with reflective gradient
    const visorGrad = ctx.createLinearGradient(-12, -27, 12, -11);
    visorGrad.addColorStop(0, vp[0]);
    visorGrad.addColorStop(0.52, vp[1]);
    visorGrad.addColorStop(1, vp[2]);
    ctx.fillStyle = visorGrad;
    ctx.strokeStyle = '#1e2438';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -27, 23, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Cute eyes + smile inside visor
    ctx.fillStyle = '#18112b';
    ctx.beginPath();
    ctx.arc(-3, -20, 2.2, 0, Math.PI * 2);
    ctx.arc(6, -20, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-3.6, -20.8, 0.9, 0, Math.PI * 2);
    ctx.arc(5.4, -20.8, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18112b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(1.5, -18, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Glossy visor glass arc reflection
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.ellipse(-6, -24, 4.2, 1.9, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Active Energy Shield bubble!
    if (o.shieldActive) {
      ctx.save();
      ctx.scale(facing, 1);
      const sg = ctx.createRadialGradient(0, -4, 18, 0, -4, 42);
      sg.addColorStop(0, 'rgba(76, 201, 240, 0.08)');
      sg.addColorStop(0.75, 'rgba(76, 201, 240, 0.34)');
      sg.addColorStop(1, 'rgba(180, 245, 255, 0.8)');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#99e9f2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -4, 40 + Math.sin(t * 10) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Held collected sample floating cleanly in raised hand!
    if (o.holdingIcon) {
      ctx.save();
      ctx.scale(facing, 1);
      ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
      ctx.beginPath();
      ctx.arc(facing * 20, -24 + Math.sin(t * 6) * 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '20px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.holdingIcon, facing * 20, -24 + Math.sin(t * 6) * 2);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawLaserBolt(ctx, x, y, vx, vy, color) {
    const ang = Math.atan2(vy, vx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-14, -4, 28, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-9, -1.8, 18, 3.6, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnemy(ctx, x, y, type, time, facing) {
    const t = time || 0;
    const bounce = Math.sin(t * 7) * 3;
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bounce);

    if (type === 'skeleton') {
      // Cute cartoon Alien Skeleton (Mars!)
      ctx.scale(facing || 1, 1);
      // Bony legs
      const legSwing = Math.sin(t * 10) * 4;
      ctx.strokeStyle = '#e6fcf5';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(-8 - legSwing * 0.5, 21);
      ctx.moveTo(6, 10);
      ctx.lineTo(8 + legSwing * 0.5, 21);
      ctx.stroke();
      // Ribcage body
      ctx.fillStyle = '#e6fcf5';
      ctx.strokeStyle = '#1f2b2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -2, 20, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#1f2b2e';
      ctx.lineWidth = 1.6;
      [-7, 7].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(rx, 3);
        ctx.lineTo(0, 3);
        ctx.moveTo(rx, 7);
        ctx.lineTo(0, 7);
        ctx.stroke();
      });
      // Waving bony arms
      ctx.strokeStyle = '#e6fcf5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, 1);
      ctx.lineTo(-19, -5 + Math.sin(t * 8) * 4);
      ctx.moveTo(10, 1);
      ctx.lineTo(19, -5 - Math.sin(t * 8) * 4);
      ctx.stroke();
      // Alien skull!
      ctx.fillStyle = '#d3f9d8';
      ctx.strokeStyle = '#1f2b2e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -14, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cute alien antennae
      ctx.strokeStyle = '#38d9a9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, -25);
      ctx.lineTo(-12, -34);
      ctx.moveTo(7, -25);
      ctx.lineTo(12, -34);
      ctx.stroke();
      ctx.fillStyle = '#63e6be';
      ctx.beginPath();
      ctx.arc(-12, -35, 3.5, 0, Math.PI * 2);
      ctx.arc(12, -35, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Glowing eye sockets
      ctx.fillStyle = '#1b4332';
      ctx.beginPath();
      ctx.ellipse(-5.5, -14, 4, 5, -0.15, 0, Math.PI * 2);
      ctx.ellipse(5.5, -14, 4, 5, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.arc(-5, -14.5, 1.8, 0, Math.PI * 2);
      ctx.arc(6, -14.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      // Cheeky toothy grin
      ctx.strokeStyle = '#1b4332';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, -6);
      ctx.stroke();
    } else if (type === 'storm') {
      // Swirling mini cyclone (Jupiter)
      ctx.rotate(t * 4);
      ctx.strokeStyle = '#ffd8a8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 10 + i * 6, i * 2, i * 2 + 1.5);
        ctx.stroke();
      }
      ctx.rotate(-t * 4);
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c2d0c';
      ctx.beginPath();
      ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
      ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'comet') {
      // Rolling ring comet (Saturn)
      ctx.rotate(t * 3.2);
      ctx.fillStyle = '#ff922b';
      ctx.strokeStyle = '#5f3dc4';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? 20 : 14;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'frost') {
      // Cute bouncy frost blob (Uranus)
      ctx.fillStyle = '#66d9e8';
      ctx.strokeStyle = '#0b7285';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI, 0);
      ctx.lineTo(18, 12);
      ctx.quadraticCurveTo(9, 19, 0, 12);
      ctx.quadraticCurveTo(-9, 19, -18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ice crown spikes
      ctx.fillStyle = '#e3fafc';
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.lineTo(-4, -26);
      ctx.lineTo(0, -17);
      ctx.lineTo(5, -27);
      ctx.lineTo(9, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0b7285';
      ctx.beginPath();
      ctx.arc(-6, -3, 2.8, 0, Math.PI * 2);
      ctx.arc(6, -3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'wind') {
      // Sapphire wind spirit guard (Neptune)
      ctx.strokeStyle = '#a5d8ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21, t * 3, t * 3 + Math.PI * 1.4);
      ctx.stroke();
      ctx.fillStyle = '#4dabf7';
      ctx.strokeStyle = '#1864ab';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-5, -2, 3, 0, Math.PI * 2);
      ctx.arc(5, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b2559';
      ctx.beginPath();
      ctx.arc(-5, -2, 1.4, 0, Math.PI * 2);
      ctx.arc(5, -2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'spark') {
      // Lava sparkler (Mercury)
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c1a00';
      ctx.beginPath();
      ctx.arc(-4, -1, 2, 0, Math.PI * 2);
      ctx.arc(4, -1, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'bubble') {
      // Fizzy cloud bubble (Venus)
      ctx.fillStyle = 'rgba(148, 216, 45, 0.78)';
      ctx.strokeStyle = '#e9fac8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(-6, -7, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Silly hover drone (Earth finale)
      ctx.fillStyle = '#7048e8';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-19, -12, 38, 24, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(Math.sin(t * 6) * 6, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -14);
      ctx.lineTo(-8, -14);
      ctx.moveTo(8, -14);
      ctx.lineTo(24, -14);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCollectible(ctx, x, y, icon, color, time, label, size) {
    const t = time || 0;
    const floatY = Math.sin(t * 4.5) * 5;
    const r = size || 22;
    ctx.save();
    ctx.translate(x, y + floatY);

    // Pulsing glow halo
    const pulse = 1 + Math.sin(t * 5.2) * 0.14;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.65 * pulse);
    glow.addColorStop(0, (color || '#ffd43b') + 'cc');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright bubble
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.strokeStyle = color || '#ffd43b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(r * 1.25)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, 0, 1);

    if (label) {
      ctx.font = '800 12px "Fredoka", "Segoe UI", sans-serif';
      const w = ctx.measureText(label).width + 14;
      ctx.fillStyle = 'rgba(15, 12, 46, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-w / 2, r + 6, w, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.fillText(label, 0, r + 16);
    }

    ctx.restore();
  }

  function drawPad(ctx, x, y, r, active, label, color, time) {
    const t = time || 0;
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = active ? 'rgba(81, 207, 102, 0.35)' : (color || '#ffd43b') + '33';
    ctx.strokeStyle = active ? '#51cf66' : (color || '#ffd43b');
    ctx.lineWidth = active ? 4 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner pulsing ring
    const ir = r * (0.45 + Math.sin(t * 4) * 0.08);
    ctx.strokeStyle = active ? '#d3f9d8' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, ir, ir * 0.68, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '700 15px "Fredoka", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(active ? '✓' : (label || '⚡'), 0, 0);

    ctx.restore();
  }

  SG.Sprites = {
    drawPlanet,
    drawRocket,
    drawAstronaut,
    drawEnemy,
    drawCollectible,
    drawPad,
    drawLaserBolt,
    BLASTER_COLORS,
  };
})(window.SpaceGame);
