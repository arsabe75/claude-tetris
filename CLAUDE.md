# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## How to run

No build step. Just serve the root directory:

```bash
python3 -m http.server 8000   # or: npx serve . / php -S localhost:8000
```

Then open `http://localhost:8000`. Alternatively, open `index.html` directly in a browser.

## Architecture

Three files, no dependencies:

| File | Role |
|------|------|
| `index.html` | DOM structure: main canvas (300×600), next-piece preview canvas (120×120), score/lines/level display, pause/game-over overlay |
| `style.css` | Dark retro-arcade look; flexbox layout, `backdrop-filter` overlays, monospace HUD values |
| `game.js` (~300 lines) | All game logic; plain ES6+, `requestAnimationFrame` loop, Canvas 2D API rendering |

### game.js structure

**Constants** (tuneable at the top): `COLS` (10), `ROWS` (20), `BLOCK` (30), `COLORS` (8+null), `PIECES` (matrix shapes for I/O/T/S/Z/J/L/tuerca indexed 1–8), `LINE_SCORES`.

**Core state** (module-level `let`): `board` (2D int array, 0 = empty), `current`/`next` piece objects `{type, shape, x, y}`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, `dropAccum`.

**Collision model**: `collide(shape, ox, oy)` checks bounds and board overlap. Used by movement, rotation, ghost projection, and spawn.

**Rotation**: `rotateCW` = transpose + reverse rows. `tryRotate` applies wall kicks `[0, -1, 1, -2, 2]` columns.

**Game loop** (`loop` via `requestAnimationFrame`): accumulates dt → drops piece when `dropAccum >= dropInterval` → calls `lockPiece` (merge + clearLines + spawn) if blocked.

**Drop system**: Soft drop = +1 row, +1 point. Hard drop = instant ghost position, +2 points per row skipped.

**Scoring**: `LINE_SCORES[cleared] * level` for clearing, plus soft/hard drop bonuses. Level advances every 10 lines; speed formula = `max(100, 1000 - (level-1) * 90)` ms.

**Rendering**: `drawBlock` paints a cell with a highlight stripe. `draw` clears → grid → board → ghost (alpha 0.2) → current piece. `drawNext` renders the preview on the smaller canvas.

**Input**: single `keydown` listener. `ArrowLeft/Right` move, `ArrowUp/X` rotate, `ArrowDown` soft drop, `Space` hard drop, `P` toggles pause.

**Lifecycle**: `init()` resets all state and starts the loop. `endGame()` cancels animation and shows overlay. `restartBtn` click calls `init()`.

### Key relationships

- If you change `COLS`, `ROWS`, or `BLOCK` in `game.js`, update the canvas `width`/`height` attributes in `index.html` to match (`COLS × BLOCK` × `ROWS × BLOCK`).
- The next-piece canvas is fixed at 120×120; pieces are drawn centered with fixed 30px block size (`NB`).
- Overlay visibility is controlled via the `.hidden` CSS class (toggles `display: none`).
