# Coral Pantograph

A bioluminescent underwater physics puzzle game built with HTML5 Canvas, CSS3, and Vanilla JavaScript.

## Game Introduction

Welcome to **Coral Pantograph** — an atmospheric mechanical drawing puzzle set across glowing deep-sea reef shelves. You pilot an ancient atoll-current pantograph anchored to a reef pedestal, calibrating mechanical linkage scales and articulating multi-jointed rods to reproduce miniature drafting-slate blueprints onto giant coral walls without waking patrolling sentries or colliding with calcifying tide barriers.

## Genre and Difficulty

- **Genre:** Physics Puzzle (Scale-Driven Mechanical Linkage)
- **Difficulty:** Medium (Progressive 5-level campaign)

## Original Game Description

Control atoll-current pantograph networks across bioluminescent reef shelves to trace miniature blueprints onto giant coral walls. Balance precision scale calibration, mechanical elbow articulation, ocean-current drift, moving calcifying tide barriers, and acoustic stealth around sound-sensitive sentries patrolling the central walkway.

## Gameplay Objective

For each reef shelf level:

1. Calibrate your pantograph's **Scale** (and **Elbow Flex** in 3-node levels) to match the active blueprint's target scale.
2. Guide the miniature input stylus across the **Miniature Blueprint Slate** while holding the engraver pen down to carve the scaled path onto the **Giant Coral Tracing Wall**.
3. Avoid colliding with **Moving Calcifying Tide Barriers**, **Stationary Coral Spires**, **Moving Abyssal Medusae**, and **Restricted Polyp Zones**.
4. Keep **Noise** below 100% by moving smoothly and slowing down when **Sound-Sensitive Sentries** patrol near your linkage rods.
5. Complete all blueprints on every reef shelf before the tide timer expires to restore the Living Atoll.

## Core Pantograph Physics Mechanic

Coral Pantograph implements a true geometric 2D pantograph linkage solver (`src/physics.js`) rather than a simple cursor-offset trick:

- **Collinear Homothetic Scaling:** Given fixed reef anchor $O$, input stylus $P$, and scale factor $s \in [3.00\times, 4.40\times]$, the giant coral wall engraver tip is mechanically constrained to $Q = O + s(P - O)$.
- **2-Node Scissor Linkage:** Two symmetric articulated bays (`O → A1 → M` and `M → A2 → Q`) with an exact inner parallelogram carriage (`k = 2 / s`) keep `O`, `P`, and `Q` collinear while sweeping physical rods across the central walkway.
- **3-Node Articulated Linkage:** A three-segment telescoping coral-hydraulic arm (`O → J1 → J2 → Q`) with an inner proportional chain (`k = 1 / s`) allows **Elbow Flex** adjustment so players can arch rods above or below obstacles and restricted zones.
- **Ocean-Current Disturbances:** Active water currents apply physical drift velocity to the stylus, requiring live counter-steering during engraving.

## Main Game Features

- **5 Handcrafted Progressive Levels** with distinct bioluminescent reef themes and environmental architecture.
- **True 2-Node and 3-Node Pantograph Kinematics** with live mechanical collars, rods, and scale/flex controls.
- **Accurate Blueprint Tracing & Groove Scoring** tracking completion percentage, tracing accuracy, remaining time, and linkage integrity.
- **Dynamic Reef Hazards:** Moving calcifying tide barriers, acoustic sentries with live sonar rings, stationary coral spires, moving jellyfish obstacles, restricted polyp zones, and shifting currents.
- **Complete Campaign Progression:** Level unlocking and best score/star persistence via `localStorage`, plus a Final Victory summary screen.
- **Procedural Web Audio Synthesizer:** Underwater ambient pad, pentatonic bioluminescent chimes, engraving hum, ratchet clicks, alarms, and mute toggle.
- **Full Desktop & Mobile Support:** Mouse hover/drag, keyboard steering (`WASD` / Arrows + `Space`), and responsive touch D-pad + Engrave controls.

## Level Descriptions

### Level 1 – Reef Awakening
- **Theme:** Peaceful bioluminescent reef shelves (`Sunlit Bioluminescent Shallows`).
- **Gameplay:** Introduces the two-node pantograph, scale calibration (`3.70×`), beginner instructions, and visual feedback while tracing the *Tidal Wave Arch* blueprint with no active barriers or sentries.
- **Objective:** Complete the introductory blueprint.

### Level 2 – Tidal Watch
- **Theme:** Reef shelves with moving ocean barriers (`Calcifying Gates & Acoustic Patrol`).
- **Gameplay:** Introduces oscillating calcifying tide barriers, a patrolling sound-sensitive sentry (`Nautilus Watcher`), a live noise detection meter, and a tighter timer while tracing the *Nautilus Crest*.
- **Objective:** Trace the blueprint while avoiding tide barriers and keeping noise below waking thresholds.

### Level 3 – Coral Maze
- **Theme:** Narrow paths inside glowing coral shelves (`Three-Node Articulation & Restricted Reefs`).
- **Gameplay:** Introduces the three-node pantograph with Elbow Flex (`Z/X`), stationary coral obstacles (*Staghorn Spire* and *Brain Coral Cluster*), restricted polyp shelves, and narrow grooves for the *Atoll Star Mandala*.
- **Objective:** Reproduce the complex geometric blueprint accurately while flexing around restricted paths.

### Level 4 – Echoes of the Deep
- **Theme:** Deep underwater reef with glowing jellyfish and changing ocean currents.
- **Gameplay:** Features two miniature blueprints (*Abyssal Jellybell* at `3.55×` and *Twin Trident Crest* at `4.00×`), two staggered sound-sensitive sentries, shifting ocean currents, a moving *Abyssal Medusa* obstacle, and live noise/current indicators.
- **Objective:** Complete both blueprints while managing changing currents and avoiding sentries and moving jellyfish.

### Level 5 – The Living Atoll
- **Theme:** Ancient bioluminescent coral palace.
- **Gameplay:** Combines 2-node precision (*Sun-Gate Crest* & *Tidal Seal*) with 3-node articulation (*Heart of the Atoll*), moving calcifying tide barriers, a patrolling *Palace Warden* sentry, an *Ancient Palace Pillar*, and shifting palace currents. Unlocks the Final Victory screen upon completion.
- **Objective:** Complete all three final blueprint challenges by combining every learned mechanic.

## Keyboard and Mouse Controls

| Input | Action |
| :--- | :--- |
| **Mouse Hover (over Slate)** | Position the miniature stylus without engraving |
| **Left-Click & Drag (on Slate)** | Move stylus and engrave glowing coral path |
| **Mouse Wheel** | Adjust pantograph scale (`3.00×` – `4.40×`) |
| **Shift + Mouse Wheel** | Adjust 3-node elbow flex |
| **WASD / Arrow Keys** | Steer the miniature stylus smoothly |
| **Hold Space** or **T** | Lower / toggle the engraver pen tip |
| **Q / E** (or `[` / `]`) | Decrease / increase pantograph scale |
| **Z / X** | Flex 3-node pantograph elbow down / up |
| **P** or **Esc** | Pause / Resume game |
| **R** | Restart current level (resets to ready briefing) |
| **M** | Mute / Unmute audio |
| **Mobile Touch** | Drag on slate or use on-screen D-pad + Hold to Engrave |

## Technology Stack

- **HTML5** (Canvas stage, semantic HUD & modal overlays)
- **CSS3** (Responsive grid layout, bioluminescent theme, laptop & mobile media queries)
- **Vanilla JavaScript** (Ordered browser scripts with zero external libraries or build tools — custom physics, kinematics, collision detection, state persistence, procedural Web Audio)

## Project Folder Structure

```text
Coral Pantograph/
├── index.html              # Game shell, HUD, modals, and Canvas stage
├── styles.css              # Responsive bioluminescent UI styling
├── server.js               # Zero-dependency Node.js static file server
├── package.json            # Project metadata and npm scripts
├── .gitignore              # Git ignore rules
├── README.md               # Project documentation
├── assets/
│   └── images/
│       └── coral-icon.svg  # Bioluminescent pantograph SVG icon
└── src/
    ├── game.js             # Main loop, level lifecycle, and game orchestration
    ├── physics.js          # 2-node & 3-node pantograph IK and kinematics solver
    ├── collisions.js       # Segment/rect/circle collisions, tracing accuracy & noise
    ├── levels.js           # 5-level campaign data and procedural blueprint curves
    ├── controls.js         # Mouse, keyboard, wheel, and mobile touch input manager
    ├── renderer.js         # Layered HTML5 Canvas underwater rendering engine
    ├── state.js            # Game state factory, scoring, stars, and localStorage save
    ├── ui.js               # HUD updates, modal overlays, and level select UI
    └── audio.js            # Procedural Web Audio synthesizer for music & SFX
```

## Installation Instructions

No installation, build tools, Node.js, or external packages are required.

1. Download or clone the repository:
   ```bash
   git clone <repository-url>
   cd "Coral Pantograph"
   ```
2. That's it — all assets and scripts run directly in any modern browser.

## How to Run Locally

Simply double-click **`index.html`** (or right-click → **Open with** → Chrome, Edge, Firefox, or Safari).

The game runs directly over `file://` with no terminal commands or local server required.

*(Optional: if you prefer serving over HTTP, you can also run `node server.js` and open `http://localhost:3000`.)*

## Screenshots

> Add gameplay screenshots to `assets/images/` and update the links below before publishing.

- *Title Screen & Level 1 – Reef Awakening:* `![Coral Pantograph Level 1](assets/images/screenshot-level1.png)` *(placeholder)*
- *Level 3 – Coral Maze (3-Node Linkage):* `![Coral Pantograph Level 3](assets/images/screenshot-level3.png)` *(placeholder)*
- *Level 5 – The Living Atoll:* `![Coral Pantograph Level 5](assets/images/screenshot-level5.png)` *(placeholder)*

## Future Improvements

- Custom level editor for designing and sharing community coral blueprints.
- Additional reef relics and optional time-trial challenge modifiers.
- Pre-rendered sprite sheets and downloadable high-score replay exports.

## Credits

- **Concept, Design & Implementation:** Coral Pantograph Development Team
- **Audio & Visuals:** Procedural HTML5 Canvas & Web Audio API

## License

This project is licensed under the **MIT License**.
