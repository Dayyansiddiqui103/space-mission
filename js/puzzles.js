/* ============================================================================
   SPACE ADVENTURE — Unique Interactive Mini-Puzzles Per Planet
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  const overlay = () => document.getElementById('overlay-puzzle');
  const titleEl = () => document.getElementById('puzzle-title');
  const descEl = () => document.getElementById('puzzle-desc');
  const badgeEl = () => document.getElementById('puzzle-badge');
  const contentEl = () => document.getElementById('puzzle-content');
  const feedbackEl = () => document.getElementById('puzzle-feedback');

  let activeCallback = null;
  let cancelCallback = null;

  function closePuzzle(notifyCancel) {
    const cb = notifyCancel ? cancelCallback : null;
    overlay().classList.add('hidden');
    contentEl().innerHTML = '';
    feedbackEl().textContent = '';
    activeCallback = null;
    cancelCallback = null;
    if (cb) cb();
  }

  function finishPuzzle(msg) {
    SG.Audio.playPuzzleWin();
    feedbackEl().textContent = msg || '🎉 Awesome! Puzzle Solved!';
    const cb = activeCallback;
    activeCallback = null;
    cancelCallback = null;
    setTimeout(() => {
      closePuzzle(false);
      if (cb) cb();
    }, 680);
  }

  function bindClose() {
    const btn = document.getElementById('btn-puzzle-close');
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        SG.Audio.playClick();
        closePuzzle(true);
      });
    }
  }

  // Guard removed badge element safely
  function setBadge(text) {
    const el = badgeEl();
    if (el) el.textContent = text;
  }

  // ---- SATURN: Ring Signal Memory Match (4 pairs) ----
  function openSaturnPuzzle(onComplete) {
    setBadge('SATURN RING PUZZLE');
    titleEl().textContent = 'Match the Ring Signals!';
    descEl().textContent = 'Flip two cards at a time to match all 4 space tool pairs.';
    const symbols = ['🛰️', '🔧', '📷', '⭐'];
    const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
    const grid = document.createElement('div');
    grid.className = 'match-grid';
    let first = null;
    let lock = false;
    let pairs = 0;

    deck.forEach((sym) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'match-card';
      card.textContent = '❓';
      card.addEventListener('click', () => {
        if (lock || card.classList.contains('flipped') || card.classList.contains('solved')) return;
        SG.Audio.playClick();
        card.classList.add('flipped');
        card.textContent = sym;
        if (!first) {
          first = { card, sym };
        } else {
          if (first.sym === sym) {
            first.card.classList.remove('flipped');
            card.classList.remove('flipped');
            first.card.classList.add('solved');
            card.classList.add('solved');
            SG.Audio.playStar();
            pairs += 1;
            feedbackEl().textContent = `Matched ${pairs} / 4 pairs!`;
            first = null;
            if (pairs === 4) finishPuzzle('🎉 Ring Signal Locked!');
          } else {
            lock = true;
            const prev = first;
            first = null;
            setTimeout(() => {
              prev.card.classList.remove('flipped');
              card.classList.remove('flipped');
              prev.card.textContent = '❓';
              card.textContent = '❓';
              lock = false;
            }, 620);
          }
        }
      });
      grid.appendChild(card);
    });
    contentEl().innerHTML = '';
    contentEl().appendChild(grid);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
  }

  // ---- URANUS: Frozen Crystal Sequence (Watch & Repeat) ----
  function openUranusPuzzle(onComplete) {
    setBadge('URANUS FROZEN PUZZLE');
    titleEl().textContent = 'Repeat the Ice Melody!';
    descEl().textContent = 'Watch the 4 frozen crystals glow, then tap them in the same order.';
    const items = [
      { icon: '❄️', color: '#4dabf7', label: 'ICE' },
      { icon: '💎', color: '#38d9a9', label: 'GEM' },
      { icon: '🌟', color: '#ffd43b', label: 'STAR' },
      { icon: '🧊', color: '#748ffc', label: 'CUBE' },
    ];
    const seq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
    let input = [];
    let busy = true;

    const grid = document.createElement('div');
    grid.className = 'puzzle-grid-4';
    const buttons = items.map((it, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'puzzle-tile-btn';
      b.style.background = it.color;
      b.innerHTML = `${it.icon}<div style="font-size:0.75rem">${it.label}</div>`;
      b.addEventListener('click', () => {
        if (busy) return;
        b.classList.add('lit');
        SG.Audio.playStar();
        setTimeout(() => b.classList.remove('lit'), 220);
        input.push(idx);
        const pos = input.length - 1;
        if (input[pos] !== seq[pos]) {
          SG.Audio.playBump();
          feedbackEl().textContent = 'Oops! Watch the crystals again!';
          input = [];
          setTimeout(playSequence, 700);
          return;
        }
        feedbackEl().textContent = `Nice! ${input.length} / ${seq.length}`;
        if (input.length === seq.length) {
          busy = true;
          finishPuzzle('❄️ Ice Lock Shattered!');
        }
      });
      grid.appendChild(b);
      return b;
    });

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'pill-btn small sky';
    replayBtn.style.marginTop = '12px';
    replayBtn.textContent = '🔁 Replay Pattern';
    replayBtn.addEventListener('click', () => {
      if (!busy) playSequence();
    });

    function playSequence() {
      busy = true;
      input = [];
      feedbackEl().textContent = 'Watch closely...';
      seq.forEach((tileIdx, step) => {
        setTimeout(() => {
          buttons[tileIdx].classList.add('lit');
          SG.Audio.playSwitch();
          setTimeout(() => buttons[tileIdx].classList.remove('lit'), 360);
        }, 480 + step * 580);
      });
      setTimeout(() => {
        busy = false;
        feedbackEl().textContent = 'Your turn! Tap the crystals.';
      }, 480 + seq.length * 580);
    }

    contentEl().innerHTML = '';
    contentEl().appendChild(grid);
    contentEl().appendChild(replayBtn);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
    playSequence();
  }

  // ---- NEPTUNE: 3-Dial Constellation Lock ----
  function openNeptunePuzzle(onComplete) {
    setBadge('NEPTUNE TREASURE LOCK');
    titleEl().textContent = 'Unlock the Star Chest!';
    descEl().textContent = 'Match each dial to the secret deep-sea clue below.';
    const symbols = ['🌙', '⭐', '🐬', '🔱'];
    const target = [1, 3, 0]; // ⭐ 🔱 🌙
    const vals = [0, 0, 0];

    const clue = document.createElement('div');
    clue.className = 'puzzle-clue-strip';
    clue.textContent = 'CLUE:  1st = ⭐   •   2nd = 🔱   •   3rd = 🌙';

    const row = document.createElement('div');
    row.className = 'puzzle-dial-row';

    function check() {
      if (vals[0] === target[0] && vals[1] === target[1] && vals[2] === target[2]) {
        finishPuzzle('💎 Treasure Chest Unlocked!');
      } else {
        feedbackEl().textContent = 'Keep turning the dials!';
      }
    }

    ['DIAL 1', 'DIAL 2', 'DIAL 3'].forEach((label, i) => {
      const card = document.createElement('div');
      card.className = 'dial-card';
      const title = document.createElement('div');
      title.className = 'dial-clue';
      title.textContent = label;
      const valEl = document.createElement('div');
      valEl.className = 'dial-value';
      valEl.textContent = symbols[vals[i]];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn small amber';
      btn.textContent = 'Turn ↻';
      btn.addEventListener('click', () => {
        SG.Audio.playSwitch();
        vals[i] = (vals[i] + 1) % symbols.length;
        valEl.textContent = symbols[vals[i]];
        check();
      });
      card.append(title, valEl, btn);
      row.appendChild(card);
    });

    contentEl().innerHTML = '';
    contentEl().append(clue, row);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
  }

  // ---- MERCURY: Cooling Valve Dial Puzzle ----
  function openMercuryPuzzle(onComplete) {
    setBadge('MERCURY COOLING SYSTEM');
    titleEl().textContent = 'Cool Down the Crystal Vault!';
    descEl().textContent = 'Tap each heat valve until all 3 dials show COOL (❄️)!';
    const states = [2, 1, 2]; // 2 = HOT, 1 = WARM, 0 = COOL
    const icons = ['❄️', '🌡️', '🔥'];
    const labels = ['COOL!', 'WARM', 'HOT!'];
    const colors = ['#38d9a9', '#ffd43b', '#ff6b6b'];

    const row = document.createElement('div');
    row.className = 'puzzle-dial-row';

    function renderCard(card, i) {
      const s = states[i];
      card.style.borderColor = colors[s];
      card.querySelector('.dial-value').textContent = icons[s];
      card.querySelector('.dial-clue').textContent = `VALVE ${i + 1}: ${labels[s]}`;
    }

    const cards = states.map((_, i) => {
      const card = document.createElement('div');
      card.className = 'dial-card';
      const cl = document.createElement('div');
      cl.className = 'dial-clue';
      const v = document.createElement('div');
      v.className = 'dial-value';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn small sky';
      btn.textContent = 'Cool −';
      btn.addEventListener('click', () => {
        SG.Audio.playSwitch();
        states[i] = (states[i] + 2) % 3;
        renderCard(card, i);
        if (states.every((st) => st === 0)) {
          finishPuzzle('❄️ Vault Cooled! Grab the Crystal!');
        } else {
          feedbackEl().textContent = `${states.filter((st) => st === 0).length} / 3 cooled!`;
        }
      });
      card.append(cl, v, btn);
      renderCard(card, i);
      row.appendChild(card);
      return card;
    });

    contentEl().innerHTML = '';
    contentEl().appendChild(row);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
  }

  // ---- VENUS: Ascending Star Cloud Code ----
  function openVenusPuzzle(onComplete) {
    setBadge('VENUS CLOUD DECODER');
    titleEl().textContent = 'Tap Clouds from 1 to 4!';
    descEl().textContent = 'Clear the golden fog by tapping the clouds in order: 1 → 2 → 3 → 4.';
    const numbers = [3, 1, 4, 2];
    let next = 1;
    const grid = document.createElement('div');
    grid.className = 'puzzle-grid-4';

    numbers.forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'puzzle-tile-btn';
      b.style.background = 'linear-gradient(145deg, #f59f00, #d9480f)';
      b.innerHTML = `☁️ ${n}<div style="font-size:0.75rem">${'⭐'.repeat(n)}</div>`;
      b.addEventListener('click', () => {
        if (n === next) {
          SG.Audio.playStar();
          b.classList.add('matched');
          b.style.background = 'linear-gradient(145deg, #51cf66, #2b8a3e)';
          next += 1;
          feedbackEl().textContent = `Great! Next: ${next <= 4 ? next : 'DONE!'}`;
          if (next > 4) finishPuzzle('📡 Fog Cleared! Research Object Revealed!');
        } else {
          SG.Audio.playBump();
          feedbackEl().textContent = `Try tapping cloud #${next} first!`;
        }
      });
      grid.appendChild(b);
    });

    contentEl().innerHTML = '';
    contentEl().appendChild(grid);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
  }

  // ---- EARTH (LEVEL 8 FINALE): Grand Solar Harmony ----
  function openEarthFinalePuzzle(onComplete) {
    setBadge('GRAND FINALE PUZZLE');
    titleEl().textContent = 'Light the Solar Beacon!';
    descEl().textContent = 'Watch the 5-step Grand Solar Harmony and repeat it to save the Solar System!';
    const items = [
      { icon: '🔴', color: '#e05a3e', label: 'MARS' },
      { icon: '🪐', color: '#e6a82b', label: 'SATURN' },
      { icon: '🩵', color: '#3bc9db', label: 'URANUS' },
      { icon: '🔵', color: '#4c6ef5', label: 'NEPTUNE' },
    ];
    const seq = [0, 2, 1, 3, 2];
    let input = [];
    let busy = true;

    const grid = document.createElement('div');
    grid.className = 'puzzle-grid-4';
    const buttons = items.map((it, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'puzzle-tile-btn';
      b.style.background = it.color;
      b.innerHTML = `${it.icon}<div style="font-size:0.78rem">${it.label}</div>`;
      b.addEventListener('click', () => {
        if (busy) return;
        b.classList.add('lit');
        SG.Audio.playStar();
        setTimeout(() => b.classList.remove('lit'), 200);
        input.push(idx);
        const pos = input.length - 1;
        if (input[pos] !== seq[pos]) {
          SG.Audio.playBump();
          feedbackEl().textContent = 'Close! Watch the harmony again!';
          input = [];
          setTimeout(playSeq, 650);
          return;
        }
        feedbackEl().textContent = `Harmony ${input.length} / ${seq.length}!`;
        if (input.length === seq.length) {
          busy = true;
          finishPuzzle('👑 GRAND SOLAR HARMONY COMPLETE!');
        }
      });
      grid.appendChild(b);
      return b;
    });

    function playSeq() {
      busy = true;
      input = [];
      feedbackEl().textContent = 'Watch the Solar Beacon...';
      seq.forEach((tileIdx, step) => {
        setTimeout(() => {
          buttons[tileIdx].classList.add('lit');
          SG.Audio.playSwitch();
          setTimeout(() => buttons[tileIdx].classList.remove('lit'), 340);
        }, 420 + step * 520);
      });
      setTimeout(() => {
        busy = false;
        feedbackEl().textContent = 'Your turn, Champion!';
      }, 420 + seq.length * 520);
    }

    contentEl().innerHTML = '';
    contentEl().appendChild(grid);
    activeCallback = onComplete;
    overlay().classList.remove('hidden');
    playSeq();
  }

  SG.Puzzles = {
    openForPlanet(planetId, onComplete, onCancel) {
      bindClose();
      feedbackEl().textContent = '';
      cancelCallback = onCancel || null;
      if (planetId === 'saturn') return openSaturnPuzzle(onComplete);
      if (planetId === 'uranus') return openUranusPuzzle(onComplete);
      if (planetId === 'neptune') return openNeptunePuzzle(onComplete);
      if (planetId === 'mercury') return openMercuryPuzzle(onComplete);
      if (planetId === 'venus') return openVenusPuzzle(onComplete);
      if (planetId === 'earth') return openEarthFinalePuzzle(onComplete);
      cancelCallback = null;
      if (onComplete) onComplete();
    },
    close() {
      closePuzzle(false);
    },
  };
})(window.SpaceGame);
