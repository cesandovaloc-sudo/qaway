import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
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

const ROLE_OPTIONS = [
  { value: 'teacher', label: 'Docente' },
  { value: 'editor', label: 'Editor' },
  { value: 'support', label: 'Soporte' },
]

interface TeacherRow {
  id: string
  full_name: string | null
  role: string | null
  totalCourses: number
  activeCourses: number
  totalStudents: number
  created_at: string | null
}

const ROLE_LABEL: Record<string, string> = {
  teacher: 'Docente',
  editor: 'Editor',
  support: 'Soporte',
  admin: 'Admin',
  student: 'Alumno',
}

const ROLE_BADGE: Record<string, string> = {
  teacher: 'badge-warning',
  editor: 'badge-info',
  support: 'badge',
  admin: 'badge-danger',
  student: 'badge-success',
}

async function loadTeachers(tenantId: string | null): Promise<TeacherRow[]> {
  if (!tenantId) return []
  const { data: memberships, error } = await supabase
    .from('core_tenant_memberships')
    .select('user_id, role, created_at')
    .eq('tenant_id', tenantId)
    .eq('status', 'active')
    .in('role', ['admin', 'editor'])
    .order('created_at', { ascending: false })

  if (error) throw error
  const teacherIds = (memberships || []).map((m) => m.user_id)
  if (!teacherIds.length) return []
  const [usersRes, coursesRes] = await Promise.all([
    supabase.from('core_users').select('id, full_name, email').in('id', teacherIds),
    supabase.from('acad_courses').select('id, instructor_id, status, enrollments:acad_enrollments(id)').eq('tenant_id', tenantId).in('instructor_id', teacherIds),
  ])
  if (usersRes.error) throw usersRes.error
  if (coursesRes.error) throw coursesRes.error
  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const courses = coursesRes.data || []
  return (memberships || []).map((membership) => {
        const profile = usersById.get(membership.user_id)
        const assigned = courses.filter((course) => course.instructor_id === membership.user_id)
        const totalCourses = assigned.length
        const activeCourses = assigned.filter(c => c.status === 'published').length
        const totalStudents = [...new Set(
          assigned.flatMap(c => c.enrollments?.map(s => s.id) || [])
        )].length
        return {
          id: membership.user_id,
          full_name: profile?.full_name || null,
          email: profile?.email || null,
          role: membership.role === 'admin' ? 'admin' : 'teacher',
          totalCourses,
          activeCourses,
          totalStudents,
          created_at: membership.created_at,
        }
    })
}

export default function Teachers() {
  const { tenantId } = useTenant()
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [updating, setUpdating] = useState<string | null>(null)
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

  const { data: teachers, loading, refetch } = useData(() => loadTeachers(tenantId), [tenantId])

  const filtered = (teachers || []).filter(t =>
    t.full_name?.toLowerCase().includes(search.toLowerCase())
  )

  function handleRoleChange(userId: string, userName: string | null, currentRole: string | null, newRole: string) {
    if (newRole === currentRole) return
    setDialogState({
      open: true,
      title: 'Cambiar rol de docente',
      message: `¿Cambiar rol de "${userName || userId}" de "${ROLE_LABEL[currentRole || ''] || currentRole}" a "${ROLE_LABEL[newRole || ''] || newRole}"?`,
      variant: 'primary',
      confirmLabel: 'Cambiar rol',
      onConfirm: async () => {
        setUpdating(userId)
        try {
          if (!tenantId) throw new Error('No hay una empresa activa')
          const membershipRole = newRole === 'teacher' ? 'editor' : newRole === 'editor' ? 'editor' : 'viewer'
          const { error } = await supabase
            .from('core_tenant_memberships')
            .update({ role: membershipRole })
            .eq('user_id', userId)
            .eq('tenant_id', tenantId)

          if (error) throw error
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!form.email || !form.password) return

    setCreating(true)
    setCreateError('')
    try {
      if (!tenantId) throw new Error('No hay una empresa activa')
      const { data, error } = await supabase.functions.invoke('admin-provision-user', {
        body: {
          action: 'create',
          email: form.email.trim(),
          password: form.password,
          tenant_id: tenantId,
          role: 'editor',
          app_slugs: ['academia'],
          full_name: form.full_name.trim() || null,
          must_change_password: false,
        },
      })
      if (error) throw error
      if (data?.status === 'belongs_to_other_tenant') {
        throw new Error('Este correo ya pertenece a otra empresa y no puede ser invitado a este tenant.')
      }
      if (data?.error) throw new Error(data.error)
      setShowModal(false)
      setForm({ email: '', password: '', full_name: '' })
      refetch()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err) || 'Error al crear docente')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="section-title">Docentes</h1>
          <p className="section-subtitle mt-1">Gestiona los docentes y editores de la plataforma</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/academy/app/admin/alumnos" className="btn-ghost text-sm">
            Gestionar todos los usuarios
          </Link>
          <button onClick={() => setShowModal(true)} className="btn-primary text-sm">
            + Nuevo Docente
          </button>
        </div>
      </div>

      {creds && (
        <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo</p>
            <p className="mt-1 font-mono text-sm font-bold text-surface-900">{creds.label} · {creds.password}</p>
            <p className="mt-0.5 text-xs text-surface-500">Entrégalas por un canal distinto al correo y pide que la cambien al ingresar.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => handleCopyCredentials(creds)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 text-xs font-bold text-emerald-700 transition hover:border-emerald-400">{copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}</button>
            <button type="button" onClick={() => setCreds(null)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-300 bg-white text-surface-500 transition hover:text-surface-900" aria-label="Cerrar credenciales">×</button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-surface-100 p-4">
          <input
            type="text"
            placeholder="Buscar docentes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-50 text-surface-500 text-xs uppercase">
                  <tr>
                    <th className="text-left px-6 py-4 font-medium">Nombre</th>
                    <th className="text-center px-6 py-4 font-medium">Rol</th>
                    <th className="text-center px-6 py-4 font-medium">Cursos</th>
                    <th className="text-center px-6 py-4 font-medium">Alumnos</th>
                    <th className="text-left px-6 py-4 font-medium">Registro</th>
                    <th className="text-center px-6 py-4 font-medium">Cambiar rol</th>
                    <th className="text-center px-6 py-4 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">
                            {(t.full_name || '?').charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-surface-900">{t.full_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${ROLE_BADGE[t.role || ''] || 'bg-surface-100 text-surface-600'}`}>
                          {ROLE_LABEL[t.role || ''] || t.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-surface-700">
                        {t.totalCourses}
                        {t.activeCourses > 0 && (
                          <span className="ml-1 text-xs text-surface-400">({t.activeCourses} activos)</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center text-surface-700">{t.totalStudents}</td>
                      <td className="px-6 py-4 text-surface-500 text-sm">
                        {t.created_at ? new Date(t.created_at).toLocaleDateString('es-ES') : '—'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <select
                          value={t.role || ''}
                          disabled={updating === t.id}
                          onChange={(e) => handleRoleChange(t.id, t.full_name, t.role, e.target.value)}
                          className={`input-field w-auto text-xs py-1.5 ${updating === t.id ? 'opacity-50' : ''}`}
                        >
                          {ROLE_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        {updating === t.id && (
                          <span className="ml-2 text-xs text-surface-400">guardando...</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          className="btn-ghost text-xs"
                          disabled={resetting === t.id}
                          onClick={() => handleResetPassword(t.id, t.full_name, (t as { email?: string | null }).email)}
                        >
                          {resetting === t.id ? 'reseteando...' : 'Resetear clave'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filtered.length === 0 && (
              <div className="p-12 text-center text-sm text-surface-400">
                {search ? 'No se encontraron docentes' : 'No hay docentes o editores registrados'}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Teacher Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-surface-900">Nuevo Docente</h2>
              <p className="text-sm text-surface-500 mt-1">Crea una cuenta de docente en la plataforma</p>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label-field">Nombre completo</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm(f => ({ ...f, full_name: e.target.value }))}
                  className="input-field"
                  placeholder="Ej: Carlos López"
                />
              </div>
              <div>
                <label className="label-field">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                  className="input-field"
                  placeholder="docente@ejemplo.com"
                />
              </div>
              <div>
                <label className="label-field">Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              {createError && (
                <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{createError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setCreateError('') }}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-primary"
                >
                  {creating ? 'Creando...' : 'Crear Docente'}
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
