# Excel Clone - Full-Featured Spreadsheet Application

A comprehensive spreadsheet application built with React and TypeScript that replicates the core functionality of Google Sheets and Microsoft Excel.

## Features

### Core Spreadsheet Functionality
- **Grid Interface**: 1000 rows × 26 columns spreadsheet grid with smooth scrolling
- **Cell Editing**: Click to select, double-click or press Enter to edit cells
- **Formula Support**: Comprehensive formula engine with 40+ built-in functions
- **Cell Selection**: Single cell, range selection, and multi-cell selection with mouse drag
- **Data Types**: Automatic detection and handling of numbers, text, dates, and booleans

### Formulas & Functions

#### Mathematical Functions
- `SUM(range)` - Sum of values
- `AVERAGE(range)` - Average of values
- `COUNT(range)` - Count of numeric values
- `COUNTA(range)` - Count of non-empty values
- `MIN(range)` - Minimum value
- `MAX(range)` - Maximum value
- `ROUND(num, decimals)` - Round to decimals
- `ROUNDUP(num, decimals)` - Round up
- `ROUNDDOWN(num, decimals)` - Round down
- `ABS(num)` - Absolute value
- `SQRT(num)` - Square root
- `POWER(num, exponent)` - Power function
- `MOD(num, divisor)` - Modulo operation

#### Logical Functions
- `IF(condition, trueValue, falseValue)` - Conditional logic
- `AND(values...)` - Logical AND
- `OR(values...)` - Logical OR
- `NOT(value)` - Logical NOT

#### Text Functions
- `CONCATENATE(text1, text2, ...)` - Concatenate strings
- `LEFT(text, length)` - Left substring
- `RIGHT(text, length)` - Right substring
- `MID(text, start, length)` - Middle substring
- `LEN(text)` - String length
- `UPPER(text)` - Convert to uppercase
- `LOWER(text)` - Convert to lowercase
- `TRIM(text)` - Trim whitespace

#### Lookup Functions
- `VLOOKUP(searchValue, table, colIndex, exactMatch)` - Vertical lookup
- `HLOOKUP(searchValue, table, rowIndex)` - Horizontal lookup

#### Date/Time Functions
- `TODAY()` - Current date
- `NOW()` - Current date and time

#### Conditional Aggregate Functions
- `SUMIF(range, criteria, sumRange)` - Conditional sum
- `COUNTIF(range, criteria)` - Conditional count

### Formatting & Styling
- **Text Formatting**: Bold, italic, underline
- **Alignment**: Left, center, right alignment
- **Colors**: Text color and background color pickers
- **Number Formats**: General, Number, Currency, Percentage, Date, Time
- **Borders**: Cell borders (top, right, bottom, left)

### Data Management
- **Copy/Paste**: Full copy and paste functionality with cell styles
- **Cell References**: Support for cell references in formulas (e.g., A1, B2)
- **Range References**: Support for range references (e.g., A1:B10)
- **Auto-Save**: Automatic saving to browser localStorage
- **Import/Export**: Import and export Excel files (.xlsx, .xls, .csv)

### Advanced Features
- **Multiple Sheets**: Add, delete, and rename worksheet tabs
- **Row/Column Resizing**: Drag to resize rows and columns
- **Context Menus**: Right-click menus for common operations
- **Keyboard Navigation**: Arrow keys, Tab, Enter for navigation
- **Keyboard Shortcuts**:
  - `Enter` - Start editing cell
  - `Escape` - Cancel editing
  - `Tab` - Move to next cell
  - `Delete/Backspace` - Clear cell content
  - `Ctrl/Cmd + C` - Copy
  - `Ctrl/Cmd + V` - Paste
  - Arrow keys - Navigate cells

### Error Handling
- **Formula Errors**: Proper error messages (#ERROR!, #VALUE!, #NAME?, #N/A, #CIRCULAR!)
- **Circular Reference Detection**: Detects and prevents circular references
- **Type Validation**: Validates function arguments and types

## Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Usage

1. **Creating Data**:
   - Click on a cell to select it
   - Double-click or press Enter to edit
   - Type your data and press Enter to confirm

2. **Using Formulas**:
   - Start with `=` to create a formula
   - Example: `=SUM(A1:A10)`
   - Example: `=IF(B2>100, "High", "Low")`
   - Example: `=AVERAGE(C1:C20) * 1.1`

3. **Formatting Cells**:
   - Use the toolbar to apply formatting
   - Select cells and click Bold, Italic, or Underline
   - Change text/background colors with color pickers
   - Apply number formats from the dropdown

4. **Working with Sheets**:
   - Click the `+` button to add a new sheet
   - Double-click a sheet tab to rename it
   - Click the `×` button to delete a sheet (minimum 1 sheet required)

5. **Importing/Exporting**:
   - Click "Import" to load an Excel file
   - Click "Export" to download your spreadsheet as .xlsx

## Technical Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **XLSX** - Excel file import/export
- **CSS3** - Styling with Google Sheets-inspired design

## Architecture

### Key Components

- `App.tsx` - Main application state and workbook management
- `Spreadsheet.tsx` - Grid layout, selection, and navigation
- `Cell.tsx` - Individual cell rendering and editing
- `Toolbar.tsx` - Formatting controls and file operations
- `SheetTabs.tsx` - Sheet management interface
- `formulaEngine.ts` - Formula parsing and evaluation engine
- `types.ts` - TypeScript type definitions
- `utils.ts` - Utility functions for cell operations

### Data Structure

```typescript
interface CellData {
  value: string | number | boolean | null;
  formula?: string;
  style?: CellStyle;
  error?: string;
}

interface Sheet {
  id: string;
  name: string;
  cells: Map<string, CellData>;
  rowHeights: Map<number, number>;
  colWidths: Map<number, number>;
}
```

## Browser Compatibility

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## Features Comparison

| Feature | Excel Clone | Google Sheets | Microsoft Excel |
|---------|-------------|---------------|-----------------|
| Cell Editing | ✅ | ✅ | ✅ |
| Formulas | ✅ (40+) | ✅ (400+) | ✅ (500+) |
| Formatting | ✅ | ✅ | ✅ |
| Multiple Sheets | ✅ | ✅ | ✅ |
| Import/Export | ✅ | ✅ | ✅ |
| Charts | ⚠️ (Basic) | ✅ | ✅ |
| Collaboration | ❌ | ✅ | ✅ |
| Pivot Tables | ❌ | ✅ | ✅ |
| Macros | ❌ | ✅ | ✅ |

## License

MIT License - Feel free to use this project for learning and development purposes.

## Contributing

Contributions are welcome! Feel free to submit issues and pull requests.

## Future Enhancements

- Charts and graphs (bar, line, pie)
- Sorting and filtering
- Freeze panes
- Data validation
- Conditional formatting
- Find and replace
- Print layout
- Undo/redo functionality
- Cell comments
- More formula functions
