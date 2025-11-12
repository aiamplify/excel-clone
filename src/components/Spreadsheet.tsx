import { useEffect, useRef, useState, useCallback } from 'react';
import { Sheet, CellData, CellPosition, CellRange } from '../types';
import { getCellKey, getRangeFromSelection, isInRange } from '../utils';
import Cell from './Cell';
import './Spreadsheet.css';

interface SpreadsheetProps {
  sheet: Sheet;
  selectedCell: CellPosition | null;
  selectedRange: CellRange | null;
  editingCell: CellPosition | null;
  updateCell: (row: number, col: number, updates: Partial<CellData>) => void;
  setSelectedCell: (pos: CellPosition | null) => void;
  setSelectedRange: (range: CellRange | null) => void;
  setEditingCell: (pos: CellPosition | null) => void;
  setRowHeight: (row: number, height: number) => void;
  setColWidth: (col: number, width: number) => void;
}

const DEFAULT_ROW_HEIGHT = 25;
const DEFAULT_COL_WIDTH = 100;
const ROWS = 1000;
const COLS = 26;

export default function Spreadsheet({
  sheet,
  selectedCell,
  selectedRange,
  editingCell,
  updateCell,
  setSelectedCell,
  setSelectedRange,
  setEditingCell,
  setRowHeight,
  setColWidth,
}: SpreadsheetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionStart, setSelectionStart] = useState<CellPosition | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [resizingCol, setResizingCol] = useState<number | null>(null);
  const [resizingRow, setResizingRow] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const getRowHeight = (row: number) => sheet.rowHeights.get(row) || DEFAULT_ROW_HEIGHT;
  const getColWidth = (col: number) => sheet.colWidths.get(col) || DEFAULT_COL_WIDTH;

  const handleCellClick = useCallback((row: number, col: number, shiftKey: boolean) => {
    if (shiftKey && selectedCell) {
      const range = getRangeFromSelection(selectedCell, { row, col });
      setSelectedRange(range);
    } else {
      setSelectedCell({ row, col });
      setSelectionStart({ row, col });
    }
    setEditingCell(null);
  }, [selectedCell, setSelectedCell, setSelectedRange, setEditingCell]);

  const handleCellDoubleClick = useCallback((row: number, col: number) => {
    setEditingCell({ row, col });
  }, [setEditingCell]);

  const handleMouseDown = useCallback((row: number, col: number) => {
    setIsSelecting(true);
    setSelectionStart({ row, col });
    setSelectedCell({ row, col });
  }, [setSelectedCell]);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    if (isSelecting && selectionStart) {
      const range = getRangeFromSelection(selectionStart, { row, col });
      setSelectedRange(range);
    }
  }, [isSelecting, selectionStart, setSelectedRange]);

  const handleMouseUp = useCallback(() => {
    setIsSelecting(false);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
    setSelectedCell({ row, col });
  }, [setSelectedCell]);

  useEffect(() => {
    const handleGlobalMouseUp = () => setIsSelecting(false);
    const handleGlobalClick = () => setContextMenu(null);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('click', handleGlobalClick);
    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!selectedCell || editingCell) return;

    let newRow = selectedCell.row;
    let newCol = selectedCell.col;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        newRow = Math.max(0, selectedCell.row - 1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        newRow = Math.min(ROWS - 1, selectedCell.row + 1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        newCol = Math.max(0, selectedCell.col - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        newCol = Math.min(COLS - 1, selectedCell.col + 1);
        break;
      case 'Enter':
        e.preventDefault();
        setEditingCell(selectedCell);
        return;
      case 'Tab':
        e.preventDefault();
        newCol = Math.min(COLS - 1, selectedCell.col + 1);
        break;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        if (selectedRange) {
          for (let row = selectedRange.start.row; row <= selectedRange.end.row; row++) {
            for (let col = selectedRange.start.col; col <= selectedRange.end.col; col++) {
              updateCell(row, col, { value: null, formula: undefined });
            }
          }
        } else {
          updateCell(selectedCell.row, selectedCell.col, { value: null, formula: undefined });
        }
        return;
      case 'c':
        if (e.ctrlKey || e.metaKey) {
          // Copy handled by parent
          return;
        }
        break;
      case 'v':
        if (e.ctrlKey || e.metaKey) {
          // Paste handled by parent
          return;
        }
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          setEditingCell(selectedCell);
          // The character will be typed into the cell editor
        }
        return;
    }

    if (newRow !== selectedCell.row || newCol !== selectedCell.col) {
      setSelectedCell({ row: newRow, col: newCol });
      setSelectedRange(null);
    }
  }, [selectedCell, editingCell, selectedRange, setSelectedCell, setEditingCell, setSelectedRange, updateCell]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const startColResize = (col: number) => {
    setResizingCol(col);
  };

  const startRowResize = (row: number) => {
    setResizingRow(row);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (resizingCol !== null) {
        const container = containerRef.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        let x = 40; // Row header width
        for (let col = 0; col < resizingCol; col++) {
          x += getColWidth(col);
        }
        const newWidth = Math.max(30, e.clientX - rect.left - x);
        setColWidth(resizingCol, newWidth);
      } else if (resizingRow !== null) {
        const container = containerRef.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        let y = 25; // Column header height
        for (let row = 0; row < resizingRow; row++) {
          y += getRowHeight(row);
        }
        const newHeight = Math.max(20, e.clientY - rect.top - y);
        setRowHeight(resizingRow, newHeight);
      }
    };

    const handleMouseUp = () => {
      setResizingCol(null);
      setResizingRow(null);
    };

    if (resizingCol !== null || resizingRow !== null) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [resizingCol, resizingRow, getColWidth, getRowHeight, setColWidth, setRowHeight]);

  return (
    <div className="spreadsheet-container" ref={containerRef}>
      <div className="spreadsheet">
        {/* Corner cell */}
        <div className="corner-cell" />

        {/* Column headers */}
        <div className="column-headers">
          {Array.from({ length: COLS }, (_, col) => {
            const width = getColWidth(col);
            return (
              <div
                key={col}
                className="column-header"
                style={{ width }}
              >
                {String.fromCharCode(65 + col)}
                <div
                  className="resize-handle resize-handle-col"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    startColResize(col);
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Row headers and cells */}
        <div className="rows-container">
          <div className="row-headers">
            {Array.from({ length: ROWS }, (_, row) => {
              const height = getRowHeight(row);
              return (
                <div
                  key={row}
                  className="row-header"
                  style={{ height }}
                >
                  {row + 1}
                  <div
                    className="resize-handle resize-handle-row"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      startRowResize(row);
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div className="cells-grid">
            {Array.from({ length: ROWS }, (_, row) => {
              const height = getRowHeight(row);
              return (
                <div key={row} className="row" style={{ height }}>
                  {Array.from({ length: COLS }, (_, col) => {
                    const width = getColWidth(col);
                    const cellKey = getCellKey(row, col);
                    const cellData = sheet.cells.get(cellKey);
                    const isSelected = selectedCell?.row === row && selectedCell?.col === col;
                    const isInSelectedRange = selectedRange ? isInRange({ row, col }, selectedRange) : false;
                    const isEditing = editingCell?.row === row && editingCell?.col === col;

                    return (
                      <Cell
                        key={cellKey}
                        row={row}
                        col={col}
                        data={cellData}
                        width={width}
                        height={height}
                        isSelected={isSelected}
                        isInRange={isInSelectedRange}
                        isEditing={isEditing}
                        sheet={sheet}
                        onClick={handleCellClick}
                        onDoubleClick={handleCellDoubleClick}
                        onMouseDown={handleMouseDown}
                        onMouseEnter={handleMouseEnter}
                        onMouseUp={handleMouseUp}
                        onContextMenu={handleContextMenu}
                        updateCell={updateCell}
                        setEditingCell={setEditingCell}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <div className="context-menu-item">Cut</div>
          <div className="context-menu-item">Copy</div>
          <div className="context-menu-item">Paste</div>
          <div className="context-menu-divider" />
          <div className="context-menu-item">Insert Row</div>
          <div className="context-menu-item">Insert Column</div>
          <div className="context-menu-item">Delete Row</div>
          <div className="context-menu-item">Delete Column</div>
        </div>
      )}
    </div>
  );
}
