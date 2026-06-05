import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import loadPeriodsAction from '@/actions/loadPeriods';
import savePeriodAction from '@/actions/savePeriod';
import deletePeriodAction from '@/actions/deletePeriod';
import uploadPeriodFileAction from '@/actions/uploadPeriodFile';
import deletePeriodFilesAction from '@/actions/deletePeriodFiles';

export type SheetRow = Record<string, unknown>;

export interface PeriodSnapshot {
  periodKey: string;
  label: string;
  year: number;
  month: number;
  fileName: string;
  uploadedAt: string;
  restRaw: unknown[][];
  trabajoData: SheetRow[];
  matrizData: SheetRow[];
}

interface DBPeriodRow {
  id: number;
  period_key: string;
  label: string;
  year: number;
  month: number;
  file_name: string;
  uploaded_at: string;
  rest_raw_url: string;
  trabajo_data_url: string;
  matriz_data_url: string;
}

interface FinancialDataContextValue {
  periods: PeriodSnapshot[];
  activePeriodKey: string | null;
  activeSnapshot: PeriodSnapshot | null;
  loading: boolean;
  saving: boolean;
  saveError: string | null;
  savePeriod: (snapshot: Omit<PeriodSnapshot, 'periodKey' | 'label' | 'uploadedAt'>) => Promise<void>;
  setActivePeriod: (key: string) => void;
  deletePeriod: (key: string) => Promise<void>;
}

const FinancialDataContext = createContext<FinancialDataContextValue>({
  periods: [],
  activePeriodKey: null,
  activeSnapshot: null,
  loading: false,
  saving: false,
  saveError: null,
  savePeriod: async () => {},
  setActivePeriod: () => {},
  deletePeriod: async () => {},
});

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function buildLabel(year: number, month: number) {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

function buildKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

type UploadResult = { item: { assetUrl: string } };

/** Fetch a JSON file from a storage asset URL and parse it */
async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

export function FinancialDataProvider({ children }: { children: React.ReactNode }) {
  const [periods, setPeriods] = useState<PeriodSnapshot[]>([]);
  const [activePeriodKey, setActivePeriodKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const initializedRef = useRef(false);
  // Cache loaded snapshot data by periodKey to avoid re-fetching
  const dataCache = useRef<Record<string, { restRaw: unknown[][]; trabajoData: SheetRow[]; matrizData: SheetRow[] }>>({});

  const [dbRows, dbLoading, , reloadDB] = useLoadAction(loadPeriodsAction, []);
  const [mutSaveSQL] = useMutateAction(savePeriodAction);
  const [mutDeleteSQL] = useMutateAction(deletePeriodAction);
  const [mutUpload] = useMutateAction(uploadPeriodFileAction);
  const [mutDeleteFile] = useMutateAction(deletePeriodFilesAction);

  // Sync DB rows into period list (metadata only — no data fetched yet)
  useEffect(() => {
    if (!dbRows) return;
    const rows = dbRows as DBPeriodRow[];

    // Build lightweight snapshots (data will be lazy-loaded when period is activated)
    const snaps: PeriodSnapshot[] = rows.map((row) => ({
      periodKey:   row.period_key,
      label:       row.label,
      year:        row.year,
      month:       row.month,
      fileName:    row.file_name,
      uploadedAt:  row.uploaded_at,
      // Placeholder — filled when period is selected
      restRaw:     dataCache.current[row.period_key]?.restRaw ?? [],
      trabajoData: dataCache.current[row.period_key]?.trabajoData ?? [],
      matrizData:  dataCache.current[row.period_key]?.matrizData ?? [],
    }));

    setPeriods(snaps);

    // Auto-select latest period on first load
    if (!initializedRef.current && snaps.length > 0) {
      initializedRef.current = true;
      const latestKey = snaps[snaps.length - 1].periodKey;
      setActivePeriodKey(latestKey);
      // Eagerly load data for latest period
      const latestRow = rows[rows.length - 1];
      if (!dataCache.current[latestKey]) {
        loadPeriodData(latestRow, snaps, setPeriods);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbRows]);

  /** Fetch the 3 JSON files for a period and update state */
  async function loadPeriodData(
    row: DBPeriodRow,
    currentSnaps: PeriodSnapshot[],
    setSnaps: React.Dispatch<React.SetStateAction<PeriodSnapshot[]>>
  ) {
    try {
      const [restRaw, trabajoData, matrizData] = await Promise.all([
        fetchJson(row.rest_raw_url),
        fetchJson(row.trabajo_data_url),
        fetchJson(row.matriz_data_url),
      ]);

      const data = {
        restRaw: restRaw as unknown[][],
        trabajoData: trabajoData as SheetRow[],
        matrizData: matrizData as SheetRow[],
      };
      dataCache.current[row.period_key] = data;

      setSnaps((prev) =>
        prev.map((s) =>
          s.periodKey === row.period_key ? { ...s, ...data } : s
        )
      );
    } catch (err) {
      console.error('Failed to load period data:', err);
    }
  }

  /** Called when user selects a period — lazy-loads its data if not cached */
  const setActivePeriod = useCallback(
    (key: string) => {
      setActivePeriodKey(key);
      if (!dataCache.current[key]) {
        const rows = (dbRows ?? []) as DBPeriodRow[];
        const row = rows.find((r) => r.period_key === key);
        if (row) {
          loadPeriodData(row, [], setPeriods);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbRows]
  );

  const savePeriod = useCallback(
    async (data: Omit<PeriodSnapshot, 'periodKey' | 'label' | 'uploadedAt'>) => {
      setSaving(true);
      setSaveError(null);
      try {
        const key = buildKey(data.year, data.month);
        const label = buildLabel(data.year, data.month);

        // Create and upload each file sequentially — avoids holding multiple large blobs in memory
        const restResult = await mutUpload({
          key: `periods/${key}-rest-raw.json`,
          file: new File([JSON.stringify(data.restRaw)], `${key}-rest-raw.json`, { type: 'application/json' }),
        });
        const trabajoResult = await mutUpload({
          key: `periods/${key}-trabajo.json`,
          file: new File([JSON.stringify(data.trabajoData)], `${key}-trabajo.json`, { type: 'application/json' }),
        });
        const matrizResult = await mutUpload({
          key: `periods/${key}-matriz.json`,
          file: new File([JSON.stringify(data.matrizData)], `${key}-matriz.json`, { type: 'application/json' }),
        });

        const restRawUrl     = (restResult    as UploadResult).item.assetUrl;
        const trabajoDataUrl = (trabajoResult as UploadResult).item.assetUrl;
        const matrizDataUrl  = (matrizResult  as UploadResult).item.assetUrl;

        // Save metadata + URLs to Postgres
        await mutSaveSQL({
          periodKey:      key,
          label:          label,
          year:           data.year,
          month:          data.month,
          fileName:       data.fileName,
          restRawUrl:     restRawUrl,
          trabajoDataUrl: trabajoDataUrl,
          matrizDataUrl:  matrizDataUrl,
        });

        // Cache data locally so it's immediately available
        dataCache.current[key] = {
          restRaw:     data.restRaw,
          trabajoData: data.trabajoData,
          matrizData:  data.matrizData,
        };

        await reloadDB();
        setActivePeriodKey(key);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setSaveError(msg);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [mutUpload, mutSaveSQL, reloadDB]
  );

  const deletePeriod = useCallback(
    async (key: string) => {
      try {
        // Delete storage files
        await Promise.allSettled([
          mutDeleteFile({ key: `periods/${key}-rest-raw.json` }),
          mutDeleteFile({ key: `periods/${key}-trabajo.json` }),
          mutDeleteFile({ key: `periods/${key}-matriz.json` }),
        ]);
        // Delete DB row
        await mutDeleteSQL({ periodKey: key });
        delete dataCache.current[key];
        await reloadDB();
        setActivePeriodKey((prev) => (prev !== key ? prev : null));
      } catch (err) {
        console.error('Failed to delete period:', err);
      }
    },
    [mutDeleteFile, mutDeleteSQL, reloadDB]
  );

  const activeSnapshot = periods.find((p) => p.periodKey === activePeriodKey) ?? null;

  return (
    <FinancialDataContext.Provider
      value={{
        periods, activePeriodKey, activeSnapshot,
        loading: dbLoading, saving, saveError,
        savePeriod, setActivePeriod, deletePeriod,
      }}
    >
      {children}
    </FinancialDataContext.Provider>
  );
}

export function useFinancialData() {
  return useContext(FinancialDataContext);
}
