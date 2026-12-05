<<<<<<< HEAD
const table_miner = document.querySelector("table");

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
    const fragment = document.createDocumentFragment();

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
        fragment.appendChild(tr);
    }
    table_miner.appendChild(fragment);
}

// ===== Установка мин (безопасный первый клик) =====
function addMines(minesCount, safeRow = null, safeCol = null) {
    const allCells = Array.from(document.querySelectorAll('.minesweeper-cell'));

    // Исключаем безопасную клетку и её соседей (чтобы первый клик открывал область)
    const safeCells = new Set();
    if (safeRow !== null && safeCol !== null) {
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                safeCells.add(`${safeRow + i},${safeCol + j}`);
            }
        }
    }

    const candidates = allCells.filter(cell => {
        const key = `${cell.dataset.row},${cell.dataset.col}`;
        return !safeCells.has(key);
    });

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
table_miner.addEventListener('mousedown', (e) => {
    if (isGameOver) return;
    const btn = e.target;
    if (!btn.classList.contains('minesweeper-cell')) return;

    if (e.button === 0) {
        // Первый клик — расставляем мины с учётом безопасной зоны
        if (isFirstClick) {
            const row = parseInt(btn.dataset.row);
            const col = parseInt(btn.dataset.col);
            addMines(minesCountGlobal, row, col);
            calculateNumbers();
            isFirstClick = false;
        }

        startTimer();

        if (btn.dataset.isMine === "true") {
            gameOver(false);
        } else {
            revealCell(parseInt(btn.dataset.row), parseInt(btn.dataset.col));
        }
        checkWin();
    }

    if (e.button === 2) {
        toggleFlag(btn);
    }
});

table_miner.addEventListener('contextmenu', (e) => e.preventDefault());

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
function revealCell(row, col) {
    const btn = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!btn) return;
    if (btn.classList.contains('is-revealed')) return;
    if (btn.classList.contains('is-flag')) return;
    if (btn.dataset.isMine === "true") return; // не открываем мины рекурсией

    btn.classList.add('is-revealed');

    if (btn.dataset.number) {
        const img = document.createElement('img');
        img.src = `img/num_of_neighbors/open${btn.dataset.number}.png`;
        img.style.width = '80%';
        btn.appendChild(img);
        return;
    }

    // Клетка без номера — открываем соседей
    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue;
            revealCell(row + i, col + j);
        }
    }
}

// ===== Подсчёт номеров =====
function calculateNumbers() {
    const cells = document.querySelectorAll('.minesweeper-cell');
    cells.forEach(cell => {
        if (cell.dataset.isMine === "true") return;

        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        let minesNearby = 0;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                const neighbor = document.querySelector(
                    `[data-row="${row + i}"][data-col="${col + j}"]`
                );
                if (neighbor && neighbor.dataset.isMine === "true") minesNearby++;
            }
        }

        if (minesNearby > 0) {
            cell.dataset.number = minesNearby;
        }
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

    setTimeout(() => {
        if (win) alert('Красава!');
        else alert('Бро, тебе надо тренироваться');
    }, 100);
}

// ===== Рестарт без перезагрузки =====
function restartGame() {
    // Остановить таймер
    stopTimer();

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
// Мины и числа ставим при первом клике — см. обработчик mousedown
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
=======
const table_miner = document.querySelector("table");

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
    const fragment = document.createDocumentFragment();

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
        fragment.appendChild(tr);
    }
    table_miner.appendChild(fragment);
}

// ===== Установка мин (безопасный первый клик) =====
function addMines(minesCount, safeRow = null, safeCol = null) {
    const allCells = Array.from(document.querySelectorAll('.minesweeper-cell'));

    // Исключаем безопасную клетку и её соседей (чтобы первый клик открывал область)
    const safeCells = new Set();
    if (safeRow !== null && safeCol !== null) {
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                safeCells.add(`${safeRow + i},${safeCol + j}`);
            }
        }
    }

    const candidates = allCells.filter(cell => {
        const key = `${cell.dataset.row},${cell.dataset.col}`;
        return !safeCells.has(key);
    });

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
table_miner.addEventListener('mousedown', (e) => {
    if (isGameOver) return;
    const btn = e.target;
    if (!btn.classList.contains('minesweeper-cell')) return;

    if (e.button === 0) {
        // Первый клик — расставляем мины с учётом безопасной зоны
        if (isFirstClick) {
            const row = parseInt(btn.dataset.row);
            const col = parseInt(btn.dataset.col);
            addMines(minesCountGlobal, row, col);
            calculateNumbers();
            isFirstClick = false;
        }

        startTimer();

        if (btn.dataset.isMine === "true") {
            gameOver(false);
        } else {
            revealCell(parseInt(btn.dataset.row), parseInt(btn.dataset.col));
        }
        checkWin();
    }

    if (e.button === 2) {
        toggleFlag(btn);
    }
});

table_miner.addEventListener('contextmenu', (e) => e.preventDefault());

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
function revealCell(row, col) {
    const btn = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!btn) return;
    if (btn.classList.contains('is-revealed')) return;
    if (btn.classList.contains('is-flag')) return;
    if (btn.dataset.isMine === "true") return; // не открываем мины рекурсией

    btn.classList.add('is-revealed');

    if (btn.dataset.number) {
        const img = document.createElement('img');
        img.src = `img/num_of_neighbors/open${btn.dataset.number}.png`;
        img.style.width = '80%';
        btn.appendChild(img);
        return;
    }

    // Клетка без номера — открываем соседей
    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue;
            revealCell(row + i, col + j);
        }
    }
}

// ===== Подсчёт номеров =====
function calculateNumbers() {
    const cells = document.querySelectorAll('.minesweeper-cell');
    cells.forEach(cell => {
        if (cell.dataset.isMine === "true") return;

        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        let minesNearby = 0;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                const neighbor = document.querySelector(
                    `[data-row="${row + i}"][data-col="${col + j}"]`
                );
                if (neighbor && neighbor.dataset.isMine === "true") minesNearby++;
            }
        }

        if (minesNearby > 0) {
            cell.dataset.number = minesNearby;
        }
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

    setTimeout(() => {
        if (win) alert('Красава!');
        else alert('Бро, тебе надо тренироваться');
    }, 100);
}

// ===== Рестарт без перезагрузки =====
function restartGame() {
    // Остановить таймер
    stopTimer();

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
// Мины и числа ставим при первом клике — см. обработчик mousedown
>>>>>>> a9df8bc5b1abbd3ffdb6c500c68d03cd533c080e
