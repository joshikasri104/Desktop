(() => {
  "use strict";

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hudTop = document.getElementById("hud-top");
  const hudBottom = document.getElementById("hud-bottom");
  const hudBannerWrap = document.getElementById("hud-banner-wrap");
  const hudStatusBanner = document.getElementById("hud-status-banner");
  const hudWarningBanner = document.getElementById("hud-warning-banner");

  const hudLevel = document.getElementById("hud-level");
  const hudTimer = document.getElementById("hud-timer");
  const timerCard = document.getElementById("timer-card");
  const hudProgress = document.getElementById("hud-progress");
  const hudTriangulation = document.getElementById("hud-triangulation");

  const btnSwitchAstrolabe = document.getElementById("btn-switch-astrolabe");
  const hudAstrolabe = document.getElementById("hud-astrolabe");
  const btnToggleFriction = document.getElementById("btn-toggle-friction");
  const hudFriction = document.getElementById("hud-friction");

  const btnSound = document.getElementById("btn-sound");
  const soundIcon = document.getElementById("sound-icon");
  const btnRestartHud = document.getElementById("btn-restart-hud");

  const ringButtons = Array.from(document.querySelectorAll(".ring-btn"));
  const btnRotateCCW = document.getElementById("btn-rotate-ccw");
  const btnRotateCW = document.getElementById("btn-rotate-cw");
  const hudAngleValue = document.getElementById("hud-angle-value");
  const hudHints = document.getElementById("hud-hints");

  // Overlays & Modal Buttons
  const screens = {
    start: document.getElementById("screen-start"),
    tutorial: document.getElementById("screen-tutorial"),
    level1_complete: document.getElementById("screen-level-complete"),
    victory: document.getElementById("screen-victory"),
    gameover: document.getElementById("screen-gameover"),
  };

  const l1TimeLeft = document.getElementById("l1-time-left");
  const victoryTimeLeft = document.getElementById("victory-time-left");
  const gameoverLevel = document.getElementById("gameover-level");
  const gameoverProgress = document.getElementById("gameover-progress");
  const gameoverReason = document.getElementById("gameover-reason");

  // =========================================================================
  // WEB AUDIO API SYNTHESIZER (NO EXTERNAL AUDIO FILES REQUIRED)
  // =========================================================================
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastRotateSound = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => { });
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      soundIcon.textContent = this.muted ? "🔇" : "🔊";
      btnSound.classList.toggle("muted", this.muted);
      if (!this.muted) {
        this.ensureContext();
        this.playSelect();
      }
    }

    tone(freq, duration, type = "sine", volume = 0.08, delay = 0, slideTo = null) {
      const audio = this.ensureContext();
      if (!audio) return;
      const now = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playSelect() {
      this.tone(520, 0.08, "triangle", 0.06, 0, 680);
    }

    playRotateTick(isZeroFriction) {
      const now = performance.now();
      if (now - this.lastRotateSound < 90) return;
      this.lastRotateSound = now;
      this.tone(isZeroFriction ? 390 : 290, 0.045, "sine", 0.028, 0, isZeroFriction ? 430 : 310);
    }

    playRingLock(ringIndex) {
      const baseFreqs = [523.25, 659.25, 783.99];
      const f = baseFreqs[ringIndex % 3];
      this.tone(f, 0.24, "triangle", 0.11, 0);
      this.tone(f * 1.5, 0.32, "sine", 0.09, 0.07);
    }

    playFrictionSwitch(isZero) {
      if (isZero) {
        this.tone(320, 0.18, "sine", 0.08, 0, 640);
        this.tone(640, 0.16, "triangle", 0.05, 0.06, 880);
      } else {
        this.tone(580, 0.16, "triangle", 0.08, 0, 260);
      }
    }

    playIcebergWarning() {
      this.tone(165, 0.28, "sawtooth", 0.06, 0, 145);
      this.tone(155, 0.3, "sawtooth", 0.05, 0.18, 130);
    }

    playTriangulation() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, 0.38, "triangle", 0.09, i * 0.09);
      });
    }

    playVictory() {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      chord.forEach((n, i) => {
        this.tone(n, 0.5, "triangle", 0.09, i * 0.09);
      });
    }

    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        this.tone(n, 0.42, "sawtooth", 0.06, i * 0.14);
      });
    }
  }

  const sfx = new SoundFX();

  // =========================================================================
  // GAME CONSTANTS & STATE
  // =========================================================================
  const RING_COLORS = ["#38bdf8", "#67e8f9", "#a5f3fc"];
  const RING_NAMES = ["Ring 1 (Outer)", "Ring 2 (Middle)", "Ring 3 (Inner)"];
  const ALIGN_TOLERANCE_DEG = 6.0;
  const ZERO_FRICTION_MAX_LOCK_SPEED = 115; // deg/s
  const HIGH_FRICTION_SPEED = 115; // deg/s
  const ZERO_FRICTION_ACCEL = 230; // deg/s^2
  const ZERO_FRICTION_MAX_SPEED = 240; // deg/s
  const ZERO_FRICTION_DAMPING = 0.28; // velocity decay factor per second

  const game = {
    state: "start", // start | tutorial | level1 | level1_complete | level2 | victory | gameover
    level: 1,
    timeLeft: 180,
    maxTime: 180,
    activeAstrolabe: 0,
    selectedRing: 0,
    frictionMode: "high", // "high" | "zero"
    astrolabes: [],
    icebergs: [],
    stars: [],
    particles: [],
    auroraPhase: 0,
    waterPhase: 0,
    celebrating: false,
    celebrationTimer: 0,
    statusMessage: "",
    statusTone: "info",
    statusTimeout: 0,
    tutorialStep: 0,
    lastBlockedFlags: [false, false],
    warningCooldown: 0,
    keys: {
      ArrowLeft: false,
      ArrowRight: false,
    },
    mouseRotateDir: 0,
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
  };

  // =========================================================================
  // HELPER FUNCTIONS
  // =========================================================================
  function normalizeAngle(deg) {
    let a = deg % 360;
    if (a < 0) a += 360;
    return a;
  }

  function shortestAngleDiff(a, b) {
    const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
    return diff > 180 ? 360 - diff : diff;
  }

  function formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function setStatus(msg, tone = "info", duration = 0) {
    game.statusMessage = msg;
    game.statusTone = tone;
    game.statusTimeout = duration;
    hudStatusBanner.textContent = msg;
    hudStatusBanner.className = `status-banner ${tone}`;
  }

  function createAstrolabe(label, startAngles, targetAngles) {
    return {
      label,
      x: 0,
      y: 0,
      radius: 150,
      blocked: false,
      triangulated: false,
      triangulationGlow: 0,
      rings: [0, 1, 2].map((i) => ({
        index: i,
        angle: normalizeAngle(startAngles[i]),
        targetAngle: normalizeAngle(targetAngles[i]),
        velocity: 0,
        locked: false,
        lockFlash: 0,
        color: RING_COLORS[i],
        ratio: 0.9 - i * 0.23,
      })),
    };
  }

  function initSkyStars() {
    game.stars = [];
    for (let i = 0; i < 110; i++) {
      game.stars.push({
        x: Math.random(),
        y: Math.random() * 0.56,
        size: 0.7 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 2.2,
      });
    }
  }

  function spawnParticles(x, y, count, color = "#67e8f9", speed = 90, gravity = 20) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.3 + Math.random() * 0.85) * speed;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 15,
        life: 0.55 + Math.random() * 0.65,
        maxLife: 1.2,
        size: 1.8 + Math.random() * 2.8,
        color,
        gravity,
      });
    }
  }

  function spawnAmbientSnow() {
    if (game.particles.length > 180) return;
    if (Math.random() < 0.35) {
      game.particles.push({
        x: Math.random() * game.width,
        y: -10,
        vx: -14 + Math.random() * 28,
        vy: 18 + Math.random() * 28,
        life: 6.5,
        maxLife: 6.5,
        size: 1.2 + Math.random() * 2.0,
        color: "rgba(207, 250, 254, 0.75)",
        gravity: 0,
      });
    }
  }

  function initIcebergsForLevel2() {
    // Three predictably moving & calving icebergs.
    // Iceberg 0 and 1 share frequency with a PI/2 phase offset so Left and Right lanes
    // alternate blocking cleanly and are never both blocked at the same time.
    game.icebergs = [
      {
        id: 0,
        laneTarget: 0, // patrols across Left lane (0.06 to 0.46 of width)
        minNormX: 0.06,
        maxNormX: 0.46,
        normY: 0.78,
        phase: 0.35,
        speed: 0.48, // rad/s
        width: 112,
        height: 54,
        calveTimer: 1.2,
        shards: [],
      },
      {
        id: 1,
        laneTarget: 1, // patrols across Right lane (0.54 to 0.94 of width)
        minNormX: 0.54,
        maxNormX: 0.94,
        normY: 0.79,
        phase: 0.35 + Math.PI / 2,
        speed: 0.48,
        width: 122,
        height: 58,
        calveTimer: 2.1,
        shards: [],
      },
      {
        id: 2,
        laneTarget: -1, // smaller drifting background floe between channels
        minNormX: 0.40,
        maxNormX: 0.60,
        normY: 0.63,
        phase: 1.2,
        speed: 0.32,
        width: 78,
        height: 36,
        calveTimer: 1.8,
        shards: [],
      },
    ];
  }

  // =========================================================================
  // LEVEL SETUP & STATE TRANSITIONS
  // =========================================================================
  function showOverlay(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle("active", key === name);
    });
    const inGameplay = game.state === "level1" || game.state === "level2";
    hudTop.classList.toggle("hidden", !inGameplay);
    hudBottom.classList.toggle("hidden", !inGameplay);
    hudBannerWrap.classList.toggle("hidden", !inGameplay);
  }

  function layoutAstrolabes() {
    const w = game.width;
    const h = game.height;
    const usableTop = 136;
    const usableBottom = h - 94;
    const usableH = Math.max(210, usableBottom - usableTop);
    const centerY = usableTop + usableH * 0.52;

    if (game.astrolabes.length === 1) {
      const r = Math.min(w * 0.27, usableH * 0.36, 178);
      game.astrolabes[0].x = w * 0.5;
      game.astrolabes[0].y = centerY;
      game.astrolabes[0].radius = Math.max(85, r);
    } else if (game.astrolabes.length === 2) {
      const r = Math.min(w * 0.185, usableH * 0.34, 152);
      game.astrolabes[0].x = w * 0.28;
      game.astrolabes[0].y = centerY;
      game.astrolabes[0].radius = Math.max(80, r);

      game.astrolabes[1].x = w * 0.72;
      game.astrolabes[1].y = centerY;
      game.astrolabes[1].radius = Math.max(80, r);
    }
  }

  function startLevel(levelNum) {
    game.level = levelNum;
    game.selectedRing = 0;
    game.activeAstrolabe = 0;
    game.frictionMode = "high";
    game.celebrating = false;
    game.celebrationTimer = 0;
    game.keys.ArrowLeft = false;
    game.keys.ArrowRight = false;
    game.mouseRotateDir = 0;
    game.lastBlockedFlags = [false, false];
    game.warningCooldown = 0;

    if (levelNum === 1) {
      game.state = "level1";
      game.timeLeft = 180;
      game.maxTime = 180;
      game.tutorialStep = 0;
      game.icebergs = [];
      game.astrolabes = [
        createAstrolabe("CENTRAL FJORD", [325, 115, 210], [45, 180, 295]),
      ];
      hudLevel.textContent = "LEVEL 1 • TUTORIAL";
      btnSwitchAstrolabe.classList.add("hidden");
      btnToggleFriction.classList.add("hidden");
      hudHints.innerHTML =
        "<span>Click rings or press <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> • <kbd>←</kbd><kbd>→</kbd> Rotate • <kbd>R</kbd> Restart</span>";
      setStatus(
        "Step 1: Ring 1 is selected. Hold ← or → to align its glowing notch with ★1!",
        "info"
      );
    } else {
      game.state = "level2";
      game.timeLeft = 120;
      game.maxTime = 120;
      game.astrolabes = [
        createAstrolabe("LEFT FJORD", [185, 315, 85], [35, 145, 260]),
        createAstrolabe("RIGHT FJORD", [240, 20, 140], [75, 210, 315]),
      ];
      initIcebergsForLevel2();
      hudLevel.textContent = "LEVEL 2 • DUAL FJORD";
      btnSwitchAstrolabe.classList.remove("hidden");
      btnToggleFriction.classList.remove("hidden");
      hudHints.innerHTML =
        "<span><kbd>Tab</kbd> Switch Rig • <kbd>F</kbd> Friction • <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Ring • <kbd>←</kbd><kbd>→</kbd> Rotate</span>";
      setStatus(
        "Align all 6 rings across both fjord rigs! Press Tab to switch rigs & F to toggle friction.",
        "info"
      );
    }

    layoutAstrolabes();
    showOverlay(null);
    updateHUD();
  }

  function triggerLevelComplete() {
    game.state = "level1_complete";
    game.keys.ArrowLeft = false;
    game.keys.ArrowRight = false;
    game.mouseRotateDir = 0;
    l1TimeLeft.textContent = formatTime(game.timeLeft);
    sfx.playVictory();
    showOverlay("level1_complete");
  }

  function triggerVictory() {
    game.state = "victory";
    game.keys.ArrowLeft = false;
    game.keys.ArrowRight = false;
    game.mouseRotateDir = 0;
    victoryTimeLeft.textContent = formatTime(game.timeLeft);
    sfx.playVictory();
    showOverlay("victory");
  }

  function triggerGameOver() {
    game.state = "gameover";
    game.keys.ArrowLeft = false;
    game.keys.ArrowRight = false;
    game.mouseRotateDir = 0;
    const totalRings = game.astrolabes.reduce((acc, a) => acc + a.rings.length, 0);
    const lockedRings = game.astrolabes.reduce(
      (acc, a) => acc + a.rings.filter((r) => r.locked).length,
      0
    );
    gameoverLevel.textContent = `LEVEL ${game.level}`;
    gameoverProgress.textContent = `${lockedRings} / ${totalRings}`;
    gameoverReason.textContent =
      game.level === 1
        ? "Dawn broke before all three tutorial rings could lock onto the polar stars."
        : "Dawn broke over the dual fjord before all six astrolabe bearings were triangulated.";
    sfx.playGameOver();
    showOverlay("gameover");
  }

  function restartCurrentLevel() {
    if (game.state === "level1" || game.state === "level1_complete") {
      startLevel(1);
    } else if (game.state === "level2" || game.state === "victory") {
      startLevel(game.state === "victory" ? 1 : 2);
    } else if (game.state === "gameover") {
      startLevel(game.level);
    }
  }

  // =========================================================================
  // GAMEPLAY ACTIONS
  // =========================================================================
  function selectRing(index) {
    if (game.state !== "level1" && game.state !== "level2") return;
    if (index < 0 || index > 2) return;
    game.selectedRing = index;
    sfx.playSelect();

    if (game.level === 1 && !game.astrolabes[0].rings[index].locked) {
      setStatus(
        `Ring ${index + 1} selected. Hold ← or → to line up its pointer with ★${index + 1}.`,
        "info",
        4
      );
    }
    updateHUD();
  }

  function switchAstrolabe(targetIndex = null) {
    if (game.state !== "level2" || game.celebrating) return;
    if (targetIndex === null) {
      game.activeAstrolabe = game.activeAstrolabe === 0 ? 1 : 0;
    } else {
      game.activeAstrolabe = targetIndex;
    }
    sfx.playSelect();
    const rigName = game.activeAstrolabe === 0 ? "LEFT FJORD" : "RIGHT FJORD";
    setStatus(`Switched active rig to ${rigName}.`, "info", 2.2);
    updateHUD();
  }

  function toggleFriction() {
    if (game.state !== "level2" || game.celebrating) return;
    game.frictionMode = game.frictionMode === "high" ? "zero" : "high";
    const isZero = game.frictionMode === "zero";
    if (!isZero) {
      // High friction stops residual drift immediately
      game.astrolabes.forEach((astro) => {
        astro.rings.forEach((r) => {
          r.velocity = 0;
        });
      });
    }
    sfx.playFrictionSwitch(isZero);
    setStatus(
      isZero
        ? "ZERO-FRICTION MODE: Rings coast with momentum after key release!"
        : "HIGH-FRICTION MODE: Rings stop immediately for precise alignment.",
      "mode",
      3.5
    );
    updateHUD();
  }

  // =========================================================================
  // HUD SYNCHRONIZATION
  // =========================================================================
  function updateHUD() {
    if (game.state !== "level1" && game.state !== "level2") return;

    hudTimer.textContent = formatTime(game.timeLeft);
    timerCard.classList.toggle("urgent", game.timeLeft <= 20);
    timerCard.classList.toggle("warning-time", game.timeLeft > 20 && game.timeLeft <= 45);

    const totalRings = game.astrolabes.reduce((sum, a) => sum + a.rings.length, 0);
    const lockedRings = game.astrolabes.reduce(
      (sum, a) => sum + a.rings.filter((r) => r.locked).length,
      0
    );
    const triangulatedCount = game.astrolabes.filter((a) => a.triangulated).length;

    hudProgress.textContent = `${lockedRings} / ${totalRings}`;
    hudTriangulation.textContent = `${triangulatedCount} / ${game.astrolabes.length} STARS`;

    const activeAstro = game.astrolabes[game.activeAstrolabe];
    if (activeAstro) {
      const activeRing = activeAstro.rings[game.selectedRing];
      hudAngleValue.textContent = `${String(Math.round(activeRing.angle) % 360).padStart(3, "0")}°`;

      ringButtons.forEach((btn, idx) => {
        const ring = activeAstro.rings[idx];
        btn.classList.toggle("active", idx === game.selectedRing);
        btn.classList.toggle("locked", ring.locked);
      });
    }

    if (game.level === 2) {
      hudAstrolabe.textContent = game.activeAstrolabe === 0 ? "LEFT" : "RIGHT";
      const isZero = game.frictionMode === "zero";
      hudFriction.textContent = isZero ? "ZERO" : "HIGH";
      btnToggleFriction.classList.toggle("friction-zero", isZero);
      btnToggleFriction.classList.toggle("friction-high", !isZero);

      const blockedNames = [];
      if (game.astrolabes[0] && game.astrolabes[0].blocked) blockedNames.push("LEFT LANE");
      if (game.astrolabes[1] && game.astrolabes[1].blocked) blockedNames.push("RIGHT LANE");

      if (blockedNames.length > 0) {
        hudWarningBanner.textContent = `⚠ ICEBERG BLOCKING ${blockedNames.join(" & ")} — Switch rig with Tab or wait for ice to clear!`;
        hudWarningBanner.classList.remove("hidden");
      } else {
        hudWarningBanner.classList.add("hidden");
      }
    } else {
      hudWarningBanner.classList.add("hidden");
    }
  }

  // =========================================================================
  // GAME LOOP UPDATE (PHYSICS, COLLISIONS, TIMERS, PARTICLES)
  // =========================================================================
  function updateGameplay(dt) {
    // Countdown timer
    if (!game.celebrating) {
      game.timeLeft -= dt;
      if (game.timeLeft <= 0) {
        game.timeLeft = 0;
        updateHUD();
        triggerGameOver();
        return;
      }
    }

    if (game.statusTimeout > 0) {
      game.statusTimeout -= dt;
      if (game.statusTimeout <= 0 && game.level === 1 && !game.celebrating) {
        const nextUnlocked = game.astrolabes[0].rings.find((r) => !r.locked);
        if (nextUnlocked) {
          setStatus(
            `Next: Select Ring ${nextUnlocked.index + 1} (press ${nextUnlocked.index + 1}) and align with ★${nextUnlocked.index + 1}.`,
            "info"
          );
        }
      }
    }

    if (game.warningCooldown > 0) {
      game.warningCooldown -= dt;
    }

    // Update Icebergs & Lane Blocking in Level 2
    if (game.level === 2) {
      game.astrolabes[0].blocked = false;
      game.astrolabes[1].blocked = false;

      game.icebergs.forEach((berg) => {
        berg.phase += berg.speed * dt;
        const normX =
          (berg.minNormX + berg.maxNormX) * 0.5 +
          Math.sin(berg.phase) * ((berg.maxNormX - berg.minNormX) * 0.5);
        berg.x = normX * game.width;
        berg.y = berg.normY * game.height + Math.sin(berg.phase * 2.3) * 4;

        // Calving shard particles
        berg.calveTimer -= dt;
        if (berg.calveTimer <= 0) {
          berg.calveTimer = 1.6 + Math.random() * 1.8;
          const side = Math.random() < 0.5 ? -1 : 1;
          spawnParticles(
            berg.x + side * berg.width * 0.36,
            berg.y + berg.height * 0.12,
            6,
            "#bae6fd",
            45,
            95
          );
        }

        // Check predictable lane blocking
        if (berg.laneTarget === 0 || berg.laneTarget === 1) {
          const astro = game.astrolabes[berg.laneTarget];
          if (astro && !astro.triangulated) {
            const dist = Math.abs(berg.x - astro.x);
            if (dist < berg.width * 0.5 + astro.radius * 0.34) {
              astro.blocked = true;
            }
          }
        }
      });

      // Play warning sound when a lane newly becomes blocked
      game.astrolabes.forEach((astro, idx) => {
        if (astro.blocked && !game.lastBlockedFlags[idx]) {
          if (game.warningCooldown <= 0) {
            sfx.playIcebergWarning();
            game.warningCooldown = 2.0;
          }
        }
        game.lastBlockedFlags[idx] = astro.blocked;
      });
    }

    // Input direction (-1 CCW, +1 CW)
    let inputDir = 0;
    if (game.keys.ArrowLeft || game.mouseRotateDir === -1) inputDir -= 1;
    if (game.keys.ArrowRight || game.mouseRotateDir === 1) inputDir += 1;

    // Update rings across astrolabes
    game.astrolabes.forEach((astro, astroIdx) => {
      astro.rings.forEach((ring, ringIdx) => {
        if (ring.lockFlash > 0) {
          ring.lockFlash = Math.max(0, ring.lockFlash - dt * 1.4);
        }

        if (ring.locked || game.celebrating) {
          ring.velocity = 0;
          return;
        }

        const isControlled =
          astroIdx === game.activeAstrolabe && ringIdx === game.selectedRing;

        if (astro.blocked) {
          // Blocked lanes freeze ring progress and halt momentum safely
          ring.velocity = 0;
          if (isControlled && inputDir !== 0 && game.warningCooldown <= 0) {
            sfx.playIcebergWarning();
            game.warningCooldown = 1.4;
          }
          return;
        }

        if (game.level === 1 || game.frictionMode === "high") {
          // High friction: controlled rotation, stops immediately when released
          if (isControlled && inputDir !== 0) {
            ring.angle = normalizeAngle(ring.angle + inputDir * HIGH_FRICTION_SPEED * dt);
            sfx.playRotateTick(false);
          }
          ring.velocity = 0;
        } else {
          // Zero friction: accelerates on hold, coasts with gradual decay on release
          if (isControlled && inputDir !== 0) {
            ring.velocity += inputDir * ZERO_FRICTION_ACCEL * dt;
            ring.velocity = Math.max(
              -ZERO_FRICTION_MAX_SPEED,
              Math.min(ZERO_FRICTION_MAX_SPEED, ring.velocity)
            );
            sfx.playRotateTick(true);
          } else {
            ring.velocity *= Math.pow(ZERO_FRICTION_DAMPING, dt);
            if (Math.abs(ring.velocity) < 1.5) ring.velocity = 0;
          }

          if (ring.velocity !== 0) {
            ring.angle = normalizeAngle(ring.angle + ring.velocity * dt);
          }
        }

        // Target alignment detection
        const diff = shortestAngleDiff(ring.angle, ring.targetAngle);
        const canLockSpeed =
          game.level === 1 ||
          game.frictionMode === "high" ||
          Math.abs(ring.velocity) <= ZERO_FRICTION_MAX_LOCK_SPEED;

        if (diff <= ALIGN_TOLERANCE_DEG && !canLockSpeed && isControlled) {
          setStatus(
            "Too fast to lock in Zero-Friction! Ease momentum or press F for High Friction.",
            "mode",
            1.8
          );
        }

        if (diff <= ALIGN_TOLERANCE_DEG && canLockSpeed) {
          ring.angle = ring.targetAngle;
          ring.velocity = 0;
          ring.locked = true;
          ring.lockFlash = 1.0;

          const rad = ((ring.targetAngle - 90) * Math.PI) / 180;
          const ringR = astro.radius * ring.ratio;
          const px = astro.x + Math.cos(rad) * ringR;
          const py = astro.y + Math.sin(rad) * ringR;
          spawnParticles(px, py, 22, "#34d399", 110, 15);
          sfx.playRingLock(ringIdx);

          if (game.level === 1) {
            const nextUnlocked = astro.rings.find((r) => !r.locked);
            if (nextUnlocked) {
              setStatus(
                `Ring ${ringIdx + 1} aligned! Now select Ring ${nextUnlocked.index + 1} (press ${nextUnlocked.index + 1}).`,
                "success",
                3.2
              );
            } else {
              setStatus(`Ring ${ringIdx + 1} aligned!`, "success", 2.0);
            }
          } else {
            setStatus(`Ring ${ringIdx + 1} aligned!`, "success", 2.8);
          }

          // Check if entire astrolabe is now triangulated
          if (astro.rings.every((r) => r.locked)) {
            astro.triangulated = true;
            astro.triangulationGlow = 1.0;
            spawnParticles(astro.x, astro.y, 44, "#67e8f9", 160, 10);
            sfx.playTriangulation();

            if (game.level === 1) {
              setStatus("Star triangulation complete! Preparing Level 2...", "success", 4);
            } else {
              const allDone = game.astrolabes.every((a) => a.triangulated);
              setStatus(
                allDone
                  ? "Both astrolabes triangulated! Charting safe fjord passage..."
                  : `${astro.label} triangulated! Switch with Tab to finish the other rig.`,
                "success",
                4
              );
            }
          }
        }
      });

      if (astro.triangulated && astro.triangulationGlow < 1) {
        astro.triangulationGlow = Math.min(1, astro.triangulationGlow + dt * 1.5);
      }
    });

    // Check overall win condition for current level
    if (!game.celebrating && game.astrolabes.every((a) => a.triangulated)) {
      game.celebrating = true;
      game.celebrationTimer = 1.45;
    }

    if (game.celebrating) {
      game.celebrationTimer -= dt;
      if (game.celebrationTimer <= 0) {
        game.celebrating = false;
        if (game.level === 1) {
          triggerLevelComplete();
        } else {
          triggerVictory();
        }
        return;
      }
    }

    updateHUD();
  }

  function updateParticlesAndAmbient(dt) {
    game.auroraPhase += dt * 0.45;
    game.waterPhase += dt * 1.35;
    spawnAmbientSnow();

    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > game.height + 20) {
        game.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // =========================================================================
  // CANVAS RENDERING (ARCTIC SCENERY, ASTROLABES, ICEBERGS, FX)
  // =========================================================================
  function drawSkyAndAurora(w, h) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    skyGrad.addColorStop(0, "#020713");
    skyGrad.addColorStop(0.5, "#06152d");
    skyGrad.addColorStop(1, "#0d294a");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Aurora Borealis ribbons
    ctx.save();
    for (let band = 0; band < 2; band++) {
      ctx.beginPath();
      const baseY = h * (0.14 + band * 0.08);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 28) {
        const wave =
          Math.sin(x * 0.004 + game.auroraPhase + band * 1.8) * 26 +
          Math.cos(x * 0.009 - game.auroraPhase * 0.7) * 14;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();

      const aurGrad = ctx.createLinearGradient(0, 0, 0, baseY + 60);
      aurGrad.addColorStop(0, "rgba(14, 165, 233, 0)");
      aurGrad.addColorStop(
        0.65,
        band === 0 ? "rgba(34, 211, 238, 0.08)" : "rgba(52, 211, 153, 0.07)"
      );
      aurGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = aurGrad;
      ctx.fill();
    }
    ctx.restore();

    // Twinkling stars
    const nowSec = performance.now() * 0.001;
    game.stars.forEach((s) => {
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nowSec * s.speed + s.phase));
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawMountainsAndGlaciers(w, h) {
    const horizonY = h * 0.56;

    // Distant dark jagged peaks
    ctx.fillStyle = "#081c36";
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const backPeaks = [0, 0.1, 0.2, 0.33, 0.45, 0.56, 0.7, 0.82, 0.92, 1.0];
    const backHeights = [0.42, 0.3, 0.45, 0.25, 0.41, 0.29, 0.44, 0.27, 0.38, 0.43];
    for (let i = 0; i < backPeaks.length; i++) {
      ctx.lineTo(backPeaks[i] * w, h * backHeights[i]);
    }
    ctx.lineTo(w, horizonY + 30);
    ctx.lineTo(0, horizonY + 30);
    ctx.closePath();
    ctx.fill();

    // Closer snow-capped fjord cliffs & glaciers
    const cliffGrad = ctx.createLinearGradient(0, h * 0.34, 0, horizonY + 12);
    cliffGrad.addColorStop(0, "#1d4e78");
    cliffGrad.addColorStop(0.45, "#0d2b4c");
    cliffGrad.addColorStop(1, "#071930");
    ctx.fillStyle = cliffGrad;

    ctx.beginPath();
    ctx.moveTo(0, horizonY + 10);
    ctx.lineTo(0, h * 0.4);
    ctx.lineTo(w * 0.09, h * 0.34);
    ctx.lineTo(w * 0.18, h * 0.49);
    ctx.lineTo(w * 0.27, h * 0.38);
    ctx.lineTo(w * 0.38, h * 0.53);
    ctx.lineTo(w * 0.5, h * 0.43);
    ctx.lineTo(w * 0.62, h * 0.52);
    ctx.lineTo(w * 0.74, h * 0.36);
    ctx.lineTo(w * 0.85, h * 0.48);
    ctx.lineTo(w * 0.93, h * 0.35);
    ctx.lineTo(w, h * 0.44);
    ctx.lineTo(w, horizonY + 10);
    ctx.closePath();
    ctx.fill();

    // Snow highlight ridges
    ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.4);
    ctx.lineTo(w * 0.09, h * 0.34);
    ctx.lineTo(w * 0.18, h * 0.49);
    ctx.lineTo(w * 0.27, h * 0.38);
    ctx.lineTo(w * 0.38, h * 0.53);
    ctx.lineTo(w * 0.5, h * 0.43);
    ctx.lineTo(w * 0.62, h * 0.52);
    ctx.lineTo(w * 0.74, h * 0.36);
    ctx.lineTo(w * 0.85, h * 0.48);
    ctx.lineTo(w * 0.93, h * 0.35);
    ctx.lineTo(w, h * 0.44);
    ctx.stroke();
  }

  function drawFjordWater(w, h) {
    const waterTop = h * 0.56;
    const waterGrad = ctx.createLinearGradient(0, waterTop, 0, h);
    waterGrad.addColorStop(0, "#082240");
    waterGrad.addColorStop(0.5, "#061932");
    waterGrad.addColorStop(1, "#030c1b");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterTop, w, h - waterTop);

    // Subtle animated icy water ripples
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const y = waterTop + ((i + 0.5) / 16) * (h - waterTop);
      const waveOffset = Math.sin(game.waterPhase + i * 0.9) * 26;
      const lineW = 70 + (i % 4) * 45;
      const baseX = ((i * 173) % w) + waveOffset;

      ctx.strokeStyle = `rgba(103, 232, 249, ${0.04 + (i % 3) * 0.02})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(baseX - lineW * 0.5, y);
      ctx.lineTo(baseX + lineW * 0.5, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarShape(x, y, spikes, outerR, innerR, color, glow = 12) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.moveTo(0, -outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(Math.cos(rot) * outerR, Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(Math.cos(rot) * innerR, Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.shadowColor = color;
    ctx.shadowBlur = glow;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawAstrolabe(astro, astroIdx) {
    const isPlaying = game.state === "level1" || game.state === "level2";
    const isActiveRig =
      game.level === 1 || (isPlaying && astroIdx === game.activeAstrolabe);
    const isZeroFriction = game.level === 2 && game.frictionMode === "zero";

    const { x, y, radius } = astro;

    // Glacier-floe base platform beneath the astrolabe
    ctx.save();
    const floeY = y + radius * 0.84;
    ctx.beginPath();
    ctx.ellipse(x, floeY, radius * 1.18, radius * 0.24, 0, 0, Math.PI * 2);
    const floeGrad = ctx.createLinearGradient(x - radius, floeY - 25, x + radius, floeY + 25);
    floeGrad.addColorStop(0, "rgba(165, 243, 252, 0.28)");
    floeGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.2)");
    floeGrad.addColorStop(1, "rgba(14, 116, 144, 0.35)");
    ctx.fillStyle = floeGrad;
    ctx.fill();
    ctx.strokeStyle = isActiveRig
      ? "rgba(103, 232, 249, 0.72)"
      : "rgba(103, 232, 249, 0.22)";
    ctx.lineWidth = isActiveRig ? 2.2 : 1.2;
    ctx.stroke();
    ctx.restore();

    // Active rig halo & Level 2 header badge
    ctx.save();
    if (!isActiveRig && game.level === 2) {
      ctx.globalAlpha = 0.68;
    }

    if (isActiveRig) {
      const auraGrad = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius * 1.32);
      auraGrad.addColorStop(
        0,
        isZeroFriction ? "rgba(167, 139, 250, 0.16)" : "rgba(56, 189, 248, 0.16)"
      );
      auraGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer compass degree bezel
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.07, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(5, 16, 36, 0.85)";
    ctx.fill();
    ctx.strokeStyle = astro.triangulated
      ? "rgba(52, 211, 153, 0.85)"
      : isActiveRig
        ? "rgba(103, 232, 249, 0.55)"
        : "rgba(103, 232, 249, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Compass tick marks every 15 degrees
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const innerT = deg % 45 === 0 ? radius * 1.01 : radius * 1.035;
      const outerT = radius * 1.07;
      ctx.strokeStyle =
        deg % 45 === 0 ? "rgba(186, 230, 253, 0.65)" : "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = deg % 45 === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(rad) * innerT, y + Math.sin(rad) * innerT);
      ctx.lineTo(x + Math.cos(rad) * outerT, y + Math.sin(rad) * outerT);
      ctx.stroke();
    }

    // Draw target star markers & sightline beams for each ring
    astro.rings.forEach((ring, idx) => {
      const targetRad = ((ring.targetAngle - 90) * Math.PI) / 180;
      const markerDist = radius * 1.17;
      const mx = x + Math.cos(targetRad) * markerDist;
      const my = y + Math.sin(targetRad) * markerDist;

      // Subtle dashed bearing sightline from center to target star
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = ring.locked
        ? "rgba(52, 211, 153, 0.55)"
        : "rgba(103, 232, 249, 0.2)";
      ctx.lineWidth = ring.locked ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.restore();

      const starColor = ring.locked ? "#34d399" : ring.color;
      drawStarShape(mx, my, 5, ring.locked ? 10 : 8.5, 4, starColor, ring.locked ? 18 : 12);

      // Ring number label beside target star
      ctx.fillStyle = ring.locked ? "#a7f3d0" : "#e0f2fe";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelDist = radius * 1.29;
      ctx.fillText(
        `${idx + 1}`,
        x + Math.cos(targetRad) * labelDist,
        y + Math.sin(targetRad) * labelDist
      );
    });

    // Draw the 3 concentric rotating rings
    astro.rings.forEach((ring, idx) => {
      const r = radius * ring.ratio;
      const bandWidth = Math.max(11, radius * 0.115);
      const isSelected = isActiveRig && idx === game.selectedRing && !astro.triangulated;

      // Ring track body
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = bandWidth;
      if (ring.locked) {
        ctx.strokeStyle = "rgba(16, 185, 129, 0.38)";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 16 + ring.lockFlash * 18;
      } else if (isSelected) {
        ctx.strokeStyle = isZeroFriction
          ? "rgba(167, 139, 250, 0.42)"
          : "rgba(56, 189, 248, 0.4)";
        ctx.shadowColor = isZeroFriction ? "#a78bfa" : "#67e8f9";
        ctx.shadowBlur = 18;
      } else {
        ctx.strokeStyle = "rgba(15, 48, 84, 0.82)";
      }
      ctx.stroke();
      ctx.restore();

      // Inner and outer metallic rim borders of the ring
      ctx.beginPath();
      ctx.arc(x, y, r + bandWidth * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = ring.locked
        ? "#34d399"
        : isSelected
          ? "#a5f3fc"
          : "rgba(103, 232, 249, 0.35)";
      ctx.lineWidth = isSelected ? 2.3 : 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, r - bandWidth * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = ring.locked
        ? "rgba(52, 211, 153, 0.75)"
        : "rgba(103, 232, 249, 0.25)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Rotating ring engravings + glowing bearing pointer notch
      const rad = ((ring.angle - 90) * Math.PI) / 180;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rad);

      // Engraving notches around the ring so rotation is visibly tactile
      ctx.strokeStyle = ring.locked
        ? "rgba(167, 243, 208, 0.55)"
        : "rgba(186, 230, 253, 0.32)";
      ctx.lineWidth = 1.5;
      for (let t = 0; t < 12; t++) {
        const a = (t * Math.PI) / 6;
        if (t === 0) continue; // reserve 0 for primary pointer
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r - bandWidth * 0.38), Math.sin(a) * (r - bandWidth * 0.38));
        ctx.lineTo(Math.cos(a) * (r + bandWidth * 0.38), Math.sin(a) * (r + bandWidth * 0.38));
        ctx.stroke();
      }

      // Momentum trail arc in Zero-Friction mode
      if (isZeroFriction && Math.abs(ring.velocity) > 8 && !ring.locked) {
        const trailSpan = Math.min(0.9, Math.abs(ring.velocity) / 220);
        const dir = ring.velocity > 0 ? -1 : 1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, dir * trailSpan, dir < 0);
        ctx.strokeStyle = "rgba(196, 181, 253, 0.72)";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Primary glowing alignment pointer (diamond/arrow on the ring)
      const ptrColor = ring.locked ? "#34d399" : isSelected ? "#f0f9ff" : ring.color;
      ctx.shadowColor = ring.locked ? "#34d399" : "#38bdf8";
      ctx.shadowBlur = isSelected ? 16 : 10;
      ctx.fillStyle = ptrColor;
      ctx.beginPath();
      ctx.moveTo(r + bandWidth * 0.72, 0);
      ctx.lineTo(r, -bandWidth * 0.48);
      ctx.lineTo(r - bandWidth * 0.6, 0);
      ctx.lineTo(r, bandWidth * 0.48);
      ctx.closePath();
      ctx.fill();

      // Ring number etched next to pointer
      ctx.fillStyle = "#041226";
      ctx.font = "800 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${idx + 1}`, r, 0.5);

      ctx.restore();

      // Lock burst ring animation
      if (ring.lockFlash > 0) {
        ctx.save();
        const expand = (1 - ring.lockFlash) * 20;
        ctx.beginPath();
        ctx.arc(x, y, r + expand, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(52, 211, 153, ${ring.lockFlash.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Astrolabe central polar core
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.21, 0, Math.PI * 2);
    const coreGrad = ctx.createRadialGradient(x, y, 2, x, y, radius * 0.22);
    coreGrad.addColorStop(0, astro.triangulated ? "#a7f3d0" : "#e0f2fe");
    coreGrad.addColorStop(0.55, astro.triangulated ? "#10b981" : "#0284c7");
    coreGrad.addColorStop(1, "#062040");
    ctx.fillStyle = coreGrad;
    ctx.shadowColor = astro.triangulated ? "#34d399" : "#38bdf8";
    ctx.shadowBlur = astro.triangulated ? 28 : 14;
    ctx.fill();
    ctx.restore();

    // Triangulation constellation triangle & celebration beams when all 3 rings lock
    if (astro.triangulated) {
      ctx.save();
      const pts = astro.rings.map((ring) => {
        const rad = ((ring.targetAngle - 90) * Math.PI) / 180;
        return {
          x: x + Math.cos(rad) * radius * 1.17,
          y: y + Math.sin(rad) * radius * 1.17,
        };
      });
      ctx.strokeStyle = "rgba(52, 211, 153, 0.9)";
      ctx.shadowColor = "#34d399";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Level 2 rig label & active/blocked badges
    if (game.level === 2) {
      const badgeY = y - radius * 1.42;
      ctx.save();
      ctx.font = "800 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = astro.blocked
        ? "#fda4af"
        : isActiveRig
          ? "#67e8f9"
          : "rgba(186, 230, 253, 0.7)";
      const tag = astro.blocked
        ? `${astro.label} • BLOCKED`
        : astro.triangulated
          ? `${astro.label} • TRIANGULATED`
          : isActiveRig
            ? `▶ ${astro.label} (ACTIVE)`
            : astro.label;
      ctx.fillText(tag, x, badgeY);
      ctx.restore();
    }

    // Blocked lane frost warning overlay
    if (astro.blocked) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.11, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(127, 29, 46, 0.25)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawIcebergs() {
    if (game.level !== 2) return;

    game.icebergs.forEach((berg) => {
      const { x, y, width, height } = berg;
      ctx.save();
      ctx.translate(x, y);

      // Water wake ripples under iceberg
      ctx.beginPath();
      ctx.ellipse(0, height * 0.35, width * 0.64, height * 0.24, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Jagged iceberg silhouette
      const iceGrad = ctx.createLinearGradient(0, -height * 0.7, 0, height * 0.4);
      iceGrad.addColorStop(0, "#f0f9ff");
      iceGrad.addColorStop(0.55, "#7dd3fc");
      iceGrad.addColorStop(1, "#0e7490");

      ctx.beginPath();
      ctx.moveTo(-width * 0.5, height * 0.28);
      ctx.lineTo(-width * 0.38, -height * 0.25);
      ctx.lineTo(-width * 0.15, -height * 0.68);
      ctx.lineTo(width * 0.06, -height * 0.42);
      ctx.lineTo(width * 0.24, -height * 0.58);
      ctx.lineTo(width * 0.46, -height * 0.12);
      ctx.lineTo(width * 0.5, height * 0.28);
      ctx.closePath();

      ctx.fillStyle = iceGrad;
      ctx.shadowColor = "rgba(103, 232, 249, 0.35)";
      ctx.shadowBlur = 12;
      ctx.fill();

      ctx.strokeStyle = "rgba(224, 242, 254, 0.75)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Facet highlight line
      ctx.beginPath();
      ctx.moveTo(-width * 0.15, -height * 0.68);
      ctx.lineTo(-width * 0.05, height * 0.24);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    });
  }

  function drawParticles() {
    game.particles.forEach((p) => {
      const alpha = Math.max(0, Math.min(1, p.life / Math.min(0.6, p.maxLife)));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function render() {
    const w = game.width;
    const h = game.height;

    drawSkyAndAurora(w, h);
    drawMountainsAndGlaciers(w, h);
    drawFjordWater(w, h);

    if (game.state === "level1" || game.state === "level2" || game.state === "level1_complete" || game.state === "victory" || game.state === "gameover") {
      game.astrolabes.forEach((astro, idx) => drawAstrolabe(astro, idx));
      drawIcebergs();
    }

    drawParticles();
  }

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================
  let lastFrameTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (game.state === "level1" || game.state === "level2") {
      updateGameplay(dt);
    }

    updateParticlesAndAmbient(dt);
    render();

    requestAnimationFrame(loop);
  }

  // =========================================================================
  // RESIZE & INPUT HANDLING (KEYBOARD + MOUSE)
  // =========================================================================
  function handleResize() {
    game.width = window.innerWidth;
    game.height = window.innerHeight;
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(game.width * game.dpr);
    canvas.height = Math.floor(game.height * game.dpr);
    canvas.style.width = `${game.width}px`;
    canvas.style.height = `${game.height}px`;
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);

    layoutAstrolabes();
  }

  window.addEventListener("resize", handleResize);

  window.addEventListener("keydown", (e) => {
    const key = e.key;
    const inGameplay = game.state === "level1" || game.state === "level2";

    // Prevent browser scrolling / focus tabbing during gameplay
    if (
      inGameplay &&
      (key === "ArrowLeft" ||
        key === "ArrowRight" ||
        key === "ArrowUp" ||
        key === "ArrowDown" ||
        key === " " ||
        key === "Tab")
    ) {
      e.preventDefault();
    }

    if (key === "r" || key === "R") {
      if (
        game.state === "level1" ||
        game.state === "level2" ||
        game.state === "level1_complete" ||
        game.state === "victory" ||
        game.state === "gameover"
      ) {
        e.preventDefault();
        restartCurrentLevel();
        return;
      }
    }

    if (!inGameplay) return;

    if (key === "1") selectRing(0);
    else if (key === "2") selectRing(1);
    else if (key === "3") selectRing(2);
    else if (key === "ArrowLeft") game.keys.ArrowLeft = true;
    else if (key === "ArrowRight") game.keys.ArrowRight = true;
    else if (key === "Tab") switchAstrolabe();
    else if (key === "f" || key === "F") toggleFriction();
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft") game.keys.ArrowLeft = false;
    if (e.key === "ArrowRight") game.keys.ArrowRight = false;
  });

  window.addEventListener("blur", () => {
    game.keys.ArrowLeft = false;
    game.keys.ArrowRight = false;
    game.mouseRotateDir = 0;
  });

  // Direct Canvas Click: Select astrolabe (Level 2) and nearest ring
  canvas.addEventListener("mousedown", (e) => {
    if (game.state !== "level1" && game.state !== "level2") return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Find closest astrolabe within reasonable hit radius
    let clickedAstroIdx = -1;
    let bestDist = Infinity;
    game.astrolabes.forEach((astro, idx) => {
      const d = Math.hypot(mx - astro.x, my - astro.y);
      if (d < astro.radius * 1.3 && d < bestDist) {
        bestDist = d;
        clickedAstroIdx = idx;
      }
    });

    if (clickedAstroIdx === -1) return;

    if (game.level === 2 && clickedAstroIdx !== game.activeAstrolabe) {
      switchAstrolabe(clickedAstroIdx);
    }

    const astro = game.astrolabes[clickedAstroIdx];
    // Pick ring whose radius is closest to click distance
    let closestRing = 0;
    let ringDiff = Infinity;
    astro.rings.forEach((ring, idx) => {
      const ringR = astro.radius * ring.ratio;
      const diff = Math.abs(bestDist - ringR);
      if (diff < ringDiff) {
        ringDiff = diff;
        closestRing = idx;
      }
    });

    selectRing(closestRing);
  });

  // Ring selector buttons
  ringButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = Number(btn.dataset.ring);
      selectRing(idx);
      e.currentTarget.blur();
    });
  });

  // Hold-to-rotate mouse/touch buttons
  function bindHoldRotate(button, dir) {
    const startHold = (e) => {
      e.preventDefault();
      game.mouseRotateDir = dir;
      button.classList.add("pressed");
    };
    const endHold = () => {
      if (game.mouseRotateDir === dir) game.mouseRotateDir = 0;
      button.classList.remove("pressed");
    };

    button.addEventListener("mousedown", startHold);
    button.addEventListener("touchstart", startHold, { passive: false });
    window.addEventListener("mouseup", endHold);
    button.addEventListener("mouseleave", endHold);
    button.addEventListener("touchend", endHold);
    button.addEventListener("touchcancel", endHold);
  }

  bindHoldRotate(btnRotateCCW, -1);
  bindHoldRotate(btnRotateCW, 1);

  // HUD action buttons
  btnSwitchAstrolabe.addEventListener("click", (e) => {
    switchAstrolabe();
    e.currentTarget.blur();
  });
  btnToggleFriction.addEventListener("click", (e) => {
    toggleFriction();
    e.currentTarget.blur();
  });
  btnSound.addEventListener("click", (e) => {
    sfx.toggleMute();
    e.currentTarget.blur();
  });
  btnRestartHud.addEventListener("click", (e) => {
    restartCurrentLevel();
    e.currentTarget.blur();
  });

  // Overlay Navigation Buttons
  document.getElementById("btn-play").addEventListener("click", () => {
    sfx.playSelect();
    game.state = "tutorial";
    showOverlay("tutorial");
  });

  document.getElementById("btn-open-tutorial").addEventListener("click", () => {
    sfx.playSelect();
    game.state = "tutorial";
    showOverlay("tutorial");
  });

  document.getElementById("btn-back-start").addEventListener("click", () => {
    sfx.playSelect();
    game.state = "start";
    showOverlay("start");
  });

  document.getElementById("btn-start-level1").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(1);
  });

  document.getElementById("btn-next-level").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(2);
  });

  document.getElementById("btn-replay-l1").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(1);
  });

  document.getElementById("btn-victory-restart").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(1);
  });

  document.getElementById("btn-victory-l2").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(2);
  });

  document.getElementById("btn-retry-level").addEventListener("click", () => {
    sfx.playSelect();
    startLevel(game.level);
  });

  document.getElementById("btn-gameover-home").addEventListener("click", () => {
    sfx.playSelect();
    game.state = "start";
    showOverlay("start");
  });

  // =========================================================================
  // INITIALIZE GAME
  // =========================================================================
  initSkyStars();
  handleResize();
  showOverlay("start");
  requestAnimationFrame(loop);
})();
