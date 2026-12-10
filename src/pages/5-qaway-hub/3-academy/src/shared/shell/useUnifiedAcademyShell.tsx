import type { ReactNode } from 'react'
import {
  Award,
  BookOpen,
  ClipboardCheck,
  CreditCard,
  FolderOpen,
  Home,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Settings,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import type { Profile } from '@/lib/types'
import { isSuperAdmin } from '../../../../../../config/auth'
import PlatformAdminTopControls from '@/components/common/PlatformAdminTopControls'
import type { AcademyNavItem, AcademyNavSection } from '@/shared/shell/AcademyShell'

interface BuildUnifiedShellParams {
  user: User | null
  profile: Profile | { id: string; full_name: string; role: string } | null
  renderStudentCoursesTree?: () => ReactNode
  renderTeacherCoursesTree?: () => ReactNode
  extraHeaderNode?: ReactNode
  // Capa real de permisos (acad_role_permissions). Si no se pasa, se infiere por rol.
  permissions?: Record<string, boolean> | null
}

export function buildUnifiedAcademyShell({
  user,
  profile,
  renderStudentCoursesTree,
  renderTeacherCoursesTree,
  extraHeaderNode,
  permissions,
}: BuildUnifiedShellParams) {
  const isSuper = Boolean(user?.email && isSuperAdmin(user.email))
  const role = profile?.role || 'student'
  const isPlatformAdmin = isSuper || role === 'admin'
  const isAdminOrSupport = isPlatformAdmin || role === 'support'
  const isTeacherOrEditor = role === 'teacher' || role === 'editor'

  const can = (key: string): boolean => {
    if (isPlatformAdmin) return true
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

  const managementItems: AcademyNavItem[] = [
    ...(isAdminOrSupport || can('view_reports')
      ? [
          {
            to: isAdminOrSupport ? '/academy/app/admin' : '/academy/app/docente',
            label: isAdminOrSupport ? 'Resumen Admin' : 'Panel Docente',
            icon: LayoutDashboard,
          },
        ]
      : []),
    ...(can('create_courses') || can('edit_courses')
      ? [
          {
            to: isAdminOrSupport ? '/academy/app/admin/cursos' : '/academy/app/docente/cursos',
            label: 'Gestión de Cursos',
            icon: BookOpen,
            ...(!isAdminOrSupport && renderTeacherCoursesTree
              ? { renderExtra: renderTeacherCoursesTree }
              : {}),
          },
        ]
      : []),
    ...(isTeacherOrEditor || isAdminOrSupport
      ? [
          {
            to: '/academy/app/docente/tareas',
            label: 'Tareas y Alumnos',
            icon: ClipboardCheck,
          },
        ]
      : []),
    ...(isAdminOrSupport
      ? [{ to: '/academy/app/admin/pagos', label: 'Pagos', icon: CreditCard }]
      : []),
  ]

  const navSections: AcademyNavSection[] =
    managementItems.length === 0
      ? [{ id: 'aprendizaje', title: 'MÓDULOS', items: learningItems }]
      : [
          {
            id: 'aprendizaje',
            title: 'APRENDIZAJE',
            items: learningItems,
            collapsible: true,
          },
          {
            id: 'gestion',
            title: 'GESTIÓN',
            items: managementItems,
            collapsible: true,
          },
        ]

  const bottomNavItems: AcademyNavItem[] = [
    { to: '/academy/app/panel/configuracion', label: 'Configuración', icon: Settings },
  ]

  const headerExtra =
    isPlatformAdmin || extraHeaderNode ? (
      <div className="flex items-center gap-2">
        {isPlatformAdmin && <PlatformAdminTopControls />}
        {extraHeaderNode}
      </div>
    ) : undefined

  return {
    roleLabel,
    homeTo: '/academy/app/panel',
    navItems: learningItems,
    navSections,
    bottomNavItems,
    headerExtra,
  }
}
