import { CellPosition, CellRange } from './types';

export const columnToLetter = (col: number): string => {
  let letter = '';
  let num = col;
  while (num >= 0) {
    letter = String.fromCharCode(65 + (num % 26)) + letter;
    num = Math.floor(num / 26) - 1;
  }
  return letter;
};

export const letterToColumn = (letter: string): number => {
  let col = 0;
  for (let i = 0; i < letter.length; i++) {
    col = col * 26 + (letter.charCodeAt(i) - 64);
  }
  return col - 1;
};

export const getCellKey = (row: number, col: number): string => {
  return `${row},${col}`;
};

export const parseCellKey = (key: string): CellPosition => {
  const [row, col] = key.split(',').map(Number);
  return { row, col };
};

export const getCellLabel = (row: number, col: number): string => {
  return `${columnToLetter(col)}${row + 1}`;
};

export const parseCellLabel = (label: string): CellPosition | null => {
  const match = label.match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  return {
    col: letterToColumn(match[1]),
    row: parseInt(match[2]) - 1,
  };
};

export const getRangeFromSelection = (start: CellPosition, end: CellPosition): CellRange => {
  return {
    start: {
      row: Math.min(start.row, end.row),
      col: Math.min(start.col, end.col),
    },
    end: {
      row: Math.max(start.row, end.row),
      col: Math.max(start.col, end.col),
    },
  };
};

export const isInRange = (pos: CellPosition, range: CellRange): boolean => {
  return (
    pos.row >= range.start.row &&
    pos.row <= range.end.row &&
    pos.col >= range.start.col &&
    pos.col <= range.end.col
  );
};

export const formatValue = (value: any, format?: string, decimals: number = 2): string => {
  if (value === null || value === undefined || value === '') return '';

  const numValue = typeof value === 'number' ? value : parseFloat(value);

  if (isNaN(numValue)) return String(value);

  switch (format) {
    case 'number':
      return numValue.toFixed(decimals);
    case 'currency':
      return '$' + numValue.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    case 'percentage':
      return (numValue * 100).toFixed(decimals) + '%';
    case 'date':
      return new Date(numValue).toLocaleDateString();
    case 'time':
      return new Date(numValue).toLocaleTimeString();
    default:
      return String(value);
  }
};
