/* ============================================================================
   SHIZA'S SPACE ADVENTURE — Progress & Settings Storage
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  const STORAGE_KEY = 'shiza_space_adventure_save_v1';

  const DEFAULT_SAVE = {
    completed: {},      // { mars: { stars: 3, bestTime: 42, sample: true } }
    unlocked: ['mars'], // First playable mission is Mars
    totalBonusStars: 0,
    totalScore: 0,
    totalDefeated: 0,
    lastPlanet: 'mars',
    suit: {
      color: 'white',     // white | pink | blue | gold | mint
      visor: 'gold',      // gold | cyan | purple | emerald
      blaster: 'cyan',    // cyan | pink | lime | gold
    },
    settings: {
      musicVolume: 0.35,
      sfxVolume: 0.7,
      muted: false,
    },
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...clone(DEFAULT_SAVE),
        ...parsed,
        completed: parsed.completed || {},
        unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length
          ? Array.from(new Set(['mars', ...parsed.unlocked]))
          : ['mars'],
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings || {}),
        },
        suit: {
          ...DEFAULT_SAVE.suit,
          ...(parsed.suit || {}),
        },
      };
    } catch (_) {
      return clone(DEFAULT_SAVE);
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota / private mode issues
    }
  }

  SG.Storage = {
    get() {
      return data;
    },

    isUnlocked(planetId) {
      return data.unlocked.includes(planetId);
    },

    isCompleted(planetId) {
      return Boolean(data.completed[planetId]);
    },

    getStars(planetId) {
      return data.completed[planetId]?.stars || 0;
    },

    getCompletedCount() {
      return SG.MISSION_ORDER.filter((id) => this.isCompleted(id)).length;
    },

    getTotalStars() {
      return Object.values(data.completed).reduce((sum, c) => sum + (c.stars || 0), 0);
    },

    getCurrentMissionId() {
      for (const id of SG.MISSION_ORDER) {
        if (this.isUnlocked(id) && !this.isCompleted(id)) return id;
      }
      return SG.MISSION_ORDER[SG.MISSION_ORDER.length - 1];
    },

    markCompleted(planetId, { stars, timeSeconds, bonusStars, score, defeated }) {
      const prev = data.completed[planetId];
      data.completed[planetId] = {
        stars: Math.max(prev?.stars || 0, stars),
        bestTime: prev?.bestTime ? Math.min(prev.bestTime, timeSeconds) : timeSeconds,
        bestScore: Math.max(prev?.bestScore || 0, score || 0),
        sample: true,
      };
      data.totalBonusStars += bonusStars || 0;
      data.totalScore = (data.totalScore || 0) + (score || 0);
      data.totalDefeated = (data.totalDefeated || 0) + (defeated || 0);

      // Unlock next mission in sequence
      let newlyUnlocked = null;
      const idx = SG.MISSION_ORDER.indexOf(planetId);
      if (idx >= 0 && idx < SG.MISSION_ORDER.length - 1) {
        const nextId = SG.MISSION_ORDER[idx + 1];
        if (!data.unlocked.includes(nextId)) {
          data.unlocked.push(nextId);
          newlyUnlocked = nextId;
        }
        data.lastPlanet = nextId;
      } else {
        data.lastPlanet = planetId;
      }

      persist();
      return newlyUnlocked;
    },

    updateSuit(partial) {
      data.suit = { ...data.suit, ...partial };
      persist();
    },

    addCombatStats(scoreDelta, defeatedDelta) {
      data.totalScore = (data.totalScore || 0) + (scoreDelta || 0);
      data.totalDefeated = (data.totalDefeated || 0) + (defeatedDelta || 0);
      persist();
    },

    setLastPlanet(planetId) {
      data.lastPlanet = planetId;
      persist();
    },

    updateSettings(partial) {
      data.settings = { ...data.settings, ...partial };
      persist();
    },

    reset() {
      data = clone(DEFAULT_SAVE);
      persist();
    },
  };
})(window.SpaceGame);
