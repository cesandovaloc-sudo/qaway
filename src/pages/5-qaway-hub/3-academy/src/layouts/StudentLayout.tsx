import React, { useState, useEffect, useMemo } from 'react'
import { hasPendingPasswordChange } from '../../../../../components/auth/UpdatePasswordCard'
import { Link, useLocation, Navigate } from 'react-router-dom'
import {
  Award,
  BookOpen,
  ChevronDown,
  FolderOpen,
  Home,
  Layers,
  LayoutGrid,
  Settings,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { useData } from '@/hooks/useData'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'
import { getEnrollments, getCoursesProgressBatch } from '@/lib/services'
import type { CourseProgress, Enrollment } from '@/lib/types'
import { CourseSidebarProvider, useCourseSidebar } from '@/contexts/CourseSidebarContext'
import AcademyShell from '@/shared/shell/AcademyShell'
import { buildUnifiedAcademyShell } from '@/shared/shell/useUnifiedAcademyShell'

export default function StudentLayout({ mode = 'hub' }: { mode?: 'hub' | 'standalone' }) {
  const isHub = mode === 'hub'
  const { user, loading, isPlatformAdmin } = useAuth()
  const { loading: tenantLoading } = useTenant()

  const pending = !!user && hasPendingPasswordChange(user)
  useEffect(() => {
    if (pending && !isHub) {
      window.location.replace(`/update-password?redirect=${encodeURIComponent('/academy/app/panel')}`)
    }
  }, [pending, isHub])

  if (loading || tenantLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login?redirect=/academy/app/panel" replace />

  if (pending) {
    if (isHub) return <Navigate to={`/update-password?redirect=${encodeURIComponent('/academy/app/panel')}`} replace />
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <CourseSidebarProvider>
      <StudentLayoutContent />
    </CourseSidebarProvider>
  )
}

function StudentLayoutContent() {
  const { user, profile, signOut, isPlatformAdmin } = useAuth()
  const { permissions } = useAcademyPermissions()
  const location = useLocation()
  const { courseSidebar } = useCourseSidebar()
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})

  const showCourseSidebar = Boolean(courseSidebar?.visible && courseSidebar?.modules?.length)
  const cs = courseSidebar

  const { data: sidebarEnrollments } = useData(
    () => (user?.id ? getEnrollments(user.id).catch(() => [] as Enrollment[]) : Promise.resolve<Enrollment[]>([])),
    [user?.id]
  )

  const sidebarCourseIds = useMemo(
    () => (sidebarEnrollments || []).map((e) => e.course?.id).filter((id): id is string => Boolean(id)),
    [sidebarEnrollments]
  )

  const { data: sidebarProgressMap } = useData(
    () =>
      user?.id && sidebarCourseIds.length > 0
        ? getCoursesProgressBatch(user.id, sidebarCourseIds).catch(() => ({} as Record<string, CourseProgress | null>))
        : Promise.resolve({} as Record<string, CourseProgress | null>),
    [user?.id, sidebarCourseIds.join(',')]
  )

  const progressSummary = useMemo(() => {
    const list = sidebarEnrollments || []
    const total = list.length
    const completed = list.filter((e) => e.status === 'completed').length
    if (!total) return { total: 0, completed: 0, pct: 0 }
    const sum = list.reduce((acc, e) => {
      if (e.status === 'completed') return acc + 100
      const p = e.course?.id ? sidebarProgressMap?.[e.course.id] : null
      return acc + (p?.percentage || 0)
    }, 0)
    return { total, completed, pct: Math.round(sum / total) }
  }, [sidebarEnrollments, sidebarProgressMap])

  useEffect(() => {
    if (courseSidebar?.modules) {
      const initial: Record<string, boolean> = {}
      courseSidebar.modules.forEach((module) => {
        initial[module.id] = true
      })
      setCollapsedModules(initial)
    }
  }, [courseSidebar?.modules])

  const toggleModule = (moduleId: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }))
  }

  const renderCoursesTree = () => {
    if (showCourseSidebar && cs) {
      return (
        <div className="mt-1.5 ml-3 border-l border-white/15 pl-3 space-y-2">
          <Link
            to={`/academy/app/panel/cursos/${cs.slug}`}
            className="flex items-center gap-2 rounded-md bg-white/15 px-2.5 py-2 text-[12.5px] font-semibold text-white transition-colors truncate"
            data-tooltip={cs.title}
          >
            <span className="truncate">{cs.title}</span>
          </Link>
          {cs.modules.map((module, moduleIndex) => {
            const isModuleCollapsed = Boolean(collapsedModules[module.id])
            return (
              <div key={module.id || moduleIndex}>
                <button
                  type="button"
                  onClick={() => toggleModule(module.id)}
                  className="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-[#d1dbe6] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <span className="truncate text-left">{moduleIndex + 1}. {module.title}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#8f9fb2] transition-transform duration-200 ${
                      isModuleCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>
                {!isModuleCollapsed && (
                  <div className="ml-2.5 mt-1 space-y-0.5 border-l border-white/15 pl-2.5">
                    {module.lessons?.map((moduleLesson, lessonIdx) => {
                      const isCurrent = moduleLesson.id === cs.currentLessonId
                      const safeNumber = moduleLesson.number || lessonIdx + 1
                      return (
                        <React.Fragment key={moduleLesson.id}>
                          <Link
                            to={`/academy/app/panel/cursos/${cs.slug}/leccion/${safeNumber}`}
                            className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                              isCurrent
                                ? 'bg-primary-600 text-white font-semibold'
                                : 'text-[#d1dbe6] hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="shrink-0 opacity-70 tabular-nums">{moduleLesson.number}.</span>
                            <span className="truncate">{moduleLesson.title}</span>
                            {moduleLesson.isFreePreview && (
                              <span className="ml-auto shrink-0 badge-success">Preview</span>
                            )}
                          </Link>
                          {isCurrent && cs.lessonSteps && (
                            <div className="ml-4 mt-1 space-y-0.5 border-l border-white/20 pl-2.5">
                              {cs.lessonSteps.map((step) => {
                                const isActiveStep = step.id === cs.activeStep
                                return (
                                  <button
                                    key={step.id}
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault()
                                      cs.setActiveStep?.(step.id)
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                                      isActiveStep
                                        ? 'bg-white/15 text-white'
                                        : 'text-[#8f9fb2] hover:bg-white/10 hover:text-white'
                                    }`}
                                  >
                                    <span className="truncate text-left">{step.label}</span>
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </React.Fragment>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )
    }

    return null
  }

  const shellConfig = buildUnifiedAcademyShell({
    user,
    profile,
    renderStudentCoursesTree: renderCoursesTree,
    permissions,
    isPlatformAdmin,
  })

  const ringRadius = 22
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference - (progressSummary.pct / 100) * ringCircumference

  const progressWidget = (
    <div className="rounded-[10px] border border-white/10 bg-white/[0.04] p-3.5">
      <p className="text-[12.5px] font-semibold text-white mb-2.5">Mi progreso</p>
      <div className="flex items-center gap-3">
        <div className="relative h-14 w-14 shrink-0">
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
            <circle
              cx="28"
              cy="28"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="5"
            />
            <circle
              cx="28"
              cy="28"
              r={ringRadius}
              fill="none"
              stroke="#0066ff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white tabular-nums">
            {progressSummary.pct}%
          </span>
        </div>
        <p className="text-xs leading-snug text-[#d1dbe6]">
          <strong className="font-bold text-white tabular-nums">{progressSummary.completed}</strong> de{' '}
          <strong className="font-bold text-white tabular-nums">{progressSummary.total}</strong> cursos completados
        </p>
      </div>
    </div>
  )

  return (
    <AcademyShell
      roleLabel={shellConfig.roleLabel}
      homeTo={shellConfig.homeTo}
      navItems={shellConfig.navItems}
      navSections={shellConfig.navSections}
      bottomNavItems={shellConfig.bottomNavItems}
      headerExtra={shellConfig.headerExtra}
      user={user}
      profile={profile}
      signOut={signOut}
      showNotifications
      sidebarWidget={progressWidget}
                      forceCollapsed={Boolean(courseSidebar?.forceCollapse) || location.pathname.includes('/leccion/')}
    />
  )
}
