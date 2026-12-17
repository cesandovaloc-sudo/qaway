import React, { useState, useEffect, Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
} from 'lucide-react'
import RouteFallback from '@/components/common/RouteFallback'
import { CourseSidebarProvider, useCourseSidebar } from '@/contexts/CourseSidebarContext'
import { useAuth } from '@/contexts/AuthContext'
import GlobalSearch from '@/components/common/GlobalSearch'
import NotificationsDropdown from '@/components/common/NotificationsDropdown'
import UserMenu from '@/components/common/UserMenu'

export default function LessonLayout() {
  return (
    <CourseSidebarProvider>
      <LessonLayoutContent />
    </CourseSidebarProvider>
  )
}

function LessonLayoutContent() {
  const { courseSidebar } = useCourseSidebar()
  const cs = courseSidebar
  const { user, profile, signOut, loading: authLoading } = useAuth()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})

  // Al cargar o cambiar de lección, expandir únicamente el módulo que contiene la lección activa
  useEffect(() => {
    if (!cs?.modules || !cs?.currentLessonId) return

    const initialCollapsed: Record<string, boolean> = {}
    cs!.modules.forEach(mod => {
      const containsActiveLesson = mod.lessons?.some(l => l.id === cs!.currentLessonId)
      initialCollapsed[mod.id] = !containsActiveLesson
    })
    setCollapsedModules(initialCollapsed)
  }, [cs?.currentLessonId, cs?.slug])

  const toggleModule = (id: string) => {
    setCollapsedModules(prev => {
      const isCurrentlyCollapsed = Boolean(prev[id])
      if (isCurrentlyCollapsed) {
        const nextState: Record<string, boolean> = {}
        cs?.modules?.forEach(mod => {
          nextState[mod.id] = mod.id !== id
        })
        return nextState
      }
      return { ...prev, [id]: true }
    })
  }

  const showSidebar = Boolean(courseSidebar && cs!.visible && cs!.modules?.length > 0)
  const isStudentMode = Boolean(cs?.coursePath?.startsWith('/academy/app/panel'))
  const coursesLink = isStudentMode ? '/academy/app/panel/cursos' : '/academy/app/cursos'

  return (
    <div className="flex min-h-screen flex-col bg-surface-50 font-sans">
      {/* Header — acciones + utilidades a la derecha */}
      <header className={`fixed top-0 right-0 z-40 h-16 border-b border-surface-200 bg-white transition-all duration-300 ${showSidebar && isSidebarOpen ? 'w-[calc(100%-20rem)]' : 'w-full'}`}>
        <div className="mx-auto flex h-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {showSidebar && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(prev => !prev)}
                className="flex shrink-0 items-center justify-center rounded-lg border border-surface-200 bg-white h-9 w-9 text-surface-600 transition hover:bg-surface-100 hover:text-surface-900 cursor-pointer"
                data-tooltip={isSidebarOpen ? 'Ocultar temario' : 'Mostrar temario'}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
            )}

            {/* Breadcrumbs en la cabecera */}
            {cs && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-surface-500 font-medium truncate">
                <Link to={coursesLink} className="hover:text-surface-900 transition shrink-0">Cursos</Link>
                <span>/</span>
                <Link to={cs!.coursePath || (cs!.slug ? `/academy/app/cursos/${cs!.slug}` : '/academy/app/cursos')} className="hover:text-surface-900 transition truncate max-w-[200px]">{cs!.title}</Link>
                {cs!.currentLessonTitle && (
                  <>
                    <span>/</span>
                    <span className="text-surface-800 font-semibold truncate max-w-[240px]">{cs!.currentLessonTitle}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right utility icons: Search, Notifications, Avatar */}
          <div className="flex shrink-0 items-center gap-3 ml-4">
            <GlobalSearch />
            <NotificationsDropdown />
            {authLoading ? null : user ? (
              <UserMenu user={user} profile={profile} signOut={signOut} />
            ) : (
              <Link
                to="/login?redirect=/academy/app/panel"
                className="btn-secondary"
              >
                Iniciar sesión
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main layout grid */}
      <div className="flex flex-1 pt-16">
        {/* Left Sidebar — Temario con tarjeta clara y desplegables GP */}
        {showSidebar && isSidebarOpen && (
          <aside className="fixed left-0 top-0 z-50 flex h-screen w-80 flex-col justify-between overflow-y-auto border-r border-surface-200 bg-surface-100 p-4 hide-scrollbar">
            <div>
              <Link
                to={user ? '/academy/app/panel' : '/academy/app/cursos'}
                className="mb-3 flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-surface-900 transition hover:bg-surface-200/60"
                data-tooltip="Ir a la página de inicio"
              >
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#19283b] text-[20px] font-extrabold leading-none text-white">
                  Q
                </div>
                <div className="min-w-0">
                  <b className="block text-[17px] font-extrabold leading-tight tracking-tight text-surface-900 truncate">
                    qaway
                  </b>
                  <small className="block text-[11.5px] font-semibold tracking-wider text-surface-500 uppercase truncate">
                    ACADEMY
                  </small>
                </div>
              </Link>

              <Link
                to={cs?.coursePath || (cs?.slug ? `/academy/app/cursos/${cs!.slug}` : '/academy/app/cursos')}
                className="flex h-9 mb-4 items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-semibold text-surface-700 shadow-xs transition hover:bg-surface-50 hover:text-surface-900"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Volver al curso
              </Link>

              {/* Tarjeta superior clara del curso (tokens GP) */}
              <div className="mb-4 rounded-[10px] border border-surface-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-bold tracking-wider text-primary-600 uppercase mb-1">CURSO</p>
                <h2 className="text-[14.5px] font-bold leading-snug line-clamp-2 text-surface-900 mb-3" data-tooltip={cs!.title}>
                  {cs!.title}
                </h2>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-surface-600 font-medium">
                    <span>{cs!.progressPct || 0}% completado</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-200">
                    <div className="h-full rounded-full bg-primary-600 transition-all duration-300" style={{ width: `${cs!.progressPct || 0}%` }} />
                  </div>
                  {/* Badges de lección */}
                  {cs!.currentLessonNumber && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-200">
                      <span className="badge-primary">
                        Lección {cs!.currentLessonNumber} de {cs!.totalLessons}
                      </span>
                      {cs!.currentLessonDuration != null && cs!.currentLessonDuration > 0 && (
                        <span className="text-xs font-medium text-surface-500">
                          {Math.floor((cs!.currentLessonDuration ?? 0) / 60)}:{String(Math.floor((cs!.currentLessonDuration ?? 0) % 60)).padStart(2, '0')} min
                        </span>
                      )}
                      {cs!.completed && (
                        <Check className="h-4 w-4 text-emerald-600 ml-auto" />
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Temario del curso (desplegables estilo GP) */}
              <nav className="space-y-2">
                {cs!.modules.map((module, moduleIndex) => {
                  const isCollapsed = Boolean(collapsedModules[module.id])
                  return (
                    <div key={module.id || moduleIndex} className="rounded-[10px] border border-surface-200 bg-white p-2">
                      <button
                        type="button"
                        onClick={() => toggleModule(module.id)}
                        className="w-full flex items-center justify-between gap-2 rounded-lg py-2 px-2.5 text-[13px] font-bold text-surface-900 transition hover:bg-surface-100 text-left cursor-pointer"
                      >
                        <span className="truncate">{moduleIndex + 1}. {module.title}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-surface-500 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}
                        />
                      </button>

                      {!isCollapsed && (
                        <div className="mt-1 space-y-1 pt-1 border-t border-surface-100">
                          {module.lessons?.map((lesson, lessonIdx) => {
                            const isCurrent = lesson.id === cs!.currentLessonId
                            const safeNumber = lesson.number || lessonIdx + 1
                            const lessonUrl = `${cs!.coursePath || `/academy/app/cursos/${cs!.slug}`}/leccion/${safeNumber}`
                            return (
                              <React.Fragment key={lesson.id}>
                                <Link
                                  to={lessonUrl}
                                  className={isCurrent
                                    ? 'flex items-center gap-2 rounded-lg bg-primary-50 px-2.5 py-2 text-[12.5px] font-semibold text-primary-700 transition-colors'
                                    : 'flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-surface-600 transition-colors hover:bg-surface-100 hover:text-surface-900'
                                  }
                                >
                                  {isCurrent ? (
                                    <Play className="h-3.5 w-3.5 shrink-0 fill-primary-600 text-primary-600" />
                                  ) : (
                                    <span className="shrink-0 text-surface-400 text-xs tabular-nums">{lesson.number}.</span>
                                  )}
                                  <span className="truncate">{lesson.title}</span>
                                  {lesson.isFreePreview && (
                                    <span className="ml-auto shrink-0 badge-primary">Gratis</span>
                                  )}
                                </Link>
                              </React.Fragment>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </nav>
            </div>

            {/* Banner inferior de ayuda/soporte */}
            <div className="mt-6 rounded-[10px] border border-primary-200 bg-primary-50 p-3.5">
              <div className="flex items-start gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-surface-900">¿Dudas o necesitas ayuda?</p>
                  <p className="mt-0.5 text-xs text-surface-600 leading-tight">Nuestro equipo está aquí para acompañarte en tu aprendizaje.</p>
                  <a
                    href="https://www.qawaylab.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                  >
                    Contactar soporte ↗
                  </a>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* Content area */}
        <main className={`flex-1 bg-white min-h-[calc(100vh-64px)] transition-all duration-300 ${showSidebar && isSidebarOpen ? 'xl:pl-80' : 'pl-0'}`}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>


    </div>
  )
}
