const table_miner = document.getElementById('board');

const boardMode = document.getElementById('board-mode');
const squareOffsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],            [0, 1],
    [1, -1],  [1, 0],   [1, 1],
];
const hexOffsets = [
    [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]],
    [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]],
];

// Треугольники считаются соседями, если у них есть общая вершина.
const triangleUpOffsets = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -2], [0, -1], [0, 1], [0, 2],
    [1, -2], [1, -1], [1, 0], [1, 1], [1, 2],
];
const triangleDownOffsets = triangleUpOffsets.map(([dr, dc]) => [-dr, dc]);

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
function create_table(rows, cols = rows) {
    const body = document.createElement('tbody');
    table_miner.classList.toggle('hex-board', boardMode.value === 'hex');
    table_miner.classList.toggle('triangle-board', boardMode.value === 'triangle');

    for (let i = 0; i < rows; i++) {
        const tr = document.createElement("tr");
        for (let j = 0; j < cols; j++) {
            const td = document.createElement("td");
            const btn = document.createElement('button');

            btn.classList.add("minesweeper-cell");
            btn.dataset.row = i;
            btn.dataset.col = j;

            td.appendChild(btn);
            tr.appendChild(td);
        }
        body.appendChild(tr);
    }
    table_miner.appendChild(body);
}

function getNeighbors(row, col) {
    let offsets = squareOffsets;
    if (boardMode.value === 'hex') {
        offsets = hexOffsets[row % 2];
    } else if (boardMode.value === 'triangle') {
        offsets = (row + col) % 2 === 0 ? triangleUpOffsets : triangleDownOffsets;
    }

    return offsets
        .map(([dr, dc]) => table_miner.tBodies[0].rows[row + dr]?.cells[col + dc]?.firstElementChild)
        .filter(Boolean);
}

// ===== Установка мин (безопасный первый клик) =====
function addMines(minesCount, firstCell) {
    const row = Number(firstCell.dataset.row);
    const col = Number(firstCell.dataset.col);
    const safeCells = new Set([firstCell, ...getNeighbors(row, col)]);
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
function revealCell(btn) {
    if (btn.classList.contains('is-revealed')) return;
    if (btn.classList.contains('is-flag')) return;
    if (btn.dataset.isMine === 'true') return;

    btn.classList.add('is-revealed');

    if (btn.dataset.number) {
        if (boardMode.value === 'triangle') {
            btn.textContent = btn.dataset.number;
            return;
        }
        const img = document.createElement('img');
        img.src = `img/num_of_neighbors/open${btn.dataset.number}.png`;
        img.alt = btn.dataset.number;
        img.style.width = '80%';
        btn.appendChild(img);
        return;
    }

    getNeighbors(Number(btn.dataset.row), Number(btn.dataset.col)).forEach(revealCell);
}

// ===== Подсчёт номеров =====
function calculateNumbers() {
    const cells = table_miner.querySelectorAll('.minesweeper-cell');
    cells.forEach(cell => {
        if (cell.dataset.isMine === 'true') return;

        const neighbors = getNeighbors(Number(cell.dataset.row), Number(cell.dataset.col));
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
    timerInterval = null;
    minesLeft = minesCountGlobal;

    // Очистить поле
    table_miner.innerHTML = '';

    // Сбросить отображение
    updateDisplay('time-counter', 0);
    updateDisplay('mine-counter', minesLeft);
    document.getElementById('face-display').src = 'img/ok.png';

    // Пересоздать поле
    create_table(SizePlace);
}

// ===== Старт игры =====
let SizeValue = prompt("Какое поле хотим? 'м', 'с' или 'б'");
let MineCounte = 10;
let SizePlace = 10;

if (SizeValue === 'м') {
    MineCounte = 10;
    SizePlace = 10;
} else if (SizeValue === 'с') {
    MineCounte = 40;
    SizePlace = 15;
} else {
    MineCounte = 80;
    SizePlace = 20;
}

minesCountGlobal = MineCounte;
minesLeft = MineCounte;
updateDisplay('mine-counter', minesLeft);

create_table(SizePlace);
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
