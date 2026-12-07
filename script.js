const table_miner = document.getElementById('board');

const boardMode = document.getElementById('board-mode');
const layerControls = document.getElementById('layer-controls');
const layerZ = document.getElementById('layer-z');
const layerW = document.getElementById('layer-w');
const layerWControl = document.getElementById('layer-w-control');
const layerHelp = document.getElementById('layer-help');
const sliceProgress = document.getElementById('slice-progress');
const squareOffsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],            [0, 1],
    [1, -1],  [1, 0],   [1, 1],
];
// В этой мозаике соседи имеют общее ребро. Нечётные ряды содержат квадраты.
const octagonOffsets = [
    [-2, 0], [2, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 0], [1, -1], [1, 0],
];
const insetSquareOffsets = [[-1, 0], [-1, 1], [1, 0], [1, 1]];

// Шесть боковых граней призмы и две грани между слоями.
const hexPrismOffsets = [
    [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]],
    [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]],
].map(offsets => [...offsets, [0, 0, -1], [0, 0, 1]]);

// Треугольники считаются соседями, если у них есть общая вершина.
const triangleUpOffsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -2], [0, -1], [0, 1], [0, 2],
    [1, -2], [1, -1], [1, 0], [1, 1], [1, 2],
];
const triangleDownOffsets = triangleUpOffsets.map(([dr, dc]) => [-dr, dc]);

// Сдвиги на одну клетку по каждой оси, включая диагонали между слоями.
const planeOffsets = [[0, 0], ...squareOffsets];
const fourDimensionalOffsets = planeOffsets.flatMap(([dz, dw]) =>
    (dz === 0 && dw === 0 ? squareOffsets : planeOffsets)
        .map(([dr, dc]) => [dr, dc, dz, dw])
);

let slices = [];
let visibleSlice;
let resultTimeout = null;
let seconds = 0;
let timerInterval = null;
let minesCountGlobal = 10;
let minesLeft = 10;
let isGameOver = false;
let isFirstClick = true;

// ===== Инициализация =====
updateDisplay('time-counter', 0);

// ===== Создание поля =====
function createSlice(size, z, w) {
    const body = document.createElement('tbody');
    body.hidden = true;

    const octagonal = boardMode.value === 'octagon';
    const rows = octagonal ? size * 2 - 1 : size;
    if (octagonal) body.style.setProperty('--board-tracks', size * 2);
    for (let row = 0; row < rows; row++) {
        const tr = body.insertRow();
        const isInsetRow = octagonal && row % 2 === 1;
        if (isInsetRow) tr.classList.add('inset-row');
        const cols = isInsetRow ? size - 1 : size;
        for (let col = 0; col < cols; col++) {
            const btn = document.createElement('button');
            btn.classList.add('minesweeper-cell');
            btn.dataset.row = row;
            btn.dataset.col = col;
            btn.dataset.z = z;
            btn.dataset.w = w;
            const tile = tr.insertCell();
            if (octagonal) {
                tile.style.gridRow = `${row + 1} / span 2`;
                tile.style.gridColumn = `${col * 2 + (isInsetRow ? 2 : 1)} / span 2`;
            }
            tile.appendChild(btn);
        }
    }
    return body;
}

function createBoard({ size, depth = 1, fourthAxis = 1 }) {
    const hex3d = boardMode.value === 'hex3d';
    const fourDimensional = boardMode.value === '4d';
    table_miner.classList.toggle('octagon-board', boardMode.value === 'octagon');
    table_miner.classList.toggle('hex-board', hex3d);
    table_miner.classList.toggle('triangle-board', boardMode.value === 'triangle');
    table_miner.classList.toggle('four-dimensional-board', fourDimensional);
    layerControls.hidden = !hex3d && !fourDimensional;
    layerWControl.hidden = !fourDimensional;
    layerHelp.textContent = hex3d
        ? 'Числа учитывают шесть соседей в слое и клетки прямо над и под ним.'
        : 'Числа учитывают соседей по X, Y, Z и W.';

    slices = Array.from({ length: depth }, (_, z) =>
        Array.from({ length: fourthAxis }, (_, w) => createSlice(size, z, w))
    );
    table_miner.replaceChildren(...slices.flat());

    layerZ.replaceChildren(...slices.map((_, i) => new Option(i + 1, i)));
    layerW.replaceChildren(...slices[0].map((_, i) => new Option(i + 1, i)));
    visibleSlice = null;
    showSlice();
}

function showSlice() {
    if (visibleSlice) visibleSlice.hidden = true;
    visibleSlice = slices[layerZ.value][layerW.value];
    visibleSlice.hidden = false;
    updateSliceProgress();
}

function updateSliceProgress() {
    if (layerControls.hidden) return;

    const revealed = visibleSlice.querySelectorAll('.is-revealed').length;
    const total = visibleSlice.querySelectorAll('.minesweeper-cell').length;
    sliceProgress.textContent = `Открыто в срезе: ${revealed} из ${total}`;
}

function getNeighbors(cell) {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const z = Number(cell.dataset.z);
    const w = Number(cell.dataset.w);
    let offsets = squareOffsets;
    if (boardMode.value === 'octagon') {
        offsets = row % 2 === 0 ? octagonOffsets : insetSquareOffsets;
    } else if (boardMode.value === 'hex3d') {
        offsets = hexPrismOffsets[row % 2];
    } else if (boardMode.value === 'triangle') {
        offsets = (row + col) % 2 === 0 ? triangleUpOffsets : triangleDownOffsets;
    } else if (boardMode.value === '4d') {
        offsets = fourDimensionalOffsets;
    }

    return offsets
        .map(([dr, dc, dz = 0, dw = 0]) =>
            slices[z + dz]?.[w + dw]?.rows[row + dr]?.cells[col + dc]?.firstElementChild
        )
        .filter(Boolean);
}

// ===== Установка мин (безопасный первый клик) =====
function addMines(minesCount, firstCell) {
    const safeCells = new Set([firstCell, ...getNeighbors(firstCell)]);
    const candidates = Array.from(table_miner.querySelectorAll('.minesweeper-cell'))
        .filter(cell => !safeCells.has(cell));

    // Фишер-Йетс вместо sort(() => 0.5 - Math.random())
    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    candidates.slice(0, minesCount).forEach(cell => {
        cell.dataset.isMine = "true";
    });
}

// ===== Флаги =====
function toggleFlag(btn) {
    if (isGameOver) return;
    if (btn.classList.contains('is-revealed')) return;

    if (!btn.classList.contains('is-flag')) {
        btn.classList.add('is-flag');
        minesLeft--;
    } else {
        btn.classList.remove('is-flag');
        minesLeft++;
    }
    updateDisplay('mine-counter', minesLeft);
}

// ===== Обработка кликов =====
table_miner.addEventListener('click', (e) => {
    if (isGameOver) return;
    const btn = e.target.closest('.minesweeper-cell');
    if (!btn || btn.classList.contains('is-flag')) return;

    if (isFirstClick) {
        addMines(minesCountGlobal, btn);
        calculateNumbers();
        isFirstClick = false;
    }

    startTimer();

    if (btn.dataset.isMine === 'true') {
        gameOver(false);
    } else {
        revealCell(btn);
        updateSliceProgress();
    }
    checkWin();
});

table_miner.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const btn = e.target.closest('.minesweeper-cell');
    if (btn) toggleFlag(btn);
});

// ===== Отображение цифр =====
function updateDisplay(containerId, value) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const images = container.querySelectorAll('img');
    const stringValue = Math.min(Math.max(value, 0), 999).toString().padStart(3, '0');

    for (let i = 0; i < 3; i++) {
        images[i].src = `img/digits/digit${stringValue[i]}.png`;
    }
}

// ===== Таймер =====
function startTimer() {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
        seconds++;
        updateDisplay('time-counter', seconds);
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

// ===== Открытие клетки =====
function revealCell(firstCell) {
    const pending = [firstCell];
    while (pending.length > 0) {
        const btn = pending.pop();
        if (btn.classList.contains('is-revealed') || btn.classList.contains('is-flag')) continue;
        if (btn.dataset.isMine === 'true') continue;

        btn.classList.add('is-revealed');
        if (!btn.dataset.number) {
            pending.push(...getNeighbors(btn));
        } else if (['triangle', 'octagon', 'hex3d', '4d'].includes(boardMode.value)) {
            btn.textContent = btn.dataset.number;
        } else {
            const img = document.createElement('img');
            img.src = `img/num_of_neighbors/open${btn.dataset.number}.png`;
            img.alt = btn.dataset.number;
            img.style.width = '80%';
            btn.appendChild(img);
        }
    }
}

// ===== Подсчёт номеров =====
function calculateNumbers() {
    const cells = table_miner.querySelectorAll('.minesweeper-cell');
    cells.forEach(cell => {
        if (cell.dataset.isMine === 'true') return;

        const neighbors = getNeighbors(cell);
        const minesNearby = neighbors.filter(neighbor => neighbor.dataset.isMine === 'true').length;
        if (minesNearby > 0) cell.dataset.number = minesNearby;
    });
}

// ===== Победа =====
function checkWin() {
    if (isGameOver) return;
    const allCells = document.querySelectorAll('.minesweeper-cell');
    const revealedCells = document.querySelectorAll('.minesweeper-cell.is-revealed');

    if (allCells.length - revealedCells.length === minesCountGlobal) {
        gameOver(true);
    }
}

// ===== Конец игры =====
function gameOver(win) {
    isGameOver = true;
    stopTimer();

    const face = document.getElementById('face-display');
    if (face) face.src = win ? 'img/win.png' : 'img/dead.png';

    // Показать все мины
    document.querySelectorAll('.minesweeper-cell').forEach(cell => {
        if (cell.dataset.isMine === "true" && !cell.classList.contains('is-flag')) {
            cell.classList.add('is-mine');
        }
    });

    resultTimeout = setTimeout(() => {
        if (win) alert('Красава!');
        else alert('Бро, тебе надо тренироваться');
    }, 100);
}

// ===== Рестарт без перезагрузки =====
function restartGame() {
    stopTimer();
    clearTimeout(resultTimeout);

    // Сбросить состояние
    isGameOver = false;
    isFirstClick = true;
    seconds = 0;
    const board = difficulty[boardMode.value] ?? difficulty.flat;
    minesCountGlobal = board.mines;
    minesLeft = minesCountGlobal;

    // Сбросить отображение
    updateDisplay('time-counter', 0);
    updateDisplay('mine-counter', minesLeft);
    document.getElementById('face-display').src = 'img/ok.png';

    // Пересоздать поле
    createBoard(board);
}

// ===== Старт игры =====
const small = {
    flat: { size: 10, mines: 10 },
    hex3d: { size: 8, depth: 4, mines: 32 },
    '4d': { size: 4, depth: 4, fourthAxis: 4, mines: 18 },
};
const medium = {
    flat: { size: 15, mines: 40 },
    hex3d: { size: 10, depth: 6, mines: 90 },
    '4d': { size: 5, depth: 5, fourthAxis: 5, mines: 45 },
};
const large = {
    flat: { size: 20, mines: 80 },
    hex3d: { size: 12, depth: 8, mines: 200 },
    '4d': { size: 6, depth: 6, fourthAxis: 6, mines: 100 },
};
const sizeChoice = prompt("Какое поле хотим? 'м', 'с' или 'б'");
const difficulty = sizeChoice === 'м' ? small : sizeChoice === 'с' ? medium : large;

restartGame();
layerZ.addEventListener('change', showSlice);
layerW.addEventListener('change', showSlice);
boardMode.addEventListener('change', restartGame);
document.getElementById('face-display').addEventListener('click', restartGame);
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;

    function setTheme(isLight) {
        if (isLight) {
            document.body.classList.add('light-theme');
            btn.textContent = '☀️';
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.remove('light-theme');
            btn.textContent = '🌙';
            localStorage.setItem('theme', 'dark');
        }
    }

    // Ставим тему при загрузке
    setTheme(localStorage.getItem('theme') === 'light');

    // Обработчик клика
    btn.addEventListener('click', () => {
        setTheme(!document.body.classList.contains('light-theme'));
    });
});
