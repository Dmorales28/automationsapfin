import { useState, useMemo } from 'react';
import { Briefcase, FileSpreadsheet, Search } from 'lucide-react';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { Button } from '@/components/ui/button';
import { toNum, fmtCLP } from '@/app/utils/financialKpis';

interface TrabajoPageProps {
  onUploadClick: () => void;
}

const HIGHLIGHT_COLS = ['Total', 'Nutreg', 'AVES', 'Performance', 'Pet Care', 'SERVICIO'];

export default function TrabajoPage({ onUploadClick }: TrabajoPageProps) {
  const { activeSnapshot, periods } = useFinancialData();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 100;

  const { headers, filtered, total } = useMemo(() => {
    if (!activeSnapshot?.trabajoData.length) return { headers: [], filtered: [], total: 0 };
    const hdrs = Object.keys(activeSnapshot.trabajoData[0]);
    const lc = search.toLowerCase();
    const rows = lc
      ? activeSnapshot.trabajoData.filter((r) =>
          Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(lc))
        )
      : activeSnapshot.trabajoData;
    return { headers: hdrs, filtered: rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), total: rows.length };
  }, [activeSnapshot, search, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (!activeSnapshot) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 gap-6 py-24 text-center px-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <Briefcase className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-2">Sin datos de Trabajo</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {periods.length > 0 ? 'Selecciona un período en la navegación.' : 'Carga tu archivo Excel para ver la hoja Trabajo.'}
          </p>
        </div>
        <Button onClick={onUploadClick} className="gap-2">
          <FileSpreadsheet className="h-4 w-4" />
          Cargar Archivo Excel
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Trabajo</h1>
          <p className="text-sm text-muted-foreground">
            {activeSnapshot.label} &mdash; {total.toLocaleString()} rows
            {totalPages > 1 && ` · Página ${page + 1} / ${totalPages}`}
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Buscar…"
            className="pl-8 pr-3 py-1.5 text-sm border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary w-48"
          />
        </div>
      </div>

      <div className="overflow-auto rounded-lg border" style={{ maxHeight: 'calc(100vh - 230px)' }}>
        <table className="text-xs w-full">
          <thead className="sticky top-0 bg-muted/90 backdrop-blur z-10">
            <tr>
              {headers.map((h) => (
                <th key={h} className={`px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap border-b ${HIGHLIGHT_COLS.includes(h) ? 'text-right bg-blue-50/60 dark:bg-blue-950/20' : 'text-left'}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, ri) => (
              <tr key={ri} className={`border-b hover:bg-muted/40 ${ri % 2 === 0 ? '' : 'bg-muted/20'}`}>
                {headers.map((h) => {
                  const v = row[h];
                  const isHL = HIGHLIGHT_COLS.includes(h);
                  const n = isHL ? toNum(v) : null;
                  return (
                    <td key={h} className={`px-3 py-1.5 whitespace-nowrap ${isHL ? `text-right font-mono bg-blue-50/30 dark:bg-blue-950/10 ${n !== null && n < 0 ? 'text-red-500' : n !== null && n > 0 ? 'text-green-600' : 'text-muted-foreground'}` : ''}`}>
                      {isHL && n !== null ? fmtCLP(n) : String(v ?? '')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-2 justify-end text-sm">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</Button>
          <span className="text-muted-foreground text-xs">{page + 1} / {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>Siguiente</Button>
        </div>
      )}
    </div>
  );
}
