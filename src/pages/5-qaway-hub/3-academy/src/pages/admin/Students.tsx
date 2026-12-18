import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, Copy, Search, Upload } from 'lucide-react'
import { useData } from '@/hooks/useData'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/contexts/TenantContext'
import { adminEnrollStudent } from '@/lib/services/enrollments'
import { getStudentQuota, type StudentQuota } from '@/lib/services/studentQuota'
import StudentsImportModal from '@/components/admin/StudentsImportModal'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademyAvatar from '@/components/common/AcademyAvatar'

interface DialogState {
  open: boolean
  title: string
  message: string
  variant: 'primary' | 'danger' | 'info'
  confirmLabel?: string
  hideCancel?: boolean
  onConfirm?: () => Promise<void> | void
}

const ROLE_OPTIONS = [
  { value: 'student', label: 'Alumno', color: 'badge-success' },
  { value: 'teacher', label: 'Docente', color: 'badge-warning' },
  { value: 'editor', label: 'Editor', color: 'badge-primary' },
  { value: 'support', label: 'Soporte', color: 'badge bg-slate-100 text-[#475569] border-slate-200' },
  { value: 'admin', label: 'Admin', color: 'badge-danger' },
]

const ROLE_LABEL = Object.fromEntries(ROLE_OPTIONS.map(r => [r.value, r.label]))
const ROLE_COLOR = Object.fromEntries(ROLE_OPTIONS.map(r => [r.value, r.color]))

async function loadUsers(tenantId: string | null) {
  if (!tenantId) return []
  let membershipQuery = supabase.from('core_tenant_memberships').select('user_id, role, created_at').eq('status', 'active')
  membershipQuery = membershipQuery.eq('tenant_id', tenantId)
  const { data: memberships, error: membershipError } = await membershipQuery
  if (membershipError) throw membershipError
  const ids = (memberships || []).map((row) => row.user_id)
  if (!ids.length) return []
  const [usersRes, acadRes] = await Promise.all([
    supabase.from('core_users').select('id, full_name, email, avatar_url, created_at').in('id', ids),
    supabase.from('acad_profiles').select('id, role, created_at').in('id', ids),
  ])
  if (usersRes.error) throw usersRes.error
  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const acadById = new Map((acadRes.data || []).map((p) => [p.id, p]))
  return (memberships || []).map((m) => {
    const central = usersById.get(m.user_id)
    const acad = acadById.get(m.user_id)
    const mappedRole = m.role === 'viewer' ? 'student' : m.role === 'editor' ? 'teacher' : m.role
    return {
      id: m.user_id,
      full_name: central?.full_name || null,
      email: central?.email || null,
      avatar_url: central?.avatar_url || null,
      role: mappedRole || acad?.role || 'student',
      created_at: m.created_at || central?.created_at || acad?.created_at,
    }
  })
}

export default function Students() {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [updating, setUpdating] = useState<string | null>(null)
  const [assigning, setAssigning] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [createForm, setCreateForm] = useState({ full_name: '', email: '', password: '' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [resetting, setResetting] = useState<string | null>(null)
  const [creds, setCreds] = useState<{ label: string; email?: string | null; password: string } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    title: '',
    message: '',
    variant: 'primary',
  })
  const [dialogLoading, setDialogLoading] = useState(false)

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
  const { tenant, tenantId } = useTenant()
  const { data: users, loading, error, refetch } = useData(() => loadUsers(tenantId), [tenantId])
  const { data: quota, refetch: refetchQuota } = useData<StudentQuota | null>(
    () => (tenantId ? getStudentQuota(tenantId) : Promise.resolve(null)),
    [tenantId]
  )
  const quotaFull = Boolean(quota && quota.max !== null && quota.remaining !== null && quota.remaining <= 0)
  const quotaLabel = quota
    ? quota.max === null
      ? `${quota.used} estudiantes · Sin límite`
      : `${quota.used} / ${quota.max} estudiantes`
    : null

  const filtered = (users || []).filter(s => {
    const matchName = s.full_name?.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'all' || s.role === roleFilter
    return matchName && matchRole
  })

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
          const { error } = await supabase.from('core_tenant_memberships').update({ role: newRole === 'admin' ? 'admin' : newRole === 'student' ? 'viewer' : 'editor' }).eq('user_id', userId).eq('tenant_id', tenantId)

          if (error) throw error
          setDialogState((prev) => ({ ...prev, open: false }))
          refetch()
          void refetchQuota()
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

  async function handleAssign(studentId: string, studentName: string | null) {
    const courseId = window.prompt(`ID del curso para asignar a ${studentName || 'este alumno'}:`)?.trim()
    if (!courseId) return
    setAssigning(studentId)
    try {
      await adminEnrollStudent(studentId, courseId)
      setDialogState({
        open: true,
        title: 'Curso asignado',
        message: 'Curso asignado correctamente',
        variant: 'info',
        hideCancel: true,
        confirmLabel: 'Entendido',
      })
    } catch (err) {
      setDialogState({
        open: true,
        title: 'No se pudo asignar el curso',
        message: err instanceof Error ? err.message : String(err),
        variant: 'danger',
        hideCancel: true,
        confirmLabel: 'Entendido',
      })
    } finally {
      setAssigning(null)
    }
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
          const { data, error } = await supabase.functions.invoke('admin-provision-user', {
            body: { action: 'reset_password', user_id: userId },
          })
          if (error || data?.error) {
            setDialogState({
              open: true,
              title: 'No se pudo restablecer',
              message: String(data?.error || error?.message || 'Error desconocido'),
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

  async function handleCreateStudent(e: FormEvent) {
    e.preventDefault()
    if (!createForm.email.trim() || !createForm.password) return
    setCreating(true)
    setCreateError('')
    try {
      if (!tenantId) throw new Error('Selecciona una empresa activa para crear estudiantes')
      const { data, error: fnError } = await supabase.functions.invoke('admin-provision-user', {
        body: {
          action: 'create',
          email: createForm.email.trim(),
          password: createForm.password,
          tenant_id: tenantId,
          role: 'viewer',
          app_slugs: ['academia'],
          full_name: createForm.full_name.trim() || null,
          must_change_password: false,
        },
      })
      if (fnError) throw fnError
      if (data?.status === 'belongs_to_other_tenant') {
        throw new Error('Este correo ya pertenece a otra empresa y no puede ser agregado a este tenant.')
      }
      if (data?.error) throw new Error(data.error)
      setShowCreateModal(false)
      setCreateForm({ full_name: '', email: '', password: '' })
      refetch()
      void refetchQuota()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err) || 'Error al crear estudiante')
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
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="section-title">Usuarios</h1>
          <p className="section-subtitle mt-1">Gestiona todos los usuarios y sus roles en la plataforma</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              disabled={quotaFull}
              title={quotaFull ? 'Cupo de estudiantes completo' : undefined}
              className="btn-primary text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Nuevo Estudiante
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              disabled={quotaFull || !tenantId}
              title={quotaFull ? 'Cupo de estudiantes completo' : 'Importar estudiantes desde Excel (.xlsx)'}
              className="btn-secondary text-sm inline-flex items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar Excel
            </button>
            {quota && (
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                  quotaFull
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569]'
                }`}
                title={quota.defaulted ? 'Cupo por defecto de la empresa' : undefined}
              >
                Cupo: {quotaLabel}{quotaFull ? ' · Completo' : ''}
              </span>
            )}
          </div>
          {quotaFull && (
            <p className="mt-2 text-xs font-medium text-red-600">
              Se alcanzó el cupo de estudiantes de esta empresa. Amplía el límite desde el panel de empresas para agregar más.
            </p>
          )}
        </div>
      </div>

      {creds && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo</p>
            <p className="mt-1 text-sm font-bold text-[#19283b]">{creds.label}{creds.email ? ` (${creds.email})` : ''} · {creds.password}</p>
            <p className="mt-0.5 text-xs text-[#475569]">Al copiar se incluye el saludo, contraseña temporal y enlace de acceso para enviárselo al usuario.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyCredentials(creds)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3.5 text-xs font-semibold text-emerald-700 transition hover:border-emerald-400"
            >
              {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
            </button>
            <button type="button" onClick={() => setCreds(null)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300 bg-white text-[#475569] transition hover:text-[#19283b]" aria-label="Cerrar credenciales">×</button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[#e2e8f0] bg-white overflow-hidden">
        <div className="border-b border-[#e2e8f0] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              placeholder="Buscar por nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 w-full"
            />
          </div>
          <div className="w-full sm:w-48">
            <AcademySelect
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'all', label: 'Todos los roles' },
                ...ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-[#e2e8f0] uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3.5">Nombre</th>
                <th className="text-center px-4 py-3.5">Rol actual</th>
                <th className="text-center px-4 py-3.5">Cambiar rol</th>
                <th className="text-left px-4 py-3.5">Registro</th>
                <th className="text-center px-4 py-3.5">Curso</th>
                <th className="text-center px-5 py-3.5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#f8fafc]/80 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <AcademyAvatar
                        src={s.avatar_url}
                        name={s.full_name || s.email || 'Estudiante'}
                        size="md"
                        tone={s.role === 'admin' ? 'rose' : s.role === 'teacher' ? 'amber' : s.role === 'editor' ? 'primary' : s.role === 'support' ? 'surface' : 'emerald'}
                      />
                      <div className="min-w-0">
                        <p className="content-item-title truncate">{s.full_name || '—'}</p>
                        {s.email && <p className="content-meta truncate">{s.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span className={ROLE_COLOR[s.role] || 'badge-primary'}>
                      {ROLE_LABEL[s.role] || s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="mx-auto w-36 text-left">
                      <AcademySelect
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
                  <td className="px-4 py-3.5">
                    {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <button className="btn-ghost" disabled={assigning === s.id} onClick={() => handleAssign(s.id, s.full_name)}>
                      {assigning === s.id ? 'asignando...' : 'Asignar curso'}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <button
                      className="btn-ghost"
                      disabled={resetting === s.id}
                      onClick={() => handleResetPassword(s.id, s.full_name, s.email)}
                    >
                      {resetting === s.id ? 'reseteando...' : 'Resetear clave'}
                    </button>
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
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-surface-900 mb-4">Crear Nuevo Estudiante</h3>
            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{createError}</div>
            )}
            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  className="input-field"
                  placeholder="Nombre del estudiante"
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
                  placeholder="estudiante@empresa.com"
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
                  {creating ? 'Creando...' : 'Crear Estudiante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {tenantId && (
        <StudentsImportModal
          open={showImportModal}
          onClose={() => setShowImportModal(false)}
          tenantId={tenantId}
          empresaName={tenant?.name || 'Empresa'}
          quota={quota}
          onImported={() => {
            refetch()
            void refetchQuota()
          }}
        />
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
