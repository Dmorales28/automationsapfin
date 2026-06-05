import { useNavigate, useLocation } from 'react-router-dom';
import { BarChart3, Upload, ChevronDown, LogOut, User, Users, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFinancialData } from '@/app/context/FinancialDataContext';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { useUser } from '@uibakery/data';

const NAV_LINKS = [
  { label: 'Dashboard', path: '/' },
  { label: 'Informe RES-T', path: '/rest-report' },
  { label: 'Trabajo', path: '/trabajo' },
  { label: 'Matriz', path: '/matriz' },
  { label: 'Períodos', path: '/periods' },
];

interface NavBarProps {
  onUploadClick: () => void;
}

export default function NavBar({ onUploadClick }: NavBarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { periods, activePeriodKey, setActivePeriod } = useFinancialData();
  const [periodDropOpen, setPeriodDropOpen] = useState(false);
  const [userDropOpen, setUserDropOpen] = useState(false);
  const periodRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const user = useUser();

  const activeLabel = periods.find((p) => p.periodKey === activePeriodKey)?.label ?? null;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (periodRef.current && !periodRef.current.contains(e.target as Node)) setPeriodDropOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : user?.email?.charAt(0).toUpperCase() ?? '?';
  const displayName = user?.name || user?.email || 'User';

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4 gap-3">
        {/* Logo */}
        <div className="flex items-center gap-2 mr-2 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
            <BarChart3 className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-semibold text-sm leading-tight hidden sm:block">
            SAP Financiero<br />
            <span className="text-muted-foreground font-normal text-xs">Panel de Control</span>
          </span>
        </div>

        {/* Nav Links */}
        <nav className="flex items-center gap-0.5 flex-1 overflow-x-auto">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.path);
            return (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-sm whitespace-nowrap transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground font-medium'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Period Selector */}
        {periods.length > 0 && (
          <div className="relative shrink-0" ref={periodRef}>
            <button
              onClick={() => setPeriodDropOpen((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-muted transition-colors"
            >
              <span className="text-muted-foreground text-xs">Período:</span>
              <span className="font-medium">{activeLabel ?? '—'}</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
            {periodDropOpen && (
              <div className="absolute right-0 top-full mt-1 bg-background border rounded-md shadow-md min-w-[130px] z-50 py-1">
                {periods.map((p) => (
                  <button
                    key={p.periodKey}
                    onClick={() => { setActivePeriod(p.periodKey); setPeriodDropOpen(false); }}
                    className={cn(
                      'w-full text-left px-3 py-1.5 text-sm hover:bg-muted transition-colors',
                      p.periodKey === activePeriodKey ? 'font-semibold text-primary' : ''
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upload */}
        <Button size="sm" onClick={onUploadClick} className="gap-1.5 shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Cargar Excel</span>
          <span className="sm:hidden">Cargar</span>
        </Button>

        {/* User avatar dropdown */}
        <div className="relative shrink-0" ref={userRef}>
          <button
            onClick={() => setUserDropOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
            title={displayName}
          >
            {userInitial}
          </button>
          {userDropOpen && (
            <div className="absolute right-0 top-full mt-1 bg-background border rounded-md shadow-md min-w-[200px] z-50 py-1">
              <div className="px-3 py-2 border-b">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                    {userInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{user?.name || 'User'}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email ?? ''}</p>
                  </div>
                </div>
                {user?.roles && user.roles.length > 0 && (
                  <span className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary font-medium">
                    {user.roles[0]}
                  </span>
                )}
              </div>
              <button
                onClick={() => { navigate('/periods'); setUserDropOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <FolderOpen className="h-3.5 w-3.5 text-primary" />
                <span>Gestionar Períodos</span>
              </button>
              <button
                onClick={() => { navigate('/users'); setUserDropOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors border-b"
              >
                <Users className="h-3.5 w-3.5 text-primary" />
                <span>Gestionar Usuarios</span>
              </button>
              <div className="border-t mt-1 pt-1">
                <button
                  onClick={() => {
                    // UI Bakery handles logout via workspace — no client-side logout needed
                    window.location.href = '/logout';
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
