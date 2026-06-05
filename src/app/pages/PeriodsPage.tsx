import { useState } from 'react';
import { FileSpreadsheet, Trash2, BarChart3, Upload, Calendar, Clock, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { useToast } from '@/hooks/use-toast';

const MONTH_NAMES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];

interface PeriodsPageProps {
  onUploadClick: () => void;
}

export default function PeriodsPage({ onUploadClick }: PeriodsPageProps) {
  const { periods, activePeriodKey, setActivePeriod, deletePeriod, loading } = useFinancialData();
  const { toast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deleteTargetPeriod = periods.find((p) => p.periodKey === deleteTarget);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePeriod(deleteTarget);
      toast({ title: `Período ${deleteTargetPeriod?.label ?? deleteTarget} eliminado` });
      setDeleteTarget(null);
    } catch {
      toast({ title: 'Error al eliminar el período', variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  }

  // Group by year for display
  const byYear = periods.reduce<Record<number, typeof periods>>((acc, p) => {
    (acc[p.year] = acc[p.year] ?? []).push(p);
    return acc;
  }, {});
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Archivos de Períodos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestiona las cargas mensuales de Excel. Cada período almacena datos de RES-T, Trabajo y Matriz.
          </p>
        </div>
        <Button onClick={onUploadClick} className="gap-2">
          <Upload className="h-4 w-4" />
          Cargar Nuevo Período
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground font-medium">Total Períodos</p>
            <p className="text-2xl font-bold mt-0.5">{periods.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground font-medium">Años Cubiertos</p>
            <p className="text-2xl font-bold mt-0.5">{years.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <p className="text-xs text-muted-foreground font-medium">Período Activo</p>
            <p className="text-lg font-bold mt-0.5 truncate">
              {periods.find((p) => p.periodKey === activePeriodKey)?.label ?? '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Empty state */}
      {!loading && periods.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <FileSpreadsheet className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="font-semibold">Aún no hay períodos cargados</p>
              <p className="text-sm text-muted-foreground mt-1">
                Carga un archivo Excel con las hojas RES-T, Trabajo y Matriz para comenzar.
              </p>
            </div>
            <Button onClick={onUploadClick} className="gap-2">
              <Upload className="h-4 w-4" />
              Cargar Archivo Excel
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Periods grouped by year */}
      {years.map((year) => (
        <div key={year} className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5" />
            {year}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {byYear[year]
              .slice()
              .sort((a, b) => b.month - a.month)
              .map((p) => {
                const isActive = p.periodKey === activePeriodKey;
                return (
                  <Card
                    key={p.periodKey}
                    className={`transition-all ${isActive ? 'ring-2 ring-primary' : 'hover:shadow-md'}`}
                  >
                    <CardHeader className="pb-2 pt-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${isActive ? 'bg-primary' : 'bg-muted'}`}>
                            <FileSpreadsheet className={`h-4 w-4 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                          </div>
                          <div>
                            <CardTitle className="text-base">{MONTH_NAMES[p.month - 1]}</CardTitle>
                            <p className="text-xs text-muted-foreground">{p.year}</p>
                          </div>
                        </div>
                        {isActive && (
                          <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary font-medium">
                            Activo
                          </span>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pb-3 space-y-2">
                      {/* File info */}
                      <div className="space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 truncate">
                          <Database className="h-3 w-3 shrink-0" />
                          <span className="truncate" title={p.fileName}>{p.fileName}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{new Date(p.uploadedAt).toLocaleString('es-CL')}</span>
                        </div>
                        <div className="flex items-center gap-3 pt-0.5">
                          <span className="flex items-center gap-1">
                            <BarChart3 className="h-3 w-3" />
                            RES-T: {p.restRaw.length} filas
                          </span>
                          <span>Trabajo: {p.trabajoData.length}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-1">
                        {!isActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 h-7 text-xs"
                            onClick={() => setActivePeriod(p.periodKey)}
                          >
                            Activar
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          onClick={onUploadClick}
                          title="Volver a cargar este período"
                        >
                          <Upload className="h-3 w-3" />
                          Recargar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          title="Eliminar período"
                          onClick={() => setDeleteTarget(p.periodKey)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        </div>
      ))}

      {/* Delete confirm dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar Período</DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-2">
            <p className="text-sm text-muted-foreground">
              ¿Eliminar permanentemente{' '}
              <span className="font-semibold text-foreground">
                {deleteTargetPeriod ? `${MONTH_NAMES[deleteTargetPeriod.month - 1]} ${deleteTargetPeriod.year}` : deleteTarget}
              </span>?
            </p>
            <p className="text-xs text-muted-foreground">
              Se eliminarán todos los archivos de datos (RES-T, Trabajo, Matriz) del almacenamiento y la base de datos. Esta acción no se puede deshacer.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Eliminando…' : 'Eliminar Período'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
