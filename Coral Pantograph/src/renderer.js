((CP) => {
  'use strict';

  const { ANCHOR, SLATE_BOUNDS, WALL_BOUNDS } = CP;

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;

  class ReefRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.bgCache = document.createElement('canvas');
    this.bgCache.width = LOGICAL_W;
    this.bgCache.height = LOGICAL_H;
    this.cachedLevelId = -1;

    // Persistent ambient particles & bubbles
    this.bubbles = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 37.7) % LOGICAL_W,
      y: (i * 53.3) % LOGICAL_H,
      r: 2 + (i % 5) * 1.3,
      speed: 18 + (i % 6) * 7,
      wobble: i * 0.9,
    }));

    this.plankton = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 73.1) % LOGICAL_W,
      y: (i * 41.9) % LOGICAL_H,
      r: 1.3 + (i % 3) * 0.8,
      phase: i * 0.7,
      speed: 8 + (i % 4) * 4,
    }));

    this.flora = [
      { x: 110, y: 695, h: 95, sway: 0.4, hue: 175 },
      { x: 160, y: 700, h: 72, sway: 1.2, hue: 195 },
      { x: 385, y: 704, h: 66, sway: 2.1, hue: 162 },
      { x: 675, y: 702, h: 78, sway: 0.7, hue: 200 },
      { x: 1230, y: 695, h: 92, sway: 1.7, hue: 170 },
    ];

    this.bgJellies = Array.from({ length: 6 }, (_, i) => ({
      x: 190 + i * 185,
      y: 120 + (i % 3) * 165,
      r: 14 + (i % 3) * 5,
      speed: 9 + (i % 3) * 4,
      phase: i * 1.3,
    }));
  }

  buildLevelBackground(level) {
    if (this.cachedLevelId === level.id) return;
    this.cachedLevelId = level.id;
    const bctx = this.bgCache.getContext('2d');
    const t = level.theme;

    // Deep water gradient
    const grad = bctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, t.bgTop);
    grad.addColorStop(0.55, t.bgMid);
    grad.addColorStop(1, t.bgBottom);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Layered Coral Shelves (3 parallax depth bands)
    this.drawCoralShelf(bctx, 515, 0.22, '#07223d', 18);
    this.drawCoralShelf(bctx, 575, 0.45, '#05192e', 28);
    this.drawCoralShelf(bctx, 642, 0.85, '#020e1c', 36);

    // Top ceiling coral canopy silhouette
    bctx.fillStyle = 'rgba(2, 10, 22, 0.65)';
    bctx.beginPath();
    bctx.moveTo(0, 0);
    for (let x = 0; x <= LOGICAL_W; x += 64) {
      const y = 26 + Math.sin(x * 0.015 + level.id) * 14 + Math.cos(x * 0.04) * 8;
      bctx.lineTo(x, y);
    }
    bctx.lineTo(LOGICAL_W, 0);
    bctx.closePath();
    bctx.fill();

    // Central Walkway reef stone lane
    bctx.save();
    bctx.fillStyle = 'rgba(12, 34, 58, 0.36)';
    bctx.strokeStyle = 'rgba(80, 210, 255, 0.14)';
    bctx.lineWidth = 1.5;
    this.roundRect(bctx, 405, 68, 270, 584, 18);
    bctx.fill();
    bctx.stroke();

    bctx.fillStyle = 'rgba(140, 215, 255, 0.34)';
    bctx.font = '600 11px Segoe UI, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('CENTRAL WALKWAY', 540, 88);
    bctx.restore();

    // Miniature Blueprint Drafting Slate (left)
    bctx.save();
    const sGrad = bctx.createLinearGradient(SLATE_BOUNDS.x, SLATE_BOUNDS.y, SLATE_BOUNDS.x, SLATE_BOUNDS.y + SLATE_BOUNDS.h);
    sGrad.addColorStop(0, 'rgba(10, 36, 62, 0.9)');
    sGrad.addColorStop(1, 'rgba(6, 22, 42, 0.94)');
    bctx.fillStyle = sGrad;
    bctx.strokeStyle = t.coralPrimary;
    bctx.lineWidth = 2;
    this.roundRect(bctx, SLATE_BOUNDS.x, SLATE_BOUNDS.y, SLATE_BOUNDS.w, SLATE_BOUNDS.h, 14);
    bctx.fill();
    bctx.stroke();

    // Drafting grid inside slate
    bctx.strokeStyle = 'rgba(72, 220, 255, 0.09)';
    bctx.lineWidth = 1;
    for (let gx = SLATE_BOUNDS.x + 20; gx < SLATE_BOUNDS.x + SLATE_BOUNDS.w; gx += 20) {
      bctx.beginPath();
      bctx.moveTo(gx, SLATE_BOUNDS.y + 8);
      bctx.lineTo(gx, SLATE_BOUNDS.y + SLATE_BOUNDS.h - 8);
      bctx.stroke();
    }
    for (let gy = SLATE_BOUNDS.y + 20; gy < SLATE_BOUNDS.y + SLATE_BOUNDS.h; gy += 20) {
      bctx.beginPath();
      bctx.moveTo(SLATE_BOUNDS.x + 8, gy);
      bctx.lineTo(SLATE_BOUNDS.x + SLATE_BOUNDS.w - 8, gy);
      bctx.stroke();
    }

    bctx.fillStyle = 'rgba(190, 245, 255, 0.72)';
    bctx.font = '700 11px Segoe UI, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('MINIATURE BLUEPRINT SLATE', SLATE_BOUNDS.x + SLATE_BOUNDS.w / 2, SLATE_BOUNDS.y - 10);
    bctx.restore();

    // Giant Coral Wall (right)
    bctx.save();
    const wGrad = bctx.createLinearGradient(WALL_BOUNDS.x, WALL_BOUNDS.y, WALL_BOUNDS.x + WALL_BOUNDS.w, WALL_BOUNDS.y + WALL_BOUNDS.h);
    wGrad.addColorStop(0, 'rgba(13, 38, 62, 0.88)');
    wGrad.addColorStop(1, 'rgba(6, 20, 38, 0.94)');
    bctx.fillStyle = wGrad;
    bctx.strokeStyle = 'rgba(92, 225, 230, 0.4)';
    bctx.lineWidth = 2.5;
    this.roundRect(bctx, WALL_BOUNDS.x, WALL_BOUNDS.y, WALL_BOUNDS.w, WALL_BOUNDS.h, 20);
    bctx.fill();
    bctx.stroke();

    // Subtle limestone coral wall stone blocks
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    bctx.lineWidth = 1.2;
    for (let row = 0; row < 5; row++) {
      const y = WALL_BOUNDS.y + 95 + row * 95;
      bctx.beginPath();
      bctx.moveTo(WALL_BOUNDS.x + 14, y);
      bctx.lineTo(WALL_BOUNDS.x + WALL_BOUNDS.w - 14, y);
      bctx.stroke();
    }

    bctx.fillStyle = 'rgba(190, 245, 255, 0.72)';
    bctx.font = '700 11px Segoe UI, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('GIANT CORAL TRACING WALL', WALL_BOUNDS.x + WALL_BOUNDS.w / 2, WALL_BOUNDS.y - 10);
    bctx.restore();

    // Anchor Pier Base (left reef pedestal)
    bctx.save();
    bctx.fillStyle = '#0c2744';
    bctx.strokeStyle = t.glowColor;
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.arc(ANCHOR.x, ANCHOR.y, 26, 0, Math.PI * 2);
    bctx.fill();
    bctx.stroke();
    bctx.restore();

    // Level-specific environmental architecture
    this.drawLevelDecor(bctx, level);
  }

  drawLevelDecor(bctx, level) {
    const t = level.theme;
    bctx.save();
    if (level.id === 1) {
      // Sunlit branching coral fans & glowing anemones
      bctx.strokeStyle = 'rgba(56, 232, 255, 0.22)';
      bctx.lineWidth = 5;
      bctx.lineCap = 'round';
      for (const cx of [140, 665, 1245]) {
        bctx.beginPath();
        bctx.moveTo(cx, 720);
        bctx.lineTo(cx, 640);
        bctx.moveTo(cx, 668);
        bctx.lineTo(cx - 22, 636);
        bctx.moveTo(cx, 654);
        bctx.lineTo(cx + 24, 624);
        bctx.stroke();
      }
    } else if (level.id === 2) {
      // Calcified tidal gate pylon mounts top & bottom
      bctx.fillStyle = 'rgba(130, 235, 255, 0.14)';
      bctx.strokeStyle = 'rgba(46, 242, 168, 0.35)';
      bctx.lineWidth = 1.5;
      for (const gx of [472, 615]) {
        this.roundRect(bctx, gx - 16, 48, 32, 16, 5);
        bctx.fill();
        bctx.stroke();
        this.roundRect(bctx, gx - 16, 656, 32, 16, 5);
        bctx.fill();
        bctx.stroke();
      }
    } else if (level.id === 3) {
      // Cavern coral arches framing the maze walkway
      bctx.strokeStyle = 'rgba(255, 112, 166, 0.2)';
      bctx.lineWidth = 3;
      for (const ax of [412, 668]) {
        bctx.beginPath();
        bctx.moveTo(ax, 68);
        bctx.quadraticCurveTo(ax + (ax < 500 ? -24 : 24), 360, ax, 652);
        bctx.stroke();
      }
    } else if (level.id === 4) {
      // Deep abyssal trench ridges
      bctx.fillStyle = 'rgba(157, 123, 255, 0.09)';
      for (let i = 0; i < 6; i++) {
        const px = 95 + i * 210;
        bctx.beginPath();
        bctx.moveTo(px - 36, 720);
        bctx.lineTo(px, 608 - (i % 2) * 32);
        bctx.lineTo(px + 36, 720);
        bctx.closePath();
        bctx.fill();
      }
    } else if (level.id === 5) {
      // Ancient Coral Palace columns flanking the giant wall
      bctx.fillStyle = 'rgba(255, 217, 102, 0.08)';
      bctx.strokeStyle = 'rgba(255, 217, 102, 0.28)';
      bctx.lineWidth = 1.5;
      for (const colX of [684, 1228]) {
        this.roundRect(bctx, colX - 10, 84, 20, 552, 6);
        bctx.fill();
        bctx.stroke();
      }
      // Corner palace runes on giant wall
      bctx.strokeStyle = t.coralPrimary;
      bctx.globalAlpha = 0.28;
      for (const [rx, ry] of [
        [WALL_BOUNDS.x + 24, WALL_BOUNDS.y + 24],
        [WALL_BOUNDS.x + WALL_BOUNDS.w - 24, WALL_BOUNDS.y + 24],
        [WALL_BOUNDS.x + 24, WALL_BOUNDS.y + WALL_BOUNDS.h - 24],
        [WALL_BOUNDS.x + WALL_BOUNDS.w - 24, WALL_BOUNDS.y + WALL_BOUNDS.h - 24],
      ]) {
        bctx.beginPath();
        bctx.arc(rx, ry, 10, 0, Math.PI * 2);
        bctx.stroke();
      }
    }
    bctx.restore();
  }

  drawCoralShelf(ctx, baseY, alpha, color, bumpAmp) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_H);
    for (let x = 0; x <= LOGICAL_W; x += 40) {
      const y = baseY + Math.sin(x * 0.011 + baseY) * bumpAmp + Math.cos(x * 0.032) * (bumpAmp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(LOGICAL_W, LOGICAL_H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  updateAmbient(dt, state) {
    const cvx = state.currentVector?.x || 0;
    const cvy = state.currentVector?.y || 0;

    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      b.x += (Math.sin(b.wobble + state.elapsed * 1.8) * 10 + cvx * 0.6) * dt;
      if (b.y < -16) {
        b.y = LOGICAL_H + 16;
        b.x = (b.x + 173) % LOGICAL_W;
      }
      if (b.x < 0) b.x += LOGICAL_W;
      if (b.x > LOGICAL_W) b.x -= LOGICAL_W;
    }

    for (const p of this.plankton) {
      p.phase += dt * 1.4;
      p.x += (Math.cos(p.phase) * p.speed + cvx * 1.9) * dt;
      p.y += (Math.sin(p.phase * 0.8) * p.speed * 0.6 + cvy * 1.9) * dt;
      if (p.x < 0) p.x += LOGICAL_W;
      if (p.x > LOGICAL_W) p.x -= LOGICAL_W;
      if (p.y < 0) p.y += LOGICAL_H;
      if (p.y > LOGICAL_H) p.y -= LOGICAL_H;
    }

    for (const j of this.bgJellies) {
      j.y -= j.speed * dt;
      j.x += (Math.sin(j.phase + state.elapsed * 0.9) * 8 + cvx * 0.35) * dt;
      if (j.y < -40) {
        j.y = LOGICAL_H + 40;
      }
      if (j.x < 40) j.x += LOGICAL_W - 80;
      if (j.x > LOGICAL_W - 40) j.x -= LOGICAL_W - 80;
    }

    // Update tracing sparks
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const sp = state.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) state.sparks.splice(i, 1);
    }
  }

  render(level, state, physics, nowSec) {
    this.buildLevelBackground(level);
    const ctx = this.ctx;
    const theme = level.theme;

    ctx.save();

    // Screen shake on collision/alarm
    if (state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Pre-rendered Reef Shelves & Zones
    ctx.drawImage(this.bgCache, 0, 0);

    // 2. Animated Underwater Light Rays
    this.drawLightRays(ctx, theme.rayColor, nowSec);

    // 2b. Distant Bioluminescent Jellyfish in Deep Reef (Level 4)
    if (level.id === 4) {
      this.drawBackgroundJellies(ctx, nowSec);
    }

    // 3. Swaying Bioluminescent Coral Flora
    this.drawFlora(ctx, nowSec);

    // 4. Ocean Current Ribbons (when active)
    if (level.currentsEnabled && state.currentVector.strength > 0) {
      this.drawCurrentStreams(ctx, state.currentVector, nowSec);
    }

    // 5. Restricted Zones & Stationary Coral Obstacles
    this.drawRestrictedZones(ctx, state.restrictedZones, nowSec);
    this.drawObstacles(ctx, state.obstacles, state.activeBlueprintIdx, nowSec);

    // 6. Miniature Blueprints & Giant Coral Wall Grooves
    this.drawBlueprints(ctx, state, theme, nowSec);

    // 7. Player Engraved Strokes on Giant Wall
    this.drawUserStrokes(ctx, state, theme);

    // 8. Moving Calcifying Tide Barriers
    this.drawBarriers(ctx, state.barriers, nowSec);

    // 9. Sound-Sensitive Sentries
    this.drawSentries(ctx, state.sentries, nowSec);

    // 10. Mechanical Pantograph Network
    this.drawPantograph(ctx, physics, state, theme, nowSec);

    // 11. Floating Plankton, Bubbles & Sparks
    this.drawParticles(ctx, state, theme, nowSec);

    // 12. Smooth Level Transition Veil
    if (state.transitionAlpha > 0.01) {
      ctx.fillStyle = `rgba(3, 12, 26, ${state.transitionAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    ctx.restore();
  }

  drawLightRays(ctx, rayColor, nowSec) {
    ctx.save();
    ctx.fillStyle = rayColor;
    for (let i = 0; i < 5; i++) {
      const baseX = 120 + i * 245 + Math.sin(nowSec * 0.35 + i) * 35;
      const topW = 55 + (i % 2) * 28;
      const botW = 145 + (i % 3) * 35;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.lineTo(baseX + topW, 0);
      ctx.lineTo(baseX + botW + 130, LOGICAL_H);
      ctx.lineTo(baseX - 40 + 130, LOGICAL_H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawBackgroundJellies(ctx, nowSec) {
    ctx.save();
    for (const j of this.bgJellies) {
      const pulse = 1 + Math.sin(nowSec * 2.4 + j.phase) * 0.12;
      const rx = j.r * pulse;
      const ry = j.r * 0.72 * (2 - pulse);
      ctx.fillStyle = 'rgba(157, 123, 255, 0.14)';
      ctx.strokeStyle = 'rgba(181, 148, 255, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(j.x, j.y, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(j.x + t * (rx * 0.45), j.y);
        ctx.quadraticCurveTo(
          j.x + t * (rx * 0.55) + Math.sin(nowSec * 3 + j.phase + t) * 6,
          j.y + j.r * 0.9,
          j.x + t * (rx * 0.35),
          j.y + j.r * 1.7
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawFlora(ctx, nowSec) {
    ctx.save();
    for (const f of this.flora) {
      const swayX = Math.sin(nowSec * 1.4 + f.sway) * 12;
      ctx.strokeStyle = `hsla(${f.hue}, 85%, 62%, 0.48)`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo(f.x + swayX * 0.5, f.y - f.h * 0.5, f.x + swayX, f.y - f.h);
      ctx.stroke();

      // Bioluminescent polyp bulb
      ctx.fillStyle = `hsla(${f.hue}, 95%, 72%, 0.72)`;
      ctx.beginPath();
      ctx.arc(f.x + swayX, f.y - f.h, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCurrentStreams(ctx, currentVec, nowSec) {
    ctx.save();
    const angle = Math.atan2(currentVec.y, currentVec.x);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.22)';
    ctx.lineWidth = 2;

    for (let i = 0; i < 8; i++) {
      const baseX = 160 + ((i * 145 + nowSec * currentVec.x * 3.2) % 980);
      const baseY = 120 + ((i * 97 + nowSec * currentVec.y * 3.2) % 480);
      const x = baseX < 140 ? baseX + 980 : baseX;
      const y = baseY < 90 ? baseY + 480 : baseY;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(0, Math.sin(nowSec * 4 + i) * 5, 24, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(17, -4);
      ctx.lineTo(25, 0);
      ctx.lineTo(17, 4);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawRestrictedZones(ctx, zones, nowSec) {
    if (!zones.length) return;
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 3.5);
    for (const rz of zones) {
      ctx.fillStyle = `rgba(255, 92, 132, ${0.12 + pulse * 0.08})`;
      ctx.strokeStyle = `rgba(255, 107, 139, ${0.55 + pulse * 0.25})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      this.roundRect(ctx, rz.x, rz.y, rz.w, rz.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255, 190, 205, 0.82)';
      ctx.font = '700 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RESTRICTED CORAL', rz.x + rz.w / 2, rz.y + rz.h / 2 + 4);
    }
    ctx.restore();
  }

  drawObstacles(ctx, obstacles, activeBpIdx, nowSec) {
    if (!obstacles.length) return;
    ctx.save();
    for (const obs of obstacles) {
      if (obs.activeOnBpIdx !== undefined && obs.activeOnBpIdx !== activeBpIdx) continue;
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 2.5 + obs.x);

      if (obs.kind === 'jellyfish') {
        // Warning collision boundary aura
        ctx.fillStyle = `rgba(181, 148, 255, ${0.12 + pulse * 0.08})`;
        ctx.strokeStyle = 'rgba(255, 133, 179, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing medusa bell dome
        const grad = ctx.createRadialGradient(obs.x - 5, obs.y - 8, 3, obs.x, obs.y, obs.r);
        grad.addColorStop(0, '#ffd6ff');
        grad.addColorStop(0.55, '#b565ff');
        grad.addColorStop(1, '#4c1d95');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#e5b8ff';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y + 3, obs.r * 0.88, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(obs.x, obs.y + 8, obs.x - obs.r * 0.88, obs.y + 3);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Trailing bioluminescent tentacles
        ctx.strokeStyle = 'rgba(232, 180, 255, 0.82)';
        ctx.lineWidth = 2;
        for (let k = -2; k <= 2; k++) {
          const sway = Math.sin(nowSec * 4.5 + k + obs.y * 0.03) * 5;
          ctx.beginPath();
          ctx.moveTo(obs.x + k * 7, obs.y + 4);
          ctx.quadraticCurveTo(obs.x + k * 8 + sway, obs.y + 15, obs.x + k * 6 - sway * 0.6, obs.y + obs.r - 1);
          ctx.stroke();
        }
        continue;
      }

      // Warning halo
      ctx.fillStyle = `rgba(255, 105, 145, ${0.14 + pulse * 0.08})`;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.r + 7, 0, Math.PI * 2);
      ctx.fill();

      // Coral spire body
      const grad = ctx.createRadialGradient(obs.x - 8, obs.y - 8, 4, obs.x, obs.y, obs.r);
      grad.addColorStop(0, '#ff8fb1');
      grad.addColorStop(0.7, '#b53467');
      grad.addColorStop(1, '#581637');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#ffadc6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const bumps = 9;
      for (let i = 0; i <= bumps * 2; i++) {
        const a = (i / (bumps * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? obs.r : obs.r * 0.84;
        const px = obs.x + Math.cos(a) * rad;
        const py = obs.y + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBlueprints(ctx, state, theme, nowSec) {
    ctx.save();
    state.blueprints.forEach((bp, idx) => {
      const isActive = idx === state.activeBlueprintIdx && !bp.completed;
      const isDone = bp.completed;

      // 1. Miniature Blueprint on Slate
      ctx.beginPath();
      bp.miniPoints.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = isDone
        ? 'rgba(46, 242, 168, 0.85)'
        : isActive
          ? theme.glowColor
          : 'rgba(135, 200, 235, 0.28)';
      ctx.lineWidth = isActive ? 3 : 2;
      if (!isDone) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Start marker on active miniature blueprint
      if (isActive && bp.miniPoints.length > 0) {
        const start = bp.miniPoints[0];
        const pulse = 5 + Math.sin(nowSec * 5) * 2;
        ctx.fillStyle = '#2ef2a8';
        ctx.beginPath();
        ctx.arc(start.x, start.y, pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Giant Coral Wall Target Groove
      const pts = bp.wallPoints;
      if (pts.length > 1) {
        // Carved stone trough background
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = isDone ? 'rgba(46, 242, 168, 0.25)' : 'rgba(5, 16, 30, 0.78)';
        ctx.lineWidth = bp.grooveRadius * 1.45;
        ctx.stroke();

        // Guide outline
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = isDone
          ? 'rgba(46, 242, 168, 0.8)'
          : isActive
            ? 'rgba(110, 235, 255, 0.36)'
            : 'rgba(120, 180, 220, 0.16)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Covered bioluminescent coral segments
        ctx.strokeStyle = isDone ? '#2ef2a8' : theme.glowColor;
        ctx.shadowColor = isDone ? '#2ef2a8' : theme.glowColor;
        ctx.shadowBlur = isDone ? 14 : 10;
        ctx.lineWidth = 9;
        ctx.beginPath();
        let drawing = false;
        for (let i = 0; i < pts.length; i++) {
          if (bp.covered[i]) {
            if (!drawing) {
              ctx.moveTo(pts[i].x, pts[i].y);
              drawing = true;
            } else {
              ctx.lineTo(pts[i].x, pts[i].y);
            }
          } else {
            drawing = false;
          }
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Next uncovered target beacon on active blueprint
        if (isActive) {
          const nextIdx = bp.covered.findIndex((c) => !c);
          if (nextIdx >= 0) {
            const targetPt = pts[nextIdx];
            const miniPt = bp.miniPoints[nextIdx];
            const beaconR = 7 + Math.sin(nowSec * 6) * 2.2;
            ctx.strokeStyle = 'rgba(255, 217, 102, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(targetPt.x, targetPt.y, beaconR, 0, Math.PI * 2);
            ctx.stroke();

            if (miniPt) {
              ctx.fillStyle = 'rgba(255, 217, 102, 0.8)';
              ctx.beginPath();
              ctx.arc(miniPt.x, miniPt.y, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    });
    ctx.restore();
  }

  drawUserStrokes(ctx, state, theme) {
    if (!state.userStrokes.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = 6;

    for (const stroke of state.userStrokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBarriers(ctx, barriers, nowSec) {
    if (!barriers.length) return;
    ctx.save();
    for (const bar of barriers) {
      const rx = bar.x - bar.w * 0.5;
      const ry = bar.y - bar.h * 0.5;

      // Guide track line
      ctx.strokeStyle = 'rgba(135, 225, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(bar.x, bar.baseY - bar.amp - bar.h * 0.45);
      ctx.lineTo(bar.x, bar.baseY + bar.amp + bar.h * 0.45);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crystalline calcifying tide barrier body
      const grad = ctx.createLinearGradient(rx, ry, rx + bar.w, ry + bar.h);
      grad.addColorStop(0, '#c8f8ff');
      grad.addColorStop(0.5, '#58c4dd');
      grad.addColorStop(1, '#e8fbff');
      ctx.fillStyle = grad;
      ctx.shadowColor = '#66e8ff';
      ctx.shadowBlur = 14;
      this.roundRect(ctx, rx, ry, bar.w, bar.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Animated calcification veins
      ctx.strokeStyle = 'rgba(8, 55, 82, 0.55)';
      ctx.lineWidth = 1.5;
      for (let y = ry + 18; y < ry + bar.h - 12; y += 22) {
        const shift = Math.sin(nowSec * 3 + y) * 3;
        ctx.beginPath();
        ctx.moveTo(rx + 4, y);
        ctx.lineTo(rx + bar.w - 4, y + shift);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawSentries(ctx, sentries, nowSec) {
    if (!sentries.length) return;
    ctx.save();
    for (const sen of sentries) {
      const alert = sen.alertFactor || 0;
      const ringColor = alert > 0.5 ? '255, 92, 118' : alert > 0.15 ? '255, 190, 77' : '56, 232, 255';

      // Expanding acoustic sonar listening rings
      for (let k = 0; k < 2; k++) {
        const phase = (nowSec * 0.75 + k * 0.5) % 1;
        const rad = sen.radius + phase * (sen.listenRadius - sen.radius);
        const alpha = (1 - phase) * (0.28 + alert * 0.35);
        ctx.strokeStyle = `rgba(${ringColor}, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sen.x, sen.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer static acoustic boundary
      ctx.strokeStyle = `rgba(${ringColor}, 0.22)`;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(sen.x, sen.y, sen.listenRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Sentry Nautilus / Lantern Guard Body
      const bob = Math.sin(nowSec * 4 + sen.phase) * 2;
      ctx.fillStyle = alert > 0.5 ? '#ff5978' : '#1b4965';
      ctx.strokeStyle = `rgb(${ringColor})`;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = `rgb(${ringColor})`;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(sen.x, sen.y + bob, sen.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Acoustic sensor fronds
      for (let side = -1; side <= 1; side += 2) {
        const wave = Math.sin(nowSec * 6 + side) * 5;
        ctx.strokeStyle = `rgb(${ringColor})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sen.x + side * (sen.radius - 2), sen.y + bob);
        ctx.quadraticCurveTo(
          sen.x + side * (sen.radius + 10),
          sen.y + bob - 8 + wave,
          sen.x + side * (sen.radius + 14),
          sen.y + bob + 6 + wave
        );
        ctx.stroke();
      }

      // Glowing sentry eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sen.x, sen.y + bob, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = alert > 0.5 ? '#ff2a55' : '#082032';
      ctx.beginPath();
      ctx.arc(sen.x, sen.y + bob, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPantograph(ctx, physics, state, theme, nowSec) {
    ctx.save();
    const invulnFlash = state.invulnTimer > 0 && Math.floor(nowSec * 16) % 2 === 0;
    if (invulnFlash) ctx.globalAlpha = 0.45;

    // 1. Draw Mechanical Rods
    for (const rod of physics.rods) {
      const isPrimary = rod.kind === 'primary';

      // Shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = isPrimary ? 11 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rod.a.x, rod.a.y + 4);
      ctx.lineTo(rod.b.x, rod.b.y + 4);
      ctx.stroke();

      // Metallic coral-brass body
      ctx.strokeStyle = isPrimary ? '#3b6d8c' : '#2a516c';
      ctx.lineWidth = isPrimary ? 8 : 5;
      ctx.beginPath();
      ctx.moveTo(rod.a.x, rod.a.y);
      ctx.lineTo(rod.b.x, rod.b.y);
      ctx.stroke();

      // Bioluminescent inner fluid conduit
      ctx.strokeStyle = isPrimary ? theme.glowColor : '#80f5ff';
      ctx.lineWidth = isPrimary ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(rod.a.x, rod.a.y);
      ctx.lineTo(rod.b.x, rod.b.y);
      ctx.stroke();
    }

    // 2. Subtle collinear similarity line O -> P -> Q (reinforces true pantograph alignment)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(physics.anchor.x, physics.anchor.y);
    ctx.lineTo(physics.tip.x, physics.tip.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Draw Joints, Collars, Stylus & Engraver Tip
    for (const j of physics.joints) {
      if (j.type === 'anchor') {
        ctx.fillStyle = '#ffd966';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(j.x, j.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (j.type === 'node' || j.type === 'coupler') {
        ctx.fillStyle = '#0c2c4a';
        ctx.strokeStyle = theme.glowColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(j.x, j.y, j.type === 'node' ? 9 : 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.arc(j.x, j.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (j.type === 'collar') {
        ctx.fillStyle = '#ffb84d';
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(j.x, j.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (j.type === 'stylus') {
        // Player's Input Stylus on Miniature Slate
        ctx.fillStyle = state.penDown ? '#2ef2a8' : '#38e8ff';
        ctx.shadowColor = state.penDown ? '#2ef2a8' : '#38e8ff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(j.x, j.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (j.type === 'tip') {
        // Giant Wall Output Coral Engraver Tip
        const activeBp = state.blueprints[state.activeBlueprintIdx];
        const scaleMatched = activeBp && Math.abs(physics.scale - activeBp.targetScale) <= 0.06;
        const pulse = state.penDown ? 13 + Math.sin(nowSec * 16) * 2 : 9;
        ctx.fillStyle = state.penDown ? 'rgba(46, 242, 168, 0.25)' : 'rgba(56, 232, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(j.x, j.y, pulse, 0, Math.PI * 2);
        ctx.fill();

        if (scaleMatched) {
          ctx.strokeStyle = 'rgba(46, 242, 168, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(j.x, j.y, pulse + 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = state.penDown ? '#2ef2a8' : '#ffffff';
        ctx.shadowColor = state.penDown ? '#2ef2a8' : theme.glowColor;
        ctx.shadowBlur = state.penDown ? 18 : 8;
        ctx.beginPath();
        ctx.arc(j.x, j.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    ctx.restore();
  }

  drawParticles(ctx, state, theme, nowSec) {
    ctx.save();
    // Plankton
    for (const p of this.plankton) {
      const a = 0.25 + 0.25 * Math.sin(nowSec * 2 + p.phase);
      ctx.fillStyle = `rgba(130, 248, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bubbles
    ctx.strokeStyle = 'rgba(200, 245, 255, 0.42)';
    ctx.lineWidth = 1.2;
    for (const b of this.bubbles) {
      ctx.fillStyle = 'rgba(120, 230, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tracing sparks
    for (const sp of state.sparks) {
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

  Object.assign(CP, {
    LOGICAL_W,
    LOGICAL_H,
    ReefRenderer,
  });
})(window.CoralPantograph = window.CoralPantograph || {});
