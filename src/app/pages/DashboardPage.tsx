import { useMemo } from 'react';
import { BarChart3, FileSpreadsheet, TrendingUp, TrendingDown, DollarSign, Activity, PieChart, Layers } from 'lucide-react';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { useFilters } from '@/app/context/FilterContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  extractKPIs, extractFilteredKPIs, buildSegmentChartData, buildCostStructure,
  buildSegmentRevenuePie, fmtCLP, fmtPct, SEGMENTS,
  type KPIData, type FilteredKPIData,
} from '@/app/utils/financialKpis';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RPieChart, Pie, Cell,
} from 'recharts';

const CHART_COLORS = ['#1683ec', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#f97316', '#84cc16'];

interface DashboardPageProps {
  onUploadClick: () => void;
}

function KpiCard({ title, value, sub, icon: Icon, positive }: {
  title: string; value: string; sub?: string; icon: React.ElementType; positive?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground font-medium truncate">{title}</p>
            <p className={`text-xl font-bold mt-1 ${positive === true ? 'text-green-600' : positive === false ? 'text-red-500' : ''}`}>
              {value}
            </p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const CLP_TT = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; fill: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-background border rounded-lg p-2 shadow text-xs">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.fill }}>
          {p.name}: <span className="font-semibold">{fmtCLP(p.value, true)}</span>
        </p>
      ))}
    </div>
  );
};

const PieTT = ({ active, payload }: { active?: boolean; payload?: { name: string; value: number }[] }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="bg-background border rounded-lg p-2 shadow text-xs">
      <p className="font-medium">{p.name}</p>
      <p className="text-muted-foreground">{fmtCLP(p.value, true)}</p>
    </div>
  );
};

export default function DashboardPage({ onUploadClick }: DashboardPageProps) {
  const { activeSnapshot, periods } = useFinancialData();
  const { segments, sociedades, hasActiveFilters } = useFilters();

  const baseKpis: KPIData | null = useMemo(
    () => activeSnapshot ? extractKPIs(activeSnapshot.restRaw) : null,
    [activeSnapshot]
  );

  const filteredKpis: FilteredKPIData | null = useMemo(
    () => activeSnapshot ? extractFilteredKPIs(activeSnapshot.trabajoData, segments, sociedades) : null,
    [activeSnapshot, segments, sociedades]
  );

  if (!activeSnapshot || !baseKpis || !filteredKpis) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 gap-6 py-24 text-center px-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
          <BarChart3 className="h-10 w-10 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-2">Sin datos cargados</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {periods.length > 0
              ? 'Selecciona un período en la navegación superior para ver el dashboard.'
              : 'Carga un archivo Excel con las hojas RES-T, Trabajo y Matriz.'}
          </p>
        </div>
        <Button onClick={onUploadClick} className="gap-2">
          <FileSpreadsheet className="h-4 w-4" />
          Cargar Archivo Excel
        </Button>
      </div>
    );
  }

  // Top-level KPIs always come from RES-T (authoritative source).
  // When segment filter is active, show only those segment columns.
  // When sociedad filter is active, use trabajoData totals (which have per-sociedad detail).
  const useFilteredTotals = sociedades.length > 0;

  const rev    = useFilteredTotals ? filteredKpis.totalRevenue    : baseKpis.totalRevenue;
  const costs  = useFilteredTotals ? filteredKpis.totalCosts      : baseKpis.totalCosts;
  const margin = useFilteredTotals ? filteredKpis.grossMargin     : baseKpis.grossMargin;
  const mPct   = useFilteredTotals ? filteredKpis.grossMarginPct  : baseKpis.grossMarginPct;

  // Segment columns: filter by selected segments; if none selected show all
  const activeSegments = segments.length > 0 ? segments : SEGMENTS;

  // For segment revenue/cost: use filteredKpis when sociedad filter is on, else baseKpis
  const segRevSource  = useFilteredTotals ? filteredKpis.segmentRevenue : baseKpis.segmentRevenue;
  const segCostSource = useFilteredTotals ? filteredKpis.segmentCosts   : baseKpis.segmentCosts;

  const segmentChart = activeSegments.map((seg) => ({
    segment: seg,
    Ingresos: segRevSource[seg] ?? 0,
    Costos: Math.abs(segCostSource[seg] ?? 0),
  })).filter((d) => d.Ingresos > 0 || d.Costos > 0);

  const revPie = activeSegments
    .filter((s) => (segRevSource[s] ?? 0) > 0)
    .map((s) => ({ name: s, value: segRevSource[s] }));

  const costPie = hasActiveFilters
    ? filteredKpis.costByCategory
    : buildCostStructure(activeSnapshot.trabajoData);

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold">Panel Financiero</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {activeSnapshot.label} &mdash; {activeSnapshot.fileName}
            {hasActiveFilters && (
              <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                Vista filtrada
              </span>
            )}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Subido el {new Date(activeSnapshot.uploadedAt).toLocaleString('es-CL')}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard title="Ingresos Totales"   value={fmtCLP(rev, true)}                              icon={DollarSign}  positive />
        <KpiCard title="Costos Directos"    value={fmtCLP(Math.abs(costs), true)}  sub="Costos directos" icon={Layers} />
        <KpiCard title="Margen Bruto"       value={fmtCLP(margin, true)}           sub={fmtPct(mPct)}    icon={TrendingUp} positive={margin >= 0} />
        <KpiCard title="Resultado Op."      value={fmtCLP(baseKpis.opResult, true)} icon={Activity}      positive={baseKpis.opResult >= 0} />
        <KpiCard title="EBITDA"             value={fmtCLP(baseKpis.ebitda, true)}  icon={TrendingUp}     positive={baseKpis.ebitda >= 0} />
        <KpiCard title="Gastos Adm."        value={fmtCLP(Math.abs(baseKpis.adminExpenses), true)} icon={TrendingDown} positive={false} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Ingresos vs Costos por Segmento</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={segmentChart} margin={{ top: 4, right: 8, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="segment" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" />
                <YAxis tickFormatter={(v) => fmtCLP(v, true)} tick={{ fontSize: 10 }} />
                <Tooltip content={<CLP_TT />} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Ingresos" fill={CHART_COLORS[0]} radius={[3, 3, 0, 0]} />
                <Bar dataKey="Costos"   fill={CHART_COLORS[4]} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Ingresos por Segmento</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={260}>
              <RPieChart>
                <Pie data={revPie} cx="50%" cy="50%" outerRadius={90} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {revPie.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<PieTT />} />
              </RPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Cost structure */}
      {costPie.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <PieChart className="h-4 w-4 text-primary" />
              Estructura de Costos (Top 8 categorías)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <ResponsiveContainer width="100%" height={240}>
                <RPieChart>
                  <Pie data={costPie} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value">
                    {costPie.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<PieTT />} />
                </RPieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5">
                {costPie.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2 text-xs">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="truncate text-muted-foreground flex-1">{d.name}</span>
                    <span className="font-semibold tabular-nums">{fmtCLP(d.value, true)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Segment summary table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Resumen por Segmento</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Segmento</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground">Ingresos</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground">Costos Directos</th>
                <th className="text-right py-2 px-2 font-medium text-muted-foreground">Margen Bruto</th>
              </tr>
            </thead>
            <tbody>
              {activeSegments
                .map((seg) => {
                  const segRev  = segRevSource[seg] ?? 0;
                  const segCost = segCostSource[seg] ?? 0;
                  const segMargin = segRev + segCost;
                  return (
                    <tr key={seg} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-2 pr-4 font-medium">{seg}</td>
                      <td className="py-2 px-2 text-right text-green-600 font-mono">{fmtCLP(segRev)}</td>
                      <td className="py-2 px-2 text-right text-red-500 font-mono">{fmtCLP(Math.abs(segCost))}</td>
                      <td className={`py-2 px-2 text-right font-mono font-semibold ${segMargin >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {fmtCLP(segMargin)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
