'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#7986cb', // J - indigo
  '#ffb74d', // L - orange
  '#f06292', // Tuerca - pink
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                 // Tuerca
];

const LINE_SCORES = [0, 100, 300, 500, 800];

const SKINS = {
  retro: {
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d', '#f06292'],
    label: 'Retro'
  },
  neon: {
    colors: [null, '#00e5ff', '#ffea00', '#d500f9', '#76ff03', '#ff1744', '#2979ff', '#ff9100', '#ff4081'],
    label: 'Neon',
    drawBlock: function(ctx, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      var color = SKINS.neon.colors[colorIndex];
      ctx.globalAlpha = alpha != null ? alpha : 1;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      ctx.shadowBlur = 0;
      // inner glow highlight
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, 3);
      ctx.globalAlpha = 1;
    }
  },
  pastel: {
    colors: [null, '#b2ebf2', '#ffe0b2', '#ce93d8', '#c8e6c9', '#ffcdd2', '#c5cae9', '#ffe0b2', '#f8bbd0'],
    label: 'Pastel',
    drawBlock: function(ctx, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      var color = SKINS.pastel.colors[colorIndex];
      ctx.globalAlpha = alpha != null ? alpha : 1;
      ctx.fillStyle = color;
      var bx = x * size + 1;
      var by = y * size + 1;
      var bw = size - 2;
      var bh = size - 2;
      var r = 5;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + bw - r, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
      ctx.lineTo(bx + bw, by + bh - r);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
      ctx.fill();
      // soft highlight
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(bx + 3, by + 1, bw - 6, 3);
      ctx.globalAlpha = 1;
    }
  },
  pixel: {
    colors: [null, '#26c6da', '#fdd835', '#ab47bc', '#66bb6a', '#ef5350', '#5c6bc0', '#ffa726', '#ec407a'],
    label: 'Pixel Art',
    drawBlock: function(ctx, x, y, colorIndex, size, alpha) {
      if (!colorIndex) return;
      var color = SKINS.pixel.colors[colorIndex];
      ctx.globalAlpha = alpha != null ? alpha : 1;
      // base fill
      ctx.fillStyle = color;
      ctx.fillRect(x * size, y * size, size, size);
      // dark pixel edge (top-left)
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x * size, y * size, size, 1);
      ctx.fillRect(x * size, y * size, 1, size);
      // light pixel edge (bottom-right)
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x * size, y * size + size - 1, size, 1);
      ctx.fillRect(x * size + size - 1, y * size, 1, size);
      // checkerboard texture overlay
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (var px = 0; px < size; px += 4) {
        for (var py = 0; py < size; py += 4) {
          if ((px + py) % 8 === 0) {
            ctx.fillRect(x * size + px, y * size + py, 2, 2);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeToggle = document.getElementById('theme-toggle');
const themeLabel = document.getElementById('theme-label');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let currentSkin = 'retro';

// ── Theme ──────────────────────────────────────────────
function applyTheme(light) {
  document.body.classList.toggle('light', light);
  themeToggle.checked = light;
  themeLabel.textContent = light ? 'Light' : 'Dark';
}

function toggleTheme() {
  const light = themeToggle.checked;
  applyTheme(light);
  try { localStorage.setItem('tetris-theme', light ? 'light' : 'dark'); } catch (_) { /* noop */ }
}

function loadTheme() {
  let light = false; // default dark
  try {
    const stored = localStorage.getItem('tetris-theme');
    light = stored === 'light';
  } catch (_) { /* noop */ }
  applyTheme(light);
}

themeToggle.addEventListener('change', toggleTheme);
loadTheme();

// ── Skins ─────────────────────────────────────────────────
function applySkin(skin) {
  currentSkin = skin;
  document.body.setAttribute('data-skin', skin);
  var sel = document.getElementById('skin-select');
  if (sel) sel.value = skin;
  try { localStorage.setItem('tetris-skin', skin); } catch (e) { /* noop */ }
  // Redraw if game is active
  if (typeof current !== 'undefined' && current) {
    draw();
    drawNext();
  }
}

function loadSkin() {
  var skin = 'retro';
  try {
    var stored = localStorage.getItem('tetris-skin');
    if (stored && SKINS[stored]) skin = stored;
  } catch (e) { /* noop */ }
  applySkin(skin);
}

loadSkin();

// ── Board / pieces ─────────────────────────────────────
function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 8) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  var skin = SKINS[currentSkin];
  if (skin.drawBlock) {
    skin.drawBlock(context, x, y, colorIndex, size, alpha);
    return;
  }
  // Default retro rendering
  var color = skin.colors[colorIndex];
  context.globalAlpha = alpha != null ? alpha : 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  const style = getComputedStyle(document.body);
  ctx.strokeStyle = style.getPropertyValue('--grid-color').trim();
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // canvas background
  const style = getComputedStyle(document.body);
  ctx.fillStyle = style.getPropertyValue('--canvas-bg').trim();
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  const style = getComputedStyle(document.body);
  nextCtx.fillStyle = style.getPropertyValue('--canvas-bg').trim();
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  if (gameOver || paused) return;
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

var skinSelect = document.getElementById('skin-select');
if (skinSelect) {
  skinSelect.addEventListener('change', function(e) {
    applySkin(e.target.value);
  });
}

init();
