import { useState, useMemo } from 'react';
import { TableProperties, FileSpreadsheet, Download, Search } from 'lucide-react';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { useFilters } from '@/app/context/FilterContext';
import { Button } from '@/components/ui/button';
import { fmtCLP, parseRestDisplayRows, filterRestRows, type RestDisplayRow } from '@/app/utils/financialKpis';

interface RestReportPageProps {
  onUploadClick: () => void;
}

const SEGMENT_COLS = ['Nutreg', 'Aves', 'Performance', 'Pet Care', 'Servicios', 'Total general'];

function numCell(v: number | null, bold = false) {
  if (v === null) return <td className="px-2 py-1 text-right text-muted-foreground/40 text-xs">—</td>;
  const cls = v > 0 ? 'text-emerald-700' : v < 0 ? 'text-red-600' : 'text-muted-foreground';
  const formatted = new Intl.NumberFormat('es-CL').format(Math.round(v));
  return (
    <td className={`px-2 py-1 text-right tabular-nums text-xs font-mono ${cls} ${bold ? 'font-bold' : ''}`}>
      {v === 0 ? <span className="text-muted-foreground/40">—</span> : formatted}
    </td>
  );
}

function exportCsv(rows: RestDisplayRow[]) {
  const headers = ['Naturaleza', 'Naturaleza 1', ...SEGMENT_COLS];
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [r.naturaleza, r.naturaleza1, r.nutreg, r.aves, r.performance, r.petCare, r.servicios, r.total]
        .map((v) => (v === null ? '' : String(v)))
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'res-t-report.csv';
  a.click();
}

// Color map for category sections — matches the image's color coding
const CATEGORY_COLORS: Record<string, string> = {
  'INGRESO DE EXPLOTACION': 'bg-green-50 dark:bg-green-950/30',
  'Costo de Ventas': 'bg-orange-50 dark:bg-orange-950/20',
  'COSTO EXPLOTACIÓN': 'bg-amber-50 dark:bg-amber-950/20',
  'GASTOS ADM.': 'bg-purple-50 dark:bg-purple-950/20',
  'GASTOS VTAS': 'bg-blue-50 dark:bg-blue-950/20',
  'RESULTADO NO OPERACIONAL': 'bg-teal-50 dark:bg-teal-950/20',
};

const TOTAL_COLORS: Record<string, string> = {
  'Total INGRESO DE EXPLOTACION': 'bg-green-100 dark:bg-green-900/40',
  'Total Costo de Ventas': 'bg-orange-100 dark:bg-orange-900/30',
  'Total COSTO EXPLOTACIÓN': 'bg-amber-100 dark:bg-amber-900/30',
  'Total GASTOS ADMINISTRACIÓN': 'bg-purple-100 dark:bg-purple-900/30',
  'Total GASTOS VENTAS': 'bg-blue-100 dark:bg-blue-900/30',
  'Total RESULTADO NO OPERACIONAL': 'bg-teal-100 dark:bg-teal-900/30',
};

function getRowBg(row: RestDisplayRow, currentCat: string): string {
  if (row.type === 'total') {
    return TOTAL_COLORS[row.naturaleza] ?? 'bg-muted/60';
  }
  if (row.type === 'category') {
    return CATEGORY_COLORS[row.naturaleza] ?? 'bg-muted/30';
  }
  if (row.type === 'detail') {
    return CATEGORY_COLORS[currentCat] ? `${CATEGORY_COLORS[currentCat]} opacity-70` : '';
  }
  if (row.type === 'summary-header') return 'bg-slate-700 text-white';
  if (row.type === 'summary') return 'bg-slate-50 dark:bg-slate-900/50';
  return '';
}

export default function RestReportPage({ onUploadClick }: RestReportPageProps) {
  const { activeSnapshot, periods } = useFinancialData();
  const { segments, sociedades, hasActiveFilters } = useFilters();
  const [search, setSearch] = useState('');

  const displayRows = useMemo(() => {
    if (!activeSnapshot?.restRaw?.length) return [];
    const rows = parseRestDisplayRows(activeSnapshot.restRaw);
    return filterRestRows(rows, segments);
  }, [activeSnapshot, segments]);

  const filtered = useMemo(() => {
    const lc = search.toLowerCase();
    return lc
      ? displayRows.filter((r) =>
          r.naturaleza.toLowerCase().includes(lc) || r.naturaleza1.toLowerCase().includes(lc)
        )
      : displayRows;
  }, [displayRows, search]);

  if (!activeSnapshot) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 gap-6 py-24 text-center px-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <TableProperties className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-2">Sin datos RES-T</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {periods.length > 0 ? 'Selecciona un período en la navegación para ver el informe.' : 'Carga tu archivo Excel para ver el informe financiero RES-T.'}
          </p>
        </div>
        <Button onClick={onUploadClick} className="gap-2">
          <FileSpreadsheet className="h-4 w-4" />
          Cargar Archivo Excel
        </Button>
      </div>
    );
  }

  // Track current category for row coloring
  let currentCat = '';

  return (
    <div className="p-4 md:p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Informe Financiero RES-T</h1>
          <p className="text-sm text-muted-foreground">
            {activeSnapshot.label} &mdash; {activeSnapshot.fileName}
            {hasActiveFilters && (
              <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {segments.length > 0 ? segments.join(', ') : ''}
                {sociedades.length > 0 ? (segments.length > 0 ? ' · ' : '') + sociedades.join(', ') : ''}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar filas…"
              className="pl-8 pr-3 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary w-48"
            />
          </div>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => exportCsv(filtered)}>
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* Color legend */}
      <div className="flex flex-wrap gap-2 text-xs">
        {Object.entries(CATEGORY_COLORS).map(([cat, bg]) => (
          <span key={cat} className={`px-2 py-0.5 rounded-full border ${bg} text-foreground/70`}>{cat}</span>
        ))}
      </div>

      <div className="overflow-auto rounded-lg border shadow-sm" style={{ maxHeight: 'calc(100vh - 240px)' }}>
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-800 text-white">
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap w-48 border-r border-slate-600">Naturaleza</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap min-w-[220px] border-r border-slate-600">Naturaleza 1</th>
              {SEGMENT_COLS.map((c) => (
                <th key={c} className="px-2 py-2.5 text-right font-semibold whitespace-nowrap border-r border-slate-600 last:border-r-0">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, ri) => {
              if (row.type === 'header') return null;
              if (row.type === 'category') currentCat = row.naturaleza;
              else if (row.type === 'total') currentCat = '';

              const bg = getRowBg(row, currentCat);
              const isTotal = row.type === 'total';
              const isSummaryHeader = row.type === 'summary-header';
              const isSummary = row.type === 'summary';

              if (isSummaryHeader) {
                return (
                  <tr key={ri} className="bg-slate-700">
                    <td colSpan={8} className="px-3 py-2 text-white font-bold text-xs tracking-wide">
                      {row.naturaleza1}
                    </td>
                  </tr>
                );
              }

              // Sub-header row for summary (Nutreg, Aves labels)
              if (isSummary && !row.naturaleza1) return null;

              return (
                <tr key={ri} className={`border-b border-border/40 hover:brightness-95 transition-colors ${bg}`}>
                  <td className={`px-3 py-1 border-r border-border/30 whitespace-nowrap ${isTotal ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                    {isTotal ? row.naturaleza : (row.type === 'category' ? (
                      <span className="font-semibold text-foreground">{row.naturaleza}</span>
                    ) : '')}
                  </td>
                  <td className={`px-3 py-1 border-r border-border/30 ${isTotal ? 'font-bold' : isSummary ? 'font-semibold' : ''}`}>
                    {isTotal ? '' : row.naturaleza1 || row.naturaleza}
                  </td>
                  {numCell(row.nutreg, isTotal || isSummary)}
                  {numCell(row.aves, isTotal || isSummary)}
                  {numCell(row.performance, isTotal || isSummary)}
                  {numCell(row.petCare, isTotal || isSummary)}
                  {numCell(row.servicios, isTotal || isSummary)}
                  {numCell(row.total, isTotal || isSummary)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
