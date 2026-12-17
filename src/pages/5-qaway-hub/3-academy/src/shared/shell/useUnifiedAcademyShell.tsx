import type { ReactNode } from 'react'
import {
  Award,
  BookOpen,
  Building2,
  FolderOpen,
  GraduationCap,
  Home,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  ShieldCheck,
  Tags,
  UserCog,
  Users,
  Settings,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/lib/types'
import PlatformAdminTopControls from '@/components/common/PlatformAdminTopControls'
import AcademyViewControls, { resolveAcademyViewMode } from '@/components/common/AcademyViewControls'
import { isSuperAdmin as isPlatformUser } from '../../../../../../config/auth'
import type { AcademyNavItem, AcademyNavSection } from '@/shared/shell/AcademyShell'

interface BuildUnifiedShellParams {
  user: User | null
  profile: Profile | { id: string; full_name: string; role: string } | null
  renderStudentCoursesTree?: () => ReactNode
  renderTeacherCoursesTree?: () => ReactNode
  extraHeaderNode?: ReactNode
  // Capa real de permisos (acad_role_permissions). Si no se pasa, se infiere por rol.
  permissions?: Record<string, boolean> | null
  isPlatformAdmin?: boolean
  tenantId?: string | null
}

export function buildUnifiedAcademyShell({
  user,
  profile,
  renderStudentCoursesTree,
  renderTeacherCoursesTree,
  extraHeaderNode,
  permissions,
  isPlatformAdmin: platformAdminOverride,
  tenantId,
}: BuildUnifiedShellParams) {
  const isSuper = Boolean(user?.email && isPlatformUser(user.email))
  const role = profile?.role || 'student'
  const isPlatformAdmin = platformAdminOverride ?? isSuper
  const isAdminOrSupport = isPlatformAdmin || role === 'admin' || role === 'support'
  const isTeacherOrEditor = role === 'teacher' || role === 'editor'

  const can = (key: string): boolean => {
    if (isPlatformAdmin || role === 'admin') return true
    if (permissions && Object.prototype.hasOwnProperty.call(permissions, key)) {
      return Boolean(permissions[key])
    }
    // Fallback por rol cuando no hay permisos cargados.
    if (key === 'manage_users' || key === 'manage_roles' || key === 'view_reports') return isAdminOrSupport
    if (key === 'create_courses' || key === 'edit_courses' || key === 'publish_courses' || key === 'archive_courses') {
      return isTeacherOrEditor || isAdminOrSupport
    }
    return true
  }

  const roleLabel = isPlatformAdmin
    ? 'Admin plataforma'
    : role === 'admin'
      ? 'Administrador'
      : role === 'support'
        ? 'Soporte'
        : isTeacherOrEditor
          ? 'Docente'
          : 'Estudiante'

  const learningItems: AcademyNavItem[] = [
    { to: '/academy/app/panel', label: 'Inicio', icon: Home },
    {
      to: '/academy/app/panel/cursos',
      label: 'Mis Cursos',
      icon: BookOpen,
      ...(renderStudentCoursesTree ? { renderExtra: renderStudentCoursesTree } : {}),
    },
    { to: '/academy/app/panel/explorar', label: 'Explorar Cursos', icon: LayoutGrid },
    { to: '/academy/app/panel/rutas', label: 'Rutas de Aprendizaje', icon: Layers },
    { to: '/academy/app/panel/certificados', label: 'Certificaciones', icon: Award },
    { to: '/academy/app/panel/recursos', label: 'Recursos', icon: FolderOpen },
  ]

  const teacherItems: AcademyNavItem[] =
    isTeacherOrEditor || isAdminOrSupport
      ? [
          ...(isAdminOrSupport || can('view_reports')
            ? [{ to: '/academy/app/docente', label: 'Panel Docente', icon: LayoutDashboard }]
            : []),
          ...(isAdminOrSupport || can('create_courses') || can('edit_courses')
            ? [
                {
                  to: '/academy/app/docente/cursos',
                  label: 'Cursos Docentes',
                  icon: BookOpen,
                  ...(renderTeacherCoursesTree ? { renderExtra: renderTeacherCoursesTree } : {}),
                },
                { to: '/academy/app/docente/contenido', label: 'Contenido', icon: FolderOpen },
              ]
            : []),
          { to: '/academy/app/docente/alumnos', label: 'Alumnos', icon: Users },
          { to: '/academy/app/docente/tareas', label: 'Tareas y Alumnos', icon: ListChecks },
        ]
      : []

  const adminItems: AcademyNavItem[] = isAdminOrSupport
    ? [
        { to: '/academy/app/admin', label: 'Resumen', icon: LayoutDashboard },
        { to: '/academy/app/admin/cursos', label: 'Gestión de Cursos', icon: BookOpen },
        { to: '/academy/app/admin/categorias', label: 'Categorías', icon: Tags },
        ...(isPlatformAdmin && !tenantId
          ? [{ to: '/academy/app/admin/empresas', label: 'Empresas', icon: Building2 }]
          : []),
        ...(can('manage_users')
          ? [{ to: '/academy/app/admin/usuarios', label: 'Personal', icon: UserCog }]
          : []),
        { to: '/academy/app/admin/docentes', label: 'Docentes', icon: GraduationCap },
        { to: '/academy/app/admin/alumnos', label: 'Estudiantes', icon: Users },
        ...(can('manage_roles')
          ? [{ to: '/academy/app/admin/permisos', label: 'Roles y Permisos', icon: ShieldCheck }]
          : []),
      ]
    : []

  const activeView = resolveAcademyViewMode(
    typeof window !== 'undefined' ? window.location.pathname : '/academy/app/panel',
    isAdminOrSupport,
    isTeacherOrEditor
  )

  const navSections: AcademyNavSection[] =
    activeView === 'admin' && adminItems.length > 0
      ? [
          {
            id: 'administracion',
            title: 'ADMINISTRACIÓN',
            items: adminItems,
            collapsible: false,
          },
        ]
      : activeView === 'teacher' && teacherItems.length > 0
        ? [
            {
              id: 'docencia',
              title: 'DOCENCIA',
              items: teacherItems,
              collapsible: false,
            },
          ]
        : [
            {
              id: 'aprendizaje',
              title: 'APRENDIZAJE',
              items: learningItems,
              collapsible: false,
            },
          ]

  const bottomNavItems: AcademyNavItem[] = [
    { to: '/academy/app/panel/configuracion', label: 'Configuración', icon: Settings },
  ]

  const headerExtra = (
    <div className="flex items-center gap-2">
      <AcademyViewControls
        isAdminOrSupport={isAdminOrSupport}
        isTeacherOrEditor={isTeacherOrEditor}
        isPlatformAdmin={isPlatformAdmin}
      />
      {isPlatformAdmin && <PlatformAdminTopControls />}
      {extraHeaderNode}
    </div>
  )

  const homeTo =
    activeView === 'admin'
      ? '/academy/app/admin'
      : activeView === 'teacher'
        ? '/academy/app/docente'
        : '/academy/app/panel'

  return {
    roleLabel,
    homeTo,
    navItems: learningItems,
    navSections,
    bottomNavItems,
    headerExtra,
  }
}
