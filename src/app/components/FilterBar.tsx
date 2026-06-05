import { X, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFilters, ALL_SEGMENTS, ALL_SOCIEDADES } from '@/app/context/FilterContext';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import type { Segment } from '@/app/utils/financialKpis';
import { cn } from '@/lib/utils';

const SEGMENT_COLORS: Record<string, string> = {
  Nutreg:      'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300',
  Aves:        'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300',
  Performance: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300',
  'Pet Care':  'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300',
  Servicios:   'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300',
};

const ACTIVE_SEGMENT_COLORS: Record<string, string> = {
  Nutreg:      'bg-blue-600 text-white border-blue-600',
  Aves:        'bg-green-600 text-white border-green-600',
  Performance: 'bg-orange-500 text-white border-orange-500',
  'Pet Care':  'bg-purple-600 text-white border-purple-600',
  Servicios:   'bg-teal-600 text-white border-teal-600',
};

// Derive available sociedades from the active snapshot's trabajoData
// Uses dynamic key detection to handle trailing spaces / casing differences
function useSociedadesFromData(): string[] {
  const { activeSnapshot } = useFinancialData();
  if (!activeSnapshot || !activeSnapshot.trabajoData.length) return ALL_SOCIEDADES;
  const allKeys = Object.keys(activeSnapshot.trabajoData[0]);
  const socKey = allKeys.find((k) => k.trim().toLowerCase() === 'soc.' || k.trim().toLowerCase() === 'soc') ?? 'Soc.';
  const set = new Set<string>();
  for (const row of activeSnapshot.trabajoData) {
    const s = String(row[socKey] ?? '').trim();
    if (s) set.add(s);
  }
  return set.size > 0 ? Array.from(set).sort() : ALL_SOCIEDADES;
}

export default function FilterBar() {
  const { segments, sociedades, setSegments, setSociedades, resetFilters, hasActiveFilters } = useFilters();
  const availableSociedades = useSociedadesFromData();

  function toggleSegment(seg: Segment) {
    setSegments(
      segments.includes(seg) ? segments.filter((s) => s !== seg) : [...segments, seg]
    );
  }

  function toggleSociedad(soc: string) {
    setSociedades(
      sociedades.includes(soc) ? sociedades.filter((s) => s !== soc) : [...sociedades, soc]
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 py-2 px-4 bg-muted/40 border-b">
      {/* Icon */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span className="font-medium">Filtros</span>
      </div>

      {/* Segment pills */}
      <div className="flex items-center gap-1 flex-wrap">
        <span className="text-xs text-muted-foreground mr-1">Segmento:</span>
        {ALL_SEGMENTS.map((seg) => {
          const active = segments.includes(seg);
          return (
            <button
              key={seg}
              onClick={() => toggleSegment(seg)}
              className={cn(
                'px-2.5 py-0.5 rounded-full text-xs border font-medium transition-all',
                active ? ACTIVE_SEGMENT_COLORS[seg] : SEGMENT_COLORS[seg],
                'hover:opacity-90'
              )}
            >
              {seg}
            </button>
          );
        })}
      </div>

      {/* Divider */}
      <div className="h-4 w-px bg-border" />

      {/* Sociedad pills */}
      <div className="flex items-center gap-1 flex-wrap">
        <span className="text-xs text-muted-foreground mr-1">Sociedad:</span>
        {availableSociedades.map((soc) => {
          const active = sociedades.includes(soc);
          return (
            <button
              key={soc}
              onClick={() => toggleSociedad(soc)}
              className={cn(
                'px-2.5 py-0.5 rounded-full text-xs border font-medium transition-all',
                active
                  ? 'bg-slate-700 text-white border-slate-700'
                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
                'hover:opacity-90'
              )}
            >
              {soc}
            </button>
          );
        })}
      </div>

      {/* Reset */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive ml-auto"
        >
          <X className="h-3 w-3 mr-1" />
          Limpiar
        </Button>
      )}

      {/* Active filter summary badge */}
      {hasActiveFilters && (
        <span className="text-xs text-muted-foreground">
          Mostrando {segments.length > 0 ? segments.join(', ') : 'todos los segmentos'}
          {sociedades.length > 0 ? ` · ${sociedades.join(', ')}` : ''}
        </span>
      )}
    </div>
  );
}
