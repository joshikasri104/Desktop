((CP) => {
  'use strict';

  /**
   * Consistent 2D collision detection, sentry acoustic sensing, and blueprint tracing accuracy.
   */

  function distPointToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projY = ay + t * vy;
  return Math.hypot(px - projX, py - projY);
}

// Liang-Barsky segment vs axis-aligned rectangle intersection
function segmentIntersectsRect(ax, ay, bx, by, rx, ry, rw, rh) {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dy = by - ay;

  const checks = [
    [-dx, ax - rx],
    [dx, rx + rw - ax],
    [-dy, ay - ry],
    [dy, ry + rh - ay],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function checkHazardCollisions(physics, state, activeBpIdx) {
  const rodPad = 5;

  // 1. Moving Calcifying Tide Barriers (rect centered at bar.x, bar.y)
  for (const bar of state.barriers) {
    const rx = bar.x - bar.w * 0.5 - rodPad;
    const ry = bar.y - bar.h * 0.5 - rodPad;
    const rw = bar.w + rodPad * 2;
    const rh = bar.h + rodPad * 2;

    for (const rod of physics.hazardRods) {
      if (segmentIntersectsRect(rod.a.x, rod.a.y, rod.b.x, rod.b.y, rx, ry, rw, rh)) {
        return { hit: true, type: 'barrier', label: 'Calcifying Tide Barrier' };
      }
    }
  }

  // 2. Stationary Coral Obstacles (circles)
  for (const obs of state.obstacles) {
    if (obs.activeOnBpIdx !== undefined && obs.activeOnBpIdx !== activeBpIdx) {
      continue;
    }
    for (const rod of physics.hazardRods) {
      const d = distPointToSegment(obs.x, obs.y, rod.a.x, rod.a.y, rod.b.x, rod.b.y);
      if (d < obs.r + rodPad) {
        return { hit: true, type: 'obstacle', label: obs.label || 'Coral Obstacle' };
      }
    }
  }

  // 3. Restricted Movement Zones (rect x,y,w,h)
  for (const rz of state.restrictedZones) {
    for (const rod of physics.hazardRods) {
      if (segmentIntersectsRect(rod.a.x, rod.a.y, rod.b.x, rod.b.y, rz.x, rz.y, rz.w, rz.h)) {
        return { hit: true, type: 'restricted', label: rz.label || 'Restricted Zone' };
      }
    }
  }

  return { hit: false, type: null, label: '' };
}

function evaluateTracingStep(tip, prevTip, activeBp, penDown, state) {
  if (!activeBp || activeBp.completed) {
    return { inGroove: true, newlyCovered: 0 };
  }

  const pts = activeBp.wallPoints;
  const r = activeBp.grooveRadius;

  // Find closest distance from current tip to target groove
  let minDist = Infinity;
  let newlyCovered = 0;

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const d = Math.hypot(tip.x - p.x, tip.y - p.y);
    if (d < minDist) minDist = d;

    if (penDown && !activeBp.covered[i]) {
      // Check segment between prevTip and tip so fast strokes don't skip points
      const segD = distPointToSegment(p.x, p.y, prevTip.x, prevTip.y, tip.x, tip.y);
      if (segD <= r) {
        activeBp.covered[i] = true;
        newlyCovered++;
      }
    }
  }

  const inGroove = minDist <= r * 1.05;

  if (penDown) {
    const moveDist = Math.hypot(tip.x - prevTip.x, tip.y - prevTip.y);
    if (moveDist > 1.2) {
      state.totalStrokeSamples += 1;
      if (inGroove) {
        state.inGrooveHits += 1;
      }
    }
  }

  // Update completion percentage for this blueprint
  let coveredCount = 0;
  for (let i = 0; i < activeBp.covered.length; i++) {
    if (activeBp.covered[i]) coveredCount++;
  }
  activeBp.completion = (coveredCount / activeBp.covered.length) * 100;

  // Snap complete at >= 94% so players don't hunt for 1 tiny stray pixel
  if (activeBp.completion >= 94) {
    activeBp.covered.fill(true);
    activeBp.completion = 100;
    activeBp.completed = true;
  }

  return { inGroove, newlyCovered, minDist };
}

function updateNoiseLevel(dt, physics, state, inGroove, noiseEnabled) {
  if (!noiseEnabled) {
    state.noise = 0;
    return false;
  }

  // Measure proximity of pantograph rods & tip to patrolling sentries
  let maxProximityFactor = 0;
  let coreBrushDetected = false;
  for (const sen of state.sentries) {
    let minRodDist = Infinity;
    for (const rod of physics.hazardRods) {
      const d = distPointToSegment(sen.x, sen.y, rod.a.x, rod.a.y, rod.b.x, rod.b.y);
      if (d < minRodDist) minRodDist = d;
    }
    if (minRodDist < sen.listenRadius) {
      const factor = 1 - minRodDist / sen.listenRadius;
      if (factor > maxProximityFactor) maxProximityFactor = factor;
    }
    if (minRodDist < sen.radius + 10 && physics.speed > 18) {
      coreBrushDetected = true;
    }
    sen.alertFactor = minRodDist < sen.listenRadius ? 1 - minRodDist / sen.listenRadius : 0;
  }

  // Noise increases with fast movement near sentries or scraping coral off-path
  const speedExcess = Math.max(0, physics.speed - 48) / 140;
  let noiseRate = -18; // natural quiet decay

  if (physics.speed > 48) {
    noiseRate += speedExcess * (14 + maxProximityFactor * 46);
  }
  if (state.penDown && !inGroove && physics.speed > 12) {
    noiseRate += 26 + maxProximityFactor * 26;
  }
  if (maxProximityFactor > 0.65 && physics.speed > 20) {
    noiseRate += 16 * maxProximityFactor;
  }
  if (coreBrushDetected) {
    noiseRate += 48;
  }

  state.noise = Math.max(0, Math.min(100, state.noise + noiseRate * dt));
  return state.noise >= 100;
}

  Object.assign(CP, {
    distPointToSegment,
    segmentIntersectsRect,
    checkHazardCollisions,
    evaluateTracingStep,
    updateNoiseLevel,
  });
})(window.CoralPantograph = window.CoralPantograph || {});
