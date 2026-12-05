((CP) => {
  'use strict';

  const { LEVELS, getTotalCampaignScore, PHASES } = CP;

  /**
   * DOM HUD updates, overlays, modals, and mechanical control deck UI.
   */

  function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

class GameUI {
  constructor(handlers) {
    this.handlers = handlers;

    this.els = {
      levelLabel: document.getElementById('hud-level-label'),
      timer: document.getElementById('hud-timer'),
      score: document.getElementById('hud-score'),
      completion: document.getElementById('hud-completion'),
      completionBar: document.getElementById('hud-completion-bar'),
      accuracy: document.getElementById('hud-accuracy'),
      accuracyBar: document.getElementById('hud-accuracy-bar'),
      noiseBox: document.getElementById('hud-noise-box'),
      noise: document.getElementById('hud-noise'),
      noiseBar: document.getElementById('hud-noise-bar'),
      integrityIcons: document.getElementById('hud-integrity-icons'),
      linkageMode: document.getElementById('hud-linkage-mode'),
      blueprintCount: document.getElementById('hud-blueprint-count'),
      scaleSlider: document.getElementById('scale-slider'),
      scaleVal: document.getElementById('hud-scale-val'),
      scaleTarget: document.getElementById('hud-scale-target'),
      flexWrap: document.getElementById('flex-control-wrap'),
      flexSlider: document.getElementById('flex-slider'),
      flexVal: document.getElementById('hud-flex-val'),
      penToggleBtn: document.getElementById('btn-pen-toggle'),
      penToggleLabel: document.getElementById('pen-toggle-label'),
      currentIndicator: document.getElementById('current-indicator'),
      currentArrow: document.getElementById('current-arrow'),
      currentLabel: document.getElementById('current-label'),
      hintToast: document.getElementById('hint-toast'),
      hintText: document.getElementById('hint-text'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),

      backdrop: document.getElementById('overlay-backdrop'),
      modalMenu: document.getElementById('modal-menu'),
      modalReady: document.getElementById('modal-ready'),
      modalPause: document.getElementById('modal-pause'),
      modalWin: document.getElementById('modal-win'),
      modalLose: document.getElementById('modal-lose'),
      modalVictory: document.getElementById('modal-victory'),
      modalLevels: document.getElementById('modal-levels'),
      modalHelp: document.getElementById('modal-help'),

      readyEyebrow: document.getElementById('ready-eyebrow'),
      readyTitle: document.getElementById('ready-title'),
      readyDesc: document.getElementById('ready-desc'),
      readyTags: document.getElementById('ready-tags'),
      readyTime: document.getElementById('ready-time'),
      readyLinkage: document.getElementById('ready-linkage'),
      readyBlueprints: document.getElementById('ready-blueprints'),

      winTitle: document.getElementById('win-title'),
      winStars: document.getElementById('win-stars'),
      winCompletion: document.getElementById('win-completion'),
      winAccuracy: document.getElementById('win-accuracy'),
      winTime: document.getElementById('win-time'),
      winScore: document.getElementById('win-score'),
      btnWinNext: document.getElementById('btn-win-next'),

      loseTitle: document.getElementById('lose-title'),
      loseReason: document.getElementById('lose-reason'),
      loseCompletion: document.getElementById('lose-completion'),
      loseAccuracy: document.getElementById('lose-accuracy'),

      victoryList: document.getElementById('victory-levels-list'),
      victoryTotalScore: document.getElementById('victory-total-score'),
      levelSelectGrid: document.getElementById('level-select-grid'),
    };

    this.bindButtons();
  }

  bindButtons() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', (e) => {
          fn(e);
          if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
            document.activeElement.blur();
          }
        });
      }
    };

    on('btn-menu-start', () => this.handlers.onStartFromMenu());
    on('btn-menu-levels', () => this.handlers.onOpenLevelSelect());
    on('btn-menu-help', () => this.handlers.onOpenHelp());

    on('btn-ready-start', () => this.handlers.onBeginLevel());
    on('btn-ready-levels', () => this.handlers.onOpenLevelSelect());

    on('btn-pause', () => this.handlers.onTogglePause());
    on('btn-pause-resume', () => this.handlers.onTogglePause());
    on('btn-pause-restart', () => this.handlers.onRestart());
    on('btn-pause-levels', () => this.handlers.onOpenLevelSelect());

    on('btn-restart', () => this.handlers.onRestart());
    on('btn-mute', () => this.handlers.onToggleMute());
    on('btn-levels', () => this.handlers.onOpenLevelSelect());
    on('btn-help', () => this.handlers.onOpenHelp());

    on('btn-levels-close', () => this.showLevelSelect(false));
    on('btn-help-close', () => this.showHelpModal(false));

    on('btn-win-next', () => this.handlers.onNextLevel());
    on('btn-win-retry', () => this.handlers.onRestart());

    on('btn-lose-retry', () => this.handlers.onRestart());
    on('btn-lose-levels', () => this.handlers.onOpenLevelSelect());

    on('btn-victory-replay', () => this.handlers.onReplayCampaign());
    on('btn-victory-levels', () => this.handlers.onOpenLevelSelect());

    on('btn-scale-down', () => this.handlers.onAdjustScale(-0.05));
    on('btn-scale-up', () => this.handlers.onAdjustScale(0.05));
    this.els.scaleSlider.addEventListener('input', (e) => {
      this.handlers.onSetScale(parseFloat(e.target.value));
    });
    this.els.scaleSlider.addEventListener('change', (e) => e.target.blur());
    this.els.scaleSlider.addEventListener('pointerup', (e) => e.target.blur());

    on('btn-flex-down', () => this.handlers.onAdjustFlex(-0.04));
    on('btn-flex-up', () => this.handlers.onAdjustFlex(0.04));
    this.els.flexSlider.addEventListener('input', (e) => {
      this.handlers.onSetFlex(parseFloat(e.target.value));
    });
    this.els.flexSlider.addEventListener('change', (e) => e.target.blur());
    this.els.flexSlider.addEventListener('pointerup', (e) => e.target.blur());

    on('btn-pen-toggle', () => this.handlers.onTogglePen());
  }

  hideAllModals() {
    [
      this.els.modalMenu,
      this.els.modalReady,
      this.els.modalPause,
      this.els.modalWin,
      this.els.modalLose,
      this.els.modalVictory,
      this.els.modalLevels,
      this.els.modalHelp,
    ].forEach((m) => m.classList.add('hidden'));
  }

  syncOverlay(state, level) {
    this.hideAllModals();
    const p = state.phase;

    if (p === PHASES.PLAYING) {
      this.els.backdrop.classList.add('hidden');
      return;
    }

    this.els.backdrop.classList.remove('hidden');
    if (p === PHASES.MENU) {
      this.els.modalMenu.classList.remove('hidden');
    } else if (p === PHASES.READY) {
      this.populateReadyModal(level);
      this.els.modalReady.classList.remove('hidden');
    } else if (p === PHASES.PAUSED) {
      this.els.modalPause.classList.remove('hidden');
    } else if (p === PHASES.WON) {
      this.populateWinModal(state, level);
      this.els.modalWin.classList.remove('hidden');
    } else if (p === PHASES.LOST) {
      this.populateLoseModal(state);
      this.els.modalLose.classList.remove('hidden');
    } else if (p === PHASES.VICTORY) {
      this.populateVictoryModal(state);
      this.els.modalVictory.classList.remove('hidden');
    }
  }

  populateReadyModal(level) {
    this.els.readyEyebrow.textContent = `LEVEL ${level.id} OF ${LEVELS.length}`;
    this.els.readyTitle.textContent = level.name;
    this.els.readyDesc.textContent = level.description;
    this.els.readyTime.textContent = formatTime(level.timeLimit);
    this.els.readyLinkage.textContent =
      level.id === 5 ? '2-Node + 3-Node' : level.linkageMode === '3-node' ? '3-Node' : '2-Node';
    this.els.readyBlueprints.textContent = String(level.blueprints.length);

    this.els.readyTags.innerHTML = level.tags
      .map((t) => `<span class="tag-pill">${t}</span>`)
      .join('');
  }

  populateWinModal(state, level) {
    const res = state.lastLevelResult;
    if (!res) return;
    this.els.winTitle.textContent = `${level.name} Illuminated!`;
    this.els.winStars.textContent = '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    this.els.winCompletion.textContent = `${Math.round(res.completion)}%`;
    this.els.winAccuracy.textContent = `${Math.round(res.accuracy)}%`;
    this.els.winTime.textContent = formatTime(res.timeLeft);
    this.els.winScore.textContent = res.score.toLocaleString();
    this.els.btnWinNext.textContent = level.id >= LEVELS.length ? 'View Final Victory' : 'Next Level';
  }

  populateLoseModal(state) {
    this.els.loseTitle.textContent = state.failTitle || 'Level Failed';
    this.els.loseReason.textContent = state.failReason || 'Try again with steady mechanical control.';
    this.els.loseCompletion.textContent = `${Math.round(state.totalCompletion)}%`;
    this.els.loseAccuracy.textContent = `${Math.round(state.accuracy)}%`;
  }

  populateVictoryModal(state) {
    const completed = state.progress.completedLevels;
    this.els.victoryList.innerHTML = LEVELS.map((lvl) => {
      const rec = completed[lvl.id];
      const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '☆☆☆';
      const sc = rec ? rec.score.toLocaleString() : '0';
      return `
        <div class="victory-row">
          <span><strong>Lv ${lvl.id}:</strong> ${lvl.name}</span>
          <span style="color:#ffd966">${stars}</span>
          <span class="mono">${sc} pts</span>
        </div>`;
    }).join('');
    this.els.victoryTotalScore.textContent = getTotalCampaignScore(state.progress).toLocaleString();
  }

  showLevelSelect(open) {
    if (!open) {
      this.handlers.onCloseSubmodal();
      return;
    }
    const state = this.handlers.getState();
    this.hideAllModals();
    this.els.backdrop.classList.remove('hidden');
    this.els.modalLevels.classList.remove('hidden');

    this.els.levelSelectGrid.innerHTML = LEVELS.map((lvl) => {
      const unlocked = lvl.id <= state.progress.unlockedLevel;
      const rec = state.progress.completedLevels[lvl.id];
      const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : 'Not cleared';
      return `
        <button class="level-card ${unlocked ? '' : 'locked'}" data-level-id="${lvl.id}" ${unlocked ? '' : 'disabled'}>
          <div class="level-card-head">
            <span>LEVEL ${lvl.id}</span>
            <span>${unlocked ? (rec ? 'CLEARED' : 'UNLOCKED') : 'LOCKED'}</span>
          </div>
          <div class="level-card-title">${lvl.name}</div>
          <div class="level-card-meta">${stars}${rec ? ` · ${rec.score.toLocaleString()} pts` : ''}</div>
        </button>`;
    }).join('');

    this.els.levelSelectGrid.querySelectorAll('.level-card:not(.locked)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.levelId);
        this.handlers.onSelectLevel(id);
      });
    });
  }

  showHelpModal(open) {
    if (!open) {
      this.handlers.onCloseSubmodal();
      return;
    }
    this.hideAllModals();
    this.els.backdrop.classList.remove('hidden');
    this.els.modalHelp.classList.remove('hidden');
  }

  updateHUD(state, level, physics) {
    this.els.levelLabel.textContent = `Lv ${level.id} · ${level.name}`;
    this.els.timer.textContent = formatTime(state.timeLeft);
    this.els.timer.classList.toggle('danger', state.phase === PHASES.PLAYING && state.timeLeft <= 15);
    this.els.score.textContent = state.score.toLocaleString();

    const compPct = Math.round(state.totalCompletion);
    const accPct = Math.round(state.accuracy);
    this.els.completion.textContent = `${compPct}%`;
    this.els.completionBar.style.width = `${compPct}%`;
    this.els.accuracy.textContent = `${accPct}%`;
    this.els.accuracyBar.style.width = `${accPct}%`;

    this.els.noiseBox.classList.toggle('inactive', !level.noiseEnabled);
    const noisePct = Math.round(state.noise);
    this.els.noise.textContent = level.noiseEnabled ? `${noisePct}%` : 'CALM';
    this.els.noiseBar.style.width = `${level.noiseEnabled ? noisePct : 0}%`;

    // Integrity crystals
    const crystals = this.els.integrityIcons.querySelectorAll('.crystal');
    crystals.forEach((el, idx) => {
      el.classList.toggle('active', idx < state.integrity);
    });

    // Bottom mechanical deck
    const activeBp = state.blueprints[state.activeBlueprintIdx];
    this.els.linkageMode.textContent =
      physics.mode === '3-node' ? '3-Node Articulated' : '2-Node Linkage';
    this.els.blueprintCount.textContent = `Blueprint ${Math.min(state.activeBlueprintIdx + 1, state.blueprints.length)} / ${state.blueprints.length}`;

    this.els.scaleSlider.value = physics.scale.toFixed(2);
    this.els.scaleVal.textContent = `${physics.scale.toFixed(2)}×`;
    if (activeBp) {
      const matched = Math.abs(physics.scale - activeBp.targetScale) <= 0.06;
      this.els.scaleTarget.textContent = `Target: ${activeBp.targetScale.toFixed(2)}×`;
      this.els.scaleTarget.classList.toggle('matched', matched);
    }

    const flexEnabled = physics.mode === '3-node';
    this.els.flexWrap.classList.toggle('disabled', !flexEnabled);
    this.els.flexSlider.value = physics.elbowFlex.toFixed(2);
    this.els.flexVal.textContent = `${Math.round((physics.elbowFlex * 180) / Math.PI)}°`;

    this.els.penToggleBtn.classList.toggle('active', state.penDown);
    this.els.penToggleLabel.textContent = state.penDown
      ? 'PEN: ENGRAVING'
      : 'PEN: UP (Drag / Space)';

    this.els.currentIndicator.classList.toggle('hidden', !level.currentsEnabled);
    if (level.currentsEnabled) {
      const deg = Math.round((state.currentVector.angle * 180) / Math.PI);
      this.els.currentArrow.style.transform = `rotate(${deg}deg)`;
      this.els.currentLabel.textContent = state.currentVector.label;
    }

    this.els.btnMute.textContent = state.isMuted ? '🔇' : '🔊';
    this.els.btnPause.textContent = state.phase === PHASES.PAUSED ? '▶' : '⏸';

    // Beginner / Level Hint Toast
    if (state.phase === PHASES.PLAYING && state.hintTimer > 0 && state.currentHint) {
      this.els.hintToast.classList.remove('hidden');
      this.els.hintText.textContent = state.currentHint;
    } else {
      this.els.hintToast.classList.add('hidden');
    }
  }
}

  Object.assign(CP, {
    formatTime,
    GameUI,
  });
})(window.CoralPantograph = window.CoralPantograph || {});
