import React, { useState, useEffect } from 'react'
import { Link, useLocation, Navigate } from 'react-router-dom'
import {
  Award,
  BookOpen,
  ChevronDown,
  FolderOpen,
  Home,
  Layers,
  LayoutGrid,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useData } from '@/hooks/useData'
import { getEnrollments } from '@/lib/services'
import { CourseSidebarProvider, useCourseSidebar } from '@/contexts/CourseSidebarContext'
import AcademyShell, { type AcademyNavItem } from '@/shared/shell/AcademyShell'

export default function StudentLayout() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login?redirect=/academy/app/panel" replace />

  return (
    <CourseSidebarProvider>
      <StudentLayoutContent />
    </CourseSidebarProvider>
  )
}

function StudentLayoutContent() {
  const { user, profile, signOut } = useAuth()
  const location = useLocation()
  const { courseSidebar } = useCourseSidebar()
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})

  const showCourseSidebar = Boolean(courseSidebar?.visible && courseSidebar?.modules?.length)
  const cs = courseSidebar
  // Mantener "Mis Cursos" colapsado en el sidebar salvo cuando se está dentro de un curso concreto
  const showEnrollments = false

  const { data: enrollments } = useData(
    () => (user?.id && showEnrollments ? getEnrollments(user.id) : Promise.resolve(null)),
    [user?.id, showEnrollments]
  )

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
    if (showEnrollments && (enrollments || []).length > 0) {
      return (
        <div className="mt-1 ml-3 border-l border-white/15 pl-3 space-y-0.5">
          {(enrollments || []).map((enrollment) => {
            const course = enrollment.course
            if (!course) return null
            const isCourseActive = location.pathname.startsWith(`/academy/app/panel/cursos/${course.slug}`)
            return (
              <Link
                key={enrollment.id}
                to={`/academy/app/panel/cursos/${course.slug}`}
                className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  isCourseActive
                    ? 'bg-white/15 text-white'
                    : 'text-[#d1dbe6] hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="truncate">{course.title}</span>
              </Link>
            )
          })}
        </div>
      )
    }

    if (showCourseSidebar && cs) {
      return (
        <div className="mt-1.5 ml-3 border-l border-white/15 pl-3 space-y-2">
          <Link
            to={`/academy/app/panel/cursos/${cs.slug}`}
            className="flex items-center gap-2 rounded-md bg-white/15 px-2.5 py-2 text-[12.5px] font-semibold text-white transition-colors truncate"
            title={cs.title}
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

  const navItems: AcademyNavItem[] = [
    { to: '/academy/app/panel', label: 'Inicio', icon: Home },
    {
      to: '/academy/app/panel/cursos',
      label: 'Mis Cursos',
      icon: BookOpen,
      renderExtra: renderCoursesTree,
    },
    { to: '/academy/app/panel/explorar', label: 'Explorar Cursos', icon: LayoutGrid },
    { to: '/academy/app/panel/rutas', label: 'Rutas de Aprendizaje', icon: Layers },
    { to: '/academy/app/panel/certificados', label: 'Certificaciones', icon: Award, separator: true },
    { to: '/academy/app/panel/recursos', label: 'Recursos', icon: FolderOpen },
  ]

  return (
    <AcademyShell
      roleLabel="Estudiante"
      homeTo="/academy/app/panel"
      navItems={navItems}
      user={user}
      profile={profile}
      signOut={signOut}
      showNotifications
      forceCollapsed={Boolean(courseSidebar?.forceCollapse)}
    />
  )
}
