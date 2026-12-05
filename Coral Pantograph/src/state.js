((CP) => {
  'use strict';

  /**
   * Custom game state and campaign progression persistence.
   */

  const STORAGE_KEY = 'coral_pantograph_save_v1';

  const PHASES = {
  MENU: 'menu',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  WON: 'won',
  LOST: 'lost',
  VICTORY: 'victory',
};

function createInitialProgress() {
  return {
    unlockedLevel: 1,
    completedLevels: {}, // { [levelId]: { score, stars, accuracy, completion, timeLeft } }
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1)),
      completedLevels: parsed.completedLevels && typeof parsed.completedLevels === 'object'
        ? parsed.completedLevels
        : {},
    };
  } catch {
    return createInitialProgress();
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function createGameState() {
  return {
    phase: PHASES.MENU,
    previousPhaseBeforeHelp: null,
    currentLevelId: 1,
    timeLeft: 0,
    elapsed: 0,
    score: 0,
    integrity: 3,
    maxIntegrity: 3,
    invulnTimer: 0,
    noise: 0, // 0..100
    isMuted: false,
    penDown: false, // toggled or held
    manualPenToggle: false,
    activeBlueprintIdx: 0,
    totalCompletion: 0,
    accuracy: 100,
    inGrooveHits: 0,
    totalStrokeSamples: 0,
    failReason: '',
    lastLevelResult: null,
    hintTimer: 0,
    currentHint: '',
    transitionAlpha: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    progress: loadProgress(),

    // Dynamic entities per level
    blueprints: [], // runtime sampled blueprint state
    barriers: [],
    sentries: [],
    obstacles: [],
    restrictedZones: [],
    currentVector: { x: 0, y: 0, label: 'Calm Waters', angle: 0, strength: 0 },
    userStrokes: [], // Array of stroke polylines drawn by output tip Q
    activeStroke: null,
    sparks: [],
  };
}

function computeStars(accuracy, timeLeft, timeLimit) {
  const timeRatio = timeLimit > 0 ? timeLeft / timeLimit : 0;
  if (accuracy >= 88 && timeRatio >= 0.25) return 3;
  if (accuracy >= 74 && timeRatio >= 0.1) return 2;
  return 1;
}

function computeLevelScore(completionPct, accuracyPct, timeLeft, integrity) {
  const base = Math.round(completionPct * 12);
  const accBonus = Math.round(accuracyPct * 10);
  const timeBonus = Math.round(timeLeft * 18);
  const integrityBonus = integrity * 150;
  return base + accBonus + timeBonus + integrityBonus;
}

function getTotalCampaignScore(progress) {
    return Object.values(progress.completedLevels).reduce(
      (sum, entry) => sum + (Number(entry?.score) || 0),
      0
    );
  }

  Object.assign(CP, {
    PHASES,
    createInitialProgress,
    loadProgress,
    saveProgress,
    createGameState,
    computeStars,
    computeLevelScore,
    getTotalCampaignScore,
  });
})(window.CoralPantograph = window.CoralPantograph || {});
