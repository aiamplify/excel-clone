export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  borderTop?: string;
  borderRight?: string;
  borderBottom?: string;
  borderLeft?: string;
  format?: 'general' | 'number' | 'currency' | 'percentage' | 'date' | 'time';
  decimals?: number;
}

export interface CellData {
  value: string | number | boolean | null;
  formula?: string;
  style?: CellStyle;
  error?: string;
}

export interface CellPosition {
  row: number;
  col: number;
}

export interface CellRange {
  start: CellPosition;
  end: CellPosition;
}

export interface Sheet {
  id: string;
  name: string;
  cells: Map<string, CellData>;
  rowHeights: Map<number, number>;
  colWidths: Map<number, number>;
  frozenRows?: number;
  frozenCols?: number;
}

export interface WorkbookState {
  sheets: Sheet[];
  activeSheetId: string;
  selectedCell: CellPosition | null;
  selectedRange: CellRange | null;
  editingCell: CellPosition | null;
  clipboard: {
    data: CellData[][];
    range: CellRange;
  } | null;
}

export interface HistoryEntry {
  type: 'cell-edit' | 'cell-style' | 'row-height' | 'col-width' | 'add-sheet' | 'delete-sheet' | 'rename-sheet';
  sheetId: string;
  data: any;
}
