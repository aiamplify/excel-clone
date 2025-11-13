import { useState, useCallback, useEffect } from 'react';
import { WorkbookState, Sheet, CellData, CellPosition, CellRange, CellStyle } from './types';
import { getCellKey } from './utils';
import Spreadsheet from './components/Spreadsheet';
import Toolbar from './components/Toolbar';
import SheetTabs from './components/SheetTabs';
import './App.css';

function App() {
  const [workbook, setWorkbook] = useState<WorkbookState>(() => {
    // Try to load from localStorage
    const saved = localStorage.getItem('excel-clone-workbook');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Convert cells Map
        parsed.sheets = parsed.sheets.map((sheet: any) => ({
          ...sheet,
          cells: new Map(Object.entries(sheet.cells || {})),
          rowHeights: new Map(Object.entries(sheet.rowHeights || {}).map(([k, v]) => [parseInt(k), v as number])),
          colWidths: new Map(Object.entries(sheet.colWidths || {}).map(([k, v]) => [parseInt(k), v as number])),
        }));
        return parsed;
      } catch (e) {
        console.error('Failed to load saved workbook:', e);
      }
    }

    // Default workbook
    return {
      sheets: [{
        id: 'sheet1',
        name: 'Sheet1',
        cells: new Map(),
        rowHeights: new Map(),
        colWidths: new Map(),
      }],
      activeSheetId: 'sheet1',
      selectedCell: null,
      selectedRange: null,
      editingCell: null,
      clipboard: null,
    };
  });

  // Save to localStorage whenever workbook changes
  useEffect(() => {
    const toSave = {
      ...workbook,
      sheets: workbook.sheets.map(sheet => ({
        ...sheet,
        cells: Object.fromEntries(sheet.cells),
        rowHeights: Object.fromEntries(sheet.rowHeights),
        colWidths: Object.fromEntries(sheet.colWidths),
      })),
    };
    localStorage.setItem('excel-clone-workbook', JSON.stringify(toSave));
  }, [workbook]);

  const activeSheet = workbook.sheets.find(s => s.id === workbook.activeSheetId)!;

  const updateCell = useCallback((row: number, col: number, updates: Partial<CellData>) => {
    setWorkbook(prev => {
      const newSheets = prev.sheets.map(sheet => {
        if (sheet.id !== prev.activeSheetId) return sheet;

        const cells = new Map(sheet.cells);
        const cellKey = getCellKey(row, col);
        const existing = cells.get(cellKey) || { value: null };
        cells.set(cellKey, { ...existing, ...updates });

        return { ...sheet, cells };
      });

      return { ...prev, sheets: newSheets };
    });
  }, []);

  const updateCellStyle = useCallback((row: number, col: number, style: Partial<CellStyle>) => {
    setWorkbook(prev => {
      const newSheets = prev.sheets.map(sheet => {
        if (sheet.id !== prev.activeSheetId) return sheet;

        const cells = new Map(sheet.cells);
        const cellKey = getCellKey(row, col);
        const existing = cells.get(cellKey) || { value: null };
        cells.set(cellKey, {
          ...existing,
          style: { ...existing.style, ...style }
        });

        return { ...sheet, cells };
      });

      return { ...prev, sheets: newSheets };
    });
  }, []);

  const setSelectedCell = useCallback((pos: CellPosition | null) => {
    setWorkbook(prev => ({ ...prev, selectedCell: pos, selectedRange: null }));
  }, []);

  const setSelectedRange = useCallback((range: CellRange | null) => {
    setWorkbook(prev => ({ ...prev, selectedRange: range }));
  }, []);

  const setEditingCell = useCallback((pos: CellPosition | null) => {
    setWorkbook(prev => ({ ...prev, editingCell: pos }));
  }, []);

  const addSheet = useCallback(() => {
    setWorkbook(prev => {
      const newId = `sheet${prev.sheets.length + 1}`;
      const newSheet: Sheet = {
        id: newId,
        name: `Sheet${prev.sheets.length + 1}`,
        cells: new Map(),
        rowHeights: new Map(),
        colWidths: new Map(),
      };
      return {
        ...prev,
        sheets: [...prev.sheets, newSheet],
        activeSheetId: newId,
      };
    });
  }, []);

  const deleteSheet = useCallback((sheetId: string) => {
    setWorkbook(prev => {
      if (prev.sheets.length === 1) return prev;
      const newSheets = prev.sheets.filter(s => s.id !== sheetId);
      const newActiveId = prev.activeSheetId === sheetId ? newSheets[0].id : prev.activeSheetId;
      return { ...prev, sheets: newSheets, activeSheetId: newActiveId };
    });
  }, []);

  const renameSheet = useCallback((sheetId: string, newName: string) => {
    setWorkbook(prev => ({
      ...prev,
      sheets: prev.sheets.map(s => s.id === sheetId ? { ...s, name: newName } : s),
    }));
  }, []);

  const setActiveSheet = useCallback((sheetId: string) => {
    setWorkbook(prev => ({ ...prev, activeSheetId: sheetId }));
  }, []);

  const setRowHeight = useCallback((row: number, height: number) => {
    setWorkbook(prev => {
      const newSheets = prev.sheets.map(sheet => {
        if (sheet.id !== prev.activeSheetId) return sheet;
        const rowHeights = new Map(sheet.rowHeights);
        rowHeights.set(row, height);
        return { ...sheet, rowHeights };
      });
      return { ...prev, sheets: newSheets };
    });
  }, []);

  const setColWidth = useCallback((col: number, width: number) => {
    setWorkbook(prev => {
      const newSheets = prev.sheets.map(sheet => {
        if (sheet.id !== prev.activeSheetId) return sheet;
        const colWidths = new Map(sheet.colWidths);
        colWidths.set(col, width);
        return { ...sheet, colWidths };
      });
      return { ...prev, sheets: newSheets };
    });
  }, []);

  const copySelection = useCallback(() => {
    if (!workbook.selectedRange) return;

    const data: CellData[][] = [];
    const { start, end } = workbook.selectedRange;

    for (let row = start.row; row <= end.row; row++) {
      const rowData: CellData[] = [];
      for (let col = start.col; col <= end.col; col++) {
        const cellKey = getCellKey(row, col);
        const cell = activeSheet.cells.get(cellKey);
        rowData.push(cell || { value: null });
      }
      data.push(rowData);
    }

    setWorkbook(prev => ({
      ...prev,
      clipboard: { data, range: workbook.selectedRange! },
    }));
  }, [workbook.selectedRange, activeSheet]);

  const paste = useCallback(() => {
    if (!workbook.clipboard || !workbook.selectedCell) return;

    const { data } = workbook.clipboard;
    const startRow = workbook.selectedCell.row;
    const startCol = workbook.selectedCell.col;

    setWorkbook(prev => {
      const newSheets = prev.sheets.map(sheet => {
        if (sheet.id !== prev.activeSheetId) return sheet;

        const cells = new Map(sheet.cells);

        data.forEach((rowData, rowOffset) => {
          rowData.forEach((cellData, colOffset) => {
            const targetRow = startRow + rowOffset;
            const targetCol = startCol + colOffset;
            const cellKey = getCellKey(targetRow, targetCol);
            cells.set(cellKey, { ...cellData });
          });
        });

        return { ...sheet, cells };
      });

      return { ...prev, sheets: newSheets };
    });
  }, [workbook.clipboard, workbook.selectedCell]);

  return (
    <div className="app">
      <Toolbar
        workbook={workbook}
        updateCellStyle={updateCellStyle}
        copySelection={copySelection}
        paste={paste}
      />
      <Spreadsheet
        sheet={activeSheet}
        selectedCell={workbook.selectedCell}
        selectedRange={workbook.selectedRange}
        editingCell={workbook.editingCell}
        updateCell={updateCell}
        setSelectedCell={setSelectedCell}
        setSelectedRange={setSelectedRange}
        setEditingCell={setEditingCell}
        setRowHeight={setRowHeight}
        setColWidth={setColWidth}
      />
      <SheetTabs
        sheets={workbook.sheets}
        activeSheetId={workbook.activeSheetId}
        setActiveSheet={setActiveSheet}
        addSheet={addSheet}
        deleteSheet={deleteSheet}
        renameSheet={renameSheet}
      />
    </div>
  );
}

export default App;
