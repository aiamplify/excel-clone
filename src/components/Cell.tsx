import { useEffect, useRef, useState } from 'react';
import { CellData, Sheet } from '../types';
import { FormulaEngine } from '../formulaEngine';
import { formatValue } from '../utils';
import './Cell.css';

interface CellProps {
  row: number;
  col: number;
  data?: CellData;
  width: number;
  height: number;
  isSelected: boolean;
  isInRange: boolean;
  isEditing: boolean;
  sheet: Sheet;
  onClick: (row: number, col: number, shiftKey: boolean) => void;
  onDoubleClick: (row: number, col: number) => void;
  onMouseDown: (row: number, col: number) => void;
  onMouseEnter: (row: number, col: number) => void;
  onMouseUp: () => void;
  onContextMenu: (e: React.MouseEvent, row: number, col: number) => void;
  updateCell: (row: number, col: number, updates: Partial<CellData>) => void;
  setEditingCell: (pos: { row: number; col: number } | null) => void;
}

export default function Cell({
  row,
  col,
  data,
  width,
  height,
  isSelected,
  isInRange,
  isEditing,
  sheet,
  onClick,
  onDoubleClick,
  onMouseDown,
  onMouseEnter,
  onMouseUp,
  onContextMenu,
  updateCell,
  setEditingCell,
}: CellProps) {
  const [editValue, setEditValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      const value = data?.formula || String(data?.value ?? '');
      setEditValue(value);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isEditing, data]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditValue(e.target.value);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setEditingCell(null);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      commitEdit();
      // Move to next cell
      onClick(row, col + 1, false);
    }
  };

  const handleInputBlur = () => {
    commitEdit();
  };

  const commitEdit = () => {
    const value = editValue.trim();

    if (value.startsWith('=')) {
      // It's a formula
      const engine = new FormulaEngine(sheet);
      const result = engine.evaluateFormula(value, { row, col });

      if (typeof result === 'string' && result.startsWith('#')) {
        // Error
        updateCell(row, col, { formula: value, value: null, error: result });
      } else {
        updateCell(row, col, { formula: value, value: result, error: undefined });
      }
    } else if (value === '') {
      updateCell(row, col, { value: null, formula: undefined, error: undefined });
    } else {
      // Try to parse as number
      const num = parseFloat(value);
      if (!isNaN(num) && value === String(num)) {
        updateCell(row, col, { value: num, formula: undefined, error: undefined });
      } else {
        updateCell(row, col, { value: value, formula: undefined, error: undefined });
      }
    }

    setEditingCell(null);
  };

  const handleClick = (e: React.MouseEvent) => {
    onClick(row, col, e.shiftKey);
  };

  const handleDoubleClick = () => {
    onDoubleClick(row, col);
  };

  const handleMouseDown = () => {
    onMouseDown(row, col);
  };

  const handleMouseEnter = () => {
    onMouseEnter(row, col);
  };

  const displayValue = () => {
    if (!data) return '';
    if (data.error) return data.error;
    if (data.value === null || data.value === undefined) return '';
    return formatValue(data.value, data.style?.format, data.style?.decimals);
  };

  const getCellStyle = (): React.CSSProperties => {
    const style: React.CSSProperties = {};

    if (data?.style) {
      if (data.style.bold) style.fontWeight = 'bold';
      if (data.style.italic) style.fontStyle = 'italic';
      if (data.style.underline) style.textDecoration = 'underline';
      if (data.style.fontSize) style.fontSize = `${data.style.fontSize}px`;
      if (data.style.fontFamily) style.fontFamily = data.style.fontFamily;
      if (data.style.color) style.color = data.style.color;
      if (data.style.backgroundColor) style.backgroundColor = data.style.backgroundColor;
      if (data.style.textAlign) style.textAlign = data.style.textAlign;
      if (data.style.verticalAlign) {
        style.alignItems = data.style.verticalAlign === 'top' ? 'flex-start'
          : data.style.verticalAlign === 'bottom' ? 'flex-end'
          : 'center';
      }
      if (data.style.borderTop) style.borderTop = data.style.borderTop;
      if (data.style.borderRight) style.borderRight = data.style.borderRight;
      if (data.style.borderBottom) style.borderBottom = data.style.borderBottom;
      if (data.style.borderLeft) style.borderLeft = data.style.borderLeft;
    }

    return style;
  };

  let className = 'cell';
  if (isSelected) className += ' cell-selected';
  if (isInRange) className += ' cell-in-range';
  if (data?.error) className += ' cell-error';

  return (
    <div
      className={className}
      style={{
        width,
        height,
        ...getCellStyle(),
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      onMouseUp={onMouseUp}
      onContextMenu={(e) => onContextMenu(e, row, col)}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          className="cell-input"
          value={editValue}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          onBlur={handleInputBlur}
        />
      ) : (
        <span className="cell-content">{displayValue()}</span>
      )}
    </div>
  );
}
