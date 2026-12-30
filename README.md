# 🚀 SHIZA'S SPACE ADVENTURE

**Created by: SHIZA SIDDIQUI**

A complete, interactive, colorful 8-planet space adventure game built with pure HTML, CSS, and JavaScript (zero build step needed!).

## Clean Folder Structure

```text
SHIZA SPACE ADVENCURE/
├── index.html          # Main game page (Vercel loads this automatically!)
├── vercel.json         # Vercel static hosting & routing configuration
├── .vercelignore       # Keeps archive/ and docs out of the live deploy
├── assets/
│   └── favicon.svg     # Cute rocket tab icon
├── css/
│   └── styles.css      # All styles, glass HUD, animations & responsive layout
├── js/
│   ├── storage.js      # Saves progress, stars, score & custom suit in localStorage
│   ├── audio.js        # Procedural Web Audio space music & sound effects
│   ├── planets.js      # All 8 planets, mission letters, colors & order
│   ├── sprites.js      # Planets, rocket, astronaut, enemies, blasters & pads
│   ├── puzzles.js      # Unique mini-puzzles for Saturn, Uranus, Neptune, Mercury, Venus & Earth
│   ├── rocket.js       # Animated Earth <-> Planet rocket journeys
│   ├── game.js         # Playable 2D exploration, combat, abilities & minimap
│   └── main.js         # Home screen, NASA letter, Solar System map, Suit Lab & Space Log
└── archive/            # Old backup HTML copies (ignored by Vercel)
```

## How to Deploy on Vercel (Zero 404 Errors!)

1. **Upload the whole root folder** (`index.html`, `vercel.json`, `assets/`, `css/`, `js/`) to your GitHub repository — do **not** rename `index.html`.
2. In **Vercel → Project Settings → General**:
   - **Framework Preset:** `Other`
   - **Root Directory:** *(leave blank / `./`)*
   - **Build Command:** *(leave blank)*
   - **Output Directory:** *(leave blank / `.`)*
3. Click **Deploy / Redeploy**!

## How to Play Locally

Double-click `index.html` to open the game in Chrome or Edge.
- **Move:** `Arrow Keys`, `WASD`, or touch D-Pad
- **Fight Blaster:** `F`, `Space`, click **FIGHT**, or click anywhere on the planet
- **Abilities:** `E` Shield • `Shift` Boost • `Q` Radar Scan • `H` Heal
