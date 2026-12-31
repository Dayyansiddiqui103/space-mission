/* ============================================================================
   SPACE ADVENTURE — Web Audio Music & SFX Engine
   Pure procedural cartoon space audio (no external audio files needed!)
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  let ctx = null;
  let musicTimer = null;
  let noteStep = 0;
  let currentMood = 'space'; // 'space' | 'mission' | 'victory'
  let masterMusicGain = null;
  let masterSfxGain = null;
  let adMuted = false;
  let hiddenMuted = false;

  function isSilenced() {
    const s = SG.Storage.get().settings;
    return Boolean(s.muted || adMuted || hiddenMuted);
  }

  const MELODIES = {
    space: [
      523.25, 659.25, 783.99, 987.77, 783.99, 659.25,
      440.00, 523.25, 659.25, 880.00, 659.25, 523.25,
      392.00, 493.88, 587.33, 783.99, 587.33, 493.88,
      349.23, 440.00, 523.25, 659.25, 523.25, 440.00,
    ],
    mission: [
      392.00, 523.25, 659.25, 523.25, 440.00, 587.33, 698.46, 587.33,
      392.00, 493.88, 587.33, 783.99, 659.25, 587.33, 523.25, 392.00,
    ],
    victory: [
      523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 880.0, 1046.5,
    ],
  };

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterMusicGain = ctx.createGain();
      masterSfxGain = ctx.createGain();
      masterMusicGain.connect(ctx.destination);
      masterSfxGain.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyVolumes() {
    if (!masterMusicGain || !masterSfxGain) return;
    const s = SG.Storage.get().settings;
    const silent = isSilenced();
    masterMusicGain.gain.value = silent ? 0 : s.musicVolume * 0.25;
    masterSfxGain.gain.value = silent ? 0 : s.sfxVolume * 0.45;
  }

  function syncContextState() {
    if (!ctx) return;
    if (adMuted || hiddenMuted) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type, volume, targetGain, slideTo) {
    if (adMuted || hiddenMuted) return;
    const c = ensureContext();
    if (!c || !targetGain) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.3, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(targetGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function startMusicLoop() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      const s = SG.Storage.get().settings;
      if (isSilenced() || s.musicVolume <= 0.01) return;
      const seq = MELODIES[currentMood] || MELODIES.space;
      const freq = seq[noteStep % seq.length];
      playTone(freq, 0.38, currentMood === 'mission' ? 'triangle' : 'sine', 0.26, masterMusicGain);
      if (noteStep % 4 === 0) {
        playTone(freq * 0.5, 0.72, 'sine', 0.16, masterMusicGain);
      }
      noteStep += 1;
    }, currentMood === 'mission' ? 320 : 410);
  }

  function setMood(mood) {
    if (currentMood === mood) return;
    currentMood = mood;
    noteStep = 0;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    startMusicLoop();
  }

  // Poki requirement: auto-mute when tab loses visibility or window blurs
  document.addEventListener('visibilitychange', () => {
    hiddenMuted = document.hidden;
    applyVolumes();
    syncContextState();
  });
  window.addEventListener('blur', () => {
    hiddenMuted = true;
    applyVolumes();
    syncContextState();
  });
  window.addEventListener('focus', () => {
    hiddenMuted = document.hidden;
    applyVolumes();
    syncContextState();
  });

  SG.Audio = {
    unlock() {
      ensureContext();
      startMusicLoop();
    },

    setExternalMute(muted) {
      adMuted = Boolean(muted);
      applyVolumes();
      syncContextState();
    },

    applyVolumes,
    setMood,

    playClick() {
      playTone(540, 0.09, 'triangle', 0.4, masterSfxGain, 760);
    },

    playPaper() {
      playTone(320, 0.12, 'sine', 0.32, masterSfxGain, 520);
      setTimeout(() => playTone(660, 0.18, 'triangle', 0.28, masterSfxGain, 880), 90);
    },

    playCountdown(finalGo) {
      if (finalGo) {
        playTone(523.25, 0.18, 'square', 0.24, masterSfxGain, 1046.5);
        setTimeout(() => playTone(783.99, 0.35, 'triangle', 0.35, masterSfxGain, 1046.5), 70);
      } else {
        playTone(440, 0.16, 'triangle', 0.35, masterSfxGain, 415);
      }
    },

    playRocketLaunch() {
      const c = ensureContext();
      if (!c) return;
      // Soft filtered noise whoosh + rising synth thrust
      const bufSize = Math.floor(c.sampleRate * 1.4);
      const buffer = c.createBuffer(1, bufSize, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize * 0.4);
      }
      const noise = c.createBufferSource();
      noise.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180, c.currentTime);
      filter.frequency.exponentialRampToValueAtTime(980, c.currentTime + 1.1);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.01, c.currentTime);
      gain.gain.linearRampToValueAtTime(0.32, c.currentTime + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.38);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterSfxGain);
      noise.start();
      playTone(140, 1.1, 'sawtooth', 0.16, masterSfxGain, 420);
    },

    playCollect() {
      playTone(587.33, 0.12, 'triangle', 0.42, masterSfxGain, 783.99);
      setTimeout(() => playTone(880, 0.16, 'sine', 0.42, masterSfxGain, 1174.66), 85);
      setTimeout(() => playTone(1174.66, 0.28, 'sine', 0.36, masterSfxGain), 170);
    },

    playStar() {
      playTone(784, 0.1, 'sine', 0.32, masterSfxGain, 1046);
      setTimeout(() => playTone(1046, 0.18, 'sine', 0.28, masterSfxGain), 70);
    },

    playSwitch() {
      playTone(460, 0.12, 'triangle', 0.38, masterSfxGain, 690);
    },

    playBump() {
      playTone(260, 0.22, 'sawtooth', 0.3, masterSfxGain, 110);
    },

    playWarn() {
      playTone(620, 0.12, 'square', 0.16, masterSfxGain, 440);
    },

    playPuzzleWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.25, 'triangle', 0.38, masterSfxGain), idx * 95);
      });
    },

    playFirework() {
      const base = 520 + Math.random() * 480;
      playTone(base, 0.18, 'sine', 0.16, masterSfxGain, base * 0.45);
    },

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5, 1174.66, 1318.51];
      notes.forEach((f, i) => {
        setTimeout(() => playTone(f, i === notes.length - 1 ? 0.65 : 0.22, 'triangle', 0.4, masterSfxGain), i * 115);
      });
    },

    playLaser() {
      playTone(980, 0.14, 'sawtooth', 0.24, masterSfxGain, 210);
      playTone(1320, 0.08, 'triangle', 0.18, masterSfxGain, 480);
    },

    playHit() {
      playTone(300, 0.12, 'square', 0.28, masterSfxGain, 120);
    },

    playEnemyDefeat() {
      playTone(420, 0.12, 'sawtooth', 0.3, masterSfxGain, 90);
      setTimeout(() => playTone(660, 0.14, 'triangle', 0.32, masterSfxGain, 990), 80);
      setTimeout(() => playTone(1046, 0.24, 'sine', 0.28, masterSfxGain, 1320), 150);
    },

    playShield() {
      playTone(340, 0.22, 'sine', 0.35, masterSfxGain, 760);
      setTimeout(() => playTone(520, 0.28, 'triangle', 0.25, masterSfxGain, 940), 70);
    },

    playBoost() {
      playTone(220, 0.28, 'sawtooth', 0.22, masterSfxGain, 660);
      playTone(440, 0.22, 'triangle', 0.2, masterSfxGain, 880);
    },

    playScan() {
      playTone(680, 0.28, 'sine', 0.3, masterSfxGain, 1280);
      setTimeout(() => playTone(1020, 0.22, 'sine', 0.24, masterSfxGain, 1520), 160);
    },

    playHeal() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.18, 'sine', 0.3, masterSfxGain), i * 65);
      });
    },
  };
})(window.SpaceGame);
