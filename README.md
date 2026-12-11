<div align="center">
  <img src="assets/skyward-echo-crest.png" alt="Skyward Echo Crest" width="112" height="112" />
  <h1>SKYWARD ECHO</h1>
  <p><strong>An atmospheric astral ascent arcade game built with zero-dependency HTML5 Canvas, custom SVG iconography, 120 Hz physics, and procedural Web Audio.</strong></p>
  <p>
    <a href="https://kaushalboii.github.io/skyward-echo/"><strong>Play Live on GitHub Pages</strong></a>
    &nbsp;&middot;&nbsp;
    <a href="https://github.com/kaushalboii/skyward-echo/releases"><strong>Releases</strong></a>
  </p>
</div>

---

## Overview

Guide a lantern-bearing astral wanderer across floating stones, chain **Starlights** into luminous **Echo Streaks**, and climb through five evolving celestial zones—alone in Solo Ascent or head-to-head against an autonomous rival sharing your exact sky seed in **Echo Duel**.

### Key Highlights (`v2.0.0`)
- **Astral Observatory UI & Custom SVG System**: Bespoke geometric astrolabe crest, crisp SVG HUD iconography, live Zone Progress telemetry bar, Personal Best crown indicator, and an illustrated **Stones & Relics** guide modal.
- **Echo Streak Combo & Luminous Trail**: Chaining Starlights builds an active `Echo ×N` streak with a glowing halo and rising light trail; hitting Gale Springs extends your streak timer.
- **120 Hz Fixed-Timestep Engine**: Crisp, frame-rate-independent physics (`dt = 1/120 s`) with deterministic seeded world generation (`Mulberry32`).
- **7 Biome Stone Styles & 5 Platform Mechanics**: Procedural *Slate*, *Grass*, *Crystal*, *Marble*, *Mushroom*, *Obsidian*, and *Sand* stones across Anchor, Gale Spring, Drifting, Fracture Slate, and Mist Cloud platforms.
- **Echo Duel Mode**: Race against three rival paces (*Wanderer*, *Skywalker*, *Starborn*) on the exact same procedural sky seed, featuring a 3-2-1 countdown, live ahead/behind delta pill, off-screen directional pointer, and spectator camera.
- **Procedural Web Audio Soundscape**: Synthesized ambient generative pad chords + shimmer bells on the Sanctuary screen and 12 real-time SFX routed through dual convolution reverbs—zero external audio files required.
- **Multi-Language & RTL Ready**: Built-in switcher for **English (`EN`)**, **Spanish (`ES`)**, **Portuguese (`PT`)**, **German (`DE`)**, **Russian (`RU`)**, **Arabic (`AR`)**, and **Persian (`FA`)**, including full RTL layout support and `localStorage` persistence.

---

## Controls

| Input | Action |
| :--- | :--- |
| `←` / `→` or `A` / `D` | Steer left / right |
| Mouse / Trackpad | Smooth horizontal pointer follow |
| Touch (Mobile / Tablet) | Hold left or right half of the screen |
| `P` or `Esc` | Pause / Resume (Solo) or Open Match Menu (Duel) |

---

## Celestial Zones

| Altitude | Zone | Atmosphere & Biomes |
| :--- | :--- | :--- |
| `0 m` | **Misty Night** | Deep indigo sky, drifting mist, Slate, Grass & Marble stones |
| `250 m` | **Aurora Heights** | Teal boreal aurora ribbons, Crystal & Mushroom stones |
| `600 m` | **Rose Dusk** | Plum-rose twilight glow, nebula haze, Mushroom & Marble |
| `1000 m` | **Starfield** | Dense deep-space starfield, cosmic nebula, Obsidian & Crystal |
| `1600 m` | **Golden Dawn** | Warm horizon sunrise glow, Sandstone & Marble monuments |

---

## Project Structure

```text
skyward-echo/
├── index.html                  # App shell, metadata & module entry
├── styles.css                  # Astral Observatory design system & responsive layouts
├── assets/
│   ├── skyward-echo-crest.png  # High-resolution 512x512 raster astrolabe emblem & favicon
│   ├── skyward-echo-icon.svg   # Vector emblem fallback
│   ├── sky-hop-logo.png        # Classic PNG icon fallback
│   └── fonts/                  # Bundled Marcellus & Jost WOFF2 fonts
└── src/
    ├── i18n.js                 # 7-locale dictionary, number formatter & RTL/Cyrillic helpers
    ├── icons.js                # Custom SVG icon & platform legend illustration library
    ├── storage.js              # localStorage persistence for stats, settings & haptics
    ├── audio.js                # Procedural Web Audio synthesizer & dual convolution reverbs
    ├── world.js                # Seeded level generator, 120 Hz physics, Echo Streak & Rival AI
    ├── renderer.js             # Procedural Canvas 2D scenery, stones, wanderer & Echo trails
    ├── input.js                # Unified keyboard, mouse & multi-touch input controller
    └── ui.js                   # Observatory Sanctuary, HUD, modals, Duel & summary screens
```

---

## Running Locally

No build tools or dependencies are required—serve the folder with any static HTTP server (or open `index.html` directly):

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

---

## Releases

- **[`v2.0.1` — Raster Crest & Exact In-Game Legend Images](https://github.com/kaushalboii/skyward-echo/releases/tag/v2.0.1)**: Replaced the SVG brand crest/favicon with high-resolution `assets/skyward-echo-crest.png` artwork and rendered exact in-game PNG sprites for the Stones & Relics guide.
- **[`v2.0.0` — Skyward Echo (Professional Edition)](https://github.com/kaushalboii/skyward-echo/releases/tag/v2.0.0)**: Full Astral Observatory UI redesign, bespoke SVG icon & legend system, Echo Streak aura/trail mechanics, live zone progress bar, personal-best crown, Duel delta telemetry, and in-app 7-language switcher.
- **[`v1.0.0` — Sky Hop Classic (Initial Release)](https://github.com/kaushalboii/skyward-echo/releases/tag/v1.0.0)**: Initial playable baseline deployed to GitHub Pages.
