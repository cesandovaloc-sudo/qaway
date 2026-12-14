import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useData } from '@/hooks/useData'
import { supabase } from '@/lib/supabase'
import { useTenant } from '@/contexts/TenantContext'
import { adminEnrollStudent } from '@/lib/services/enrollments'

const ROLE_OPTIONS = [
  { value: 'student', label: 'Alumno', color: 'badge-success' },
  { value: 'teacher', label: 'Docente', color: 'badge-warning' },
  { value: 'editor', label: 'Editor', color: 'badge-info' },
  { value: 'support', label: 'Soporte', color: 'badge' },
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
    supabase.from('core_users').select('id, full_name, created_at').in('id', ids),
    supabase.from('acad_profiles').select('id, full_name, role, created_at').in('id', ids),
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
      full_name: central?.full_name || acad?.full_name || null,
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
  const [createForm, setCreateForm] = useState({ full_name: '', email: '', password: '' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const { tenantId } = useTenant()
  const { data: users, loading, error, refetch } = useData(() => loadUsers(tenantId), [tenantId])

  const filtered = (users || []).filter(s => {
    const matchName = s.full_name?.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'all' || s.role === roleFilter
    return matchName && matchRole
  })

  async function handleRoleChange(userId: string, userName: string | null, currentRole: string | null, newRole: string) {
    if (newRole === currentRole) return
    if (!confirm(`Â¿Cambiar rol de "${userName}" de "${ROLE_LABEL[currentRole || ''] || currentRole}" a "${ROLE_LABEL[newRole || ''] || newRole}"?`)) return

    setUpdating(userId)
    try {
      if (!tenantId) throw new Error('Selecciona una empresa activa para cambiar roles')
      const { error } = await supabase.from('core_tenant_memberships').update({ role: newRole === 'admin' ? 'admin' : newRole === 'student' ? 'viewer' : 'editor' }).eq('user_id', userId).eq('tenant_id', tenantId)

      if (error) throw error
      refetch()
    } catch (err) {
      alert('Error al cambiar rol: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setUpdating(null)
    }
  }

  async function handleAssign(studentId: string, studentName: string | null) {
    const courseId = window.prompt(`ID del curso para asignar a ${studentName || 'este alumno'}:`)?.trim()
    if (!courseId) return
    setAssigning(studentId)
    try { await adminEnrollStudent(studentId, courseId); alert('Curso asignado correctamente') }
    catch (err) { alert('No se pudo asignar el curso: ' + (err instanceof Error ? err.message : String(err))) }
    finally { setAssigning(null) }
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
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="section-title">Usuarios</h1>
          <p className="section-subtitle mt-1">Gestiona todos los usuarios y sus roles en la plataforma</p>
          <button type="button" onClick={() => setShowCreateModal(true)} className="btn-primary text-sm mt-3">+ Nuevo Estudiante</button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-surface-100 p-4 flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            placeholder="Buscar por nombre..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-sm"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-field w-auto text-sm"
          >
            <option value="all">Todos los roles</option>
            {ROLE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-50 text-surface-500 text-xs uppercase">
              <tr>
                <th className="text-left px-6 py-4 font-medium">Nombre</th>
                <th className="text-center px-6 py-4 font-medium">Rol actual</th>
                <th className="text-center px-6 py-4 font-medium">Cambiar rol</th>
                <th className="text-left px-6 py-4 font-medium">Registro</th>
                <th className="text-center px-6 py-4 font-medium">Curso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-surface-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                        s.role === 'admin' ? 'badge-danger' :
                        s.role === 'teacher' ? 'badge-warning' :
                        s.role === 'editor' ? 'bg-surface-100 text-surface-600' :
                        s.role === 'support' ? 'bg-surface-100 text-surface-600' :
                        'badge-success'
                      }`}>
                        {(s.full_name || '?').charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-surface-900">{s.full_name || 'â€”'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                      ROLE_COLOR[s.role] || 'bg-surface-100 text-surface-600'
                    }`}>
                      {ROLE_LABEL[s.role] || s.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <select
                      value={s.role}
                      disabled={updating === s.id}
                      onChange={(e) => handleRoleChange(s.id, s.full_name, s.role, e.target.value)}
                      className={`input-field w-auto text-xs py-1.5 ${updating === s.id ? 'opacity-50' : ''}`}
                    >
                      {ROLE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {updating === s.id && (
                      <span className="ml-2 text-xs text-surface-400">guardando...</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-surface-500 text-sm">
                    {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : 'â€”'}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button className="btn-ghost text-xs" disabled={assigning === s.id} onClick={() => handleAssign(s.id, s.full_name)}>
                      {assigning === s.id ? 'asignando...' : 'Asignar curso'}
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
    </div>
  )
}
