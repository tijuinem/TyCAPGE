<div align="center">

**🌐 Language:** **🇺🇸 English** | [🇪🇸 Español](README.es.md)

# TyCAPGE
**TypeScript Classic Adventure Point-and-Click Game Engine (Web Port)**

<img src="public/assets/backgrounds/logo_pycapge.png" alt="TyCAPGE logo" width="380">

[![License: GPLv3](https://img.shields.io/badge/License-GPLv3-blue.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Build](https://img.shields.io/github/actions/workflow/status/tijuinem/TyCAPGE/build.yml?style=flat-square&label=Build)](.github/workflows/build.yml)

</div>

---

## Summary

**TyCAPGE** is the open-source web adaptation of [**PyCAPGE**](https://github.com/tijuinem/pycapge), written in **TypeScript**, **HTML5 Canvas 2D**, **Tailwind CSS**, and **Howler.js**.

It brings classic SCUMM-style point-and-click graphic adventures directly to desktop and mobile browsers from a **single unified responsive build** (`dist/`), with no server-side dependencies.

---

## Features

- **Unified Responsive Layout**: Automatically adapts between Desktop mode (classic bottom SCUMM verb bar + HTML modals) and Mobile/Touch mode (canvas side panels + touch-friendly modals) in a single `dist/` bundle.
- **9 Classic SCUMM Verbs**: `OPEN`, `CLOSE`, `PUSH`, `PULL`, `PICK UP`, `USE`, `TALK TO`, `GIVE`, `LOOK AT`, with action sentence builder, right-click primary verb, and double-click fast exit/walk.
- **5 Playable Demo Scenes**: *Avenida de la Paz*, *Town Hall*, *Panoramic Street*, *Dark Room* (radial flashlight lighting), and *Parallax Forest* (multi-layer parallax + auto-scroll).
- **Pathfinding & Depth Scaling**: A* grid pathfinding over walkable masks (`*_bm.*`) plus dynamic character Y-scaling and lightmap tinting.
- **Dialogues, Cutscenes & Cinematics**: Branching dialogue trees, `LUCAS` / `SIERRA` / `SUBTITLE` narration styles, scripted cutscenes (`MOVE`, `SAY`, `WAIT`, `FACE`, `ANIM`, `FUNC`), and intro/ending zoom slides.
- **Interactive Travel Map**: Pin-based map navigation with zoom transitions.
- **57 Languages (i18n)**: Dynamic language switching with full UI and dialogue localization.
- **5 Save Slots**: Persistent `localStorage` save/load slots storing scene, player position, character, inventory, and game flags.
- **Audio Engine**: Scene BGM, footsteps per surface, and action SFX powered by Howler.js.

---

## Project Structure

```text
TyCAPGE/
├── index.html              # Unified entry HTML (desktop & mobile modes)
├── package.json
├── vite.config.ts
├── public/
│   └── assets/             # Backgrounds, sprites, hotspots, items, sounds, 57 languages
└── src/
    ├── main.ts             # Responsive bootstrap (Desktop / Mobile)
    ├── config.ts           # Engine constants & character definitions
    ├── types.ts            # TypeScript interfaces
    ├── style.css           # Responsive mode CSS & modals
    ├── engine/             # Core engine (Game, Scene, Player, Pathfinding, Audio, I18n, Save, Map...)
    ├── scenes/             # Scene definitions & global game state variables
    └── ui/                 # VerbBar (Desktop) & MobileUI (Touch Canvas UI)
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ (recommended 20 or 22)

### Installation & Development

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
```

This compiles TypeScript (`tsc`) and bundles the app into `dist/`. You can preview the production build locally with:

```bash
npm run preview
```

To deploy, upload the contents of `dist/` to any static web server (Nginx, Apache, GitHub Pages, Netlify, Cloudflare Pages, etc.).

---

## Controls (Desktop)

| Input | Action |
|-------|--------|
| **Left Click** | Walk / Execute selected verb on hotspot or item |
| **Right Click** | Execute hotspot's primary verb directly |
| **Double Click** | Fast walk / Instant exit travel |
| **Space / Enter** | Skip / clear floating dialogue text |
| **F1** | Toggle in-game hints overlay |
| **F2** | Open Save / Load menu |
| **F3** | Open Settings menu |
| **F4** | Toggle Debug mode (walkmask, hitboxes, coordinates) |
| **Esc** | Cancel verb / Close map or dialogue / Skip cutscene |

---

## License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)** — see the [LICENSE](LICENSE) file for details.

