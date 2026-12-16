import { BOX_SIZE, GRID_SIZE } from "./utilities.js";

export function generateSudoku(difficulty = 'easy') {
    const sudoku = createEmptyGrid();
    resolveSudoku(sudoku);
    return removeCells(sudoku, difficulty);
}

function createEmptyGrid() {
    return new Array(GRID_SIZE).fill().map(() => new Array(GRID_SIZE).fill(null));
}

function resolveSudoku(grid) {
    const emptyCell = findEmptyCell(grid);
    if (!emptyCell) return true;

    const numbers = getRandomNumbers();

    for (let i=0; i<numbers.length; i++) {
        if (!validate(grid, emptyCell.row, emptyCell.column, numbers[i])) continue;

        grid[emptyCell.row][emptyCell.column] = numbers[i];

        if (resolveSudoku(grid)) return true;

          grid[emptyCell.row][emptyCell.column] = null;
    }
}

export function findEmptyCell(grid) {
    for (let row = 0; row< GRID_SIZE; row++) {
        for (let column = 0; column < GRID_SIZE; column++) {
            if (grid[row][column] === null) return {row, column};
        }
    }
    return null;
}

function getRandomNumbers() {
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9]

    for (let i = numbers.length -1; i >=0; i--) {
        const randomIndex = Math.floor(Math.random() * (i+1));
        [numbers[i], numbers[randomIndex]] = [numbers[randomIndex], numbers[i]];
    }

    return numbers;
}

function validate(grid, row, column, value) {
    return validateColumn(grid, row, column, value)
                    && validateRow(grid, row, column, value)
                    && validateBox(grid, row, column, value);
}

function validateColumn(grid, row, column, value) {
    for (let iRow=0; iRow< GRID_SIZE; iRow++) {
        if (grid[iRow][column] === value && iRow !== row) return false;
    }
    return true;
}

function validateRow(grid, row, column, value) {
    for (let iColumn = 0; iColumn < GRID_SIZE; iColumn++) {
        if (grid[row][iColumn] === value && iColumn !== column) return false;
    }
    return true;
}

function validateBox(grid, row, column, value) {
    const firstRowInBox = row - row % BOX_SIZE;
    const firstColumnInBox = column - column % BOX_SIZE;
    
    for (let iRow = firstRowInBox; iRow < firstRowInBox + BOX_SIZE; iRow++) {
        for (let iColumn =  firstColumnInBox; iColumn < firstColumnInBox + BOX_SIZE; iColumn++) {
            if (grid[iRow][iColumn] ===  value && iRow !== row &&  iColumn !== column) return false;
        }
    }
    return true;
}

function removeCells(grid, difficulty) {
    const difficultyMap = {
        easy: getRandomInRange(38, 42),
        medium: getRandomInRange(44, 48),
        hard: getRandomInRange(50, 54)
    };

    const cellsToRemove = difficultyMap[difficulty] || 40;
    const resultGrid = grid.map(row => [...row]);

    const filledCells = [];
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let column = 0; column < GRID_SIZE; column++) {
            if (resultGrid[row][column] !== null) {
                filledCells.push({ row, column, value: resultGrid[row][column] });
            }
        }
    }

    shuffleArray(filledCells);

    let removed = 0;
    let attempts = 0;
    const maxAttempts = filledCells.length * 3; 

    for (const cell of filledCells) {
        if (removed >= cellsToRemove) break;
        if (attempts >= maxAttempts) break;

        const { row, column, value } = cell;

        resultGrid[row][column] = null;

        if (hasUniqueSolution(resultGrid)) {
            removed++;
        } else {
            resultGrid[row][column] = value;
        }

        attempts++;
    }

    return resultGrid;
}

function getRandomInRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function hasUniqueSolution(grid) {
    const gridCopy = grid.map(row => [...row]);
    let solutionCount = 0;

    function solve(g) {
        if (solutionCount > 1) return;

        const emptyCell = findEmptyCell(g);
        if (!emptyCell) {
            solutionCount++;
            return;
        }

        const { row, column } = emptyCell;

        for (let num = 1; num <= 9; num++) {
            if (validate(g, row, column, num)) {
                g[row][column] = num;
                solve(g);
                g[row][column] = null;
            }
        }
    }

    solve(gridCopy);
    return solutionCount === 1;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}