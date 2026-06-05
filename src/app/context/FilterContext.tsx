import React, { createContext, useContext, useState, useCallback } from 'react';
import type { Segment } from '@/app/utils/financialKpis';

export const ALL_SEGMENTS: Segment[] = ['Nutreg', 'Aves', 'Performance', 'Pet Care', 'Servicios'];
export const ALL_SOCIEDADES = ['AV01', 'CH01', 'GP01', 'IC01', 'LG01', 'OV01', 'PA01', 'PR01'];

export interface FilterState {
  segments: Segment[];       // empty = all
  sociedades: string[];      // empty = all
}

interface FilterContextValue extends FilterState {
  setSegments: (v: Segment[]) => void;
  setSociedades: (v: string[]) => void;
  resetFilters: () => void;
  hasActiveFilters: boolean;
}

const FilterContext = createContext<FilterContextValue>({
  segments: [],
  sociedades: [],
  setSegments: () => {},
  setSociedades: () => {},
  resetFilters: () => {},
  hasActiveFilters: false,
});

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [sociedades, setSociedades] = useState<string[]>([]);

  const resetFilters = useCallback(() => {
    setSegments([]);
    setSociedades([]);
  }, []);

  const hasActiveFilters = segments.length > 0 || sociedades.length > 0;

  return (
    <FilterContext.Provider value={{ segments, sociedades, setSegments, setSociedades, resetFilters, hasActiveFilters }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  return useContext(FilterContext);
}
