import * as XLSX from 'xlsx';
import type { SheetRow } from '@/app/context/FinancialDataContext';

export interface ParseResult {
  restRaw: unknown[][];
  trabajoData: SheetRow[];
  matrizData: SheetRow[];
  fileName: string;
  warnings: string[];
}

function normalize(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function findSheet(workbook: XLSX.WorkBook, candidates: string[]): string | null {
  for (const name of workbook.SheetNames) {
    const n = normalize(name);
    for (const c of candidates) {
      if (n === normalize(c) || n.includes(normalize(c))) return name;
    }
  }
  return null;
}

/** Convert sheet to array of row-objects, dropping fully-empty rows and null-valued keys */
function sheetToJson(ws: XLSX.WorkSheet): SheetRow[] {
  const raw = XLSX.utils.sheet_to_json<SheetRow>(ws, { defval: null, raw: false });
  return raw
    .filter((row) => Object.values(row).some((v) => v !== null && v !== undefined && v !== ''))
    .map((row) => {
      const pruned: SheetRow = {};
      for (const [k, v] of Object.entries(row)) {
        if (v !== null && v !== undefined && v !== '') pruned[k] = v;
      }
      return pruned;
    });
}

/** Parse RES-T as 2D array, trimming null-only rows and trailing null columns */
function sheetToArray(ws: XLSX.WorkSheet): unknown[][] {
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, raw: true });

  // Find the max meaningful column index (non-null) across all rows
  let maxCol = 0;
  for (const row of raw) {
    for (let c = row.length - 1; c >= 0; c--) {
      if (row[c] !== null && row[c] !== undefined && row[c] !== '') {
        if (c > maxCol) maxCol = c;
        break;
      }
    }
  }

  // Keep only rows that have at least one non-null value, trim trailing nulls per row
  return raw
    .filter((row) => row.some((v) => v !== null && v !== undefined && v !== ''))
    .map((row) => {
      const trimmed = row.slice(0, maxCol + 1);
      return trimmed;
    });
}

export async function parseExcelFile(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error('Empty file');

        // Use dense mode + no cell formulas to reduce memory
        const workbook = XLSX.read(data, {
          type: 'array',
          cellDates: true,
          cellNF: false,
          cellHTML: false,
          cellStyles: false,
        });
        const warnings: string[] = [];

        const restName   = findSheet(workbook, ['res-t', 'rest', 'res t']);
        const trabajoName = findSheet(workbook, ['trabajo']);
        const matrizName  = findSheet(workbook, ['matriz', 'matrix']);

        const missing: string[] = [];
        if (!restName)    missing.push('RES-T');
        if (!trabajoName) missing.push('Trabajo');
        if (!matrizName)  missing.push('Matriz');
        if (missing.length === 3) {
          throw new Error(`No expected sheets found. Sheets in file: ${workbook.SheetNames.join(', ')}`);
        }
        if (missing.length > 0) warnings.push(`Missing sheets: ${missing.join(', ')}`);

        const restRaw    = restName    ? sheetToArray(workbook.Sheets[restName])   : [];
        const trabajoData = trabajoName ? sheetToJson(workbook.Sheets[trabajoName]) : [];
        const matrizData  = matrizName  ? sheetToJson(workbook.Sheets[matrizName])  : [];

        resolve({ restRaw, trabajoData, matrizData, fileName: file.name, warnings });
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
