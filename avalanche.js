(() => {
    const mode = document.getElementById('board-mode');
    const section = document.getElementById('avalanche');
    const grid = document.getElementById('avalanche-grid');
    const status = document.getElementById('avalanche-status');
    const probe = section.querySelector('[data-move="flag"]');
    const width = 8;
    const height = 13;
    const target = 10;
    const shapes = [
        [[0, 0], [1, 0], [0, 1]],
        [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [0, 1], [1, 1], [1, 2]],
        [[0, 1], [1, 0], [1, 1], [1, 2]],
    ];

    let board;
    let piece;
    let defused;
    let probing;
    let result;

    const tiles = Array.from({ length: width * height }, (_, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.index = i;
        grid.append(button);
        return button;
    });

    function spawn() {
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        const mineIndex = Math.floor(Math.random() * shape.length);
        piece = {
            row: 0,
            col: 3,
            blocks: shape.map(([row, col], i) => ({ row, col, mine: i === mineIndex, open: i === (mineIndex + 1) % shape.length })),
        };
        if (!fits(piece)) result = 'Шахта переполнена';
    }

    function fits(candidate) {
        return candidate.blocks.every(block => {
            const row = candidate.row + block.row;
            const col = candidate.col + block.col;
            return row >= 0 && row < height && col >= 0 && col < width && !board[row][col];
        });
    }

    function lower() {
        const next = { ...piece, row: piece.row + 1 };
        if (fits(next)) {
            piece = next;
            return true;
        }

        for (const block of piece.blocks) {
            board[piece.row + block.row][piece.col + block.col] = block;
        }
        spawn();
        return false;
    }

    function settle() {
        for (let col = 0; col < width; col++) {
            // Падающая фигура остаётся препятствием, пока не закрепится.
            const barriers = piece.blocks
                .filter(block => piece.col + block.col === col)
                .map(block => piece.row + block.row);
            let floor = height - 1;
            for (let row = height - 1; row >= 0; row--) {
                if (barriers.includes(row)) {
                    floor = row - 1;
                } else if (board[row][col]) {
                    const block = board[row][col];
                    board[row][col] = null;
                    board[floor--][col] = block;
                }
            }
        }
    }

    function nearbyMines(row, col) {
        return [-1, 0, 1].reduce((count, dr) => count + [-1, 0, 1].filter(dc =>
            (dr || dc) && board[row + dr]?.[col + dc]?.mine
        ).length, 0);
    }

    function inspect(index, defuse) {
        if (result) return;
        const row = Math.floor(index / width);
        const col = index % width;
        const block = board[row][col];
        if (!block || block.open) return;

        if (block.mine !== defuse) {
            result = defuse ? 'Щуп задел безопасный блок' : 'Мина взорвалась';
        } else if (defuse) {
            board[row][col] = null;
            defused++;
            settle();
            if (defused === target) result = 'Шахта обезврежена';
        } else {
            block.open = true;
        }

        if (!result) lower();
        render();
    }

    function render() {
        const falling = new Set(piece.blocks.map(block =>
            (piece.row + block.row) * width + piece.col + block.col
        ));
        tiles.forEach((button, index) => {
            const row = Math.floor(index / width);
            const col = index % width;
            const block = board[row][col];
            const active = !result && falling.has(index);
            const clue = block?.open ? nearbyMines(row, col) : null;
            button.className = active ? 'falling' : block?.open ? 'open' : block ? 'covered' : '';
            button.textContent = clue ?? (result && block?.mine ? '✹' : '');
            button.disabled = !!result || !block || block.open;
            if (block) button.setAttribute('aria-label', clue === null ? `Закрытый блок ${row + 1}, ${col + 1}` : `Соседних мин: ${clue}`);
        });
        status.textContent = result ? `${result} · ${defused}/${target}` : `Обезврежено: ${defused}/${target}`;
        probe.setAttribute('aria-pressed', probing);
    }

    function restart() {
        board = Array.from({ length: height }, () => Array(width).fill(null));
        defused = 0;
        probing = false;
        result = '';
        spawn();
        render();
    }

    function move(action) {
        if (action === 'restart') {
            restart();
            return;
        }
        if (result) return;
        if (action === 'flag') {
            probing = !probing;
        } else if (action === 'drop') {
            while (lower()) {
                // Опускаем только текущую фигуру.
            }
        } else {
            const next = { ...piece };
            if (action === 'rotate') {
                const bottom = Math.max(...piece.blocks.map(block => block.row));
                next.blocks = piece.blocks.map(block => ({ ...block, row: block.col, col: bottom - block.row }));
                next.col = Math.min(next.col, width - 1 - bottom);
            } else if (action !== 'down') {
                next.col += action === 'left' ? -1 : 1;
            }
            if (fits(next)) piece = next;
            lower();
        }
        render();
    }

    grid.addEventListener('click', event => {
        const tile = event.target.closest('button');
        if (tile) inspect(Number(tile.dataset.index), probing);
    });
    grid.addEventListener('contextmenu', event => {
        event.preventDefault();
        const tile = event.target.closest('button');
        if (tile) inspect(Number(tile.dataset.index), true);
    });
    section.querySelector('.avalanche-controls').addEventListener('click', event => {
        const action = event.target.closest('button')?.dataset.move;
        if (action) move(action);
    });
    document.addEventListener('keydown', event => {
        if (section.hidden || event.target.closest('select, input') || (event.key === ' ' && event.target.closest('button'))) return;
        const action = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down', ' ': 'drop' }[event.key];
        if (!action) return;
        event.preventDefault();
        move(action);
    });
    mode.addEventListener('change', () => {
        section.hidden = mode.value !== 'avalanche';
        if (!section.hidden) restart();
    });
})();
