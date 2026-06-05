import type { SheetRow } from '@/app/context/FinancialDataContext';

export const SEGMENTS = ['Nutreg', 'Aves', 'Performance', 'Pet Care', 'Servicios'] as const;
export type Segment = typeof SEGMENTS[number];

export function toNum(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  const s = String(v).replace(/,/g, '').replace(/#REF!/g, '0');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

export function fmtCLP(v: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000)     return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000)         return `${sign}${(abs / 1_000).toFixed(0)}K`;
    return `${sign}${abs.toFixed(0)}`;
  }
  return new Intl.NumberFormat('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(v);
}

export function fmtPct(v: number): string {
  return `${(v * 100).toFixed(1)}%`;
}

// ── RES-T raw 2D array parsing ──
// Row layout (0-indexed): row 4 = column headers (Naturaleza, Nutreg, Aves...)
// Col layout: 0=Naturaleza(cat), 1=Naturaleza(cat2), 2=Naturaleza1(detail), 3=Nutreg, 4=Aves, 5=Performance, 6=PetCare, 7=Servicios, 8=Total
// Summary section starts ~row 82 (0-indexed), with row 82 = sub-header, rows 83-97 = summary KPIs

function findRawRow(raw: unknown[][], label: string, startRow = 0): unknown[] | null {
  const lc = label.toLowerCase().trim();
  for (let i = startRow; i < raw.length; i++) {
    const row = raw[i];
    for (let c = 0; c < Math.min(row.length, 5); c++) {
      const cell = String(row[c] ?? '').toLowerCase().trim();
      if (cell === lc || cell.includes(lc)) return row;
    }
  }
  return null;
}

function rawSegments(row: unknown[] | null): Record<Segment, number> {
  if (!row) return { Nutreg: 0, Aves: 0, Performance: 0, 'Pet Care': 0, Servicios: 0 };
  return {
    Nutreg:      toNum(row[3]),
    Aves:        toNum(row[4]),
    Performance: toNum(row[5]),
    'Pet Care':  toNum(row[6]),
    Servicios:   toNum(row[7]),
  };
}

function rawTotal(row: unknown[] | null): number {
  if (!row) return 0;
  return toNum(row[8]);
}

export interface KPIData {
  totalRevenue: number;
  totalCosts: number;
  grossMargin: number;
  grossMarginPct: number;
  opResult: number;
  ebitda: number;
  netResult: number;
  adminExpenses: number;
  salesExpenses: number;
  resultadoFabril: number;
  segmentRevenue: Record<Segment, number>;
  segmentCosts: Record<Segment, number>;
  segmentOpResult: Record<Segment, number>;
  segmentAdminExpenses: Record<Segment, number>;
  segmentSalesExpenses: Record<Segment, number>;
}

export function extractKPIs(restRaw: unknown[][]): KPIData {
  const zero: Record<Segment, number> = { Nutreg: 0, Aves: 0, Performance: 0, 'Pet Care': 0, Servicios: 0 };
  if (!restRaw.length) {
    return { totalRevenue: 0, totalCosts: 0, grossMargin: 0, grossMarginPct: 0,
      opResult: 0, ebitda: 0, netResult: 0, adminExpenses: 0, salesExpenses: 0, resultadoFabril: 0,
      segmentRevenue: zero, segmentCosts: zero, segmentOpResult: zero,
      segmentAdminExpenses: zero, segmentSalesExpenses: zero };
  }

  // Summary block (rows 83+ in 1-indexed = rows 82+ in 0-indexed)
  const revRow        = findRawRow(restRaw, 'Ingresos de Explotación', 80)
                     || findRawRow(restRaw, 'Total INGRESO DE EXPLOTACION', 0);
  const costsRow      = findRawRow(restRaw, 'Costos Directos', 80);
  const fabrilRow     = findRawRow(restRaw, 'Resultado Fabril', 80);
  const adminRow      = findRawRow(restRaw, 'Gastos de Administración', 80)
                     || findRawRow(restRaw, 'Total GASTOS ADMINISTRACIÓN', 0);
  const salesRow      = findRawRow(restRaw, 'Gastos de Ventas', 80)
                     || findRawRow(restRaw, 'Total GASTOS VENTAS', 0);
  const opRow         = findRawRow(restRaw, 'Resultado Operacional', 80);
  const ebitdaRow     = findRawRow(restRaw, 'EBITDA', 80);
  const netRow        = findRawRow(restRaw, 'Utilidad / Pérdida', 80)
                     || findRawRow(restRaw, 'Utilidad', 80);

  const totalRevenue    = rawTotal(revRow);
  const totalCosts      = rawTotal(costsRow);
  const resultadoFabril = rawTotal(fabrilRow);
  const adminExpenses   = rawTotal(adminRow);
  const salesExpenses   = rawTotal(salesRow);
  const grossMargin     = totalRevenue + totalCosts;
  const grossMarginPct  = totalRevenue !== 0 ? grossMargin / totalRevenue : 0;
  // Op result: compute if raw has #REF!
  const rawOpResult     = rawTotal(opRow);
  const opResult        = rawOpResult !== 0 ? rawOpResult
    : grossMargin + resultadoFabril + adminExpenses + salesExpenses;
  const ebitda          = rawTotal(ebitdaRow);
  const netResult       = rawTotal(netRow);

  return {
    totalRevenue, totalCosts, grossMargin, grossMarginPct,
    opResult, ebitda, netResult, adminExpenses, salesExpenses, resultadoFabril,
    segmentRevenue:       rawSegments(revRow),
    segmentCosts:         rawSegments(costsRow),
    segmentOpResult:      rawSegments(opRow),
    segmentAdminExpenses: rawSegments(adminRow),
    segmentSalesExpenses: rawSegments(salesRow),
  };
}

export function buildSegmentChartData(kpis: KPIData) {
  return SEGMENTS.map((seg) => ({
    segment: seg,
    Ingresos: kpis.segmentRevenue[seg],
    Costos: Math.abs(kpis.segmentCosts[seg]),
  }));
}

export function buildCostStructure(trabajoData: SheetRow[]) {
  const map: Record<string, number> = {};
  const allKeys   = trabajoData.length > 0 ? Object.keys(trabajoData[0]) : [];
  const NAT1_KEY  = allKeys.find((k) => k.trim().toLowerCase().includes('naturaleza') && k.trim().toLowerCase().includes('1')) ?? 'Naturaleza 1';
  const NAT_KEY   = allKeys.find((k) => k.trim().toLowerCase() === 'naturaleza') ?? 'Naturaleza';
  const TOTAL_KEY = allKeys.find((k) => k.trim().toLowerCase() === 'total') ?? 'Total';
  for (const row of trabajoData) {
    const nat = String(row[NAT1_KEY] ?? row[NAT_KEY] ?? '').trim();
    if (!nat) continue;
    const total = toNum(row[TOTAL_KEY]);
    if (total < 0) map[nat] = (map[nat] ?? 0) + Math.abs(total);
  }
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));
}

export function buildSegmentRevenuePie(kpis: KPIData) {
  return SEGMENTS.filter((s) => kpis.segmentRevenue[s] > 0).map((s) => ({
    name: s, value: kpis.segmentRevenue[s],
  }));
}

// ── Filtered KPIs from trabajoData (when segment/sociedad filters are active) ──
import type { SheetRow as SheetRowImport } from '@/app/context/FinancialDataContext';

export interface FilteredKPIData {
  totalRevenue: number;
  totalCosts: number;
  grossMargin: number;
  grossMarginPct: number;
  segmentRevenue: Record<Segment, number>;
  segmentCosts: Record<Segment, number>;
  costByCategory: { name: string; value: number }[];
}

/** Normalize segment name: 'Servicio' → 'Servicios', handle case differences */
function normalizeSegment(raw: string): Segment | null {
  const s = raw.trim().toLowerCase();
  if (s === 'nutreg')      return 'Nutreg';
  if (s === 'aves')        return 'Aves';
  if (s === 'performance') return 'Performance';
  if (s === 'pet care')    return 'Pet Care';
  if (s === 'servicios' || s === 'servicio' || s === 'servicios' || s === 'servicio') return 'Servicios';
  return null;
}

export function extractFilteredKPIs(
  trabajoData: SheetRowImport[],
  segments: Segment[],
  sociedades: string[]
): FilteredKPIData {
  const zero: Record<Segment, number> = { Nutreg: 0, Aves: 0, Performance: 0, 'Pet Care': 0, Servicios: 0 };

  // Debug: log first row keys and a sample soc/nat value to detect column naming issues
  if (trabajoData.length > 0) {
    const sample = trabajoData[0];
    const keys = Object.keys(sample);
    // Find the actual sociedad column key (may have trailing spaces or different casing)
    const socKey   = keys.find((k) => k.trim().toLowerCase() === 'soc.' || k.trim().toLowerCase() === 'soc') ?? 'Soc.';
    const natKey   = keys.find((k) => k.trim().toLowerCase() === 'naturaleza') ?? 'Naturaleza';
    const totalKey = keys.find((k) => k.trim().toLowerCase() === 'total') ?? 'Total';
    const segKey   = keys.find((k) => k.trim().toLowerCase() === 'segmento') ?? 'Segmento';
    console.log('[KPIs] trabajoData keys:', keys.slice(0, 15));
    console.log('[KPIs] detected: socKey=', socKey, 'natKey=', natKey, 'totalKey=', totalKey, 'segKey=', segKey);
    console.log('[KPIs] sample row soc=', sample[socKey], 'nat=', sample[natKey], 'total=', sample[totalKey]);
    console.log('[KPIs] filtering segments:', segments, 'sociedades:', sociedades);
  }

  // Dynamically find column keys to handle trailing spaces / casing
  const allKeys    = trabajoData.length > 0 ? Object.keys(trabajoData[0]) : [];
  const SOC_KEY    = allKeys.find((k) => k.trim().toLowerCase() === 'soc.' || k.trim().toLowerCase() === 'soc')    ?? 'Soc.';
  const SEG_KEY    = allKeys.find((k) => k.trim().toLowerCase() === 'segmento')  ?? 'Segmento';
  const NAT_KEY    = allKeys.find((k) => k.trim().toLowerCase() === 'naturaleza' && !k.trim().toLowerCase().includes('1')) ?? 'Naturaleza';
  const NAT1_KEY   = allKeys.find((k) => k.trim().toLowerCase().includes('naturaleza') && k.trim().toLowerCase().includes('1')) ?? 'Naturaleza 1';
  const TOTAL_KEY  = allKeys.find((k) => k.trim().toLowerCase() === 'total')     ?? 'Total';

  const filtered = trabajoData.filter((row) => {
    const rawSeg = String(row[SEG_KEY] ?? '').trim();
    const normSeg = normalizeSegment(rawSeg);
    const soc = String(row[SOC_KEY] ?? '').trim();
    const segOk = segments.length === 0 || (normSeg !== null && segments.includes(normSeg));
    const socOk = sociedades.length === 0 || sociedades.includes(soc);
    return segOk && socOk;
  });

  console.log('[KPIs] filtered rows:', filtered.length, 'of', trabajoData.length);

  let totalRevenue = 0;
  let totalCosts = 0;
  const segRev: Record<Segment, number> = { ...zero };
  const segCost: Record<Segment, number> = { ...zero };
  const catMap: Record<string, number> = {};

  for (const row of filtered) {
    const rawSeg  = String(row[SEG_KEY]  ?? '').trim();
    const normSeg = normalizeSegment(rawSeg);
    const nat     = String(row[NAT_KEY]  ?? '').trim();
    const nat1    = String(row[NAT1_KEY] ?? '').trim();
    const total   = toNum(row[TOTAL_KEY]);

    if (nat.toUpperCase().includes('INGRESO')) {
      totalRevenue += total;
      if (normSeg) segRev[normSeg] += total;
    } else if (total < 0) {
      totalCosts += total;
      if (normSeg) segCost[normSeg] += total;
      const cat = nat1 || nat;
      if (cat) catMap[cat] = (catMap[cat] ?? 0) + Math.abs(total);
    }
  }

  const grossMargin = totalRevenue + totalCosts;
  const grossMarginPct = totalRevenue !== 0 ? grossMargin / totalRevenue : 0;
  const costByCategory = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));

  return { totalRevenue, totalCosts, grossMargin, grossMarginPct, segmentRevenue: segRev, segmentCosts: segCost, costByCategory };
}

/** Filter RES-T display rows by active segments (column-based) */
export function filterRestRows(rows: RestDisplayRow[], segments: Segment[]): RestDisplayRow[] {
  if (segments.length === 0) return rows;
  // Map segment to column index: Nutreg=nutreg, Aves=aves, Performance=performance, PetCare=petCare, Servicios=servicios
  return rows.map((row) => {
    if (row.type === 'header' || row.type === 'summary-header') return row;
    // Zero out non-selected segment columns, recompute total
    const nutreg   = segments.includes('Nutreg')      ? row.nutreg      : null;
    const aves     = segments.includes('Aves')         ? row.aves        : null;
    const perf     = segments.includes('Performance')  ? row.performance : null;
    const petCare  = segments.includes('Pet Care')     ? row.petCare     : null;
    const servicios= segments.includes('Servicios')    ? row.servicios   : null;
    // Recompute total from selected columns
    const newTotal = [nutreg, aves, perf, petCare, servicios]
      .reduce<number>((acc, v) => acc + (v ?? 0), 0);
    return { ...row, nutreg, aves, performance: perf, petCare, servicios, total: newTotal || null };
  });
}

// ── RES-T display rows ──
export type RestRowType = 'header' | 'category' | 'detail' | 'total' | 'summary-header' | 'summary' | 'summary-pct' | 'skip';

export interface RestDisplayRow {
  type: RestRowType;
  naturaleza: string;
  naturaleza1: string;
  nutreg: number | null;
  aves: number | null;
  performance: number | null;
  petCare: number | null;
  servicios: number | null;
  total: number | null;
  raw: unknown[];
}

function isRefOrNull(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  return String(v).includes('#REF') || String(v).trim() === '';
}

function numOrNull(v: unknown): number | null {
  if (isRefOrNull(v)) return null;
  const n = toNum(v);
  return n === 0 ? 0 : n;
}

const CATEGORY_NAMES = [
  'INGRESO DE EXPLOTACION', 'COSTO EXPLOTACIÓN', 'GASTOS ADM.',
  'GASTOS ADMINISTRACIÓN', 'GASTOS VTAS', 'GASTOS VENTAS',
  'RESULTADO NO OPERACIONAL', 'Costo de Ventas',
];

export function parseRestDisplayRows(raw: unknown[][]): RestDisplayRow[] {
  const result: RestDisplayRow[] = [];
  let inSummary = false;

  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    const c0 = String(row[0] ?? '').trim();
    const c1 = String(row[1] ?? '').trim();
    const c2 = String(row[2] ?? '').trim();

    // Detect summary section
    if (c2 === 'Acumulado Diciembre 2025' || c2.startsWith('Acumulado')) {
      inSummary = true;
    }

    if (inSummary) {
      // Summary header row
      if (c2 === 'Acumulado Diciembre 2025' || c2.startsWith('Acumulado')) {
        result.push({ type: 'summary-header', naturaleza: '', naturaleza1: c2,
          nutreg: null, aves: null, performance: null, petCare: null, servicios: null, total: null, raw: row });
        continue;
      }
      // Skip pct rows (values are decimals < 1)
      const v3 = row[3];
      if (typeof v3 === 'number' && Math.abs(v3) < 2 && v3 !== 0) {
        continue; // percentage row
      }
      if (!c2 && !c0) continue;
      if (c2) {
        result.push({
          type: 'summary',
          naturaleza: c0 || c1, naturaleza1: c2,
          nutreg: numOrNull(row[3]), aves: numOrNull(row[4]),
          performance: numOrNull(row[5]), petCare: numOrNull(row[6]),
          servicios: numOrNull(row[7]), total: numOrNull(row[8]),
          raw: row,
        });
      }
      continue;
    }

    // Skip rows 0-3 (pre-header summary rows)
    if (i < 4) continue;

    // Row 4 = column headers
    if (i === 4) {
      result.push({ type: 'header', naturaleza: 'Naturaleza', naturaleza1: 'Naturaleza 1',
        nutreg: null, aves: null, performance: null, petCare: null, servicios: null, total: null, raw: row });
      continue;
    }

    // Skip empty rows
    if (!c0 && !c1 && !c2 && row.slice(3, 9).every((v) => v === null || v === 0)) continue;

    // Total rows
    if (c0.startsWith('Total ') || c1.startsWith('Total ')) {
      result.push({
        type: 'total',
        naturaleza: c0 || c1, naturaleza1: '',
        nutreg: numOrNull(row[3]), aves: numOrNull(row[4]),
        performance: numOrNull(row[5]), petCare: numOrNull(row[6]),
        servicios: numOrNull(row[7]), total: numOrNull(row[8]),
        raw: row,
      });
      continue;
    }

    // Category header rows (first sub-row of a category where c0 == c1)
    const isCatHeader = c0 && CATEGORY_NAMES.some((n) => c0.toUpperCase().includes(n.toUpperCase()));
    result.push({
      type: isCatHeader && c0 === c1 ? 'category' : 'detail',
      naturaleza: c0, naturaleza1: c2,
      nutreg: numOrNull(row[3]), aves: numOrNull(row[4]),
      performance: numOrNull(row[5]), petCare: numOrNull(row[6]),
      servicios: numOrNull(row[7]), total: numOrNull(row[8]),
      raw: row,
    });
  }

  return result;
}
