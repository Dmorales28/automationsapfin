import { useState, useMemo } from 'react';
import { useLoadAction, useMutateAction, useUser } from '@uibakery/data';
import { Plus, Trash2, Shield, Eye, UserCheck, UserX, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import loadAppUsersAction from '@/actions/loadAppUsers';
import inviteAppUserAction from '@/actions/inviteAppUser';
import updateAppUserAction from '@/actions/updateAppUser';
import deleteAppUserAction from '@/actions/deleteAppUser';

interface AppUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  invited_by_email: string;
  created_at: string;
}

const ROLES = ['admin', 'analyst', 'viewer'] as const;
type Role = typeof ROLES[number];

const ROLE_COLORS: Record<string, string> = {
  admin:   'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300',
  analyst: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300',
  viewer:  'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${ROLE_COLORS[role] ?? ROLE_COLORS.viewer}`}>
      {role === 'admin' && <Shield className="h-2.5 w-2.5 mr-1" />}
      {role === 'analyst' && <Eye className="h-2.5 w-2.5 mr-1" />}
      {role === 'viewer' && <UserCheck className="h-2.5 w-2.5 mr-1" />}
      {role}
    </span>
  );
}

export default function UsersPage() {
  const currentUser = useUser();
  const { toast } = useToast();

  const [rows, loading, , reload] = useLoadAction(loadAppUsersAction, []);
  const [mutInvite, inviting] = useMutateAction(inviteAppUserAction);
  const [mutUpdate] = useMutateAction(updateAppUserAction);
  const [mutDelete] = useMutateAction(deleteAppUserAction);

  const users = (rows ?? []) as AppUser[];

  // Invite form state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('viewer');
  const [inviteError, setInviteError] = useState('');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<AppUser | null>(null);

  // Search
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  async function handleInvite() {
    setInviteError('');
    if (!inviteEmail.trim()) { setInviteError('El correo electrónico es obligatorio.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) { setInviteError('Introduce un correo electrónico válido.'); return; }
    try {
      await mutInvite({
        name: inviteName.trim() || inviteEmail.trim(),
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        invitedByEmail: currentUser?.email ?? '',
      });
      toast({ title: `✓ ${inviteEmail} agregado como ${inviteRole}` });
      setInviteOpen(false);
      setInviteName(''); setInviteEmail(''); setInviteRole('viewer');
      await reload();
    } catch (e) {
      setInviteError(e instanceof Error ? e.message : 'Error al agregar usuario.');
    }
  }

  async function handleRoleChange(user: AppUser, role: string) {
    await mutUpdate({ id: user.id, role, status: user.status });
    toast({ title: `Rol actualizado a ${role} para ${user.email}` });
    await reload();
  }

  async function handleStatusToggle(user: AppUser) {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    await mutUpdate({ id: user.id, role: user.role, status: newStatus });
    toast({ title: `${user.email} marcado como ${newStatus === 'active' ? 'activo' : 'inactivo'}` });
    await reload();
  }

  async function handleDelete(user: AppUser) {
    await mutDelete({ id: user.id });
    toast({ title: `${user.email} eliminado`, variant: 'destructive' });
    setDeleteTarget(null);
    await reload();
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestiona quién tiene acceso a este panel financiero y sus roles.
          </p>
        </div>
        <Button onClick={() => setInviteOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Agregar Usuario
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {ROLES.map((role) => {
          const count = users.filter((u) => u.role === role && u.status === 'active').length;
          return (
            <Card key={role}>
              <CardContent className="pt-4 pb-3">
                <p className="text-xs text-muted-foreground font-medium capitalize">{role}s</p>
                <p className="text-2xl font-bold mt-0.5">{count}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Users table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-sm font-semibold">
              Usuarios ({users.filter((u) => u.status === 'active').length} activos)
            </CardTitle>
            <div className="relative w-48">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar usuarios…"
                className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Cargando usuarios…</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
              <UserCheck className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                {search ? 'Ningún usuario coincide con la búsqueda.' : 'Aún no hay usuarios. Agrega el primero.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="text-left py-2 pr-4 font-medium">Nombre</th>
                    <th className="text-left py-2 pr-4 font-medium">Correo</th>
                    <th className="text-left py-2 pr-4 font-medium">Rol</th>
                    <th className="text-left py-2 pr-4 font-medium">Estado</th>
                    <th className="text-left py-2 pr-4 font-medium">Agregado por</th>
                    <th className="text-left py-2 pr-4 font-medium">Fecha</th>
                    <th className="text-right py-2 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className={`border-b last:border-0 hover:bg-muted/30 transition-colors ${u.status === 'inactive' ? 'opacity-50' : ''}`}>
                      <td className="py-2.5 pr-4 font-medium">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                            {(u.name || u.email).charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate max-w-[120px]">{u.name || '—'}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-muted-foreground text-xs">{u.email}</td>
                      <td className="py-2.5 pr-4">
                        <Select value={u.role} onValueChange={(v) => handleRoleChange(u, v)}>
                          <SelectTrigger className="h-7 w-28 text-xs border-0 bg-transparent p-0 shadow-none focus:ring-0">
                            <SelectValue>
                              <RoleBadge role={u.role} />
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => (
                              <SelectItem key={r} value={r} className="text-xs">
                                <RoleBadge role={r} />
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                          u.status === 'active'
                            ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}>
                          {u.status === 'active' ? 'activo' : 'inactivo'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground">{u.invited_by_email || '—'}</td>
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(u.created_at).toLocaleDateString('es-CL')}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost" size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            title={u.status === 'active' ? 'Desactivar' : 'Reactivar'}
                            onClick={() => handleStatusToggle(u)}
                          >
                            {u.status === 'active' ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                            title="Eliminar usuario"
                            onClick={() => setDeleteTarget(u)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Agregar Usuario</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Nombre</label>
              <input
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Nombre completo (opcional)"
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Correo electrónico <span className="text-destructive">*</span></label>
              <input
                value={inviteEmail}
                onChange={(e) => { setInviteEmail(e.target.value); setInviteError(''); }}
                placeholder="user@company.com"
                type="email"
                className="w-full px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">Rol</label>
              <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as Role)}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — acceso completo + gestión de usuarios</SelectItem>
                  <SelectItem value="analyst">Analista — cargar y ver datos</SelectItem>
                  <SelectItem value="viewer">Visor — solo lectura</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {inviteError && <p className="text-xs text-destructive">{inviteError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancelar</Button>
            <Button onClick={handleInvite} disabled={inviting}>
              {inviting ? 'Agregando…' : 'Agregar Usuario'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar Usuario</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            ¿Eliminar a <span className="font-semibold text-foreground">{deleteTarget?.email}</span> del sistema? Esta acción no se puede deshacer.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => deleteTarget && handleDelete(deleteTarget)}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
