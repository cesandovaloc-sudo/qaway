import { Suspense, lazy, useEffect, useState } from 'react'
import {
  AlertCircle,
  Archive,
  BarChart3,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  GraduationCap,
  Headphones,
  KeyRound,
  LayoutGrid,
  Pencil,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  UserCog,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { getRolePermissions, updatePermission } from '@/lib/services/permissions'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
const UsersManagementView = lazy(() =>
  import('./Users').then((m) => ({ default: m.UsersManagementView }))
)

const ROLE_CONFIG = [
  {
    role: 'admin',
    name: 'Administrador',
    icon: Crown,
    desc: 'Acceso total a usuarios, cursos y permisos de Academy.',
  },
  {
    role: 'teacher',
    name: 'Docente',
    icon: GraduationCap,
    desc: 'Gestión de cursos asignados y revisión de tareas de alumnos.',
  },
  {
    role: 'editor',
    name: 'Editor',
    icon: Pencil,
    desc: 'Creación y edición de contenido sin capacidad de publicar.',
  },
  {
    role: 'support',
    name: 'Soporte',
    icon: Headphones,
    desc: 'Gestión de usuarios y consultas básicas de la plataforma.',
  },
] as const

const ACTION_CONFIG = [
  {
    action: 'view_courses',
    label: 'Ver cursos',
    desc: 'Consultar el catálogo y acceder al contenido de los cursos.',
    icon: Eye,
  },
  {
    action: 'create_courses',
    label: 'Crear cursos',
    desc: 'Dar de alta nuevos cursos, módulos y lecciones en borrador.',
    icon: PlusCircle,
  },
  {
    action: 'edit_courses',
    label: 'Editar cursos',
    desc: 'Modificar temarios, recursos, precios y metadatos existentes.',
    icon: Pencil,
  },
  {
    action: 'publish_courses',
    label: 'Publicar cursos',
    desc: 'Aprobar y hacer visibles los cursos para los estudiantes.',
    icon: UploadCloud,
  },
  {
    action: 'archive_courses',
    label: 'Archivar cursos',
    desc: 'Retirar cursos del catálogo público sin eliminar su historial.',
    icon: Archive,
  },
  {
    action: 'manage_users',
    label: 'Gestionar usuarios',
    desc: 'Invitar miembros, editar perfiles y administrar matrículas.',
    icon: UserCog,
  },
  {
    action: 'view_reports',
    label: 'Ver reportes',
    desc: 'Acceder a métricas de progreso, ingresos y rendimiento.',
    icon: BarChart3,
  },
  {
    action: 'manage_roles',
    label: 'Gestionar roles',
    desc: 'Configurar permisos y niveles de acceso de la plataforma.',
    icon: KeyRound,
  },
] as const

const DEFAULT_ROLE_PERMISSIONS: Record<string, Set<string>> = {
  admin: new Set([
    'view_courses',
    'create_courses',
    'edit_courses',
    'publish_courses',
    'archive_courses',
    'manage_users',
    'view_reports',
    'manage_roles',
  ]),
  teacher: new Set(['view_courses', 'create_courses', 'edit_courses', 'view_reports']),
  editor: new Set(['view_courses', 'create_courses', 'edit_courses']),
  support: new Set(['view_courses', 'manage_users', 'view_reports']),
}

type TabKey = 'matrix' | 'users'

export default function Permissions() {
  const { tenant, tenantId } = useTenant()
  const { data: permissions, loading } = useData(() => getRolePermissions(tenantId), [tenantId])
  const [activeTab, setActiveTab] = useState<TabKey>('matrix')
  const [selectedRole, setSelectedRole] = useState<string | null>('admin')
  const [matrix, setMatrix] = useState<Record<string, boolean>>({})
  const [savingKeys, setSavingKeys] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    if (!permissions) return
    const next: Record<string, boolean> = {}
    for (const p of permissions) {
      next[`${p.role}_${p.action}`] = Boolean(p.allowed)
    }
    setMatrix(next)
  }, [permissions])

  async function handleToggle(role: string, action: string, currentValue: boolean) {
    const key = `${role}_${action}`
    const nextValue = !currentValue

    setError('')
    setMatrix((prev) => ({ ...prev, [key]: nextValue }))
    setSavingKeys((prev) => ({ ...prev, [key]: true }))

    try {
      await updatePermission(role, action, nextValue, tenantId)
    } catch (err) {
      setMatrix((prev) => ({ ...prev, [key]: currentValue }))
      setError(
        'Error al actualizar permiso: ' +
          (err instanceof Error ? err.message : String(err) || 'Error desconocido')
      )
    } finally {
      setSavingKeys((prev) => {
        const copy = { ...prev }
        delete copy[key]
        return copy
      })
    }
  }

  async function handleResetMatrix() {
    const previousMatrix = { ...matrix }
    const nextMatrix: Record<string, boolean> = {}
    const updates: Array<{ role: string; action: string; allowed: boolean }> = []

    for (const r of ROLE_CONFIG) {
      const defaults = DEFAULT_ROLE_PERMISSIONS[r.role] ?? new Set<string>()
      for (const a of ACTION_CONFIG) {
        const key = `${r.role}_${a.action}`
        const allowed = defaults.has(a.action)
        nextMatrix[key] = allowed
        if (Boolean(previousMatrix[key]) !== allowed) {
          updates.push({ role: r.role, action: a.action, allowed })
        }
      }
    }

    setError('')
    setResetting(true)
    setMatrix(nextMatrix)

    try {
      if (updates.length > 0) {
        await Promise.all(
          updates.map((item) => updatePermission(item.role, item.action, item.allowed, tenantId))
        )
      }
      setResetModalOpen(false)
    } catch (err) {
      setMatrix(previousMatrix)
      setError(
        'Error al restablecer la matriz: ' +
          (err instanceof Error ? err.message : String(err) || 'Error desconocido')
      )
      setResetModalOpen(false)
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabecera estándar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="section-title">Roles y Permisos</h1>
            <p className="section-subtitle mt-0.5">
              Define roles, permisos y niveles de acceso en la plataforma.
            </p>
          </div>
        </div>
      </div>

      {/* Pestañas internas */}
      <div className="border-b border-surface-200 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'matrix'
              ? 'border-b-2 border-primary-600 text-primary-600'
              : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          Matriz de Permisos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'users'
              ? 'border-b-2 border-primary-600 text-primary-600'
              : 'text-surface-500 hover:text-surface-700'
          }`}
        >
          Usuarios y Accesos
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'matrix' && (
        <>
          {/* Roles de equipo (4) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_CONFIG.map((role) => {
              const Icon = role.icon
              const isSelected = selectedRole === role.role
              return (
                <button
                  key={role.role}
                  type="button"
                  onClick={() => setSelectedRole((prev) => (prev === role.role ? null : role.role))}
                  className={`card acad-kpi-card p-4 text-left cursor-pointer ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500/20'
                      : 'hover:border-surface-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? 'bg-primary-600 text-white'
                          : 'bg-surface-100 text-surface-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-primary-600" />
                    )}
                  </div>
                  <p className="content-item-title">{role.name}</p>
                  <p className="content-meta mt-1 leading-relaxed">{role.desc}</p>
                </button>
              )
            })}
          </div>

          {/* Matriz de Permisos */}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-surface-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <LayoutGrid className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="card-title">Matriz de Permisos</h2>
                  <p className="content-meta mt-0.5">
                    Define qué acciones puede realizar cada rol.{' '}
                    {tenantId
                      ? `Alcance: organización actual (${tenant?.name || tenantId}).`
                      : 'Alcance: configuración global (sin organización seleccionada).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                disabled={loading || resetting}
                className="btn-secondary shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                Restablecer matriz
              </button>
            </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-surface-200 uppercase tracking-wider">
                  <th className="px-6 py-3.5 text-left">Permiso / Acción</th>
                  {ROLE_CONFIG.map((role) => {
                    const RoleIcon = role.icon
                    const isHighlighted = selectedRole === role.role
                    return (
                      <th
                        key={role.role}
                        className={`px-4 py-3.5 text-center transition-colors ${
                          isHighlighted ? 'bg-primary-50/50 text-primary-700' : ''
                        }`}
                      >
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <RoleIcon className="h-4 w-4 shrink-0" />
                          <span>{role.name}</span>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {ACTION_CONFIG.map((action) => {
                  const ActionIcon = action.icon
                  return (
                    <tr key={action.action} className="hover:bg-surface-50 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-100 text-surface-600">
                            <ActionIcon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="content-item-title">{action.label}</p>
                            <p className="content-meta">{action.desc}</p>
                          </div>
                        </div>
                      </td>
                      {ROLE_CONFIG.map((role) => {
                        const key = `${role.role}_${action.action}`
                        const allowed = Boolean(matrix[key])
                        const isSaving = Boolean(savingKeys[key])
                        const isHighlighted = selectedRole === role.role

                        return (
                          <td
                            key={role.role}
                            className={`px-4 py-3.5 text-center transition-colors ${
                              isHighlighted ? 'bg-primary-50/30' : ''
                            }`}
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={allowed}
                              aria-label={`${allowed ? 'Desactivar' : 'Activar'} ${action.label} para ${role.name}`}
                              onClick={() => handleToggle(role.role, action.action, allowed)}
                              disabled={isSaving || resetting}
                              data-tooltip={`${allowed ? 'Desactivar' : 'Activar'} "${action.label}" para ${role.name}`}
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-all ${
                                allowed
                                  ? 'bg-primary-600 border-primary-600 text-white hover:bg-primary-700'
                                  : 'border-surface-300 bg-white text-transparent hover:border-primary-400'
                              } ${isSaving ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
                            >
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
        </>
      )}

      {activeTab === 'users' && (
        <Suspense
          fallback={
            <div className="card p-8 text-center text-sm text-surface-500">
              Cargando usuarios y accesos...
            </div>
          }
        >
          <UsersManagementView embedded />
        </Suspense>
      )}

      <AcademyConfirmModal
        open={resetModalOpen}
        title="Restablecer matriz de permisos"
        message="Se restaurarán los permisos predeterminados para los cuatro roles de equipo. ¿Deseas continuar?"
        confirmLabel="Restablecer"
        variant="primary"
        loading={resetting}
        onCancel={() => {
          if (!resetting) setResetModalOpen(false)
        }}
        onConfirm={handleResetMatrix}
      />
    </div>
  )
}
