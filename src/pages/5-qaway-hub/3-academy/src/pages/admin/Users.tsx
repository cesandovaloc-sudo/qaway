import { useMemo, useState, type FormEvent } from 'react'
import {
  Check,
  Copy,
  GraduationCap,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users as UsersIcon,
  UserX,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/contexts/TenantContext'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

interface DialogState {
  open: boolean
  title: string
  message: string
  variant: 'primary' | 'danger' | 'info'
  confirmLabel?: string
  hideCancel?: boolean
  onConfirm?: () => Promise<void> | void
}

interface UserRow {
  id: string
  full_name: string | null
  email: string | null
  role: string
  status: 'active' | 'suspended'
  created_at: string | null
}

const ROLE_OPTIONS = [
  { value: 'student', label: 'Alumno', color: 'badge-success' },
  { value: 'teacher', label: 'Docente', color: 'badge-warning' },
  { value: 'editor', label: 'Editor', color: 'badge-primary' },
  { value: 'support', label: 'Soporte', color: 'badge bg-slate-100 text-[#475569] border-slate-200' },
  { value: 'admin', label: 'Admin', color: 'badge-danger' },
]

const GRANULAR_EDITOR_ROLES = new Set(['teacher', 'editor', 'support'])

const ROLE_LABEL = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.label]))
const ROLE_COLOR = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.color]))

function resolveDisplayRole(membershipRole: string | null | undefined, acadRole: string | null | undefined): string {
  if (membershipRole === 'admin') return 'admin'
  if (membershipRole === 'viewer') return 'student'
  if (membershipRole === 'editor') {
    return acadRole && GRANULAR_EDITOR_ROLES.has(acadRole) ? acadRole : 'teacher'
  }
  return acadRole || 'student'
}

function mapRoleToMembership(newRole: string): 'admin' | 'viewer' | 'editor' {
  if (newRole === 'admin') return 'admin'
  if (newRole === 'student') return 'viewer'
  return 'editor'
}

async function loadUsers(tenantId: string | null): Promise<UserRow[]> {
  if (tenantId) {
    const { data: memberships, error: membershipError } = await supabase
      .from('core_tenant_memberships')
      .select('user_id, role, status, created_at')
      .eq('tenant_id', tenantId)

    if (membershipError) throw membershipError
    const ids = (memberships || []).map((row) => row.user_id)
    if (!ids.length) return []

    const [usersRes, acadRes] = await Promise.all([
      supabase.from('core_users').select('id, full_name, email, created_at').in('id', ids),
      supabase.from('acad_profiles').select('id, full_name, role, created_at').in('id', ids),
    ])
    if (usersRes.error) throw usersRes.error

    const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
    const acadById = new Map((acadRes.data || []).map((p) => [p.id, p]))

    return (memberships || []).map((m) => {
      const central = usersById.get(m.user_id)
      const acad = acadById.get(m.user_id)
      return {
        id: m.user_id,
        full_name: central?.full_name || acad?.full_name || null,
        email: central?.email || null,
        role: resolveDisplayRole(m.role, acad?.role),
        status: m.status === 'suspended' ? 'suspended' : 'active',
        created_at: m.created_at || central?.created_at || acad?.created_at || null,
      }
    })
  }

  // Vista global (tenantId === null): usuarios globales
  const { data: globalUsers, error: usersErr } = await supabase
    .from('core_users')
    .select('id, full_name, email, role, created_at')
    .is('tenant_id', null)

  if (usersErr) throw usersErr
  const ids = (globalUsers || []).map((u) => u.id)
  if (!ids.length) return []

  const { data: acadProfiles } = await supabase
    .from('acad_profiles')
    .select('id, full_name, role, created_at')
    .in('id', ids)

  const acadById = new Map((acadProfiles || []).map((p) => [p.id, p]))

  return (globalUsers || []).map((u) => {
    const acad = acadById.get(u.id)
    return {
      id: u.id,
      full_name: u.full_name || acad?.full_name || null,
      email: u.email || null,
      role: resolveDisplayRole(u.role, acad?.role),
      status: 'active',
      created_at: u.created_at || acad?.created_at || null,
    }
  })
}

export default function Users() {
  return <UsersManagementView />
}

export function UsersManagementView({ embedded = false }: { embedded?: boolean }) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [updating, setUpdating] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState({ full_name: '', email: '', password: '', role: 'student' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [resetting, setResetting] = useState<string | null>(null)
  const [togglingStatus, setTogglingStatus] = useState<string | null>(null)
  const [creds, setCreds] = useState<{ label: string; email?: string | null; password: string } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    title: '',
    message: '',
    variant: 'primary',
  })
  const [dialogLoading, setDialogLoading] = useState(false)

  const { tenantId } = useTenant()
  const { data: users, loading, error, refetch } = useData(() => loadUsers(tenantId), [tenantId])

  const kpis = useMemo(() => {
    const list = users || []
    let students = 0
    let teachers = 0
    let editorsSupport = 0
    let admins = 0
    for (const u of list) {
      if (u.role === 'student') students += 1
      else if (u.role === 'teacher') teachers += 1
      else if (u.role === 'editor' || u.role === 'support') editorsSupport += 1
      else if (u.role === 'admin') admins += 1
    }
    return { total: list.length, students, teachers, editorsSupport, admins }
  }, [users])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return (users || []).filter((s) => {
      const matchSearch =
        !q ||
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
      const matchRole = roleFilter === 'all' || s.role === roleFilter
      return matchSearch && matchRole
    })
  }, [users, search, roleFilter])

  const handleCopyCredentials = async (c: { label: string; email?: string | null; password: string }) => {
    const loginUrl = `${window.location.origin}/login?redirect=/academy/app/panel`
    const message = [
      `Hola ${c.label},`,
      '',
      'Se han generado tus credenciales provisionales para ingresar a Qaway Academy:',
      ...(c.email ? [`• Usuario / Correo: ${c.email}`] : []),
      `• Contraseña temporal: ${c.password}`,
      `• Enlace de acceso: ${loginUrl}`,
      '',
      'Por seguridad, al ingresar se te pedirá cambiar tu contraseña.',
    ].join('\n')
    await navigator.clipboard?.writeText(message)
    setCopiedCreds(true)
    window.setTimeout(() => setCopiedCreds(false), 2500)
  }

  function handleRoleChange(userId: string, userName: string | null, currentRole: string | null, newRole: string) {
    if (newRole === currentRole) return
    setDialogState({
      open: true,
      title: 'Cambiar rol de usuario',
      message: `¿Cambiar rol de "${userName || userId}" de "${ROLE_LABEL[currentRole || ''] || currentRole}" a "${ROLE_LABEL[newRole || ''] || newRole}"?`,
      variant: 'primary',
      confirmLabel: 'Cambiar rol',
      onConfirm: async () => {
        setUpdating(userId)
        try {
          if (!tenantId) throw new Error('Selecciona una empresa activa para cambiar roles')
          const membershipRole = mapRoleToMembership(newRole)
          const { error: memErr } = await supabase
            .from('core_tenant_memberships')
            .update({ role: membershipRole })
            .eq('user_id', userId)
            .eq('tenant_id', tenantId)
          if (memErr) throw memErr

          const { error: acadErr } = await supabase
            .from('acad_profiles')
            .update({ role: newRole })
            .eq('id', userId)

          if (acadErr) {
            refetch()
            setDialogState({
              open: true,
              title: 'Permisos insuficientes en perfil de Academia',
              message: `Se actualizó la membresía del tenant a "${membershipRole}", pero no se pudo actualizar el rol granular en acad_profiles (${acadErr.message}). Requiere permisos de administrador de plataforma.`,
              variant: 'danger',
              hideCancel: true,
              confirmLabel: 'Entendido',
            })
            return
          }

          setDialogState((prev) => ({ ...prev, open: false }))
          refetch()
        } catch (err) {
          setDialogState({
            open: true,
            title: 'Error al cambiar rol',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        } finally {
          setUpdating(null)
        }
      },
    })
  }

  function handleResetPassword(userId: string, userName: string | null, userEmail?: string | null) {
    setDialogState({
      open: true,
      title: 'Restablecer contraseña',
      message: `¿Restablecer la contraseña de ${userName || userId}? Se generará una contraseña provisional y se cerrarán sus sesiones activas.`,
      variant: 'danger',
      confirmLabel: 'Restablecer',
      onConfirm: async () => {
        setResetting(userId)
        try {
          const { data, error: fnErr } = await supabase.functions.invoke('admin-provision-user', {
            body: { action: 'reset_password', user_id: userId },
          })
          if (fnErr || data?.error) {
            setDialogState({
              open: true,
              title: 'No se pudo restablecer',
              message: String(data?.error || fnErr?.message || 'Error desconocido'),
              variant: 'danger',
              hideCancel: true,
              confirmLabel: 'Entendido',
            })
            return
          }
          setCreds({ label: userName || userId, email: userEmail, password: data.provisional_password })
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          setDialogState({
            open: true,
            title: 'No se pudo restablecer',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        } finally {
          setResetting(null)
        }
      },
    })
  }

  function handleToggleStatus(
    userId: string,
    userName: string | null,
    currentStatus: 'active' | 'suspended'
  ) {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended'
    const isSuspending = nextStatus === 'suspended'

    setDialogState({
      open: true,
      title: isSuspending ? 'Deshabilitar acceso' : 'Habilitar acceso',
      message: isSuspending
        ? `¿Deshabilitar el acceso de "${userName || userId}" a esta organización? No podrá ingresar hasta que lo vuelvas a habilitar.`
        : `¿Habilitar nuevamente el acceso de "${userName || userId}" a esta organización?`,
      variant: isSuspending ? 'danger' : 'primary',
      confirmLabel: isSuspending ? 'Deshabilitar' : 'Habilitar',
      onConfirm: async () => {
        setTogglingStatus(userId)
        try {
          if (!tenantId) {
            throw new Error('Selecciona una empresa activa para cambiar el estado de acceso')
          }
          const { error: memErr } = await supabase
            .from('core_tenant_memberships')
            .update({ status: nextStatus })
            .eq('user_id', userId)
            .eq('tenant_id', tenantId)
          if (memErr) throw memErr

          setDialogState((prev) => ({ ...prev, open: false }))
          refetch()
        } catch (err) {
          setDialogState({
            open: true,
            title: 'Error al actualizar acceso',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        } finally {
          setTogglingStatus(null)
        }
      },
    })
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    if (!createForm.email.trim() || !createForm.password) return
    setCreating(true)
    setCreateError('')
    try {
      if (!tenantId) throw new Error('Selecciona una empresa activa para crear usuarios')
      const email = createForm.email.trim()
      const fullName = createForm.full_name.trim()
      const membershipRole = mapRoleToMembership(createForm.role)

      const { data: fnData, error: fnError } = await supabase.functions.invoke('admin-provision-user', {
        body: {
          action: 'create',
          email,
          password: createForm.password,
          tenant_id: tenantId,
          role: membershipRole,
          app_slugs: ['academia'],
          full_name: fullName || null,
          must_change_password: false,
        },
      })
      if (fnError) throw fnError
      if (fnData?.status === 'belongs_to_other_tenant') {
        throw new Error('Este correo ya pertenece a otra empresa y no puede ser agregado a este tenant.')
      }
      if (fnData?.error) throw new Error(fnData.error)

      if (fnData?.user_id && createForm.role !== 'student') {
        await supabase.from('acad_profiles').update({ role: createForm.role }).eq('id', fnData.user_id)
      }

      setCreds({
        label: fullName || email,
        email,
        password: fnData?.provisional_password || createForm.password,
      })
      setShowCreateModal(false)
      setCreateForm({ full_name: '', email: '', password: '', role: 'student' })
      refetch()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err) || 'Error al crear usuario')
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar usuarios
      </div>
    )
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Cabecera estándar */}
      {!embedded && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <UsersIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-surface-900">Usuarios</h1>
              <p className="text-sm text-surface-500">
                Gestiona todos los usuarios, accesos y roles en la plataforma.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateError('')
              setShowCreateModal(true)
            }}
            className="btn-primary text-sm self-start sm:self-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo Usuario
          </button>
        </div>
      )}

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
              {kpis.total}
            </span>
            <p className="content-meta font-medium truncate">Total usuarios</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
              {kpis.students}
            </span>
            <p className="content-meta font-medium truncate">Alumnos</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
              {kpis.teachers}
            </span>
            <p className="content-meta font-medium truncate">Docentes</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <UserCog className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
              {kpis.editorsSupport}
            </span>
            <p className="content-meta font-medium truncate">Editores / Soporte</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
              {kpis.admins}
            </span>
            <p className="content-meta font-medium truncate">Admins</p>
          </div>
        </div>
      </section>

      {/* Credenciales provisionales */}
      {creds && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-bold uppercase tracking-wider text-emerald-700">
              Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo
            </p>
            <p className="mt-1 text-sm font-bold text-[#19283b]">
              {creds.label}{creds.email ? ` (${creds.email})` : ''} · {creds.password}
            </p>
            <p className="mt-0.5 content-meta">
              Al copiar se incluye el saludo, contraseña temporal y enlace de acceso para enviárselo al usuario.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyCredentials(creds)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3.5 text-[13px] font-semibold text-emerald-700 transition hover:border-emerald-400"
            >
              {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
            </button>
            <button
              type="button"
              onClick={() => setCreds(null)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300 bg-white text-[#475569] transition hover:text-[#19283b]"
              aria-label="Cerrar credenciales"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Tabla principal */}
      <div className="card overflow-hidden">
        <div className="border-b border-[#e2e8f0] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              placeholder="Buscar por nombre o correo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
              className="input-field w-full"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:w-48">
              <AcademySelect
                ariaLabel="Filtrar por rol"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: 'all', label: 'Todos los roles' },
                  ...ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
                ]}
              />
            </div>
            {embedded && (
              <button
                type="button"
                onClick={() => {
                  setCreateError('')
                  setShowCreateModal(true)
                }}
                className="btn-primary text-sm shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nuevo Usuario
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-[#e2e8f0] uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3.5">Usuario</th>
                <th className="text-center px-4 py-3.5">Rol actual</th>
                <th className="text-center px-4 py-3.5">Cambiar rol</th>
                <th className="text-left px-4 py-3.5">Registro</th>
                <th className="text-right px-5 py-3.5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#f8fafc]/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                          s.role === 'admin'
                            ? 'badge-danger'
                            : s.role === 'teacher'
                              ? 'badge-warning'
                              : s.role === 'editor'
                                ? 'badge-primary'
                                : s.role === 'support'
                                  ? 'bg-slate-100 text-[#475569]'
                                  : 'badge-success'
                        }`}
                      >
                        {(s.full_name || s.email || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="content-item-title truncate">{s.full_name || '—'}</p>
                          <span className={s.status === 'suspended' ? 'badge-danger' : 'badge-success'}>
                            {s.status === 'suspended' ? 'Suspendido' : 'Activo'}
                          </span>
                        </div>
                        {s.email && <p className="content-meta truncate">{s.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className={ROLE_COLOR[s.role] || 'badge-primary'}>
                      {ROLE_LABEL[s.role] || s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="mx-auto w-36 text-left">
                      <AcademySelect
                        ariaLabel={`Cambiar rol de ${s.full_name || s.email || 'usuario'}`}
                        value={s.role}
                        disabled={updating === s.id}
                        onChange={(next) => handleRoleChange(s.id, s.full_name, s.role, next)}
                        options={ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                      />
                    </div>
                    {updating === s.id && (
                      <span className="mt-1 block content-meta">guardando...</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={resetting === s.id}
                        onClick={() => handleResetPassword(s.id, s.full_name, s.email)}
                        title="Resetear clave"
                        aria-label="Resetear clave"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-50"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingStatus === s.id || !tenantId}
                        onClick={() => handleToggleStatus(s.id, s.full_name, s.status)}
                        title={
                          !tenantId
                            ? 'Selecciona una empresa activa'
                            : s.status === 'suspended'
                              ? 'Habilitar acceso'
                              : 'Deshabilitar acceso'
                        }
                        aria-label={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                          s.status === 'suspended'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-surface-200 bg-white text-surface-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                        }`}
                      >
                        {s.status === 'suspended' ? (
                          <UserCheck className="h-4 w-4" />
                        ) : (
                          <UserX className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-12 text-center text-sm text-surface-400">
            {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
          </div>
        )}
      </div>

      {/* Modal Nuevo Usuario */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
          <div className="card w-full max-w-md bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-surface-900 mb-4">Crear Nuevo Usuario</h3>
            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{createError}</div>
            )}
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  className="input-field"
                  placeholder="Nombre del usuario"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="input-field"
                  placeholder="usuario@empresa.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Rol</label>
                <AcademySelect
                  ariaLabel="Rol del nuevo usuario"
                  value={createForm.role}
                  onChange={(val) => setCreateForm({ ...createForm, role: val })}
                  options={ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="input-field"
                  placeholder="Mínimo 8 caracteres"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creando...' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        hideCancel={dialogState.hideCancel}
        loading={dialogLoading}
        onCancel={() => {
          if (!dialogLoading) setDialogState((prev) => ({ ...prev, open: false }))
        }}
        onConfirm={async () => {
          const action = dialogState.onConfirm
          if (!action) {
            setDialogState((prev) => ({ ...prev, open: false }))
            return
          }
          setDialogLoading(true)
          try {
            await action()
          } finally {
            setDialogLoading(false)
          }
        }}
      />
    </div>
  )
}
