import { Sudoku } from "./sudoku.js";
import { BOX_SIZE, GRID_SIZE } from "./utilities.js";
import { convertIndexToPosition, convertPositionToIndex } from "./utilities.js";

const sudoku = new Sudoku();
let initialGrid = [];
const STORAGE_KEY = 'sudoku_session';
let selectedDifficulty = 'easy';
let cells;
let selectedCell;
let selectedCellIndex;
let timerInterval = null;
let elapsedSeconds = 0;
let isTimerRunning = false;
let movesHistory = [];
let isNotesMode = false;
let notes = createEmptyNotes();
init();

function init() {
    initCells();
    initNumbers();
    initRemover();
    initKeyEvent();
    initLevels();
    initNewGame();
    initUndo();
    initNotesToggle();

    window.addEventListener('beforeunload', saveSession);

    const hasSession = loadSession();

    if (!hasSession) {
        sudoku.generateNewGame('easy');
        initialGrid = sudoku.grid.map(row => [...row]);
        resetGridUI();
        fillCells();
        resetTimer();
        highlightLevelButton('easy');
    } else {
        resetGridUI();
        fillCells();
        highlightLevelButton(selectedDifficulty);
    }
}

function initCells() {
    cells = document.querySelectorAll('.cell');
    initCellsEvent();
}

function fillCells() {
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
        const { row, column } = convertIndexToPosition(i);

        const value = sudoku.grid[row][column];

        if (value !== null) {
            cells[i].innerHTML = value;

            if (initialGrid?.[row]?.[column] !== null) {
                cells[i].classList.add('filled');
            } else {
                cells[i].classList.add('user-input');
            }
        }
    }
}

function initCellsEvent() {
    cells.forEach((cell, index) => {
        cell.addEventListener('click', () => onCellClick(cell, index))
    })
}

function onCellClick(clickedCell, index) {
    cells.forEach(cell => cell.classList.remove('selected', 'highlighted', 'error'));

    if (clickedCell. classList.contains('filled')) {
        selectedCellIndex = null;
        selectedCell = null;
    } else {
        selectedCellIndex = index;
        selectedCell = clickedCell;
        clickedCell.classList.add('selected');
        highlightCellBy(index);
    }

    if (clickedCell.innerHTML === '') return;
    cells.forEach(cell => {
        if (cell.innerHTML === clickedCell.innerHTML) cell.classList.add('selected');
    })
}

function highlightCellBy(index) {
    highlightColumnBy(index);
    highlightRowBy(index);
    highlightBoxBy(index);
}

function highlightColumnBy(index) {
    const column = index % GRID_SIZE;
    for (let row = 0; row < GRID_SIZE; row++) {
        const cellIndex = convertPositionToIndex(row, column);
        cells[cellIndex].classList.add('highlighted');
    }
}

function highlightRowBy(index) {
    const row = Math.floor(index / GRID_SIZE);
    for (let column = 0; column < GRID_SIZE; column++) {
        const cellIndex = convertPositionToIndex(row, column);
        cells[cellIndex].classList.add('highlighted');
    }
}

function highlightBoxBy(index) {
    const column = index % GRID_SIZE;
    const row = Math.floor(index / GRID_SIZE);
    const firstRowInBox = row - row % BOX_SIZE;
    const firstColumnInBox = column - column % BOX_SIZE;

    for (let iRow = firstRowInBox; iRow < firstRowInBox + BOX_SIZE; iRow++) {
        for (let iColumn = firstColumnInBox; iColumn < firstColumnInBox + BOX_SIZE; iColumn++) {
            const cellIndex = convertPositionToIndex(iRow, iColumn);
            cells[cellIndex].classList.add('highlighted');
        }
    }
}

function initNumbers() {
    const numbers = document.querySelectorAll('.number');
    numbers.forEach(number => {
        number.addEventListener('click', () => onNumberClick(parseInt(number.innerHTML)));
    })
}

function onNumberClick(number) {
    if (!selectedCell) return;
    if (selectedCell.classList.contains('filled')) return;
    if (!isTimerRunning) {
        startTimer();
    }

    cells.forEach(cell => cell.classList.remove('error', 'shake', 'zoom', 'selected'));
    selectedCell.classList.add('selected');

    if (isNotesMode) {
    handleNotesInput(number);
    return;
    }

    setValueInSelectedCell(number);

    if (!sudoku.hasEmptyCell()) {
        setTimeout(() => winAnimation(), 500);
    }
}

function setValueInSelectedCell(value) {
    const {row, column} = convertIndexToPosition(selectedCellIndex);
    const duplicatesPositions = sudoku.getDuplicatePositions(row, column, value);

    if (duplicatesPositions.length) {
        highlightDuplicats(duplicatesPositions);
        return;
    }

    const oldValue = sudoku.grid[row][column];

    movesHistory.push({
        row,
        column,
        oldValue
    });

    sudoku.grid[row][column] = value;
    notes[row][column].clear();
    selectedCell.innerHTML = value;
    selectedCell.classList.add('user-input');
    setTimeout(() => selectedCell.classList.add('zoom'), 0);
    saveSession();
}

function highlightDuplicats(duplicatesPositions) {
    duplicatesPositions.forEach(duplicate => {
        const index = convertPositionToIndex(duplicate.row, duplicate.column);
        setTimeout(() => cells[index].classList.add('error', 'shake'), 0);
    })
}

function initRemover() {
    const remover = document.querySelector('.remove');
    remover.addEventListener('click', () => onRemoveClick());
}

function onRemoveClick() {
    if (!selectedCell) return;
    if (selectedCell.classList.contains('filled')) return;

    cells.forEach(cell => cell.classList.remove('error', 'shake', 'zoom', 'selected'));
    selectedCell.classList.add('selected');
    const {row, column} = convertIndexToPosition(selectedCellIndex);
    selectedCell.innerHTML = '';
    selectedCell.classList.remove('user-input');
    sudoku.grid[row][column] = null;
    notes[row][column].clear();
    saveSession();
}

function initKeyEvent() {
    document.addEventListener('keydown', event => {
        if (event.key === 'Backspace') {
            onRemoveClick();
        } else if (event.key >= '1' && event.key <= '9') {
            onNumberClick(parseInt(event.key));
        }
    })
}

function winAnimation() {
    cells.forEach(cell => cell.classList.remove('error', 'shake', 'zoom', 'selected', 'highlighted'));
    cells.forEach((cell, i) => {
        setTimeout(() => cell.classList.add('highlighted', 'zoom'), i * 15);
    });
    for (let i  = 1; i < 10; i++) {
        setTimeout(() => cells.forEach(cell => cell.classList.toggle('highlighted')), 500 + cells.length*15 + 300*i);
    }
}

function initLevels() {
    const levelButtons = document.querySelectorAll('.level');

    levelButtons.forEach(button => {
        button.addEventListener('click', () => {
            const newDifficulty = button.dataset.level;
            
            if (selectedDifficulty === newDifficulty) return;
            
            selectedDifficulty = newDifficulty;

            levelButtons.forEach(btn => btn.classList.remove('selected'));
            button.classList.add('selected');

            sudoku.generateNewGame(selectedDifficulty);
            initialGrid = sudoku.grid.map(row => [...row]);
            resetGridUI();
            fillCells();
            resetTimer();
            stopTimer();

            saveSession();
        });
    });
}

function highlightLevelButton(difficulty) {
    const levelButtons = document.querySelectorAll('.level');
    levelButtons.forEach(btn => {
        btn.classList.remove('selected');
        if (btn.dataset.level === difficulty) {
            btn.classList.add('selected');
        }
    });
}

function initNewGame() {
    const newGameBtn = document.querySelector('.new-game');

    newGameBtn.addEventListener('click', () => {
        sudoku.generateNewGame(selectedDifficulty);
        initialGrid = sudoku.grid.map(row => [...row]);

        resetGridUI();
        fillCells();
        resetTimer();

        saveSession();
    });
}

function resetGridUI() {
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.classList.remove('filled', 'selected', 'highlighted', 'error', 'shake', 'zoom', 'user-input');
    });

    selectedCell = null;
    selectedCellIndex = null;

    movesHistory = [];
    notes = createEmptyNotes();
}

function startTimer() {
    if (isTimerRunning) return;

    isTimerRunning = true;

    timerInterval = setInterval(() => {
        elapsedSeconds++;
        updateTimerUI();
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    isTimerRunning = false;

    saveSession();
}

function resetTimer() {
    stopTimer();
    elapsedSeconds = 0;
    updateTimerUI();
}

function updateTimerUI() {
    const timer = document.querySelector('.timer');

    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;

    const formatted =
        String(minutes).padStart(2, '0') +
        ':' +
        String(seconds).padStart(2, '0');

    timer.innerHTML = formatted;
}

function initUndo() {
    const undoBtn = document.querySelector('.undo');

    undoBtn.addEventListener('click', () => {
        undoLastMove();
    });
}

function undoLastMove() {
    if (!movesHistory.length) return;

    const lastMove = movesHistory.pop();
    const { row, column, oldValue } = lastMove;

    const index = convertPositionToIndex(row, column);
    const cell = cells[index];

    sudoku.grid[row][column] = oldValue;
    if (oldValue === null) {
    notes[row][column] = new Set();
    }
    cell.innerHTML = oldValue !== null ? oldValue : '';

    cell.classList.remove('error', 'shake', 'zoom');
    saveSession();
}

function createEmptyNotes() {
    return new Array(GRID_SIZE)
        .fill()
        .map(() =>
            new Array(GRID_SIZE)
                .fill()
                .map(() => new Set())
        );
}

function initNotesToggle() {
    const btn = document.querySelector('.notes-toggle');

    btn.addEventListener('click', () => {
        isNotesMode = !isNotesMode;
        btn.classList.toggle('selected', isNotesMode);
    });
}

function handleNotesInput(number) {
    if (!selectedCell) return;
    if (selectedCell.classList.contains('filled')) return;

    const { row, column } = convertIndexToPosition(selectedCellIndex);
    const cellNotes = notes[row][column];

    if (cellNotes.has(number)) {
        cellNotes.delete(number);
    } else {
        cellNotes.add(number);
    }

    renderNotesInCell(selectedCell, cellNotes);
    saveSession();
}

function renderNotesInCell(cell, notesSet) {
    if (!notesSet.size) {
        cell.innerHTML = '';
        return;
    }

    const sorted = [...notesSet].sort((a, b) => a - b);

    cell.innerHTML = `
        <div class="notes">
            ${sorted.map(n => `<span>${n}</span>`).join('')}
        </div>
    `;
}

function saveSession() {
    const serializedNotes = notes.map(row =>
        row.map(set => [...set])
    );

    const data = {
        grid: sudoku.grid,
        initialGrid,
        notes: serializedNotes,
        history: movesHistory,
        difficulty: selectedDifficulty,
        timer: elapsedSeconds
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSession() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return false;

    const parsed = JSON.parse(data);

    sudoku.grid = parsed.grid;
    initialGrid = parsed.initialGrid || parsed.grid.map(row =>
        row.map(cell => cell !== null ? cell : null)
    );

    notes = parsed.notes.map(row =>
        row.map(arr => new Set(arr))
    );

    movesHistory = parsed.history || [];
    selectedDifficulty = parsed.difficulty || 'easy';
    elapsedSeconds = parsed.timer || 0;

    updateTimerUI();
    renderAllNotes();
    if (elapsedSeconds > 0) {
        startTimer();
    }

    return true;
}

function renderAllNotes() {
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
        const { row, column } = convertIndexToPosition(i);
        const cell = cells[i];

        if (sudoku.grid[row][column] === null) {
            renderNotesInCell(cell, notes[row][column]);
        }
    }
}
