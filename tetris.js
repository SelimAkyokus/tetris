const COLS = 10;
const ROWS = 20;
const BLOCK = 24;

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const COLORS = {
  I: "#00f0f0",
  O: "#f0f000",
  T: "#a000f0",
  S: "#00f000",
  Z: "#f00000",
  J: "#0000f0",
  L: "#f0a000",
};

const SCORE_TABLE = [0, 100, 300, 500, 800];
const BASE_DROP_INTERVAL = 800;
const MIN_DROP_INTERVAL = 200;

let canvas;
let ctx;
let scoreEl;
let linesEl;
let overlayEl;
let restartBtn;

let grid;
let current;
let score;
let lines;
let gameOver;
let dropCounter;
let dropInterval;
let lastTime;

function createGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    matrix,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0,
    color: COLORS[type],
  };
}

function collides(piece, offsetX = 0, offsetY = 0, testMatrix = piece.matrix) {
  const { x, y } = piece;
  for (let row = 0; row < testMatrix.length; row++) {
    for (let col = 0; col < testMatrix[row].length; col++) {
      if (!testMatrix[row][col]) continue;
      const newX = x + col + offsetX;
      const newY = y + row + offsetY;
      if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
      if (newY >= 0 && grid[newY][newX]) return true;
    }
  }
  return false;
}

function merge() {
  const { matrix, x, y, color } = current;
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (!matrix[row][col]) continue;
      const gy = y + row;
      const gx = x + col;
      if (gy >= 0) grid[gy][gx] = color;
    }
  }
}

function clearLines() {
  let cleared = 0;
  for (let row = ROWS - 1; row >= 0; row--) {
    if (grid[row].every((cell) => cell !== 0)) {
      grid.splice(row, 1);
      grid.unshift(Array(COLS).fill(0));
      cleared++;
      row++;
    }
  }
  return cleared;
}

function rotateMatrix(matrix) {
  const size = matrix.length;
  const rotated = matrix.map((row) => [...row]);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      rotated[x][size - 1 - y] = matrix[y][x];
    }
  }
  return rotated;
}

function spawn() {
  current = randomPiece();
  if (collides(current)) {
    gameOver = true;
    overlayEl.classList.remove("hidden");
  }
}

function addScore(linesCleared) {
  if (linesCleared > 0) {
    score += SCORE_TABLE[linesCleared] || 0;
    lines += linesCleared;
    updateDropSpeed();
    updateUI();
  }
}

function updateDropSpeed() {
  const level = Math.floor(lines / 10);
  dropInterval = Math.max(
    MIN_DROP_INTERVAL,
    BASE_DROP_INTERVAL - level * 80
  );
}

function updateUI() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
}

function lockPiece() {
  merge();
  const cleared = clearLines();
  addScore(cleared);
  spawn();
}

function move(dx) {
  if (gameOver) return;
  if (!collides(current, dx, 0)) {
    current.x += dx;
  }
}

function softDrop() {
  if (gameOver) return;
  if (!collides(current, 0, 1)) {
    current.y += 1;
    dropCounter = 0;
  } else {
    lockPiece();
  }
}

function hardDrop() {
  if (gameOver) return;
  let dropped = 0;
  while (!collides(current, 0, 1)) {
    current.y += 1;
    dropped++;
  }
  score += dropped * 2;
  updateUI();
  lockPiece();
}

function rotate() {
  if (gameOver) return;
  const rotated = rotateMatrix(current.matrix);
  if (!collides(current, 0, 0, rotated)) {
    current.matrix = rotated;
  }
}

function drawCell(x, y, color) {
  const px = x * BLOCK;
  const py = y * BLOCK;
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, BLOCK - 2, BLOCK - 2);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(px + 1, py + 1, BLOCK - 2, 4);
}

function drawBoard() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col]) {
        drawCell(col, row, grid[row][col]);
      }
    }
  }
}

function drawPiece() {
  if (!current || gameOver) return;
  const { matrix, x, y, color } = current;
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (matrix[row][col]) {
        drawCell(x + col, y + row, color);
      }
    }
  }
}

function draw() {
  ctx.fillStyle = "#0f0f1a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawPiece();
}

function update(time = 0) {
  const delta = time - lastTime;
  lastTime = time;

  if (!gameOver) {
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      softDrop();
      dropCounter = 0;
    }
  }

  draw();
  requestAnimationFrame(update);
}

function restart() {
  grid = createGrid();
  score = 0;
  lines = 0;
  gameOver = false;
  dropCounter = 0;
  dropInterval = BASE_DROP_INTERVAL;
  overlayEl.classList.add("hidden");
  updateUI();
  spawn();
}

function handleKeyDown(e) {
  if (e.key === "r" || e.key === "R") {
    restart();
    return;
  }
  if (gameOver) return;

  switch (e.key) {
    case "ArrowLeft":
      e.preventDefault();
      move(-1);
      break;
    case "ArrowRight":
      e.preventDefault();
      move(1);
      break;
    case "ArrowDown":
      e.preventDefault();
      softDrop();
      break;
    case "ArrowUp":
      e.preventDefault();
      rotate();
      break;
    case " ":
      e.preventDefault();
      hardDrop();
      break;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  canvas = document.getElementById("game");
  ctx = canvas.getContext("2d");
  scoreEl = document.getElementById("score");
  linesEl = document.getElementById("lines");
  overlayEl = document.getElementById("overlay");
  restartBtn = document.getElementById("restart-btn");

  document.addEventListener("keydown", handleKeyDown);
  restartBtn.addEventListener("click", restart);

  restart();
  lastTime = 0;
  requestAnimationFrame(update);
});
