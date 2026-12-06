import { Navigate } from 'react-router-dom'
import {
  BookOpen,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { isSuperAdmin } from '../../../../../config/auth'
import AcademyShell, { type AcademyNavItem } from '@/shared/shell/AcademyShell'

const adminNavItems: AcademyNavItem[] = [
  { to: '/academy/app/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/academy/app/admin/cursos', label: 'Cursos', icon: BookOpen },
  { to: '/academy/app/admin/alumnos', label: 'Usuarios', icon: Users },
  { to: '/academy/app/admin/docentes', label: 'Docentes', icon: GraduationCap },
  { to: '/academy/app/admin/pagos', label: 'Pagos', icon: CreditCard },
  { to: '/academy/app/admin/permisos', label: 'Permisos', icon: ShieldCheck },
]

const ALLOWED_ROLES = ['admin', 'support']

export default function AdminLayout() {
  const { user, profile, loading, signOut } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login?redirect=/academy/app/admin" replace />

  const isSuper = Boolean(user.email && isSuperAdmin(user.email))

  if (!isSuper) {
    if (!profile) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
        </div>
      )
    }
    if (!ALLOWED_ROLES.includes(profile.role || '')) return <Navigate to="/academy/app/panel" replace />
  }

  const effectiveProfile = profile || {
    id: user.id,
    full_name: user.user_metadata?.full_name || 'Super Administrador Qaway',
    role: 'admin',
  }

  return (
    <AcademyShell
      roleLabel="Administración"
      homeTo="/academy/app/admin"
      navItems={adminNavItems}
      user={user}
      profile={effectiveProfile}
      signOut={signOut}
    />
  )
}
