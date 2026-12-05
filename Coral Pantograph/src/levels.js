((CP) => {
  'use strict';

  /**
   * Level definitions, procedural blueprint curves, hazards, and reef themes.
   */

  const ANCHOR = { x: 68, y: 360 };
  const SLATE_BOUNDS = { x: 185, y: 205, w: 190, h: 310 };
  const WALL_BOUNDS = { x: 700, y: 78, w: 520, h: 564 };

function samplePolyline(rawPoints, step = 10) {
  if (rawPoints.length < 2) return rawPoints.slice();
  const sampled = [rawPoints[0]];
  let accum = 0;

  for (let i = 1; i < rawPoints.length; i++) {
    const a = rawPoints[i - 1];
    const b = rawPoints[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 1e-4) continue;

    let dist = step - accum;
    while (dist <= segLen) {
      const t = dist / segLen;
      sampled.push({ x: a.x + dx * t, y: a.y + dy * t });
      dist += step;
    }
    accum = segLen - (dist - step);
  }

  const last = rawPoints[rawPoints.length - 1];
  const tail = sampled[sampled.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 3) {
    sampled.push({ x: last.x, y: last.y });
  }
  return sampled;
}

function makeSpiralArch() {
  const pts = [];
  // Graceful reef wave into spiral curl
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = -38 + t * 76;
    const y = 32 - Math.sin(t * Math.PI) * 58 + Math.sin(t * Math.PI * 2) * 10;
    pts.push({ x, y });
  }
  // Return lower coral flourish
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const a = t * Math.PI * 1.35;
    const r = 24 * (1 - t * 0.55);
    pts.push({
      x: 38 - 18 + Math.cos(a) * r,
      y: 32 - Math.sin(a) * r * 0.85,
    });
  }
  return samplePolyline(pts, 4.2);
}

function makeNautilusCrest() {
  const pts = [];
  const turns = 1.65;
  const steps = 46;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = -Math.PI * 0.75 + t * Math.PI * 2 * turns;
    const radius = 10 + t * 34;
    pts.push({
      x: Math.cos(angle) * radius * 0.92,
      y: Math.sin(angle) * radius * 1.12,
    });
  }
  return samplePolyline(pts, 4.2);
}

function makeCoralMandala() {
  const pts = [];
  // Crisp geometric 6-point coral star
  const spikes = 6;
  for (let i = 0; i <= spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 40 : 19;
    pts.push({ x: Math.cos(a) * r * 0.88, y: Math.sin(a) * r * 1.08 });
  }
  return samplePolyline(pts, 4.0);
}

function makeAbyssalJelly() {
  const pts = [];
  // Dome
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    pts.push({ x: Math.cos(a) * 32, y: -4 + Math.sin(a) * 24 });
  }
  // Tentacle wave back across
  pts.push({ x: 24, y: 12 }, { x: 14, y: 26 }, { x: 4, y: 10 }, { x: -8, y: 27 }, { x: -20, y: 11 }, { x: -32, y: -4 });
  return samplePolyline(pts, 3.8);
}

function makeTridentCrest() {
  const pts = [
    { x: -30, y: 18 },
    { x: -30, y: -18 },
    { x: -12, y: -6 },
    { x: 0, y: -28 },
    { x: 12, y: -6 },
    { x: 30, y: -18 },
    { x: 30, y: 18 },
    { x: 0, y: 26 },
    { x: -30, y: 18 },
  ];
  return samplePolyline(pts, 3.8);
}

function makeSunGate() {
  const pts = [
    { x: -28, y: 20 },
    { x: -28, y: -6 },
    { x: -14, y: -24 },
    { x: 14, y: -24 },
    { x: 28, y: -6 },
    { x: 28, y: 20 },
    { x: 10, y: 20 },
    { x: 0, y: -2 },
    { x: -10, y: 20 },
  ];
  return samplePolyline(pts, 3.8);
}

function makeTidalSeal() {
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = -28 + t * 56;
    const y = Math.sin(t * Math.PI * 2.5) * 18;
    pts.push({ x, y });
  }
  pts.push({ x: 16, y: -22 }, { x: -16, y: -22 }, { x: -28, y: 0 });
  return samplePolyline(pts, 3.8);
}

function makePalaceHeart() {
  const pts = [];
  const vertices = 8;
  for (let i = 0; i <= vertices; i++) {
    const a = (i / vertices) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 30 : 18;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 1.1 });
  }
  // Inner diamond flourish
  pts.push({ x: 0, y: -14 }, { x: 14, y: 0 }, { x: 0, y: 14 }, { x: -14, y: 0 }, { x: 0, y: -14 });
  return samplePolyline(pts, 3.8);
}

function buildBlueprintRuntime(bpDef) {
  const miniPoints = bpDef.offsets.map((p) => ({
    x: bpDef.center.x + p.x,
    y: bpDef.center.y + p.y,
  }));
  const wallPoints = miniPoints.map((p) => ({
    x: ANCHOR.x + bpDef.targetScale * (p.x - ANCHOR.x),
    y: ANCHOR.y + bpDef.targetScale * (p.y - ANCHOR.y),
  }));

  return {
    id: bpDef.id,
    name: bpDef.name,
    center: { ...bpDef.center },
    targetScale: bpDef.targetScale,
    grooveRadius: bpDef.grooveRadius || 24,
    linkageMode: bpDef.linkageMode || null, // optional per-blueprint override (Level 5)
    miniPoints,
    wallPoints,
    covered: new Array(wallPoints.length).fill(false),
    completion: 0,
    completed: false,
  };
}

const LEVELS = [
  {
    id: 1,
    name: 'Reef Awakening',
    subtitle: 'Sunlit Bioluminescent Shallows',
    description:
      'Calibrate your two-node pantograph scale and trace the sacred reef wave from the drafting slate onto the glowing coral wall.',
    tags: ['2-Node Linkage', 'Scale Calibration', 'Peaceful Reef'],
    timeLimit: 110,
    linkageMode: '2-node',
    initialScale: 3.4,
    initialFlex: 0,
    noiseEnabled: false,
    currentsEnabled: false,
    hint: 'Set Scale to 3.70× (Q/E or slider). Hover over the slate to align, then Hold Left-Click or Space to engrave!',
    theme: {
      bgTop: '#062647',
      bgMid: '#041730',
      bgBottom: '#020b18',
      rayColor: 'rgba(84, 240, 255, 0.08)',
      coralPrimary: '#1ee6d6',
      coralSecondary: '#4ea8ff',
      glowColor: '#38e8ff',
    },
    blueprints: [
      {
        id: 'bp-1-1',
        name: 'Tidal Wave Arch',
        center: { x: 286, y: 360 },
        targetScale: 3.7,
        grooveRadius: 26,
        offsets: makeSpiralArch(),
      },
    ],
    barriers: [],
    sentries: [],
    obstacles: [],
    restrictedZones: [],
    currents: [],
  },

  {
    id: 2,
    name: 'Tidal Watch',
    subtitle: 'Calcifying Gates & Acoustic Patrol',
    description:
      'Moving calcifying tide barriers sweep the central walkway while a sound-sensitive sentry listens. Move steadily, watch the barrier windows, and keep noise low.',
    tags: ['Moving Tide Barriers', 'Sound Sentry', 'Noise Meter', 'Tighter Timer'],
    timeLimit: 85,
    linkageMode: '2-node',
    initialScale: 3.45,
    initialFlex: 0,
    noiseEnabled: true,
    currentsEnabled: false,
    hint: 'Move slowly past the sentry to keep Noise below 100%, and pull back your rods before calcifying gates close!',
    theme: {
      bgTop: '#052238',
      bgMid: '#031324',
      bgBottom: '#020812',
      rayColor: 'rgba(46, 242, 168, 0.075)',
      coralPrimary: '#2ef2a8',
      coralSecondary: '#20b6ff',
      glowColor: '#2ef2a8',
    },
    blueprints: [
      {
        id: 'bp-2-1',
        name: 'Nautilus Crest',
        center: { x: 288, y: 360 },
        targetScale: 3.85,
        grooveRadius: 24,
        offsets: makeNautilusCrest(),
      },
    ],
    barriers: [
      {
        id: 'bar-2-1',
        x: 472,
        baseY: 255,
        w: 22,
        h: 135,
        axis: 'y',
        amp: 95,
        speed: 0.95,
        phase: 0,
      },
      {
        id: 'bar-2-2',
        x: 615,
        baseY: 465,
        w: 22,
        h: 135,
        axis: 'y',
        amp: 95,
        speed: 0.95,
        phase: Math.PI,
      },
    ],
    sentries: [
      {
        id: 'sen-2-1',
        name: 'Nautilus Watcher',
        x: 542,
        baseY: 360,
        ampX: 0,
        ampY: 165,
        speed: 0.72,
        phase: 0,
        radius: 22,
        listenRadius: 155,
      },
    ],
    obstacles: [],
    restrictedZones: [],
    currents: [],
  },

  {
    id: 3,
    name: 'Coral Maze',
    subtitle: 'Three-Node Articulation & Restricted Reefs',
    description:
      'Command the three-node articulated pantograph. Flex your mechanical elbow around stationary coral spires and restricted zones to carve a razor-sharp geometric mandala.',
    tags: ['3-Node Pantograph', 'Coral Obstacles', 'Restricted Zones', 'Narrow Grooves'],
    timeLimit: 110,
    linkageMode: '3-node',
    initialScale: 3.5,
    initialFlex: -0.34,
    noiseEnabled: false,
    currentsEnabled: false,
    hint: 'Use Z/X (or Elbow Flex slider) to bend the 3-node linkage ABOVE or BELOW the central coral barriers!',
    theme: {
      bgTop: '#0d1a3d',
      bgMid: '#070f28',
      bgBottom: '#030612',
      rayColor: 'rgba(130, 170, 255, 0.08)',
      coralPrimary: '#ff70a6',
      coralSecondary: '#5ce1e6',
      glowColor: '#ff85b3',
    },
    blueprints: [
      {
        id: 'bp-3-1',
        name: 'Atoll Star Mandala',
        center: { x: 290, y: 360 },
        targetScale: 3.8,
        grooveRadius: 20,
        offsets: makeCoralMandala(),
      },
    ],
    barriers: [],
    sentries: [],
    obstacles: [
      { id: 'obs-3-1', x: 438, y: 360, r: 42, label: 'Staghorn Spire' },
      { id: 'obs-3-2', x: 595, y: 360, r: 38, label: 'Brain Coral Cluster' },
    ],
    restrictedZones: [
      { id: 'rz-3-1', x: 455, y: 72, w: 140, h: 46, label: 'Fragile Polyp Shelf' },
      { id: 'rz-3-2', x: 455, y: 602, w: 140, h: 46, label: 'Fragile Polyp Shelf' },
    ],
    currents: [],
  },

  {
    id: 4,
    name: 'Echoes of the Deep',
    subtitle: 'Shifting Currents & Twin Abyssal Sentries',
    description:
      'Deep underwater currents tug at your linkage while glowing jellyfish drift and two sentries patrol staggered lanes. Complete both abyssal blueprints at different calibration scales.',
    tags: ['2 Blueprints', '2 Sentries', 'Moving Jellyfish', 'Shifting Currents'],
    timeLimit: 125,
    linkageMode: '3-node',
    initialScale: 3.55,
    initialFlex: -0.34,
    noiseEnabled: true,
    currentsEnabled: true,
    hint: 'Counter-steer against shifting currents, flex past the drifting Medusa, and pause movement when sentries glide close!',
    theme: {
      bgTop: '#070b2b',
      bgMid: '#04061a',
      bgBottom: '#01020a',
      rayColor: 'rgba(155, 110, 255, 0.075)',
      coralPrimary: '#9d7bff',
      coralSecondary: '#38e8ff',
      glowColor: '#b594ff',
    },
    blueprints: [
      {
        id: 'bp-4-1',
        name: 'Abyssal Jellybell',
        center: { x: 284, y: 315 },
        targetScale: 3.55,
        grooveRadius: 23,
        offsets: makeAbyssalJelly(),
      },
      {
        id: 'bp-4-2',
        name: 'Twin Trident Crest',
        center: { x: 286, y: 396 },
        targetScale: 4.0,
        grooveRadius: 23,
        offsets: makeTridentCrest(),
      },
    ],
    barriers: [],
    sentries: [
      {
        id: 'sen-4-1',
        name: 'Abyssal Listener',
        x: 472,
        baseY: 360,
        ampX: 0,
        ampY: 165,
        speed: 0.78,
        phase: 0,
        radius: 21,
        listenRadius: 145,
      },
      {
        id: 'sen-4-2',
        name: 'Deep Stalker',
        x: 618,
        baseY: 360,
        ampX: 0,
        ampY: 165,
        speed: 0.85,
        phase: Math.PI,
        radius: 21,
        listenRadius: 145,
      },
    ],
    obstacles: [
      {
        id: 'obs-4-1',
        kind: 'jellyfish',
        x: 545,
        y: 360,
        baseX: 545,
        baseY: 360,
        ampX: 0,
        ampY: 130,
        speed: 0.68,
        phase: 1.0,
        r: 26,
        label: 'Abyssal Medusa',
      },
    ],
    restrictedZones: [],
    currents: [
      { vx: 22, vy: -14, label: 'NE Drift', duration: 8 },
      { vx: -18, vy: 20, label: 'SW Undertow', duration: 8 },
      { vx: 12, vy: 24, label: 'SE Surge', duration: 7 },
      { vx: -20, vy: -16, label: 'NW Backwash', duration: 8 },
    ],
  },

  {
    id: 5,
    name: 'The Living Atoll',
    subtitle: 'Ancient Bioluminescent Coral Palace',
    description:
      'Master every discipline at the heart of the ancient coral palace: weave two-node and three-node linkages across moving tide gates, listening sentries, and palace currents.',
    tags: ['2-Node + 3-Node', '3 Blueprints', 'Tide Barriers', 'Sentries & Currents'],
    timeLimit: 155,
    linkageMode: '2-node',
    initialScale: 3.55,
    initialFlex: -0.36,
    noiseEnabled: true,
    currentsEnabled: true,
    hint: 'Blueprints 1 & 2 use 2-Node precision; Blueprint 3 unlocks 3-Node Articulation (Z/X) to arch past the Palace Pillar!',
    theme: {
      bgTop: '#07242c',
      bgMid: '#03131b',
      bgBottom: '#01070c',
      rayColor: 'rgba(255, 217, 102, 0.08)',
      coralPrimary: '#ffd966',
      coralSecondary: '#2ef2a8',
      glowColor: '#ffe07a',
    },
    blueprints: [
      {
        id: 'bp-5-1',
        name: 'Sun-Gate Crest',
        center: { x: 280, y: 318 },
        targetScale: 3.55,
        grooveRadius: 23,
        linkageMode: '2-node',
        offsets: makeSunGate(),
      },
      {
        id: 'bp-5-2',
        name: 'Tidal Seal',
        center: { x: 288, y: 402 },
        targetScale: 4.0,
        grooveRadius: 23,
        linkageMode: '2-node',
        offsets: makeTidalSeal(),
      },
      {
        id: 'bp-5-3',
        name: 'Heart of the Atoll',
        center: { x: 298, y: 360 },
        targetScale: 3.8,
        grooveRadius: 22,
        linkageMode: '3-node',
        offsets: makePalaceHeart(),
      },
    ],
    barriers: [
      {
        id: 'bar-5-1',
        x: 455,
        baseY: 205,
        w: 22,
        h: 135,
        axis: 'y',
        amp: 115,
        speed: 1.1,
        phase: 0.4,
      },
      {
        id: 'bar-5-2',
        x: 632,
        baseY: 515,
        w: 22,
        h: 135,
        axis: 'y',
        amp: 115,
        speed: 1.1,
        phase: 3.5,
      },
    ],
    sentries: [
      {
        id: 'sen-5-1',
        name: 'Palace Warden',
        x: 545,
        baseY: 360,
        ampX: 0,
        ampY: 165,
        speed: 0.82,
        phase: 0.8,
        radius: 22,
        listenRadius: 145,
      },
    ],
    obstacles: [
      { id: 'obs-5-1', x: 545, y: 360, r: 34, label: 'Ancient Palace Pillar', activeOnBpIdx: 2 },
    ],
    restrictedZones: [],
    currents: [
      { vx: 20, vy: 16, label: 'Palace Eddies', duration: 8 },
      { vx: -22, vy: -14, label: 'Abyssal Jet', duration: 8 },
      { vx: 14, vy: -22, label: 'Upwelling', duration: 7 },
    ],
  },
];

function getLevelById(id) {
    return LEVELS.find((l) => l.id === id) || LEVELS[0];
  }

  Object.assign(CP, {
    ANCHOR,
    SLATE_BOUNDS,
    WALL_BOUNDS,
    buildBlueprintRuntime,
    LEVELS,
    getLevelById,
  });
})(window.CoralPantograph = window.CoralPantograph || {});
