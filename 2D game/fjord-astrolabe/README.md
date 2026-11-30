# ✦ FJORD ASTROLABE

An atmospheric 2D Arctic celestial navigation puzzle game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript**. Operate glacier-floe astrolabe rigs across frozen fjord channels, align rotating altitude rings, and triangulate star bearings before dawn breaks.

---

## 📖 Game Overview

In **FJORD ASTROLABE**, players guide Arctic expeditions through narrow frozen channels under the northern night sky. Each glacier-floe platform houses a glowing mechanical astrolabe with three concentric, independently rotating altitude rings (`Ring 1` outer, `Ring 2` middle, and `Ring 3` inner).

By rotating each ring so its bearing pointer lines up with its corresponding target star marker (`1`, `2`, `3`), players lock the rings into place and triangulate the constellation sightlines. In the second level, players must coordinate **two astrolabe rigs** simultaneously while managing **alternating friction physics** and **drifting, calving icebergs** that temporarily block channels.

---

## 🎯 Genre and Difficulty

- **Genre:** 2D Puzzle (Alignment & Timing)
- **Difficulty:** Easy (Beginner-friendly tutorial in Level 1, escalating to a tactical dual-rig challenge in Level 2)
- **Platform:** Modern Desktop & Mobile Web Browsers (HTML5 Canvas)

---

## ✨ Game Features

- **3-Ring Concentric Astrolabe Mechanics:** Independently select and rotate Outer, Middle, and Inner altitude rings with engraved degree ticks and glowing bearing pointers.
- **Star Bearing Triangulation:** Aligning a ring within tolerance (`±6°`) snaps and locks it with an emerald burst and chime; locking all 3 rings fires triangulation beams across the constellation triangle.
- **Two Complete Playable Levels:** A guided single-rig tutorial followed by a dual-astrolabe fjord challenge (6 total ring alignments).
- **Moving & Calving Iceberg Obstacles (Level 2):** Animated icebergs patrol across the fjord channels, shedding ice shards and temporarily blocking alignment on a lane while issuing HUD and audio warnings.
- **Friction Switching Mode (Level 2):** Toggle dynamically between **High-Friction** (precision control, instant stop on release) and **Zero-Friction** (gliding momentum with gradual velocity decay and momentum trail arcs).
- **Countdown Timer & Responsive HUD:** Live "Before Dawn" countdown (`03:00` in Level 1, `02:00` in Level 2), alignment counters, degree bearing readout, and urgent time alerts.
- **Canvas Animations & Procedural Web Audio:** Twinkling stars, swaying aurora ribbons, snow-capped mountains, animated fjord water ripples, ice particles, and zero-asset Web Audio API sound effects with a mute toggle.
- **Full Game State Flow & Instant Restart:** Includes Start, Tutorial, Level 1 Gameplay, Level 1 Complete, Level 2 Gameplay, Victory, and Game Over screens with instant `R` key or button restart.

---

## 🌟 Gameplay Objective

Align every ring's glowing pointer notch with its matching target star marker around the compass bezel before the countdown timer reaches `00:00`:

1. Select an unlocked ring (`1`, `2`, or `3`).
2. Rotate it until its pointer aligns with its numbered target star marker.
3. Wait for the ring to lock in glowing emerald—all 3 locked rings complete **star triangulation** for that rig.
4. Complete all astrolabe triangulations before dawn breaks to clear the level and restore safe Arctic passage.

---

## 🎮 Controls

### Keyboard Controls

| Key | Action |
| :--- | :--- |
| `1` / `2` / `3` | Select **Ring 1 (Outer)**, **Ring 2 (Middle)**, or **Ring 3 (Inner)** |
| `←` / `→` (`ArrowLeft` / `ArrowRight`) | Rotate the selected ring counterclockwise / clockwise |
| `Tab` | Switch between **Left** and **Right** astrolabe rigs *(Level 2)* |
| `F` | Toggle between **High-Friction** and **Zero-Friction** modes *(Level 2)* |
| `R` | Instantly restart the current level (or play again from Victory) |

### Mouse & Touch Controls

- **Canvas Click:** Click directly on any ring to select it; in Level 2, clicking on the Left or Right astrolabe also switches the active rig.
- **Bottom HUD Ring Buttons:** Click `Ring 1`, `Ring 2`, or `Ring 3` to switch active rings.
- **On-Screen Rotation Buttons:** Press and hold `↺ Rotate CCW` or `Rotate CW ↻` to rotate rings continuously.
- **Top HUD Pills & Actions:** Click the `RIG` pill *(Level 2)* to switch rigs, the `FRICTION` pill *(Level 2)* to toggle friction modes, `🔊 / 🔇` to mute/unmute synthesized audio, and `↻ Restart` to reset immediately.

---

## 🗺️ Level Description

### Level 1 — Tutorial (`03:00` Countdown)
- **Setup:** One central astrolabe rig (`CENTRAL FJORD`) with 3 rings and simple target bearings.
- **Environment:** Calm Arctic fjord with no moving iceberg hazards.
- **Goal:** Teaches ring selection, rotation, target star alignment, and constellation triangulation with live step-by-step HUD prompts. Clearing Level 1 unlocks the **Next Level** transition.

### Level 2 — Dual Astrolabe Challenge (`02:00` Countdown)
- **Setup:** Two astrolabe rigs (`LEFT FJORD` and `RIGHT FJORD`) positioned in split fjord lanes, requiring **6 total ring alignments**.
- **Friction Physics:** Press `F` to alternate between **High-Friction** (instant stop for fine alignment) and **Zero-Friction** (momentum coasting that requires timing or easing speed below the lock threshold).
- **Iceberg Hazards:** Moving and calving icebergs drift across the lanes on alternating schedules, temporarily locking input on a blocked lane and prompting you to switch rigs with `Tab` or wait for the channel to clear.

---

## 🛠️ Technologies Used

- **HTML5 (`index.html`)** — Semantic game shell, HUD layout, modal screens, and `<canvas>` stage
- **CSS3 (`style.css`)** — Responsive `100vw × 100vh` layout, Arctic dark-blue/icy-cyan palette, glassmorphism HUD panels, and transitions
- **JavaScript (`script.js`)** — `requestAnimationFrame` game loop, Canvas 2D procedural rendering, collision/blocking detection, friction physics, and Web Audio API sound synthesis (`SoundFX`)

*(No external frameworks, image assets, or audio files are required.)*

---

## 📦 Installation

1. Clone or download the repository to your local machine:
   ```bash
   git clone https://github.com/<your-username>/fjord-astrolabe.git
   cd fjord-astrolabe
   ```
2. Verify the core project files are present:
   ```text
   fjord-astrolabe/
   ├── index.html
   ├── style.css
   ├── script.js
   └── README.md
   ```

---

## 🚀 How to Run Locally

### Option 1: Direct Browser / Static Setup (Current Project Structure)
Because **FJORD ASTROLABE** is built with zero-dependency vanilla HTML, CSS, and JavaScript:
- **Direct Open:** Double-click `index.html` (or open it in Chrome, Edge, Firefox, or Safari) to play immediately.
- **Static Local Server (Recommended):**
  ```bash
  npx serve .
  ```
  Or using Python:
  ```bash
  python -m http.server 8000
  ```
  Then visit `http://localhost:8000` in your browser.

### Option 2: If Using a Vite Setup (`npm run dev`)
If you scaffold or wrap the project inside a Vite workspace (`package.json` with Vite configured):
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open the local URL shown in your terminal (typically `http://localhost:5173`).

---

## 📸 Screenshots

> Add your gameplay screenshots inside a `screenshots/` folder and update the image paths below.

| Start Screen | Level 1 — Tutorial |
| :---: | :---: |
| ![Start Screen Placeholder](screenshots/start-screen.png) | ![Level 1 Tutorial Placeholder](screenshots/level-1-tutorial.png) |

| Level 2 — Dual Astrolabe & Icebergs | Victory Screen |
| :---: | :---: |
| ![Level 2 Gameplay Placeholder](screenshots/level-2-dual-fjord.png) | ![Victory Screen Placeholder](screenshots/victory-screen.png) |

---

## 🔮 Future Enhancements

- **Additional Fjord Levels:** Introduce 4-ring astrolabes, rotating constellation targets, and stronger tidal currents.
- **Aurora & Weather Dynamics:** Dynamic snowstorms or magnetic aurora surges that briefly affect zero-friction drift speed.
- **Score & Star Rating System:** Award 1–3 navigation stars and track fastest completion times using `localStorage`.
- **Gamepad & Custom Keybindings:** Support controller sticks/bumpers and remappable keyboard shortcuts.
- **Colorblind & Accessibility Options:** Distinct ring patterns/shapes and adjustable alignment tolerance presets.

---

## ✍️ Author

**Joshika Sri Sabareesh**
