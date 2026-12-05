((CP) => {
  'use strict';

  const { ANCHOR, SLATE_BOUNDS } = CP;

  /**
   * Exact 2D inverse kinematics and pantograph linkage solver (2-node and 3-node).
   */

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function solveTwoLinkIK(p0, p2, len1, len2, bendDir = -1) {
  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  const rawD = Math.hypot(dx, dy);
  const minD = Math.abs(len1 - len2) + 4;
  const maxD = len1 + len2 - 4;
  const d = clamp(rawD, minD, maxD);

  const ux = rawD > 1e-5 ? dx / rawD : 1;
  const uy = rawD > 1e-5 ? dy / rawD : 0;

  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Perpendicular unit vector
  const px = -uy * bendDir;
  const py = ux * bendDir;

  return {
    x: p0.x + len1 * (ux * cosA + px * sinA),
    y: p0.y + len1 * (uy * cosA + py * sinA),
  };
}

class PantographPhysics {
  constructor() {
    this.anchor = { ...ANCHOR };
    this.stylus = { x: 265, y: 360 };
    this.prevStylus = { x: 265, y: 360 };
    this.stylusVel = { x: 0, y: 0 };
    this.scale = 3.6;
    this.elbowFlex = 0;
    this.mode = '2-node';
    this.tip = { x: 800, y: 360 };
    this.prevTip = { x: 800, y: 360 };
    this.speed = 0;
    this.joints = [];
    this.rods = [];
    this.hazardRods = []; // Rods that extend across walkway & wall for collision checks
    this.solveLinkage();
  }

  reset(level) {
    this.mode = level.linkageMode === '3-node' ? '3-node' : '2-node';
    this.scale = level.initialScale || 3.6;
    this.elbowFlex = level.initialFlex || 0;
    const firstBp = level.blueprints[0];
    const startPt = firstBp?.offsets?.[0]
      ? {
          x: firstBp.center.x + firstBp.offsets[0].x,
          y: firstBp.center.y + firstBp.offsets[0].y,
        }
      : { x: 265, y: 360 };

    this.stylus = { ...startPt };
    this.prevStylus = { ...startPt };
    this.stylusVel = { x: 0, y: 0 };
    this.solveLinkage();
    this.prevTip = { ...this.tip };
    this.speed = 0;
  }

  setMode(mode) {
    this.mode = mode === '3-node' ? '3-node' : '2-node';
    this.solveLinkage();
  }

  setScale(nextScale) {
    this.scale = clamp(Math.round(nextScale * 20) / 20, 3.0, 4.4);
    this.enforceBounds();
    this.solveLinkage();
  }

  setElbowFlex(nextFlex) {
    this.elbowFlex = clamp(Math.round(nextFlex * 50) / 50, -0.55, 0.55);
    this.solveLinkage();
  }

  enforceBounds() {
    this.stylus.x = clamp(this.stylus.x, SLATE_BOUNDS.x + 12, SLATE_BOUNDS.x + SLATE_BOUNDS.w - 12);
    this.stylus.y = clamp(this.stylus.y, SLATE_BOUNDS.y + 12, SLATE_BOUNDS.y + SLATE_BOUNDS.h - 12);

    // Ensure output tip Q stays within physical reach of the pantograph rods
    const maxReach = this.mode === '3-node' ? 1160 : 1200;
    const qx = this.anchor.x + this.scale * (this.stylus.x - this.anchor.x);
    const qy = this.anchor.y + this.scale * (this.stylus.y - this.anchor.y);
    const dx = qx - this.anchor.x;
    const dy = qy - this.anchor.y;
    const dist = Math.hypot(dx, dy);

    if (dist > maxReach) {
      const ratio = maxReach / dist;
      const clampedQx = this.anchor.x + dx * ratio;
      const clampedQy = this.anchor.y + dy * ratio;
      this.stylus.x = this.anchor.x + (clampedQx - this.anchor.x) / this.scale;
      this.stylus.y = this.anchor.y + (clampedQy - this.anchor.y) / this.scale;
    }
  }

  step(dt, inputControl, currentVec) {
    this.prevStylus = { ...this.stylus };
    this.prevTip = { ...this.tip };

    // Apply pointer attraction OR directional keyboard/touch velocity
    if (inputControl.pointerActive && inputControl.pointerTarget) {
      const dx = inputControl.pointerTarget.x - this.stylus.x;
      const dy = inputControl.pointerTarget.y - this.stylus.y;
      const followGain = 14;
      this.stylusVel.x = clamp(dx * followGain, -290, 290);
      this.stylusVel.y = clamp(dy * followGain, -290, 290);
    } else {
      const moveSpeed = 165;
      const targetVx = inputControl.moveX * moveSpeed;
      const targetVy = inputControl.moveY * moveSpeed;
      const accel = Math.min(1, dt * 14);
      this.stylusVel.x += (targetVx - this.stylusVel.x) * accel;
      this.stylusVel.y += (targetVy - this.stylusVel.y) * accel;
    }

    // Apply ocean current disturbance (reduced slightly while actively gripping with pointer)
    const currentScale = inputControl.pointerActive ? 0.55 : 1.0;
    const driftX = (currentVec?.x || 0) * currentScale;
    const driftY = (currentVec?.y || 0) * currentScale;

    this.stylus.x += (this.stylusVel.x + driftX) * dt;
    this.stylus.y += (this.stylusVel.y + driftY) * dt;

    this.enforceBounds();
    this.solveLinkage();

    const actualDx = this.stylus.x - this.prevStylus.x;
    const actualDy = this.stylus.y - this.prevStylus.y;
    this.speed = dt > 1e-5 ? Math.hypot(actualDx, actualDy) / dt : 0;
  }

  solveLinkage() {
    const O = this.anchor;
    const P = this.stylus;
    const s = this.scale;
    const Q = {
      x: O.x + s * (P.x - O.x),
      y: O.y + s * (P.y - O.y),
    };
    this.tip = Q;

    if (this.mode === '3-node') {
      this.solveThreeNode(O, P, Q, s);
    } else {
      this.solveTwoNode(O, P, Q, s);
    }
  }

  solveTwoNode(O, P, Q, s) {
    const bayArm = 310;
    const M = {
      x: (O.x + Q.x) * 0.5,
      y: (O.y + Q.y) * 0.5,
    };

    // Bay 1 arches upward (-1), Bay 2 arches downward (+1) for balanced scissor symmetry
    const A1 = solveTwoLinkIK(O, M, bayArm, bayArm, -1);
    const A2 = solveTwoLinkIK(M, Q, bayArm, bayArm, 1);

    // Exact parallelogram scaling carriage inside Bay 1: k = 2 / s
    const k = clamp(2 / s, 0.25, 0.85);
    const B = {
      x: O.x + k * (A1.x - O.x),
      y: O.y + k * (A1.y - O.y),
    };
    const D = {
      x: A1.x + k * (M.x - A1.x),
      y: A1.y + k * (M.y - A1.y),
    };

    this.joints = [
      { ...O, type: 'anchor', label: 'Anchor' },
      { ...A1, type: 'node', label: 'Node 1' },
      { ...M, type: 'coupler', label: 'Coupler' },
      { ...A2, type: 'node', label: 'Node 2' },
      { ...B, type: 'collar', label: 'Collar B' },
      { ...D, type: 'collar', label: 'Collar D' },
      { ...P, type: 'stylus', label: 'Stylus' },
      { ...Q, type: 'tip', label: 'Engraver' },
    ];

    this.rods = [
      { a: O, b: A1, kind: 'primary' },
      { a: A1, b: M, kind: 'primary' },
      { a: M, b: A2, kind: 'primary' },
      { a: A2, b: Q, kind: 'primary' },
      { a: B, b: P, kind: 'inner' },
      { a: D, b: P, kind: 'inner' },
    ];

    // Walkway/wall collision segments
    this.hazardRods = [
      { a: A1, b: M },
      { a: M, b: A2 },
      { a: A2, b: Q },
    ];
  }

  solveThreeNode(O, P, Q, s) {
    const dx = Q.x - O.x;
    const dy = Q.y - O.y;
    const d = Math.max(120, Math.hypot(dx, dy));
    const baseAngle = Math.atan2(dy, dx);

    // Telescoping atoll-hydraulic coral segments keep the 3-node arch compact and navigable
    const segLen = clamp(d * 0.358, 240, 420);
    const L1 = segLen;
    const L2 = segLen;
    const L3 = segLen;

    // Clamp flex angle to mechanically valid triangle range
    const maxReach23 = L2 + L3 - 8;
    const cosMax = clamp((L1 * L1 + d * d - maxReach23 * maxReach23) / (2 * L1 * d), -1, 1);
    const phiMax = Math.acos(cosMax);
    const phi = clamp(this.elbowFlex, -phiMax, phiMax);

    const J1 = {
      x: O.x + L1 * Math.cos(baseAngle + phi),
      y: O.y + L1 * Math.sin(baseAngle + phi),
    };

    const bendDir = phi >= 0 ? 1 : -1;
    const J2 = solveTwoLinkIK(J1, Q, L2, L3, bendDir);

    // Inner proportional 3-stage pantograph chain (k = 1 / s)
    const k = clamp(1 / s, 0.18, 0.45);
    const B1 = {
      x: O.x + k * (J1.x - O.x),
      y: O.y + k * (J1.y - O.y),
    };
    const B2 = {
      x: O.x + k * (J2.x - O.x),
      y: O.y + k * (J2.y - O.y),
    };
    const D1 = {
      x: J1.x + k * (J2.x - J1.x),
      y: J1.y + k * (J2.y - J1.y),
    };

    this.joints = [
      { ...O, type: 'anchor', label: 'Anchor' },
      { ...J1, type: 'node', label: 'Node 1' },
      { ...J2, type: 'node', label: 'Node 2' },
      { ...B1, type: 'collar', label: 'Collar 1' },
      { ...B2, type: 'node', label: 'Node 3' },
      { ...D1, type: 'collar', label: 'Collar 2' },
      { ...P, type: 'stylus', label: 'Stylus' },
      { ...Q, type: 'tip', label: 'Engraver' },
    ];

    this.rods = [
      { a: O, b: J1, kind: 'primary' },
      { a: J1, b: J2, kind: 'primary' },
      { a: J2, b: Q, kind: 'primary' },
      { a: B1, b: B2, kind: 'inner' },
      { a: B2, b: P, kind: 'inner' },
      { a: B2, b: D1, kind: 'strut' },
    ];

    this.hazardRods = [
      { a: O, b: J1 },
      { a: J1, b: J2 },
      { a: J2, b: Q },
    ];
  }
}

  CP.PantographPhysics = PantographPhysics;
})(window.CoralPantograph = window.CoralPantograph || {});
