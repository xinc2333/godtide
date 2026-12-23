# GODTIDE: Stillwater Stage

[![Renderer](https://img.shields.io/badge/Renderer-WebGL%202%20%2F%20Three.js-black)](https://threejs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-24+-339933)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB)](https://www.python.org/)

**GODTIDE: Stillwater Stage**（《渎神之潮 · 静水阶》）is a browser-based, WebGL 2 industrial cel-shaded action roguelite built with **Three.js**, **esbuild**, and a deterministic 60 Hz combat simulation engine.

Players descend through two chained arenas—the Upstream Spillway (`A1–A7`) and the Deep Trial Basin (`B1–B7`)—across 14 encounters and 62 enemies, culminating in a two-phase boss battle against the **Blazing-Wing Arbiter** (*炽翼裁决者*).

---

## Features

- **Three Distinct Industrial Weapons**
  - **Tidebreaker** (*断潮*): Heavy cleaving greatsword with sweeping finishers and full-circle charged release.
  - **Star-Piercer** (*穿星*): Long-range piercing crossbow with manual hold-to-charge release, mid-dash charge buffering, and quick-reload timing.
  - **Corona** (*日冕*): Tactical halo projector featuring gravity wells, area control, and chain status triggers.
- **Deterministic 60 Hz Combat Core**
  - Decoupled fixed-timestep simulation (`01-foundation` & `02-gameplay`) supporting seeded replays, headless balance simulation, and strict state serialization.
  - Multi-layered combat loop: manual charge release, clash/parry windows, armor breaking, executions, perfect dodges, and environmental hazards (floodgates, conductive bridges, twin-bell shockwaves, and arena collapse).
- **Buildcraft & Progression**
  - Four-tier blessing and glyph drafting with a 600 ms silent anti-misclick guard, two-step confirmation, reroll lockouts, and real-time weapon-adjusted damage and resonance previews.
- **Modular 22-Module Architecture**
  - Strictly separated domain layers with SHA-256 asset manifesting (`09-manifests/assets.json`) and 32-combination feature-flag build matrix verification (`cg`, `ui`, `input`, `music`, `sfx`).
- **Full Keyboard/Mouse & Gamepad Support**
  - Seamless input switching, remappable bindings, skippable opening/ending cinematics, and responsive UI scaling across `1366×768`, `1920×1080`, and `2560×1440` at `100%–150%` DPI.

---

## Repository Structure

```text
godtide/
├── 01-foundation/       # Core loop & save serialization (01-Core, 02-Save)
├── 02-gameplay/         # Combat, Enemy AI, Progression, Balance (03-06)
├── 03-world/            # Environment, Level waves, Stage mechanisms (07-09)
├── 04-art/              # Character rigs, Animation, Rendering, VFX, Camera (10-14)
├── 05-media/            # Cinematics & Localization (16-Cinematics, 17-Localization)
├── 06-audio/            # Adaptive Music & SFX mixing (18-Music, 19-Audio)
├── 07-ux/               # HUD, Menus, Input & Interaction (20-UI, 21-Interaction)
├── 08-engineering/      # Asset pipeline, bundler & QA suites (22-AssetPipeline, 23-QA)
├── 09-manifests/        # Unified SHA-256 asset inventory (assets.json)
├── godtide.py           # Unified build, asset check, matrix & test CLI
├── modules.json         # Module registry and group definitions
├── profiles.json        # Feature-flag build profile configuration
└── package.json         # Node dependencies (three, esbuild) and npm scripts
```

---

## Prerequisites

- **Node.js** `20+` (recommended `24+`)
- **Python** `3.11+` (recommended `3.12+`)
- Modern desktop browser with **WebGL 2** enabled

---

## Quick Start

1. **Clone the repository**

   ```bash
   git clone https://github.com/xinc2333/godtide.git
   cd godtide
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Build the playable preview**

   ```bash
   npm run build
   # Equivalent to: python -B -X utf8 godtide.py preview
   ```

   This bundles `dist/preview/game.js`, copies `index.html`, `review.css`, and all required runtime assets into `dist/preview/`.

4. **Serve and play locally**

   ```bash
   python -m http.server 8080 --directory dist/preview
   ```

   Open `http://localhost:8080/` in a WebGL 2-capable browser, pick a weapon, and start a run.

---

## Controls

| Action | Keyboard / Mouse | Gamepad (Standard) |
|---|---|---|
| Move | `W` `A` `S` `D` | Left Stick |
| Aim | Mouse Cursor | Right Stick |
| Primary Attack / Hold Charge | Left Click | `X` / `RT` |
| Special / Clash | Right Click / `E` | `Y` / `RB` |
| Dash | `Space` | `A` / `LB` |
| Ultimate | `Q` | `B` / `LT` |
| Heal Potion | `F` | `D-Pad Up` |
| Pause / Menu | `Esc` | `Start` |
| Skip Cinematic | Click / `Space` / `Enter` / `Esc` | `A` / `B` / `Back` / `Start` |

---

## Build & Verification

Run the built-in pipeline commands to verify asset integrity, build combinations, and deterministic gameplay baselines:

```bash
# Re-index and verify all 22 modules & SHA-256 asset manifests
npm run index
npm run check

# Verify all 32 feature-flag build combinations (2^5 matrix)
npm run matrix

# Run deterministic combat baseline verification
node 02-gameplay/06-Balance/tests/sluice.cjs

# Run full automated test suite (add --browser for Playwright E2E)
npm test
python -B -X utf8 godtide.py test --browser
```

### Protected Baseline Files

The asset checker (`godtide.py check`) enforces byte-level SHA-256 integrity on three deterministic baseline files:

- `03-world/08-Level/data/bridge-waves.json`
- `02-gameplay/06-Balance/tests/sluice.cjs`
- `08-engineering/23-QA/data/baselines/sluice.json`

`.gitattributes` is configured with `eol=lf` so cross-platform checkouts preserve exact file hashes.

---

## Tech Stack

- **3D Rendering**: Three.js (`^0.180.0`) with custom cel-shading & WebGL 2 pipeline
- **Bundling**: esbuild (`^0.25.10`)
- **Build & Asset Tooling**: Python 3 standard library (`godtide.py`, `builder.py`, `catalog.py`)
- **Simulation & QA**: Node.js deterministic test harnesses + Playwright browser regression suite
