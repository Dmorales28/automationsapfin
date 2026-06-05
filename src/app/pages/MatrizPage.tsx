import { useState, useMemo } from 'react';
import { Grid3x3, FileSpreadsheet, Search } from 'lucide-react';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { Button } from '@/components/ui/button';

interface MatrizPageProps {
  onUploadClick: () => void;
}

export default function MatrizPage({ onUploadClick }: MatrizPageProps) {
  const { activeSnapshot, periods } = useFinancialData();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 150;

  const { headers, filtered, total } = useMemo(() => {
    if (!activeSnapshot?.matrizData.length) return { headers: [], filtered: [], total: 0 };
    const hdrs = Object.keys(activeSnapshot.matrizData[0]);
    const lc = search.toLowerCase();
    const rows = lc
      ? activeSnapshot.matrizData.filter((r) =>
          Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(lc))
        )
      : activeSnapshot.matrizData;
    return { headers: hdrs, filtered: rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), total: rows.length };
  }, [activeSnapshot, search, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (!activeSnapshot) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 gap-6 py-24 text-center px-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <Grid3x3 className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-2">Sin datos de Matriz</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {periods.length > 0 ? 'Selecciona un período en la navegación.' : 'Carga tu archivo Excel para ver la hoja Matriz.'}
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
          <h1 className="text-2xl font-bold">Matriz</h1>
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
        <table className="text-xs w-full whitespace-nowrap">
          <thead className="sticky top-0 bg-muted/90 backdrop-blur z-10">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-3 py-2 font-semibold text-muted-foreground text-left border-b">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, ri) => (
              <tr key={ri} className={`border-b hover:bg-muted/40 ${ri % 2 === 0 ? '' : 'bg-muted/20'}`}>
                {headers.map((h) => (
                  <td key={h} className="px-3 py-1.5">{String(row[h] ?? '')}</td>
                ))}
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
