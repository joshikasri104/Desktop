((CP) => {
  'use strict';

  const {
    AudioEngine,
    checkHazardCollisions,
    evaluateTracingStep,
    updateNoiseLevel,
    ControlsManager,
    buildBlueprintRuntime,
    getLevelById,
    LEVELS,
    PantographPhysics,
    ReefRenderer,
    computeLevelScore,
    computeStars,
    createGameState,
    getTotalCampaignScore,
    PHASES,
    saveProgress,
    GameUI,
  } = CP;

class CoralPantographGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.state = createGameState();
    this.audio = new AudioEngine();
    this.physics = new PantographPhysics();
    this.renderer = new ReefRenderer(this.canvas);
    this.submodalOpen = false;
    this.phaseBeforeSubmodal = PHASES.MENU;

    this.ui = new GameUI({
      getState: () => this.state,
      onStartFromMenu: () => this.startFromMenu(),
      onBeginLevel: () => this.beginLevel(),
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.restartCurrentLevel(),
      onNextLevel: () => this.advanceToNextLevel(),
      onReplayCampaign: () => this.replayCampaign(),
      onSelectLevel: (id) => this.selectLevel(id),
      onOpenLevelSelect: () => this.openSubmodal('levels'),
      onOpenHelp: () => this.openSubmodal('help'),
      onCloseSubmodal: () => this.closeSubmodal(),
      onToggleMute: () => this.toggleMute(),
      onAdjustScale: (delta) => this.adjustScale(delta),
      onSetScale: (val) => this.setScale(val),
      onAdjustFlex: (delta) => this.adjustFlex(delta),
      onSetFlex: (val) => this.setFlex(val),
      onTogglePen: () => this.togglePen(),
    });

    this.controls = new ControlsManager(this.canvas, {
      onFirstGesture: () => this.audio.init(),
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.restartCurrentLevel(),
      onToggleMute: () => this.toggleMute(),
      onTogglePen: () => this.togglePen(),
      onAdjustScale: (delta) => this.adjustScale(delta),
      onAdjustFlex: (delta) => this.adjustFlex(delta),
    });

    this.loadLevel(1, PHASES.MENU);
    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  get currentLevel() {
    return getLevelById(this.state.currentLevelId);
  }

  loadLevel(levelId, targetPhase = PHASES.READY) {
    const level = getLevelById(levelId);
    this.submodalOpen = false;
    this.state.currentLevelId = level.id;
    this.state.phase = targetPhase;
    this.state.timeLeft = level.timeLimit;
    this.state.elapsed = 0;
    this.state.integrity = this.state.maxIntegrity;
    this.state.invulnTimer = 0;
    this.state.noise = 0;
    this.state.penDown = false;
    this.state.manualPenToggle = false;
    this.state.activeBlueprintIdx = 0;
    this.state.totalCompletion = 0;
    this.state.accuracy = 100;
    this.state.inGrooveHits = 0;
    this.state.totalStrokeSamples = 0;
    this.state.failTitle = '';
    this.state.failReason = '';
    this.state.lastLevelResult = null;
    this.state.currentHint = level.hint || '';
    this.state.hintTimer = 11;
    this.state.transitionAlpha = 0.65;
    this.state.shakeTimer = 0;
    this.state.userStrokes = [];
    this.state.activeStroke = null;
    this.state.sparks = [];

    this.state.score = getTotalCampaignScore(this.state.progress);

    this.state.blueprints = level.blueprints.map((bp) => buildBlueprintRuntime(bp));
    this.state.barriers = level.barriers.map((b) => ({
      ...b,
      y: b.baseY,
    }));
    this.state.sentries = level.sentries.map((s) => ({
      ...s,
      y: s.baseY,
      alertFactor: 0,
    }));
    this.state.obstacles = level.obstacles.map((o) => ({
      ...o,
      baseX: o.baseX ?? o.x,
      baseY: o.baseY ?? o.y,
    }));
    this.state.restrictedZones = level.restrictedZones.map((rz) => ({ ...rz }));
    this.state.currentVector = { x: 0, y: 0, label: 'Calm Waters', angle: 0, strength: 0 };

    this.physics.reset(level);
    const firstMode = this.state.blueprints[0]?.linkageMode || level.linkageMode;
    this.physics.setMode(firstMode);

    this.audio.updateEngraveSound(false, true, 0);
    this.ui.syncOverlay(this.state, level);
    this.ui.updateHUD(this.state, level, this.physics);
  }

  startFromMenu() {
    this.audio.init();
    this.audio.playClick();
    const startId = Math.min(this.state.progress.unlockedLevel, LEVELS.length);
    this.loadLevel(startId, PHASES.READY);
  }

  beginLevel() {
    this.audio.init();
    this.audio.playClick();
    this.state.phase = PHASES.PLAYING;
    this.state.hintTimer = 11;
    this.ui.syncOverlay(this.state, this.currentLevel);
    this.ui.updateHUD(this.state, this.currentLevel, this.physics);
  }

  restartCurrentLevel() {
    if (this.state.phase === PHASES.MENU) return;
    this.audio.init();
    this.audio.playClick();
    // Crucial: Restart resets level to READY without automatically starting the timer
    this.loadLevel(this.state.currentLevelId, PHASES.READY);
  }

  togglePause() {
    if (this.submodalOpen) {
      this.closeSubmodal();
      return;
    }
    if (this.state.phase === PHASES.PLAYING) {
      this.state.phase = PHASES.PAUSED;
      this.audio.updateEngraveSound(false, true, 0);
      this.audio.playClick();
      this.ui.syncOverlay(this.state, this.currentLevel);
    } else if (this.state.phase === PHASES.PAUSED) {
      this.state.phase = PHASES.PLAYING;
      this.audio.playClick();
      this.ui.syncOverlay(this.state, this.currentLevel);
    }
  }

  selectLevel(levelId) {
    this.audio.init();
    this.audio.playClick();
    this.submodalOpen = false;
    this.loadLevel(levelId, PHASES.READY);
  }

  openSubmodal(kind) {
    this.audio.init();
    this.audio.playClick();
    if (!this.submodalOpen) {
      this.phaseBeforeSubmodal = this.state.phase;
    }
    if (this.state.phase === PHASES.PLAYING) {
      this.state.phase = PHASES.PAUSED;
      this.audio.updateEngraveSound(false, true, 0);
    }
    this.submodalOpen = true;
    if (kind === 'levels') this.ui.showLevelSelect(true);
    else this.ui.showHelpModal(true);
  }

  closeSubmodal() {
    this.audio.playClick();
    this.submodalOpen = false;
    if (this.phaseBeforeSubmodal === PHASES.PLAYING) {
      this.state.phase = PHASES.PLAYING;
    }
    this.ui.syncOverlay(this.state, this.currentLevel);
    this.ui.updateHUD(this.state, this.currentLevel, this.physics);
  }

  advanceToNextLevel() {
    this.audio.playClick();
    if (this.state.currentLevelId >= LEVELS.length) {
      this.state.phase = PHASES.VICTORY;
      this.ui.syncOverlay(this.state, this.currentLevel);
      return;
    }
    this.loadLevel(this.state.currentLevelId + 1, PHASES.READY);
  }

  replayCampaign() {
    this.audio.playClick();
    this.loadLevel(1, PHASES.READY);
  }

  toggleMute() {
    this.audio.init();
    const muted = this.audio.toggleMute();
    this.state.isMuted = muted;
    this.ui.updateHUD(this.state, this.currentLevel, this.physics);
  }

  adjustScale(delta) {
    if (this.state.phase !== PHASES.PLAYING && this.state.phase !== PHASES.READY) return;
    this.setScale(this.physics.scale + delta);
  }

  setScale(val) {
    if (this.state.phase !== PHASES.PLAYING && this.state.phase !== PHASES.READY) return;
    this.physics.setScale(val);
    this.audio.playRatchet();
    this.ui.updateHUD(this.state, this.currentLevel, this.physics);
  }

  adjustFlex(delta) {
    if (this.state.phase !== PHASES.PLAYING && this.state.phase !== PHASES.READY) return;
    if (this.physics.mode !== '3-node') return;
    this.setFlex(this.physics.elbowFlex + delta);
  }

  setFlex(val) {
    if (this.state.phase !== PHASES.PLAYING && this.state.phase !== PHASES.READY) return;
    if (this.physics.mode !== '3-node') return;
    this.physics.setElbowFlex(val);
    this.audio.playRatchet();
    this.ui.updateHUD(this.state, this.currentLevel, this.physics);
  }

  togglePen() {
    if (this.state.phase !== PHASES.PLAYING) return;
    this.state.manualPenToggle = !this.state.manualPenToggle;
    this.audio.playClick();
  }

  updateCurrents(level) {
    if (!level.currentsEnabled || !level.currents.length) {
      this.state.currentVector = { x: 0, y: 0, label: 'Calm Waters', angle: 0, strength: 0 };
      return;
    }
    const cycleTotal = level.currents.reduce((acc, c) => acc + c.duration, 0);
    let t = this.state.elapsed % cycleTotal;
    let active = level.currents[0];
    for (const c of level.currents) {
      if (t <= c.duration) {
        active = c;
        break;
      }
      t -= c.duration;
    }
    // Smooth ramp for realistic water surge
    const targetX = active.vx;
    const targetY = active.vy;
    this.state.currentVector.x += (targetX - this.state.currentVector.x) * 0.06;
    this.state.currentVector.y += (targetY - this.state.currentVector.y) * 0.06;
    this.state.currentVector.label = active.label;
    this.state.currentVector.angle = Math.atan2(this.state.currentVector.y, this.state.currentVector.x);
    this.state.currentVector.strength = Math.hypot(this.state.currentVector.x, this.state.currentVector.y);
  }

  updateHazards() {
    const t = this.state.elapsed;
    for (const bar of this.state.barriers) {
      bar.y = bar.baseY + Math.sin(t * bar.speed + bar.phase) * bar.amp;
    }
    for (const sen of this.state.sentries) {
      sen.y = sen.baseY + Math.sin(t * sen.speed + sen.phase) * sen.ampY;
    }
    for (const obs of this.state.obstacles) {
      if (obs.ampX || obs.ampY) {
        obs.x = obs.baseX + Math.sin(t * (obs.speed || 1) + (obs.phase || 0)) * (obs.ampX || 0);
        obs.y = obs.baseY + Math.sin(t * (obs.speed || 1) + (obs.phase || 0)) * (obs.ampY || 0);
      }
    }
  }

  spawnSparks(pt, inGroove, color) {
    const count = inGroove ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      this.state.sparks.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 1.5 + Math.random() * 2.2,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.55,
        color: inGroove ? color : '#ff6b8b',
      });
    }
  }

  triggerFail(title, reason) {
    this.state.phase = PHASES.LOST;
    this.state.failTitle = title;
    this.state.failReason = reason;
    this.state.shakeTimer = 0.35;
    this.state.shakeIntensity = 12;
    this.audio.updateEngraveSound(false, true, 0);
    this.audio.playLevelLose();
    this.ui.syncOverlay(this.state, this.currentLevel);
  }

  triggerWin() {
    const level = this.currentLevel;
    const comp = this.state.totalCompletion;
    const acc = this.state.accuracy;
    const levelScore = computeLevelScore(comp, acc, this.state.timeLeft, this.state.integrity);
    const stars = computeStars(acc, this.state.timeLeft, level.timeLimit);

    const prev = this.state.progress.completedLevels[level.id];
    const bestScore = prev ? Math.max(prev.score, levelScore) : levelScore;
    const bestStars = prev ? Math.max(prev.stars, stars) : stars;

    this.state.progress.completedLevels[level.id] = {
      score: bestScore,
      stars: bestStars,
      accuracy: acc,
      completion: comp,
      timeLeft: this.state.timeLeft,
    };

    if (level.id < LEVELS.length && this.state.progress.unlockedLevel <= level.id) {
      this.state.progress.unlockedLevel = level.id + 1;
    }
    saveProgress(this.state.progress);

    this.state.score = getTotalCampaignScore(this.state.progress);
    this.state.lastLevelResult = {
      completion: comp,
      accuracy: acc,
      timeLeft: this.state.timeLeft,
      score: levelScore,
      stars,
    };

    this.audio.updateEngraveSound(false, true, 0);
    this.audio.playLevelWin();

    if (level.id === LEVELS.length) {
      // Show level win or directly allow advancing to Final Victory modal
      this.state.phase = PHASES.WON;
    } else {
      this.state.phase = PHASES.WON;
    }
    this.ui.syncOverlay(this.state, level);
    this.ui.updateHUD(this.state, level, this.physics);
  }

  stepSimulation(dt) {
    const level = this.currentLevel;
    if (this.state.transitionAlpha > 0) {
      this.state.transitionAlpha = Math.max(0, this.state.transitionAlpha - dt * 2.2);
    }
    if (this.state.shakeTimer > 0) {
      this.state.shakeTimer = Math.max(0, this.state.shakeTimer - dt);
    }

    this.renderer.updateAmbient(dt, this.state);

    if (this.state.phase !== PHASES.PLAYING) return;

    this.state.elapsed += dt;
    this.state.timeLeft -= dt;
    if (this.state.hintTimer > 0) {
      this.state.hintTimer = Math.max(0, this.state.hintTimer - dt);
    }
    if (this.state.invulnTimer > 0) {
      this.state.invulnTimer = Math.max(0, this.state.invulnTimer - dt);
    }

    if (this.state.timeLeft <= 0) {
      this.state.timeLeft = 0;
      this.triggerFail('Tide Cycle Expired', 'Time ran out before the coral wall inscription was completed.');
      return;
    }

    this.updateCurrents(level);
    this.updateHazards();

    const input = this.controls.getInputSnapshot(this.state.manualPenToggle);
    this.state.penDown = input.penDown;

    this.physics.step(dt, input, this.state.currentVector);

    // Record continuous user stroke when pen is down
    if (this.state.penDown) {
      if (!this.state.activeStroke) {
        this.state.activeStroke = [{ ...this.physics.tip }];
        this.state.userStrokes.push(this.state.activeStroke);
      } else {
        const last = this.state.activeStroke[this.state.activeStroke.length - 1];
        if (Math.hypot(this.physics.tip.x - last.x, this.physics.tip.y - last.y) >= 3) {
          this.state.activeStroke.push({ ...this.physics.tip });
        }
      }
    } else {
      this.state.activeStroke = null;
    }

    // Evaluate tracing progress on active blueprint
    const activeBp = this.state.blueprints[this.state.activeBlueprintIdx];
    const traceRes = evaluateTracingStep(
      this.physics.tip,
      this.physics.prevTip,
      activeBp,
      this.state.penDown,
      this.state
    );

    if (this.state.penDown && this.physics.speed > 5) {
      this.spawnSparks(this.physics.tip, traceRes.inGroove, level.theme.glowColor);
      if (traceRes.newlyCovered > 0) {
        this.audio.playWaypoint(activeBp.completion / 100);
      } else if (!traceRes.inGroove) {
        this.audio.playScrape();
      }
    }
    this.audio.updateEngraveSound(this.state.penDown && this.physics.speed > 4, traceRes.inGroove, this.physics.speed);

    // Recompute overall completion & accuracy
    const sumComp = this.state.blueprints.reduce((acc, b) => acc + b.completion, 0);
    this.state.totalCompletion = sumComp / this.state.blueprints.length;

    if (this.state.totalStrokeSamples > 0) {
      this.state.accuracy = Math.max(
        0,
        Math.min(100, (this.state.inGrooveHits / this.state.totalStrokeSamples) * 100)
      );
    }

    // Check if active blueprint just finished
    if (activeBp && activeBp.completed) {
      this.audio.playBlueprintDone();
      for (let i = 0; i < activeBp.wallPoints.length; i += 4) {
        this.spawnSparks(activeBp.wallPoints[i], true, '#2ef2a8');
      }
      this.state.activeStroke = null;
      const nextIdx = this.state.blueprints.findIndex((b) => !b.completed);
      if (nextIdx === -1) {
        this.triggerWin();
        return;
      }
      this.state.activeBlueprintIdx = nextIdx;
      this.state.invulnTimer = Math.max(this.state.invulnTimer, 1.25);
      const nextBp = this.state.blueprints[nextIdx];
      if (nextBp.linkageMode && nextBp.linkageMode !== this.physics.mode) {
        this.physics.setElbowFlex(level.initialFlex || -0.34);
        this.physics.setMode(nextBp.linkageMode);
        this.state.currentHint =
          nextBp.linkageMode === '3-node'
            ? '3-Node Articulated Palace Arm engaged! Use Z/X to bend around the Palace Pillar.'
            : '2-Node Linkage engaged!';
        this.state.hintTimer = 8;
      } else {
        this.state.currentHint = `Blueprint complete! Adjust Scale to ${nextBp.targetScale.toFixed(2)}× for ${nextBp.name}.`;
        this.state.hintTimer = 7;
      }
    }

    // Check hazard collisions (calcifying barriers, coral spires, restricted zones, sentry body)
    if (this.state.invulnTimer <= 0) {
      const col = checkHazardCollisions(this.physics, this.state, this.state.activeBlueprintIdx);
      if (col.hit) {
        this.state.integrity = Math.max(0, this.state.integrity - 1);
        this.state.invulnTimer = 1.35;
        this.state.noise = Math.min(100, this.state.noise + 22);
        this.state.shakeTimer = 0.28;
        this.state.shakeIntensity = 9;
        this.audio.playCollision();

        if (this.state.integrity <= 0) {
          this.triggerFail('Linkage Shattered', `Repeated impact with ${col.label} broke the pantograph integrity.`);
          return;
        }
      }
    }

    // Update acoustic noise detection meter
    const wokeSentry = updateNoiseLevel(
      dt,
      this.physics,
      this.state,
      traceRes.inGroove,
      level.noiseEnabled
    );
    if (wokeSentry) {
      this.audio.playAlarm();
      this.triggerFail(
        'Sentry Awakened!',
        'Excessive mechanical vibration and scraping noise alerted the reef sentries.'
      );
      return;
    }

    this.ui.updateHUD(this.state, level, this.physics);
  }

  loop(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameTime) / 1000));
    this.lastFrameTime = nowMs;

    this.stepSimulation(dt);
    this.renderer.render(this.currentLevel, this.state, this.physics, nowMs / 1000);

    requestAnimationFrame((t) => this.loop(t));
  }
}

  function bootGame() {
    if (!window.__coralPantographBooted) {
      window.__coralPantographBooted = true;
      new CoralPantographGame();
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootGame);
  } else {
    bootGame();
  }

  CP.CoralPantographGame = CoralPantographGame;
})(window.CoralPantograph = window.CoralPantograph || {});
