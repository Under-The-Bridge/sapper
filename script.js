const table_miner = document.querySelector("table");
updateDisplay('time-counter', 0);
let seconds = 0;
let timerInterval = null;

function create_table(rowsCount) {
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < rowsCount; i++) {
        const tr = document.createElement("tr");
        for (let j = 0; j < rowsCount; j++) {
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

function addMines(minesCount) {
    const allCells = Array.from(document.querySelectorAll('.minesweeper-cell'));
    const shuffled = allCells.sort(() => 0.5 - Math.random());
    const selectedMines = shuffled.slice(0, minesCount);

    selectedMines.forEach(cell => {
        cell.dataset.isMine = "true";
    });
}


let minesCountGlobal = 10; 
let minesLeft = minesCountGlobal; 


updateDisplay('mine-counter', minesLeft);

function toggleFlag(btn) {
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


table_miner.addEventListener('mousedown', (e) => {
    const btn = e.target;

    if (!btn.classList.contains('minesweeper-cell')) return;


    if (e.button === 0) {
        startTimer();
        if (btn.dataset.isMine === "true") {
            stopTimer();
            btn.classList.add('is-mine');
             document.getElementById('face-display').src = 'img/dead.png';
            setTimeout(() => { alert('Бро тебе надо тренироваться'); location.reload(); }, 100);
        } else {
            revealCell(parseInt(btn.dataset.row), parseInt(btn.dataset.col));
        }
    }

    if (e.button === 2) {
        toggleFlag(btn);
    }

     checkWin(); 

});

table_miner.addEventListener('contextmenu', (e) => {
    e.preventDefault();
});


function updateDisplay(containerId, value) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const images = container.querySelectorAll('img');
    const stringValue = Math.min(Math.max(value, 0), 999).toString().padStart(3, '0');

    for (let i = 0; i < 3; i++) {
        const digit = stringValue[i];
        images[i].src = `img/digits/digit${digit}.png`;
    }
}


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

function revealCell(row, col) {
    const btn = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);

    if (!btn || btn.classList.contains('is-revealed') || btn.classList.contains('is-flag')) return;

    btn.classList.add('is-revealed');
    btn.disabled = true;

    if (btn.dataset.number) {
        const num = btn.dataset.number;

        const img = document.createElement('img');
        img.src = `img/num_of_neighbors/open${num}.png`;
        img.style.width = '80%';
        btn.appendChild(img);
        return;
    }


    if (!btn.dataset.isMine) {
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                revealCell(row + i, col + j);
            }
        }
    }
}

function calculateNumbers(rowsCount) {
    const cells = document.querySelectorAll('.minesweeper-cell');
    cells.forEach(cell => {
        if (cell.dataset.isMine === "true") return;

        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        let minesNearby = 0;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                const neighbor = document.querySelector(
                    `[data-row="${row + i}"][data-col="${col + j}"]`
                );
                if (neighbor && neighbor.dataset.isMine === "true") {
                    minesNearby++;
                }
            }
        }

        if (minesNearby > 0) {
            cell.dataset.number = minesNearby;
        }
    });
}

function checkWin() {
    const allCells = document.querySelectorAll('.minesweeper-cell');
    const revealedCells = document.querySelectorAll('.is-revealed');

    if (allCells.length - revealedCells.length === minesCountGlobal) {
        stopTimer();

        const face = document.getElementById('face-display');
        if (face) face.src = 'img/win.png'; 


        allCells.forEach(cell => cell.disabled = true);
        
        setTimeout(() => {
            alert('Красава');
        }, 100);
    }
}
let SizeValue = prompt("Какое поле хотим? 'м', 'с' или 'б'");
let MineCounte = 0; 
let SizePlace = 0;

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
addMines(MineCounte);
calculateNumbers(SizePlace);