import { useState, useRef } from 'react';
import { WorkbookState, CellStyle } from '../types';
import * as XLSX from 'xlsx';
import './Toolbar.css';

interface ToolbarProps {
  workbook: WorkbookState;
  updateCellStyle: (row: number, col: number, style: Partial<CellStyle>) => void;
  copySelection: () => void;
  paste: () => void;
}

export default function Toolbar({
  workbook,
  updateCellStyle,
  copySelection,
  paste,
}: ToolbarProps) {
  const [showFormatMenu, setShowFormatMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCell = workbook.selectedCell;
  const activeSheet = workbook.sheets.find(s => s.id === workbook.activeSheetId);

  const handleBold = () => {
    if (!selectedCell || !activeSheet) return;
    const cellKey = `${selectedCell.row},${selectedCell.col}`;
    const cell = activeSheet.cells.get(cellKey);
    const isBold = cell?.style?.bold || false;
    updateCellStyle(selectedCell.row, selectedCell.col, { bold: !isBold });
  };

  const handleItalic = () => {
    if (!selectedCell || !activeSheet) return;
    const cellKey = `${selectedCell.row},${selectedCell.col}`;
    const cell = activeSheet.cells.get(cellKey);
    const isItalic = cell?.style?.italic || false;
    updateCellStyle(selectedCell.row, selectedCell.col, { italic: !isItalic });
  };

  const handleUnderline = () => {
    if (!selectedCell || !activeSheet) return;
    const cellKey = `${selectedCell.row},${selectedCell.col}`;
    const cell = activeSheet.cells.get(cellKey);
    const isUnderline = cell?.style?.underline || false;
    updateCellStyle(selectedCell.row, selectedCell.col, { underline: !isUnderline });
  };

  const handleTextAlign = (align: 'left' | 'center' | 'right') => {
    if (!selectedCell) return;
    updateCellStyle(selectedCell.row, selectedCell.col, { textAlign: align });
  };

  const handleBackgroundColor = (color: string) => {
    if (!selectedCell) return;
    updateCellStyle(selectedCell.row, selectedCell.col, { backgroundColor: color });
  };

  const handleTextColor = (color: string) => {
    if (!selectedCell) return;
    updateCellStyle(selectedCell.row, selectedCell.col, { color });
  };

  const handleFormat = (format: CellStyle['format']) => {
    if (!selectedCell) return;
    updateCellStyle(selectedCell.row, selectedCell.col, { format });
    setShowFormatMenu(false);
  };

  const handleExport = () => {
    if (!activeSheet) return;

    const worksheet: any = {};
    const range = { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };

    activeSheet.cells.forEach((cell, key) => {
      const [row, col] = key.split(',').map(Number);
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
      worksheet[cellRef] = { v: cell.value, t: typeof cell.value === 'number' ? 'n' : 's' };

      if (row > range.e.r) range.e.r = row;
      if (col > range.e.c) range.e.c = col;
    });

    worksheet['!ref'] = XLSX.utils.encode_range(range);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeSheet.name);

    XLSX.writeFile(workbook, 'spreadsheet.xlsx');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        // Import the data into the active sheet
        // This would need to update the workbook state
        console.log('Imported data:', jsonData);
        alert('Import functionality ready! Data logged to console.');
      } catch (error) {
        console.error('Error importing file:', error);
        alert('Error importing file');
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <button className="toolbar-button" onClick={handleExport} title="Download as Excel">
          📥 Export
        </button>
        <button
          className="toolbar-button"
          onClick={() => fileInputRef.current?.click()}
          title="Import Excel file"
        >
          📤 Import
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={handleImport}
        />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <button className="toolbar-button" onClick={copySelection} title="Copy">
          📋
        </button>
        <button className="toolbar-button" onClick={paste} title="Paste">
          📄
        </button>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <button className="toolbar-button" onClick={handleBold} title="Bold">
          <strong>B</strong>
        </button>
        <button className="toolbar-button" onClick={handleItalic} title="Italic">
          <em>I</em>
        </button>
        <button className="toolbar-button" onClick={handleUnderline} title="Underline">
          <u>U</u>
        </button>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <button
          className="toolbar-button"
          onClick={() => handleTextAlign('left')}
          title="Align Left"
        >
          ≡
        </button>
        <button
          className="toolbar-button"
          onClick={() => handleTextAlign('center')}
          title="Align Center"
        >
          ≣
        </button>
        <button
          className="toolbar-button"
          onClick={() => handleTextAlign('right')}
          title="Align Right"
        >
          ≡
        </button>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <label className="toolbar-color-picker" title="Text Color">
          A
          <input
            type="color"
            onChange={(e) => handleTextColor(e.target.value)}
            className="color-input"
          />
        </label>
        <label className="toolbar-color-picker" title="Background Color">
          ▨
          <input
            type="color"
            onChange={(e) => handleBackgroundColor(e.target.value)}
            className="color-input"
          />
        </label>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <div className="dropdown">
          <button
            className="toolbar-button"
            onClick={() => setShowFormatMenu(!showFormatMenu)}
            title="Number Format"
          >
            123 ▼
          </button>
          {showFormatMenu && (
            <div className="dropdown-menu">
              <div className="dropdown-item" onClick={() => handleFormat('general')}>
                General
              </div>
              <div className="dropdown-item" onClick={() => handleFormat('number')}>
                Number
              </div>
              <div className="dropdown-item" onClick={() => handleFormat('currency')}>
                Currency
              </div>
              <div className="dropdown-item" onClick={() => handleFormat('percentage')}>
                Percentage
              </div>
              <div className="dropdown-item" onClick={() => handleFormat('date')}>
                Date
              </div>
              <div className="dropdown-item" onClick={() => handleFormat('time')}>
                Time
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
