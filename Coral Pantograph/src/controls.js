((CP) => {
  'use strict';

  const { SLATE_BOUNDS, LOGICAL_W, LOGICAL_H } = CP;

  /**
   * Unified Mouse, Keyboard, and Mobile Touch input manager.
   */

  class ControlsManager {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;

    this.keys = new Set();
    this.pointerActive = false;
    this.pointerDown = false;
    this.pointerTarget = null;
    this.touchMove = { x: 0, y: 0 };
    this.touchEngrave = false;
    this.sawTouchInput = false;

    this.bindEvents();
    this.setupMobileControls();
  }

  toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 280, y: 360 };
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  }

  isNearSlate(pt) {
    const pad = 34;
    return (
      pt.x >= SLATE_BOUNDS.x - pad &&
      pt.x <= SLATE_BOUNDS.x + SLATE_BOUNDS.w + pad &&
      pt.y >= SLATE_BOUNDS.y - pad &&
      pt.y <= SLATE_BOUNDS.y + SLATE_BOUNDS.h + pad
    );
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        // Prevent page scroll or accidental button triggers while playing
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }

      if (!e.repeat) {
        if (code === 'KeyP' || code === 'Escape') this.cb.onTogglePause();
        else if (code === 'KeyR') this.cb.onRestart();
        else if (code === 'KeyM') this.cb.onToggleMute();
        else if (code === 'KeyT') this.cb.onTogglePen();
      }

      if (code === 'KeyQ' || code === 'BracketLeft') this.cb.onAdjustScale(-0.05);
      if (code === 'KeyE' || code === 'BracketRight') this.cb.onAdjustScale(0.05);
      if (code === 'KeyZ') this.cb.onAdjustFlex(-0.04);
      if (code === 'KeyX') this.cb.onAdjustFlex(0.04);

      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerDown = false;
      this.pointerActive = false;
      this.touchEngrave = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.pointerType === 'touch') {
        this.sawTouchInput = true;
      }
      this.cb.onFirstGesture();
      const pt = this.toCanvasCoords(e.clientX, e.clientY);
      if (this.isNearSlate(pt)) {
        this.pointerDown = true;
        this.pointerActive = true;
        this.pointerTarget = pt;
      }
      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore unsupported capture
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this.toCanvasCoords(e.clientX, e.clientY);
      if (this.pointerDown || (e.pointerType === 'mouse' && this.isNearSlate(pt))) {
        this.pointerActive = true;
        this.pointerTarget = pt;
      } else {
        this.pointerActive = false;
      }
    });

    const releasePointer = () => {
      this.pointerDown = false;
    };
    this.canvas.addEventListener('pointerup', releasePointer);
    this.canvas.addEventListener('pointercancel', releasePointer);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.pointerDown) {
        this.pointerActive = false;
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        if (e.shiftKey) {
          this.cb.onAdjustFlex(dir * 0.04);
        } else {
          this.cb.onAdjustScale(dir * 0.05);
        }
      },
      { passive: false }
    );
  }

  setupMobileControls() {
    const mobileWrap = document.getElementById('mobile-controls');
    const engraveBtn = document.getElementById('btn-mobile-engrave');
    const dpadBtns = document.querySelectorAll('.dpad-btn');

    const updateVisibility = () => {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const isNarrow = window.innerWidth <= 900;
      mobileWrap.classList.toggle('hidden', !(coarse || isNarrow || this.sawTouchInput));
    };
    updateVisibility();
    window.addEventListener('resize', updateVisibility);
    window.addEventListener(
      'touchstart',
      () => {
        if (!this.sawTouchInput) {
          this.sawTouchInput = true;
          updateVisibility();
        }
      },
      { passive: true }
    );

    const activeDirs = new Set();
    const syncDpad = () => {
      this.touchMove.x = (activeDirs.has('right') ? 1 : 0) - (activeDirs.has('left') ? 1 : 0);
      this.touchMove.y = (activeDirs.has('down') ? 1 : 0) - (activeDirs.has('up') ? 1 : 0);
    };

    dpadBtns.forEach((btn) => {
      const dir = btn.dataset.dir;
      const start = (e) => {
        e.preventDefault();
        this.cb.onFirstGesture();
        activeDirs.add(dir);
        btn.classList.add('pressed');
        syncDpad();
      };
      const end = (e) => {
        e.preventDefault();
        activeDirs.delete(dir);
        btn.classList.remove('pressed');
        syncDpad();
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
      btn.addEventListener('pointercancel', end);
    });

    const startEngrave = (e) => {
      e.preventDefault();
      this.cb.onFirstGesture();
      this.touchEngrave = true;
      engraveBtn.classList.add('pressed');
    };
    const endEngrave = (e) => {
      e.preventDefault();
      this.touchEngrave = false;
      engraveBtn.classList.remove('pressed');
    };
    engraveBtn.addEventListener('pointerdown', startEngrave);
    engraveBtn.addEventListener('pointerup', endEngrave);
    engraveBtn.addEventListener('pointerleave', endEngrave);
    engraveBtn.addEventListener('pointercancel', endEngrave);
  }

  getInputSnapshot(manualPenToggle) {
    let moveX = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
                (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
                this.touchMove.x;
    let moveY = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
                (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) +
                this.touchMove.y;

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    // Keyboard/D-pad overrides hover pointer so both feel natural
    const hasDirKey = mag > 0.05;
    const pointerActive = !hasDirKey && this.pointerActive;

    const penDown =
      Boolean(manualPenToggle) ||
      this.keys.has('Space') ||
      this.pointerDown ||
      this.touchEngrave;

    return {
      moveX,
      moveY,
      pointerActive,
      pointerTarget: pointerActive ? this.pointerTarget : null,
      penDown,
    };
  }
}

  CP.ControlsManager = ControlsManager;
})(window.CoralPantograph = window.CoralPantograph || {});
