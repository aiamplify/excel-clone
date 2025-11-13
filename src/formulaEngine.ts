import { CellPosition, Sheet } from './types';
import { getCellKey, parseCellLabel, getRangeFromSelection } from './utils';

export class FormulaEngine {
  private sheet: Sheet;
  private calculationStack: Set<string> = new Set();

  constructor(sheet: Sheet) {
    this.sheet = sheet;
  }

  evaluateFormula(formula: string, currentCell: CellPosition): any {
    try {
      if (!formula.startsWith('=')) {
        return formula;
      }

      const expression = formula.substring(1);
      const cellKey = getCellKey(currentCell.row, currentCell.col);

      // Check for circular reference
      if (this.calculationStack.has(cellKey)) {
        throw new Error('#CIRCULAR!');
      }

      this.calculationStack.add(cellKey);
      const result = this.parseExpression(expression, currentCell);
      this.calculationStack.delete(cellKey);

      return result;
    } catch (error) {
      this.calculationStack.clear();
      if (error instanceof Error) {
        return error.message.startsWith('#') ? error.message : '#ERROR!';
      }
      return '#ERROR!';
    }
  }

  private parseExpression(expr: string, currentCell: CellPosition): any {
    // Handle function calls
    const funcMatch = expr.match(/^([A-Z]+)\((.*)\)$/);
    if (funcMatch) {
      const funcName = funcMatch[1];
      const args = this.parseArguments(funcMatch[2], currentCell);
      return this.callFunction(funcName, args, currentCell);
    }

    // Handle cell references
    const cellRef = parseCellLabel(expr.trim());
    if (cellRef) {
      return this.getCellValue(cellRef);
    }

    // Handle ranges (for direct range reference)
    const rangeMatch = expr.match(/^([A-Z]+\d+):([A-Z]+\d+)$/);
    if (rangeMatch) {
      const start = parseCellLabel(rangeMatch[1]);
      const end = parseCellLabel(rangeMatch[2]);
      if (start && end) {
        return this.getRangeValues(getRangeFromSelection(start, end));
      }
    }

    // Handle arithmetic and comparison operations
    return this.evaluateArithmetic(expr, currentCell);
  }

  private parseArguments(argsStr: string, currentCell: CellPosition): any[] {
    const args: any[] = [];
    let currentArg = '';
    let parenDepth = 0;
    let inString = false;

    for (let i = 0; i < argsStr.length; i++) {
      const char = argsStr[i];

      if (char === '"') {
        inString = !inString;
        currentArg += char;
      } else if (inString) {
        currentArg += char;
      } else if (char === '(') {
        parenDepth++;
        currentArg += char;
      } else if (char === ')') {
        parenDepth--;
        currentArg += char;
      } else if (char === ',' && parenDepth === 0) {
        args.push(this.parseArgument(currentArg.trim(), currentCell));
        currentArg = '';
      } else {
        currentArg += char;
      }
    }

    if (currentArg.trim()) {
      args.push(this.parseArgument(currentArg.trim(), currentCell));
    }

    return args;
  }

  private parseArgument(arg: string, currentCell: CellPosition): any {
    // Handle string literals
    if (arg.startsWith('"') && arg.endsWith('"')) {
      return arg.slice(1, -1);
    }

    // Handle numbers
    if (!isNaN(Number(arg))) {
      return Number(arg);
    }

    // Handle boolean
    if (arg === 'TRUE') return true;
    if (arg === 'FALSE') return false;

    // Handle ranges
    const rangeMatch = arg.match(/^([A-Z]+\d+):([A-Z]+\d+)$/);
    if (rangeMatch) {
      const start = parseCellLabel(rangeMatch[1]);
      const end = parseCellLabel(rangeMatch[2]);
      if (start && end) {
        return this.getRangeValues(getRangeFromSelection(start, end));
      }
    }

    // Handle cell references
    const cellRef = parseCellLabel(arg);
    if (cellRef) {
      return this.getCellValue(cellRef);
    }

    // Handle nested expressions
    return this.parseExpression(arg, currentCell);
  }

  private getCellValue(pos: CellPosition): any {
    const cellKey = getCellKey(pos.row, pos.col);
    const cell = this.sheet.cells.get(cellKey);

    if (!cell) return 0;

    if (cell.error) return cell.error;

    if (cell.formula) {
      return this.evaluateFormula(cell.formula, pos);
    }

    return cell.value ?? 0;
  }

  private getRangeValues(range: { start: CellPosition; end: CellPosition }): any[] {
    const values: any[] = [];
    for (let row = range.start.row; row <= range.end.row; row++) {
      for (let col = range.start.col; col <= range.end.col; col++) {
        values.push(this.getCellValue({ row, col }));
      }
    }
    return values;
  }

  private evaluateArithmetic(expr: string, _currentCell: CellPosition): any {
    // Replace cell references with their values
    let processedExpr = expr;
    const cellRefRegex = /\b([A-Z]+\d+)\b/g;
    processedExpr = processedExpr.replace(cellRefRegex, (match) => {
      const pos = parseCellLabel(match);
      if (pos) {
        const value = this.getCellValue(pos);
        return typeof value === 'number' ? String(value) : '0';
      }
      return match;
    });

    // Evaluate the expression
    try {
      // Use Function constructor for safe evaluation (better than eval)
      const result = new Function('return ' + processedExpr)();
      return result;
    } catch {
      return '#ERROR!';
    }
  }

  private callFunction(name: string, args: any[], _currentCell: CellPosition): any {
    switch (name) {
      case 'SUM':
        return this.sum(args);
      case 'AVERAGE':
      case 'AVG':
        return this.average(args);
      case 'COUNT':
        return this.count(args);
      case 'COUNTA':
        return this.countA(args);
      case 'MIN':
        return this.min(args);
      case 'MAX':
        return this.max(args);
      case 'IF':
        return this.if(args, _currentCell);
      case 'VLOOKUP':
        return this.vlookup(args);
      case 'HLOOKUP':
        return this.hlookup(args);
      case 'CONCATENATE':
      case 'CONCAT':
        return this.concatenate(args);
      case 'LEFT':
        return this.left(args);
      case 'RIGHT':
        return this.right(args);
      case 'MID':
        return this.mid(args);
      case 'LEN':
        return this.len(args);
      case 'UPPER':
        return this.upper(args);
      case 'LOWER':
        return this.lower(args);
      case 'TRIM':
        return this.trim(args);
      case 'ROUND':
        return this.round(args);
      case 'ROUNDUP':
        return this.roundUp(args);
      case 'ROUNDDOWN':
        return this.roundDown(args);
      case 'ABS':
        return this.abs(args);
      case 'SQRT':
        return this.sqrt(args);
      case 'POWER':
      case 'POW':
        return this.power(args);
      case 'MOD':
        return this.mod(args);
      case 'TODAY':
        return new Date().toLocaleDateString();
      case 'NOW':
        return new Date().toLocaleString();
      case 'AND':
        return this.and(args);
      case 'OR':
        return this.or(args);
      case 'NOT':
        return this.not(args);
      case 'SUMIF':
        return this.sumIf(args);
      case 'COUNTIF':
        return this.countIf(args);
      default:
        throw new Error('#NAME?');
    }
  }

  // Math functions
  private sum(args: any[]): number {
    return this.flattenArgs(args).reduce((acc, val) => {
      const num = typeof val === 'number' ? val : parseFloat(val);
      return acc + (isNaN(num) ? 0 : num);
    }, 0);
  }

  private average(args: any[]): number {
    const values = this.flattenArgs(args).filter(v => {
      const num = typeof v === 'number' ? v : parseFloat(v);
      return !isNaN(num);
    });
    if (values.length === 0) return 0;
    return this.sum(args) / values.length;
  }

  private count(args: any[]): number {
    return this.flattenArgs(args).filter(v => {
      const num = typeof v === 'number' ? v : parseFloat(v);
      return !isNaN(num);
    }).length;
  }

  private countA(args: any[]): number {
    return this.flattenArgs(args).filter(v => v !== null && v !== undefined && v !== '').length;
  }

  private min(args: any[]): number {
    const values = this.flattenArgs(args).map(v => {
      const num = typeof v === 'number' ? v : parseFloat(v);
      return num;
    }).filter(v => !isNaN(v));
    return values.length > 0 ? Math.min(...values) : 0;
  }

  private max(args: any[]): number {
    const values = this.flattenArgs(args).map(v => {
      const num = typeof v === 'number' ? v : parseFloat(v);
      return num;
    }).filter(v => !isNaN(v));
    return values.length > 0 ? Math.max(...values) : 0;
  }

  private round(args: any[]): number {
    const num = this.toNumber(args[0]);
    const decimals = args.length > 1 ? this.toNumber(args[1]) : 0;
    const multiplier = Math.pow(10, decimals);
    return Math.round(num * multiplier) / multiplier;
  }

  private roundUp(args: any[]): number {
    const num = this.toNumber(args[0]);
    const decimals = args.length > 1 ? this.toNumber(args[1]) : 0;
    const multiplier = Math.pow(10, decimals);
    return Math.ceil(num * multiplier) / multiplier;
  }

  private roundDown(args: any[]): number {
    const num = this.toNumber(args[0]);
    const decimals = args.length > 1 ? this.toNumber(args[1]) : 0;
    const multiplier = Math.pow(10, decimals);
    return Math.floor(num * multiplier) / multiplier;
  }

  private abs(args: any[]): number {
    return Math.abs(this.toNumber(args[0]));
  }

  private sqrt(args: any[]): number {
    return Math.sqrt(this.toNumber(args[0]));
  }

  private power(args: any[]): number {
    return Math.pow(this.toNumber(args[0]), this.toNumber(args[1]));
  }

  private mod(args: any[]): number {
    return this.toNumber(args[0]) % this.toNumber(args[1]);
  }

  // Logical functions
  private if(args: any[], _currentCell: CellPosition): any {
    if (args.length < 2) throw new Error('#VALUE!');
    const condition = args[0];
    const trueValue = args[1];
    const falseValue = args.length > 2 ? args[2] : false;
    return condition ? trueValue : falseValue;
  }

  private and(args: any[]): boolean {
    return this.flattenArgs(args).every(v => Boolean(v));
  }

  private or(args: any[]): boolean {
    return this.flattenArgs(args).some(v => Boolean(v));
  }

  private not(args: any[]): boolean {
    return !Boolean(args[0]);
  }

  // Lookup functions
  private vlookup(args: any[]): any {
    if (args.length < 3) throw new Error('#VALUE!');
    const searchValue = args[0];
    const table = args[1];
    const colIndex = this.toNumber(args[2]) - 1;
    const exactMatch = args.length > 3 ? args[3] : true;

    if (!Array.isArray(table)) throw new Error('#VALUE!');

    // Assuming table is a 2D array
    for (let i = 0; i < table.length; i++) {
      const row = Array.isArray(table[i]) ? table[i] : [table[i]];
      if (exactMatch ? row[0] === searchValue : row[0] >= searchValue) {
        return row[colIndex] ?? '#N/A';
      }
    }

    return '#N/A';
  }

  private hlookup(args: any[]): any {
    if (args.length < 3) throw new Error('#VALUE!');
    const searchValue = args[0];
    const table = args[1];
    const rowIndex = this.toNumber(args[2]) - 1;

    if (!Array.isArray(table)) throw new Error('#VALUE!');

    const firstRow = Array.isArray(table[0]) ? table[0] : [table[0]];
    const colIndex = firstRow.indexOf(searchValue);

    if (colIndex === -1) return '#N/A';

    const targetRow = table[rowIndex];
    if (!targetRow) return '#N/A';

    return Array.isArray(targetRow) ? targetRow[colIndex] : targetRow;
  }

  // String functions
  private concatenate(args: any[]): string {
    return this.flattenArgs(args).map(v => String(v ?? '')).join('');
  }

  private left(args: any[]): string {
    const str = String(args[0] ?? '');
    const len = args.length > 1 ? this.toNumber(args[1]) : 1;
    return str.substring(0, len);
  }

  private right(args: any[]): string {
    const str = String(args[0] ?? '');
    const len = args.length > 1 ? this.toNumber(args[1]) : 1;
    return str.substring(str.length - len);
  }

  private mid(args: any[]): string {
    const str = String(args[0] ?? '');
    const start = this.toNumber(args[1]) - 1;
    const len = this.toNumber(args[2]);
    return str.substring(start, start + len);
  }

  private len(args: any[]): number {
    return String(args[0] ?? '').length;
  }

  private upper(args: any[]): string {
    return String(args[0] ?? '').toUpperCase();
  }

  private lower(args: any[]): string {
    return String(args[0] ?? '').toLowerCase();
  }

  private trim(args: any[]): string {
    return String(args[0] ?? '').trim();
  }

  // Conditional aggregate functions
  private sumIf(args: any[]): number {
    if (args.length < 2) throw new Error('#VALUE!');
    const range = this.flattenArgs([args[0]]);
    const criteria = args[1];
    const sumRange = args.length > 2 ? this.flattenArgs([args[2]]) : range;

    let sum = 0;
    for (let i = 0; i < range.length; i++) {
      if (this.matchesCriteria(range[i], criteria)) {
        const val = sumRange[i] ?? 0;
        const num = typeof val === 'number' ? val : parseFloat(val);
        sum += isNaN(num) ? 0 : num;
      }
    }
    return sum;
  }

  private countIf(args: any[]): number {
    if (args.length < 2) throw new Error('#VALUE!');
    const range = this.flattenArgs([args[0]]);
    const criteria = args[1];

    return range.filter(v => this.matchesCriteria(v, criteria)).length;
  }

  private matchesCriteria(value: any, criteria: any): boolean {
    if (typeof criteria === 'string') {
      const match = criteria.match(/^([<>=!]+)(.+)$/);
      if (match) {
        const operator = match[1];
        const compareValue = match[2];
        const numValue = typeof value === 'number' ? value : parseFloat(value);
        const numCompare = parseFloat(compareValue);

        if (!isNaN(numValue) && !isNaN(numCompare)) {
          switch (operator) {
            case '>': return numValue > numCompare;
            case '>=': return numValue >= numCompare;
            case '<': return numValue < numCompare;
            case '<=': return numValue <= numCompare;
            case '=': return numValue === numCompare;
            case '<>':
            case '!=': return numValue !== numCompare;
          }
        }
      }
    }
    return value === criteria;
  }

  // Helper functions
  private flattenArgs(args: any[]): any[] {
    const result: any[] = [];
    for (const arg of args) {
      if (Array.isArray(arg)) {
        result.push(...this.flattenArgs(arg));
      } else {
        result.push(arg);
      }
    }
    return result;
  }

  private toNumber(value: any): number {
    if (typeof value === 'number') return value;
    const num = parseFloat(value);
    if (isNaN(num)) throw new Error('#VALUE!');
    return num;
  }
}
