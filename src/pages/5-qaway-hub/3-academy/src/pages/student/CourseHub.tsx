import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FolderOpen,
  Info,
  ListChecks,
  Play,
  Target,
  User,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { buildModuleTree, flattenLessonsFromTree, getCourseBySlug, getCourseProgress } from '@/lib/services'
import { getCourseStudentResources, type StudentResource } from '@/lib/services/resources'
import { ResourceTypeIcon } from '@/shared/icons/ResourceTypeIcon'
import { useAuth } from '@/contexts/AuthContext'

type CourseTab = 'content' | 'details' | 'resources'

const RESOURCE_TYPE_STYLES: Record<string, { iconBg: string; iconText: string }> = {
  PDF:       { iconBg: 'bg-red-50',     iconText: 'text-red-600' },
  Excel:     { iconBg: 'bg-emerald-50', iconText: 'text-emerald-600' },
  Word:      { iconBg: 'bg-blue-50',    iconText: 'text-blue-600' },
  Video:     { iconBg: 'bg-violet-50',  iconText: 'text-violet-600' },
  Enlace:    { iconBg: 'bg-cyan-50',    iconText: 'text-cyan-600' },
  Ejercicio: { iconBg: 'bg-amber-50',   iconText: 'text-amber-600' },
  Plantilla: { iconBg: 'bg-orange-50',  iconText: 'text-orange-600' },
  Archivo:   { iconBg: 'bg-slate-100',  iconText: 'text-slate-600' },
}

function getResourceStyle(type: string | null | undefined) {
  return RESOURCE_TYPE_STYLES[type || 'Archivo'] || RESOURCE_TYPE_STYLES.Archivo
}

const DEFAULT_INSTRUCTOR_AVATAR =
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&q=80'

export default function CourseHub() {
  const { slug } = useParams()
  const { user } = useAuth()

  const [openModule, setOpenModule] = useState(0)
  const [activeTab, setActiveTab] = useState<CourseTab>('content')
  const [savedCourse, setSavedCourse] = useState(false)
  const [instructorImgError, setInstructorImgError] = useState(false)

  const { data: courseData, loading, error } = useData(() => getCourseBySlug(slug || ''), [slug])

  const courseId = courseData?.id
  const { data: sideData } = useData(
    async () => {
      if (!user?.id || !courseId) {
        return { progress: null, resources: [] as StudentResource[] }
      }
      const [progress, resources] = await Promise.all([
        getCourseProgress(user.id, courseId).catch(() => null),
        getCourseStudentResources(user.id, courseId).catch(() => [] as StudentResource[]),
      ])
      return { progress, resources }
    },
    [user?.id, courseId]
  )

  const progress = sideData?.progress ?? null
  const courseResources = sideData?.resources || []

  const modules = useMemo(() => buildModuleTree(courseData?.modules || []), [courseData?.modules])
  const completedIds = useMemo(() => new Set(progress?.completedIds || []), [progress?.completedIds])

  const { flatLessons, lessonInfoById, moduleMap, flatTotalLessons } = useMemo(() => {
    const flat = flattenLessonsFromTree(modules)
    const infoById = new Map<string, { index: number; id: string; completed: boolean; label: string }>()
    for (const item of flat) {
      infoById.set(item.lesson.id, {
        index: item.number,
        id: item.lesson.id,
        completed: completedIds.has(item.lesson.id),
        label: item.label,
      })
    }
    const mapped = modules.map((mod) => {
      const direct = (mod.lessons || []).map((l) => infoById.get(l.id)!).filter(Boolean)
      const fromSubs = (mod.submodules || []).flatMap((sub) =>
        (sub.lessons || []).map((l) => infoById.get(l.id)!).filter(Boolean)
      )
      return [...direct, ...fromSubs]
    })
    return { flatLessons: flat, lessonInfoById: infoById, moduleMap: mapped, flatTotalLessons: flat.length }
  }, [modules, completedIds])

  const totalLessons = progress?.total || flatTotalLessons
  const completedCount = progress?.completed || 0
  const progressPct = progress?.percentage || 0
  const minutesWatched = progress?.minutesWatched || 0
  const hasProgress = completedCount > 0

  const firstUncompleted = useMemo(() => {
    for (const item of flatLessons) {
      if (!completedIds.has(item.lesson.id)) return item.number
    }
    return 1
  }, [flatLessons, completedIds])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando curso...</p>
        </div>
      </div>
    )
  }

  if (error || !courseData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
          <BookOpen className="h-7 w-7" />
        </span>
        <h1 className="section-title">Curso no disponible</h1>
        <p className="mt-3 text-sm text-surface-500">No fue posible cargar este curso.</p>
        <Link to="/academy/app/panel" className="btn-primary inline-flex mt-6">
          Volver al inicio
        </Link>
      </div>
    )
  }

  const instructorName = courseData.instructor?.full_name || 'Qaway Lab'
  const instructorInitial = instructorName.trim().charAt(0).toUpperCase() || 'Q'
  const instructorAvatar =
    (courseData.instructor as { avatar_url?: string | null } | undefined)?.avatar_url ||
    DEFAULT_INSTRUCTOR_AVATAR

  return (
    <div className="space-y-6">
      {/* ===== HERO SUPERIOR DEL CURSO ===== */}
      <section className="overflow-hidden rounded-[14px] border border-primary-200/80 bg-gradient-to-r from-[#f8faff] via-white to-[#eff6ff] p-6 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {courseData.category && (
                <span className="inline-flex items-center rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1 text-xs font-bold text-[#0066ff]">
                  {courseData.category}
                </span>
              )}
              {courseData.level && (
                <span className="inline-flex items-center rounded-md border border-surface-200 bg-white px-2.5 py-1 text-xs font-semibold text-surface-600">
                  {courseData.level}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#19283b] sm:text-[28px] leading-tight">
                {courseData.title}
              </h1>
              <p className="text-sm text-surface-600 leading-relaxed max-w-2xl">
                {courseData.description ||
                  'Domina los fundamentos y aplica cada lección con ejercicios prácticos y recursos descargables.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-surface-600">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-primary-600" />
                {modules.length} módulo{modules.length !== 1 ? 's' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Play className="h-4 w-4 text-primary-600" />
                {totalLessons} lección{totalLessons !== 1 ? 'es' : ''}
              </span>
              {courseData.duration && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary-600" />
                  {courseData.duration}
                </span>
              )}
              {courseData.level && (
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-primary-600" />
                  Nivel: {courseData.level}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/academy/app/panel/cursos/${slug}/leccion/${firstUncompleted}`}
                className="btn-primary"
              >
                <Play className="h-4 w-4 fill-current" />
                {hasProgress ? 'Continuar curso' : 'Comenzar curso'}
              </Link>
              <button
                type="button"
                onClick={() => setSavedCourse((prev) => !prev)}
                className={`btn-secondary ${
                  savedCourse ? 'border-primary-300 bg-primary-50 text-primary-700' : ''
                }`}
              >
                <Bookmark className={`h-4 w-4 ${savedCourse ? 'fill-current' : ''}`} />
                {savedCourse ? 'Guardado en favoritos' : 'Marcar como favorito'}
              </button>
            </div>
          </div>

          <div className="w-full lg:w-[340px] shrink-0">
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-surface-200 bg-primary-50 shadow-sm">
              {courseData.image_url ? (
                <img
                  src={courseData.image_url}
                  alt={courseData.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-primary-600">
                  <BookOpen className="h-12 w-12" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===== LAYOUT 2 COLUMNAS: CONTENIDO + SIDEBAR DE PROGRESO/RECURSOS/INSTRUCTOR ===== */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* Columna principal izquierda */}
        <div className="min-w-0 space-y-4">
          {/* Tabs */}
          <div className="acad-tabs">
            <button
              type="button"
              onClick={() => setActiveTab('content')}
              className={`acad-tab ${activeTab === 'content' ? 'is-active' : ''}`}
            >
              <ListChecks className="h-4 w-4" />
              Contenido del curso
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`acad-tab ${activeTab === 'details' ? 'is-active' : ''}`}
            >
              <Info className="h-4 w-4" />
              Detalles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('resources')}
              className={`acad-tab ${activeTab === 'resources' ? 'is-active' : ''}`}
            >
              <FolderOpen className="h-4 w-4" />
              Recursos ({courseResources.length})
            </button>
          </div>

          {activeTab === 'content' && (
            <div className="space-y-3">
              {modules.map((mod, moduleIndex) => {
                const isOpen = openModule === moduleIndex
                const modLessons = moduleMap[moduleIndex] || []
                const lessonCount = modLessons.length
                const modCompleted = modLessons.filter((l) => l.completed).length
                const isModuleCompleted = lessonCount > 0 && modCompleted === lessonCount
                const isModuleInProgress = modCompleted > 0 && modCompleted < lessonCount
                const submodules = mod.submodules || []

                const renderLessonRow = (
                  lesson: NonNullable<typeof mod.lessons>[number],
                  fallbackKey: string,
                  fallbackLabel: string
                ) => {
                  const info = lessonInfoById.get(lesson.id)
                  const isCompleted = info?.completed || false
                  const isNext = info?.index === firstUncompleted && !isCompleted
                  const label = info?.label || fallbackLabel

                  return (
                    <Link
                      key={lesson.id || fallbackKey}
                      to={`/academy/app/panel/cursos/${slug}/leccion/${info?.index || 1}`}
                      className={`flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 transition-colors ${
                        isNext
                          ? 'bg-[#eff6ff] hover:bg-[#dbeafe]/70'
                          : 'hover:bg-surface-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isCompleted ? (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              isNext
                                ? 'bg-[#0066ff] text-white'
                                : 'bg-surface-100 text-surface-500'
                            }`}
                          >
                            <Play className="h-3 w-3 fill-current" />
                          </span>
                        )}
                        <p
                          className={`text-[13px] truncate ${
                            isNext
                              ? 'font-bold text-[#19283b]'
                              : isCompleted
                                ? 'font-medium text-surface-600'
                                : 'font-medium text-[#19283b]'
                          }`}
                        >
                          {label} {lesson.title}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {isCompleted && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Completado
                          </span>
                        )}
                        <span className="text-xs text-surface-400 tabular-nums">
                          {lesson.duration || '—'}
                        </span>
                      </div>
                    </Link>
                  )
                }

                return (
                  <div
                    key={mod.id || moduleIndex}
                    className={`card overflow-hidden transition-colors ${
                      isOpen ? 'border-primary-200' : 'hover:border-surface-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenModule((prev) => (prev === moduleIndex ? -1 : moduleIndex))}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors ${
                        isOpen ? 'bg-surface-50/80' : 'hover:bg-surface-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isModuleCompleted
                              ? 'bg-emerald-100 text-emerald-700'
                              : isOpen
                                ? 'bg-[#0066ff] text-white'
                                : 'bg-surface-100 text-surface-600'
                          }`}
                        >
                          {moduleIndex + 1}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-[15px] font-bold text-[#19283b] truncate">
                            {mod.title}
                          </h2>
                          {mod.description && isOpen && (
                            <p className="mt-0.5 text-xs text-surface-500 line-clamp-1">
                              {mod.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {isModuleCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Completado
                          </span>
                        )}
                        {isModuleInProgress && (
                          <span className="inline-flex items-center rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0066ff] tabular-nums">
                            {modCompleted}/{lessonCount}
                          </span>
                        )}
                        <span className="text-xs font-medium text-surface-500">
                          {lessonCount} lección{lessonCount !== 1 ? 'es' : ''}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-surface-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-surface-100 bg-surface-50/40 py-2.5 pl-6 pr-4 sm:pl-12 sm:pr-5 space-y-3">
                        {(mod.lessons || []).length > 0 && (
                          <div className="space-y-1">
                            {(mod.lessons || []).map((lesson, lessonIndex) =>
                              renderLessonRow(
                                lesson,
                                `${moduleIndex}-${lessonIndex}`,
                                `${moduleIndex + 1}.${lessonIndex + 1}`
                              )
                            )}
                          </div>
                        )}

                        {submodules.map((sub, subIndex) => {
                          const subLessons = sub.lessons || []
                          const subDone = subLessons.filter((l) => completedIds.has(l.id)).length
                          return (
                            <div
                              key={sub.id || `${moduleIndex}-sub-${subIndex}`}
                              className="rounded-lg border border-surface-200/80 bg-white overflow-hidden"
                            >
                              <div className="flex items-center justify-between gap-2 bg-surface-50/90 px-3.5 py-2 border-b border-surface-100">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="inline-flex items-center rounded-md bg-primary-50 px-1.5 py-0.5 text-[11px] font-bold text-[#0066ff] tabular-nums">
                                    {moduleIndex + 1}.{subIndex + 1}
                                  </span>
                                  <h3 className="text-[13px] font-semibold text-[#19283b] truncate">
                                    {sub.title}
                                  </h3>
                                </div>
                                <span className="text-[11px] font-medium text-surface-500 tabular-nums shrink-0">
                                  {subDone}/{subLessons.length}
                                </span>
                              </div>
                              {subLessons.length > 0 && (
                                <div className="p-1.5 space-y-1">
                                  {subLessons.map((lesson, lessonIndex) =>
                                    renderLessonRow(
                                      lesson,
                                      `${moduleIndex}-${subIndex}-${lessonIndex}`,
                                      `${moduleIndex + 1}.${subIndex + 1}.${lessonIndex + 1}`
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'details' && (
            <div className="card p-6 space-y-4">
              <h2 className="text-[16px] font-bold text-[#19283b]">Acerca de este curso</h2>
              <p className="text-sm text-surface-600 leading-relaxed">
                {courseData.description ||
                  'Este programa práctico está estructurado paso a paso con lecciones en video y material descargable.'}
              </p>
              <div className="grid gap-3 sm:grid-cols-3 pt-2">
                <div className="rounded-lg border border-surface-200 bg-surface-50 p-3.5">
                  <p className="text-xs text-surface-500">Estructura</p>
                  <p className="mt-1 text-sm font-bold text-[#19283b]">
                    {modules.length} módulos · {totalLessons} lecciones
                  </p>
                </div>
                <div className="rounded-lg border border-surface-200 bg-surface-50 p-3.5">
                  <p className="text-xs text-surface-500">Duración estimada</p>
                  <p className="mt-1 text-sm font-bold text-[#19283b]">
                    {courseData.duration || 'A tu ritmo'}
                  </p>
                </div>
                <div className="rounded-lg border border-surface-200 bg-surface-50 p-3.5">
                  <p className="text-xs text-surface-500">Certificación</p>
                  <p className="mt-1 text-sm font-bold text-primary-600">
                    Incluida al 100%
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'resources' && (
            <div className="space-y-3">
              {courseResources.length > 0 ? (
                courseResources.map((r) => {
                  const style = getResourceStyle(r.type)
                  return (
                    <div
                      key={r.id}
                      className="card p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconText}`}>
                          <ResourceTypeIcon type={r.type || 'Archivo'} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#19283b] truncate">{r.title}</p>
                          <p className="text-xs text-surface-500">
                            {r.type || 'Archivo'}{r.file_size ? ` · ${r.file_size}` : ''}
                          </p>
                        </div>
                      </div>
                      {r.file_url ? (
                        <a
                          href={r.file_url}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary text-xs shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Descargar
                        </a>
                      ) : (
                        <span className="text-xs text-surface-400">No disponible</span>
                      )}
                    </div>
                  )
                })
              ) : (
                <div className="card p-8 text-center">
                  <p className="text-sm text-surface-500">
                    Este curso aún no tiene archivos adjuntos registrados.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Columna lateral derecha */}
        <aside className="space-y-5">
          {/* Card 1: Tu progreso */}
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary-600" />
                <h2 className="text-[15px] font-bold text-[#19283b]">Tu progreso</h2>
              </div>
              <span className="text-base font-extrabold tabular-nums text-[#19283b]">
                {progressPct}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-200">
              <div
                className="h-full rounded-full bg-[#0066ff] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-surface-500">
              {completedCount} de {totalLessons} lecciones completadas
              {minutesWatched > 0 ? ` · ${minutesWatched} min vistos` : ''}
            </p>
          </div>

          {/* Card 2: Recursos del curso */}
          <div className="card p-5 space-y-3.5">
            <button
              type="button"
              onClick={() => setActiveTab('resources')}
              className="flex w-full items-center justify-between text-left group"
            >
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-primary-600" />
                <h2 className="text-[15px] font-bold text-[#19283b] group-hover:text-primary-600 transition-colors">
                  Recursos del curso ({courseResources.length})
                </h2>
              </div>
              <ChevronRight className="h-4 w-4 text-surface-400 group-hover:text-primary-600" />
            </button>

            {courseResources.length > 0 ? (
              <div className="space-y-2">
                {courseResources.slice(0, 4).map((r) => {
                  const style = getResourceStyle(r.type)
                  return (
                    <a
                      key={r.id}
                      href={r.file_url || '#'}
                      target={r.file_url ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 rounded-lg p-1.5 text-xs font-medium text-surface-700 transition-colors hover:bg-surface-50 hover:text-[#19283b]"
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${style.iconBg} ${style.iconText}`}>
                        <ResourceTypeIcon type={r.type || 'Archivo'} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{r.title}</span>
                    </a>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-surface-500">
                Los materiales del curso aparecerán aquí cuando estén disponibles.
              </p>
            )}
          </div>

          {/* Card 3: Instructor */}
          <div className="card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary-600" />
              <h2 className="text-[15px] font-bold text-[#19283b]">Instructor</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-base font-extrabold text-[#0066ff] ring-2 ring-surface-100">
                {!instructorImgError ? (
                  <img
                    src={instructorAvatar}
                    alt={instructorName}
                    className="h-full w-full object-cover"
                    onError={() => setInstructorImgError(true)}
                  />
                ) : (
                  instructorInitial
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#19283b] truncate">
                  {instructorName}
                </p>
                <p className="text-xs text-surface-500 truncate">
                  Equipo de educación digital
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
