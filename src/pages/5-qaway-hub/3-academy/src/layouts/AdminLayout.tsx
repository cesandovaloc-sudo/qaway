import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'
import AcademyShell from '@/shared/shell/AcademyShell'
import { buildUnifiedAcademyShell } from '@/shared/shell/useUnifiedAcademyShell'

const ALLOWED_ROLES = ['admin', 'support']

export default function AdminLayout() {
  const { user, profile, loading, signOut, isPlatformAdmin } = useAuth()
  const { permissions } = useAcademyPermissions()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login?redirect=/academy/app/admin" replace />

  if (!isPlatformAdmin) {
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
    role: 'admin' as const,
  }

  const shellConfig = buildUnifiedAcademyShell({
    user,
    profile: effectiveProfile,
    permissions,
    isPlatformAdmin,
  })

  return (
    <AcademyShell
      roleLabel={shellConfig.roleLabel}
      homeTo={shellConfig.homeTo}
      navItems={shellConfig.navItems}
      navSections={shellConfig.navSections}
      bottomNavItems={shellConfig.bottomNavItems}
      headerExtra={shellConfig.headerExtra}
      user={user}
      profile={effectiveProfile}
      signOut={signOut}
      showNotifications
    />
  )
}
