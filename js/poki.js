/* ============================================================================
   SPACE ADVENTURE — Poki SDK Wrapper (Ad-Blocker & Offline Resilient)
   Enforces strict Poki QA lifecycle rules:
   - init() with graceful fallback
   - gameLoadingFinished() fired once when ready
   - gameplayStart() / gameplayStop() strictly alternating (never duplicated)
   - commercialBreak() & rewardedBreak() with automatic audio muting
   ============================================================================ */
window.SpaceGame = window.SpaceGame || {};

(function (SG) {
  let initPromise = null;
  let adBlocked = false;
  let loadingFinishedSent = false;
  let gameplayActive = false;
  let adInProgress = false;

  function hasSdk() {
    return typeof window.PokiSDK !== 'undefined' && window.PokiSDK !== null;
  }

  function init() {
    if (initPromise) return initPromise;
    if (!hasSdk() || typeof window.PokiSDK.init !== 'function') {
      adBlocked = true;
      initPromise = Promise.resolve({ ok: false, adBlocked: true });
      return initPromise;
    }

    initPromise = window.PokiSDK.init()
      .then(() => {
        adBlocked = false;
        return { ok: true, adBlocked: false };
      })
      .catch(() => {
        // Ad-blocker or local environment: continue normally
        adBlocked = true;
        return { ok: false, adBlocked: true };
      });

    return initPromise;
  }

  function gameLoadingFinished() {
    if (loadingFinishedSent) return;
    loadingFinishedSent = true;
    if (hasSdk() && typeof window.PokiSDK.gameLoadingFinished === 'function') {
      try {
        window.PokiSDK.gameLoadingFinished();
      } catch (_) {}
    }
  }

  function gameplayStart() {
    if (gameplayActive || adInProgress) return;
    gameplayActive = true;
    if (hasSdk() && typeof window.PokiSDK.gameplayStart === 'function') {
      try {
        window.PokiSDK.gameplayStart();
      } catch (_) {}
    }
  }

  function gameplayStop() {
    if (!gameplayActive) return;
    gameplayActive = false;
    if (hasSdk() && typeof window.PokiSDK.gameplayStop === 'function') {
      try {
        window.PokiSDK.gameplayStop();
      } catch (_) {}
    }
  }

  function commercialBreak() {
    if (!hasSdk() || adBlocked || adInProgress || typeof window.PokiSDK.commercialBreak !== 'function') {
      return Promise.resolve();
    }

    gameplayStop();
    adInProgress = true;
    if (SG.Audio && SG.Audio.setExternalMute) SG.Audio.setExternalMute(true);

    return Promise.resolve()
      .then(() => window.PokiSDK.commercialBreak())
      .catch(() => {})
      .finally(() => {
        adInProgress = false;
        if (SG.Audio && SG.Audio.setExternalMute) SG.Audio.setExternalMute(false);
      });
  }

  function rewardedBreak() {
    if (!hasSdk() || adBlocked || adInProgress || typeof window.PokiSDK.rewardedBreak !== 'function') {
      return Promise.resolve(false);
    }

    gameplayStop();
    adInProgress = true;
    if (SG.Audio && SG.Audio.setExternalMute) SG.Audio.setExternalMute(true);

    return Promise.resolve()
      .then(() => window.PokiSDK.rewardedBreak())
      .then((success) => Boolean(success))
      .catch(() => false)
      .finally(() => {
        adInProgress = false;
        if (SG.Audio && SG.Audio.setExternalMute) SG.Audio.setExternalMute(false);
      });
  }

  function canShowRewarded() {
    return hasSdk() && !adBlocked && typeof window.PokiSDK.rewardedBreak === 'function';
  }

  function isAdPlaying() {
    return adInProgress;
  }

  function isGameplayActive() {
    return gameplayActive;
  }

  SG.Poki = {
    init,
    gameLoadingFinished,
    gameplayStart,
    gameplayStop,
    commercialBreak,
    rewardedBreak,
    canShowRewarded,
    isAdPlaying,
    isGameplayActive,
  };
})(window.SpaceGame);
