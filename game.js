const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const NEXT_BLOCK_SIZE = 20;

const SHAPES = {
    I: [
        [1, 1, 1, 1]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1]
    ]
};

const COLORS = {
    I: '#00f5ff',
    O: '#ffff00',
    T: '#a855f7',
    S: '#22c55e',
    Z: '#ef4444',
    J: '#3b82f6',
    L: '#f97316'
};

let gameCanvas, gameCtx;
let nextCanvas, nextCtx;
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameInterval = null;
let isGameRunning = false;
let isPaused = false;

let scoreElement, levelElement, linesElement;
let startBtn, pauseBtn, resetBtn;
let gameOverElement, finalScoreElement, restartBtn;

function init() {
    gameCanvas = document.getElementById('gameCanvas');
    gameCtx = gameCanvas.getContext('2d');
    nextCanvas = document.getElementById('nextCanvas');
    nextCtx = nextCanvas.getContext('2d');

    scoreElement = document.getElementById('score');
    levelElement = document.getElementById('level');
    linesElement = document.getElementById('lines');

    startBtn = document.getElementById('startBtn');
    pauseBtn = document.getElementById('pauseBtn');
    resetBtn = document.getElementById('resetBtn');

    gameOverElement = document.getElementById('gameOver');
    finalScoreElement = document.getElementById('finalScore');
    restartBtn = document.getElementById('restartBtn');

    bindEvents();
    drawBoard();
    drawNextPiece();
}

function bindEvents() {
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', togglePause);
    resetBtn.addEventListener('click', resetGame);
    restartBtn.addEventListener('click', resetGame);

    document.addEventListener('keydown', handleKeyPress);
}

function handleKeyPress(e) {
    const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
    
    if (gameKeys.includes(e.key)) {
        e.preventDefault();
    }

    if (!isGameRunning || isPaused) return;

    switch(e.key) {
        case 'ArrowLeft':
            movePiece(-1, 0);
            break;
        case 'ArrowRight':
            movePiece(1, 0);
            break;
        case 'ArrowDown':
            movePiece(0, 1);
            break;
        case 'ArrowUp':
            rotatePiece();
            break;
        case ' ':
            hardDrop();
            break;
    }
}

function createBoard() {
    board = [];
    for (let row = 0; row < ROWS; row++) {
        board[row] = [];
        for (let col = 0; col < COLS; col++) {
            board[row][col] = null;
        }
    }
}

function createPiece(type) {
    return {
        type: type,
        shape: JSON.parse(JSON.stringify(SHAPES[type])),
        color: COLORS[type],
        x: Math.floor(COLS / 2) - Math.floor(SHAPES[type][0].length / 2),
        y: 0
    };
}

function getRandomPiece() {
    const types = Object.keys(SHAPES);
    const randomType = types[Math.floor(Math.random() * types.length)];
    return createPiece(randomType);
}

function startGame() {
    if (isGameRunning && !isPaused) return;

    if (!isGameRunning) {
        createBoard();
        score = 0;
        level = 1;
        lines = 0;
        updateScore();
        
        currentPiece = getRandomPiece();
        nextPiece = getRandomPiece();
    }

    isGameRunning = true;
    isPaused = false;
    gameOverElement.classList.add('hidden');
    
    if (gameInterval) {
        clearInterval(gameInterval);
    }
    gameInterval = setInterval(gameLoop, getGameSpeed());

    drawBoard();
    drawNextPiece();
}

function getGameSpeed() {
    return Math.max(100, 800 - (level - 1) * 80);
}

function gameLoop() {
    if (!isGameRunning || isPaused) return;
    
    movePiece(0, 1);
}

function movePiece(dx, dy) {
    if (!currentPiece) return;

    const newX = currentPiece.x + dx;
    const newY = currentPiece.y + dy;

    if (isValidMove(currentPiece.shape, newX, newY)) {
        currentPiece.x = newX;
        currentPiece.y = newY;
        drawBoard();
        return true;
    }

    if (dy > 0) {
        lockPiece();
        clearLines();
        spawnNewPiece();
        return false;
    }

    return false;
}

function rotatePiece() {
    if (!currentPiece) return;

    const rotatedShape = rotateMatrix(currentPiece.shape);
    
    if (isValidMove(rotatedShape, currentPiece.x, currentPiece.y)) {
        currentPiece.shape = rotatedShape;
        drawBoard();
    }
}

function rotateMatrix(matrix) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const rotated = [];

    for (let col = 0; col < cols; col++) {
        rotated[col] = [];
        for (let row = rows - 1; row >= 0; row--) {
            rotated[col][rows - 1 - row] = matrix[row][col];
        }
    }

    return rotated;
}

function hardDrop() {
    if (!currentPiece) return;

    while (movePiece(0, 1)) {
        score += 2;
    }
    updateScore();
}

function isValidMove(shape, x, y) {
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newX = x + col;
                const newY = y + row;

                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return false;
                }

                if (newY >= 0 && board[newY][newX]) {
                    return false;
                }
            }
        }
    }
    return true;
}

function lockPiece() {
    if (!currentPiece) return;

    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const boardX = currentPiece.x + col;
                const boardY = currentPiece.y + row;

                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
            }
        }
    }
}

function clearLines() {
    let linesCleared = 0;

    for (let row = ROWS - 1; row >= 0; row--) {
        let isFull = true;
        for (let col = 0; col < COLS; col++) {
            if (!board[row][col]) {
                isFull = false;
                break;
            }
        }

        if (isFull) {
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(null));
            linesCleared++;
            row++;
        }
    }

    if (linesCleared > 0) {
        const points = [0, 100, 300, 500, 800];
        score += points[linesCleared] * level;
        lines += linesCleared;
        
        const newLevel = Math.floor(lines / 10) + 1;
        if (newLevel > level) {
            level = newLevel;
            if (gameInterval) {
                clearInterval(gameInterval);
                gameInterval = setInterval(gameLoop, getGameSpeed());
            }
        }

        updateScore();
    }
}

function spawnNewPiece() {
    currentPiece = nextPiece;
    nextPiece = getRandomPiece();

    if (!isValidMove(currentPiece.shape, currentPiece.x, currentPiece.y)) {
        gameOver();
    }

    drawBoard();
    drawNextPiece();
}

function gameOver() {
    isGameRunning = false;
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    finalScoreElement.textContent = score;
    gameOverElement.classList.remove('hidden');
}

function togglePause() {
    if (!isGameRunning) return;
    
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '继续' : '暂停';
    
    if (!isPaused && gameInterval) {
        clearInterval(gameInterval);
        gameInterval = setInterval(gameLoop, getGameSpeed());
    }
}

function resetGame() {
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    
    isGameRunning = false;
    isPaused = false;
    pauseBtn.textContent = '暂停';
    
    createBoard();
    score = 0;
    level = 1;
    lines = 0;
    updateScore();
    
    currentPiece = null;
    nextPiece = null;
    
    gameOverElement.classList.add('hidden');
    drawBoard();
    drawNextPiece();
}

function updateScore() {
    scoreElement.textContent = score;
    levelElement.textContent = level;
    linesElement.textContent = lines;
}

function drawBoard() {
    gameCtx.fillStyle = '#0a0a1a';
    gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

    gameCtx.strokeStyle = '#1a1a2e';
    gameCtx.lineWidth = 1;
    for (let row = 0; row <= ROWS; row++) {
        gameCtx.beginPath();
        gameCtx.moveTo(0, row * BLOCK_SIZE);
        gameCtx.lineTo(gameCanvas.width, row * BLOCK_SIZE);
        gameCtx.stroke();
    }
    for (let col = 0; col <= COLS; col++) {
        gameCtx.beginPath();
        gameCtx.moveTo(col * BLOCK_SIZE, 0);
        gameCtx.lineTo(col * BLOCK_SIZE, gameCanvas.height);
        gameCtx.stroke();
    }

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (board[row][col]) {
                drawBlock(gameCtx, col, row, board[row][col], BLOCK_SIZE);
            }
        }
    }

    if (currentPiece) {
        for (let row = 0; row < currentPiece.shape.length; row++) {
            for (let col = 0; col < currentPiece.shape[row].length; col++) {
                if (currentPiece.shape[row][col]) {
                    const x = currentPiece.x + col;
                    const y = currentPiece.y + row;
                    if (y >= 0) {
                        drawBlock(gameCtx, x, y, currentPiece.color, BLOCK_SIZE);
                    }
                }
            }
        }
    }
}

function drawNextPiece() {
    nextCtx.fillStyle = '#0a0a1a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (!nextPiece) return;

    const shape = nextPiece.shape;
    const offsetX = (nextCanvas.width - shape[0].length * NEXT_BLOCK_SIZE) / 2;
    const offsetY = (nextCanvas.height - shape.length * NEXT_BLOCK_SIZE) / 2;

    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const x = offsetX + col * NEXT_BLOCK_SIZE;
                const y = offsetY + row * NEXT_BLOCK_SIZE;
                drawBlockAtPosition(nextCtx, x, y, nextPiece.color, NEXT_BLOCK_SIZE);
            }
        }
    }
}

function drawBlock(ctx, col, row, color, size) {
    const x = col * size;
    const y = row * size;
    drawBlockAtPosition(ctx, x, y, color, size);
}

function drawBlockAtPosition(ctx, x, y, color, size) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x + 1, y + 1, size - 2, 4);
    ctx.fillRect(x + 1, y + 1, 4, size - 2);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + size - 5, y + 1, 4, size - 2);
    ctx.fillRect(x + 1, y + size - 5, size - 2, 4);
}

window.addEventListener('load', init);