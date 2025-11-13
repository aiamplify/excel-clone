import { useState } from 'react';
import { Sheet } from '../types';
import './SheetTabs.css';

interface SheetTabsProps {
  sheets: Sheet[];
  activeSheetId: string;
  setActiveSheet: (sheetId: string) => void;
  addSheet: () => void;
  deleteSheet: (sheetId: string) => void;
  renameSheet: (sheetId: string, newName: string) => void;
}

export default function SheetTabs({
  sheets,
  activeSheetId,
  setActiveSheet,
  addSheet,
  deleteSheet,
  renameSheet,
}: SheetTabsProps) {
  const [editingSheetId, setEditingSheetId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleStartEdit = (sheet: Sheet) => {
    setEditingSheetId(sheet.id);
    setEditingName(sheet.name);
  };

  const handleFinishEdit = () => {
    if (editingSheetId && editingName.trim()) {
      renameSheet(editingSheetId, editingName.trim());
    }
    setEditingSheetId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleFinishEdit();
    } else if (e.key === 'Escape') {
      setEditingSheetId(null);
    }
  };

  return (
    <div className="sheet-tabs">
      <div className="sheet-tabs-list">
        {sheets.map((sheet) => (
          <div
            key={sheet.id}
            className={`sheet-tab ${sheet.id === activeSheetId ? 'active' : ''}`}
            onClick={() => setActiveSheet(sheet.id)}
            onDoubleClick={() => handleStartEdit(sheet)}
          >
            {editingSheetId === sheet.id ? (
              <input
                type="text"
                className="sheet-name-input"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={handleFinishEdit}
                onKeyDown={handleKeyDown}
                autoFocus
              />
            ) : (
              <>
                <span className="sheet-name">{sheet.name}</span>
                {sheets.length > 1 && (
                  <button
                    className="delete-sheet-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Delete sheet "${sheet.name}"?`)) {
                        deleteSheet(sheet.id);
                      }
                    }}
                    title="Delete sheet"
                  >
                    ×
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        <button className="add-sheet-button" onClick={addSheet} title="Add sheet">
          +
        </button>
      </div>
    </div>
  );
}
