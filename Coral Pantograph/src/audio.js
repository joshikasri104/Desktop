((CP) => {
  'use strict';

  /**
   * Procedural Web Audio synthesizer for underwater ambient music and mechanical SFX.
   */

  class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicStarted = false;
    this.chimeTimer = null;
    this.lastStepTime = 0;
    this.lastScrapeTime = 0;
    this.engraveOsc = null;
    this.engraveGain = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.28;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.masterGain);

    this.startAmbientMusic();
    this.setupEngraveHum();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startAmbientMusic() {
    if (!this.ctx || this.musicStarted) return;
    this.musicStarted = true;

    // Warm underwater drone pad (two detuned sine/triangle oscillators through a lowpass filter)
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.2;
    filter.connect(this.musicGain);

    const freqs = [110, 164.81, 220]; // A2, E3, A3 open underwater fifth
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.value = 0.14;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }

    // Gentle bioluminescent pentatonic arpeggio notes
    const scale = [220, 261.63, 293.66, 329.63, 392.0, 440, 523.25];
    let step = 0;
    this.chimeTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const now = this.ctx.currentTime;
      const freq = scale[(step * 3 + Math.floor(Math.random() * 2)) % scale.length];
      step++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.2);
    }, 1850);
  }

  setupEngraveHum() {
    if (!this.ctx || this.engraveOsc) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 148;
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 3.5;

    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();

    this.engraveOsc = osc;
    this.engraveGain = gain;
  }

  updateEngraveSound(active, inGroove, speed) {
    if (!this.ctx || !this.engraveGain || !this.engraveOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engraveGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const targetFreq = inGroove ? 220 + Math.min(speed, 200) * 0.45 : 115 + Math.min(speed, 200) * 0.25;
    const targetVol = inGroove ? 0.045 : 0.075;
    this.engraveOsc.frequency.setTargetAtTime(targetFreq, now, 0.04);
    this.engraveGain.gain.setTargetAtTime(targetVol, now, 0.04);
  }

  playTone(freq, duration = 0.16, type = 'sine', volume = 0.16, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.06, 'sine', 0.1, 680);
  }

  playRatchet() {
    const now = performance.now();
    if (now - this.lastStepTime < 45) return;
    this.lastStepTime = now;
    this.playTone(360, 0.045, 'triangle', 0.08, 420);
  }

  playWaypoint(progressRatio = 0.5) {
    const now = performance.now();
    if (now - this.lastStepTime < 55) return;
    this.lastStepTime = now;
    const freq = 440 + progressRatio * 360;
    this.playTone(freq, 0.11, 'sine', 0.085, freq * 1.12);
  }

  playScrape() {
    const now = performance.now();
    if (now - this.lastScrapeTime < 140) return;
    this.lastScrapeTime = now;
    this.playTone(130, 0.09, 'sawtooth', 0.06, 95);
  }

  playCollision() {
    this.playTone(165, 0.28, 'sawtooth', 0.22, 62);
    setTimeout(() => this.playTone(110, 0.24, 'triangle', 0.16, 52), 70);
  }

  playAlarm() {
    this.playTone(620, 0.18, 'square', 0.16, 480);
    setTimeout(() => this.playTone(720, 0.26, 'square', 0.18, 380), 160);
  }

  playBlueprintDone() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.24, 'triangle', 0.15), i * 65);
    });
  }

  playLevelWin() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.34, 'sine', 0.16), i * 85);
    });
  }

  playLevelLose() {
    [330, 277.18, 220, 164.81].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.28, 'triangle', 0.15), i * 95);
    });
  }
}

  CP.AudioEngine = AudioEngine;
})(window.CoralPantograph = window.CoralPantograph || {});
