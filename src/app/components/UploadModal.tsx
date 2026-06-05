import { useRef, useState, useCallback } from 'react';
import { X, FileSpreadsheet, Upload, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { parseExcelFile } from '@/app/utils/parseExcel';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
}

type UploadState = 'idle' | 'loading' | 'uploading' | 'saving' | 'success' | 'error';

const MONTHS = [
  { value: 1,  label: 'Enero' },      { value: 2,  label: 'Febrero' },
  { value: 3,  label: 'Marzo' },      { value: 4,  label: 'Abril' },
  { value: 5,  label: 'Mayo' },       { value: 6,  label: 'Junio' },
  { value: 7,  label: 'Julio' },      { value: 8,  label: 'Agosto' },
  { value: 9,  label: 'Septiembre' }, { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },  { value: 12, label: 'Diciembre' },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => currentYear - 2 + i); // -2 to +3

export default function UploadModal({ open, onClose }: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const { savePeriod } = useFinancialData();
  const { toast } = useToast();

  const processFile = useCallback(
    async (file: File) => {
      if (!file.name.match(/\.(xlsx|xls)$/i)) {
        setUploadState('error');
        setStatusMessage('Tipo de archivo no válido. Por favor, suba un archivo .xlsx o .xls.');
        return;
      }

      setUploadState('loading');
      setStatusMessage('Procesando archivo Excel…');

      try {
        const result = await parseExcelFile(file);

        const summary = [
          `RES-T: ${result.restRaw.length} rows`,
          `Trabajo: ${result.trabajoData.length} rows`,
          `Matriz: ${result.matrizData.length} rows`,
        ].join(' · ');

        setUploadState('uploading');
        setStatusMessage('Subiendo datos al almacenamiento…');

        await savePeriod({
          year: selectedYear,
          month: selectedMonth,
          fileName: result.fileName,
          restRaw: result.restRaw,
          trabajoData: result.trabajoData,
          matrizData: result.matrizData,
        });

        setUploadState('success');
        setStatusMessage(summary);

        toast({ title: `✓ ${file.name} guardado para ${MONTHS[selectedMonth - 1].label} ${selectedYear}`, description: summary });

        if (result.warnings.length > 0) {
          toast({ title: 'Advertencia', description: result.warnings.join('; '), variant: 'destructive' });
        }

        setTimeout(() => { onClose(); setUploadState('idle'); setStatusMessage(''); }, 1500);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setUploadState('error');
        setStatusMessage(msg);
        toast({ title: 'Error al cargar', description: msg, variant: 'destructive' });
      }
    },
    [savePeriod, toast, onClose, selectedMonth, selectedYear]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleClose = () => {
    if (uploadState === 'loading' || uploadState === 'uploading' || uploadState === 'saving') return;
    setUploadState('idle'); setStatusMessage(''); onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background rounded-xl shadow-xl w-full max-w-md mx-4 p-6 relative">
        {uploadState !== 'loading' && (
          <button onClick={handleClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="flex items-center gap-2 mb-1">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Cargar Archivo Excel</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Los datos se guardarán para el período seleccionado y estarán disponibles para comparaciones.
        </p>

        {/* Period selector */}
        <div className="flex gap-2 mb-5">
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Mes</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              disabled={uploadState === 'loading'}
              className="w-full border rounded-md px-2 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="w-28">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Año</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              disabled={uploadState === 'loading'}
              className="w-full border rounded-md px-2 py-1.5 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Drop Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => uploadState === 'idle' && inputRef.current?.click()}
          className={[
            'border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center gap-3 transition-colors',
            uploadState === 'idle' ? 'cursor-pointer hover:border-primary hover:bg-muted/50' : '',
            isDragging ? 'border-primary bg-primary/5' : '',
            uploadState === 'loading' ? 'border-border bg-muted/30' : '',
            uploadState === 'success' ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : '',
            uploadState === 'error' ? 'border-destructive bg-destructive/5' : '',
            uploadState === 'idle' && !isDragging ? 'border-border' : '',
          ].join(' ')}
        >
          {uploadState === 'idle' && (<>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">Haz clic para explorar o arrastra y suelta</p>
            <p className="text-xs text-muted-foreground">Se aceptan archivos .xlsx, .xls</p>
          </>)}
          {(uploadState === 'loading' || uploadState === 'uploading' || uploadState === 'saving') && (<>
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-primary">
              {uploadState === 'uploading' ? 'Subiendo al almacenamiento…' :
               uploadState === 'saving'    ? 'Guardando en base de datos…' :
               'Procesando archivo…'}
            </p>
            <div className="flex items-center gap-3 mt-1">
              {(['Procesando', 'Subiendo', 'Guardando'] as const).map((step, i) => {
                const stepState = ['loading', 'uploading', 'saving'];
                const stepIdx = stepState.indexOf(uploadState);
                const done = i < stepIdx;
                const active = i === stepIdx;
                return (
                  <div key={step} className="flex items-center gap-1 text-xs">
                    <span className={`h-2 w-2 rounded-full ${done ? 'bg-green-500' : active ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                    <span className={done ? 'text-green-600' : active ? 'text-primary' : 'text-muted-foreground/50'}>{step}</span>
                  </div>
                );
              })}
            </div>
          </>)}
          {uploadState === 'success' && (<>
            <CheckCircle2 className="h-8 w-8 text-green-600" />
            <p className="text-sm font-medium text-green-700 dark:text-green-400">¡Guardado correctamente!</p>
            <p className="text-xs text-muted-foreground text-center">{statusMessage}</p>
          </>)}
          {uploadState === 'error' && (<>
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm font-medium text-destructive">Error al cargar</p>
            <p className="text-xs text-destructive/80 text-center">{statusMessage}</p>
          </>)}
          <input ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
        </div>

        <div className="flex gap-2 flex-wrap mt-3">
          {['RES-T', 'Trabajo', 'Matriz'].map((s) => (
            <span key={s} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground border">{s}</span>
          ))}
          <span className="text-xs text-muted-foreground self-center ml-1">hojas requeridas</span>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          {uploadState === 'error' && (
            <Button variant="outline" size="sm" onClick={() => { setUploadState('idle'); setStatusMessage(''); }}>Intentar de nuevo</Button>
          )}
          <Button variant="outline" size="sm" onClick={handleClose} disabled={uploadState === 'loading' || uploadState === 'uploading' || uploadState === 'saving'}>
            {uploadState === 'success' ? 'Cerrar' : 'Cancelar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
