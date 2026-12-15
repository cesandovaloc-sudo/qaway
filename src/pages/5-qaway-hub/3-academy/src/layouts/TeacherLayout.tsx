import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import {
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Eye,
  FileText,
  LayoutDashboard,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { hasPendingPasswordChange } from '../../../../../components/auth/UpdatePasswordCard'
import { supabase } from '@/lib/supabase'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'
import { useTenant } from '@/contexts/TenantContext'
import { useData } from '@/hooks/useData'
import type { Module } from '@/lib/types'
import { TeacherPreviewProvider, useTeacherPreview } from '@/contexts/TeacherPreviewContext'
import StudentPreviewPanel from '@/components/teacher/StudentPreviewPanel'
import { isSuperAdmin } from '../../../../../config/auth'
import AcademyShell from '@/shared/shell/AcademyShell'
import { buildUnifiedAcademyShell } from '@/shared/shell/useUnifiedAcademyShell'

const ALLOWED_ROLES = ['teacher', 'editor', 'admin', 'support']

export default function TeacherLayout({ mode = 'hub' }: { mode?: 'hub' | 'standalone' }) {
  const isHub = mode === 'hub'
  const { user, profile, loading, isPlatformAdmin } = useAuth()

  const pending = !!user && hasPendingPasswordChange(user)
  useEffect(() => {
    if (pending && !isHub) {
      window.location.replace(`/update-password?redirect=${encodeURIComponent('/academy/app/docente')}`)
    }
  }, [pending, isHub])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login?redirect=/academy/app/docente" replace />

  if (pending) {
    if (isHub) return <Navigate to={`/update-password?redirect=${encodeURIComponent('/academy/app/docente')}`} replace />
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  const isSuper = Boolean(user.email && isSuperAdmin(user.email))
  if (!isSuper) {
    if (!profile) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
        </div>
      )
    }
    if (!ALLOWED_ROLES.includes(profile?.role || '')) return <Navigate to="/academy/app/panel" replace />
  }

  return (
    <TeacherPreviewProvider>
      <TeacherLayoutContent />
    </TeacherPreviewProvider>
  )
}

function TeacherLayoutContent() {
  const { user, profile, signOut, isPlatformAdmin } = useAuth()
  const { permissions } = useAcademyPermissions()
  const { tenantId } = useTenant()
  const location = useLocation()
  const navigate = useNavigate()
  const { isOpen, toggle, previewLesson, courseData } = useTeacherPreview()
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})
  const prevModulesRef = useRef<Module[] | null>(null)
  const [collapsedCourses, setCollapsedCourses] = useState<Record<string, boolean>>({})

  const isCourseList = location.pathname === '/academy/app/docente/cursos'
  const isCourseDetail = Boolean(location.pathname.match(/^\/academy\/app\/docente\/cursos\/[^/]+$/))
  const showCoursesSidebar = isCourseList || isCourseDetail

  const { data: allCourses } = useData(
    async () => {
      if (!user?.id || !tenantId) return []
      const { data, error } = await supabase
        .from('acad_courses')
        .select('id, title, slug, status')
        .eq('instructor_id', user.id)
        .eq('tenant_id', tenantId)
        .order('title')
      if (error) throw error
      return data || []
    },
    [user?.id, tenantId]
  )

  useEffect(() => {
    if (!allCourses?.length) return
    const currentSlug = isCourseDetail ? location.pathname.split('/').pop() : null
    const initial: Record<string, boolean> = {}
    allCourses.forEach((c) => {
      initial[c.id] = c.slug !== currentSlug
    })
    setCollapsedCourses(initial)
  }, [allCourses, location.pathname, isCourseDetail])

  useEffect(() => {
    const modules = courseData?.modules
    if (modules && modules !== prevModulesRef.current) {
      prevModulesRef.current = modules
      const initial: Record<string, boolean> = {}
      modules.forEach((mod, i) => {
        initial[mod.id] = i > 0
      })
      setCollapsedModules(initial)
    }
  }, [courseData?.modules])

  const toggleModule = (moduleId: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }))
  }

  const toggleCourse = (courseId: string) => {
    setCollapsedCourses((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }))
  }

  let lessonCounter = 0
  const moduleLessonNumbers: Record<string, Record<string, number>> = {}
  if (courseData?.modules) {
    for (const mod of courseData.modules) {
      if (!moduleLessonNumbers[mod.id]) moduleLessonNumbers[mod.id] = {}
      for (const lesson of mod.lessons || []) {
        lessonCounter += 1
        moduleLessonNumbers[mod.id][lesson.id] = lessonCounter
      }
    }
  }

  const renderCoursesTree = () => null

  const previewToggleButton = previewLesson ? (
    <button
      type="button"
      onClick={toggle}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
        isOpen ? 'bg-primary-100 text-primary-700' : 'bg-surface-100 text-surface-700 hover:bg-surface-200'
      }`}
      title={isOpen ? 'Cerrar vista previa' : 'Abrir vista previa'}
    >
      <Eye className="h-4 w-4" />
      <span className="hidden sm:inline">{isOpen ? 'Cerrar preview' : 'Vista previa'}</span>
    </button>
  ) : null

  const shellConfig = buildUnifiedAcademyShell({
    user,
    profile,
    renderTeacherCoursesTree: renderCoursesTree,
    extraHeaderNode: previewToggleButton,
    permissions,
    isPlatformAdmin,
  })

  const rightPreviewDrawer =
    isOpen && previewLesson ? (
      <aside className="fixed right-0 top-0 z-40 flex h-full w-96 flex-col border-l border-surface-200 bg-white">
        <div className="flex h-[58px] items-center justify-between border-b border-surface-200 px-5">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="h-4 w-4 text-primary-600 shrink-0" />
            <span className="text-[13.5px] font-bold text-surface-900 truncate">Vista del estudiante</span>
          </div>
          <button
            type="button"
            onClick={toggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-100 hover:text-surface-700 transition-colors"
            aria-label="Cerrar vista previa"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <StudentPreviewPanel />
        </div>
      </aside>
    ) : null

  return (
    <AcademyShell
      roleLabel={shellConfig.roleLabel}
      homeTo={shellConfig.homeTo}
      navItems={shellConfig.navItems}
      navSections={shellConfig.navSections}
      bottomNavItems={shellConfig.bottomNavItems}
      user={user}
      profile={profile}
      signOut={signOut}
      showNotifications
      headerExtra={shellConfig.headerExtra}
      rightPanel={rightPreviewDrawer}
      rightOffsetClass={isOpen && previewLesson ? 'mr-96' : ''}
    />
  )
}
