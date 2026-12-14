import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'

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
    supabase.from('core_users').select('id, full_name').in('id', teacherIds),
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

  const { data: teachers, loading, refetch } = useData(() => loadTeachers(tenantId), [tenantId])

  const filtered = (teachers || []).filter(t =>
    t.full_name?.toLowerCase().includes(search.toLowerCase())
  )

  async function handleRoleChange(userId: string, userName: string | null, currentRole: string | null, newRole: string) {
    if (newRole === currentRole) return
    if (!confirm(`¿Cambiar rol de "${userName}" de "${ROLE_LABEL[currentRole || ''] || currentRole}" a "${ROLE_LABEL[newRole || ''] || newRole}"?`)) return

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
      refetch()
    } catch (err) {
      alert('Error al cambiar rol: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setUpdating(null)
    }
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
    </div>
  )
}
