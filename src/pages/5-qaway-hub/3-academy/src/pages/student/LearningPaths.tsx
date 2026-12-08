import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Info,
  Layers,
  ListChecks,
  Play,
  Zap,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import {
  addSavedPath,
  getCourses,
  getEnrollments,
  getCoursesProgressBatch,
  getSavedPaths,
  removeSavedPath,
} from '@/lib/services'
import { getStudentResources, type StudentResource } from '@/lib/services/resources'
import { ResourceTypeIcon } from '@/shared/icons/ResourceTypeIcon'
import type { Course, CourseProgress, Enrollment } from '@/lib/types'

type PathFilter = 'all' | 'active' | 'saved'
type PathTab = 'content' | 'description' | 'resources' | 'faq'

interface LearningPathGroup {
  name: string
  courses: Course[]
  enrolledCount: number
  completedCount: number
  totalHours: number
  levels: string[]
  pct: number
}

function parseHours(duration: string | null | undefined): number {
  if (!duration) return 0
  const text = duration.toLowerCase()
  const h = text.match(/(\d+(?:[.,]\d+)?)\s*h/)
  const m = text.match(/(\d+)\s*m/)
  let total = 0
  if (h?.[1]) total += Number(h[1].replace(',', '.'))
  if (m?.[1]) total += Number(m[1]) / 60
  return Number.isFinite(total) ? total : 0
}

export default function LearningPaths() {
  const { user } = useAuth()
  const [selectedPathName, setSelectedPathName] = useState<string | null>(null)
  const [pathFilter, setPathFilter] = useState<PathFilter>('all')
  const [activeTab, setActiveTab] = useState<PathTab>('content')
  const [savedPaths, setSavedPaths] = useState<string[]>([])

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setSavedPaths([])
      return
    }

    getSavedPaths()
      .then((names) => {
        if (active) setSavedPaths(names)
      })
      .catch(() => {
        if (active) setSavedPaths([])
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const { data: courses, loading } = useData(() => getCourses({ status: 'published' }), [])
  const { data: enrollments } = useData(
    () => (user?.id ? getEnrollments(user.id).catch(() => [] as Enrollment[]) : Promise.resolve<Enrollment[]>([])),
    [user?.id]
  )
  const { data: studentResources } = useData(
    () => (user?.id ? getStudentResources(user.id).catch(() => [] as StudentResource[]) : Promise.resolve<StudentResource[]>([])),
    [user?.id]
  )

  const courseIds = useMemo(
    () => (courses || []).map((c) => c.id).filter(Boolean),
    [courses]
  )

  const { data: progressMap } = useData(
    () =>
      user?.id && courseIds.length > 0
        ? getCoursesProgressBatch(user.id, courseIds).catch(() => ({} as Record<string, CourseProgress | null>))
        : Promise.resolve({} as Record<string, CourseProgress | null>),
    [user?.id, courseIds.join(',')]
  )

  const enrollmentMap = useMemo(() => {
    const map = new Map<string, Enrollment>()
    for (const e of enrollments || []) {
      if (e.course?.id) map.set(e.course.id, e)
    }
    return map
  }, [enrollments])

  const allPaths = useMemo<LearningPathGroup[]>(() => {
    const levelOrder: Record<string, number> = { Principiante: 1, Intermedio: 2, Avanzado: 3 }
    const groups = new Map<string, Course[]>()
    for (const course of courses || []) {
      const key = course.category?.trim() || 'Ruta General'
      const list = groups.get(key) || []
      list.push(course)
      groups.set(key, list)
    }

    return Array.from(groups.entries())
      .map(([name, rawList]) => {
        const list = [...rawList].sort(
          (a, b) => (levelOrder[a.level || ''] || 9) - (levelOrder[b.level || ''] || 9)
        )
        let enrolledCount = 0
        let completedCount = 0
        let totalHours = 0
        let pctSum = 0
        const levelSet = new Set<string>()

        for (const c of list) {
          totalHours += parseHours(c.duration)
          if (c.level) levelSet.add(c.level)
          const enr = enrollmentMap.get(c.id)
          if (enr) {
            enrolledCount += 1
            if (enr.status === 'completed') {
              completedCount += 1
              pctSum += 100
            } else {
              pctSum += progressMap?.[c.id]?.percentage || 0
            }
          }
        }

        const pct = list.length > 0 ? Math.round(pctSum / list.length) : 0
        return {
          name,
          courses: list,
          enrolledCount,
          completedCount,
          totalHours: Math.round(totalHours * 10) / 10,
          levels: Array.from(levelSet),
          pct,
        }
      })
      .sort((a, b) => b.courses.length - a.courses.length)
  }, [courses, enrollmentMap, progressMap])

  const visiblePaths = useMemo(() => {
    if (pathFilter === 'active') return allPaths.filter((p) => p.enrolledCount > 0)
    if (pathFilter === 'saved') return allPaths.filter((p) => savedPaths.includes(p.name))
    return allPaths
  }, [allPaths, pathFilter, savedPaths])

  useEffect(() => {
    if (!visiblePaths.length) {
      setSelectedPathName(null)
      return
    }
    if (!selectedPathName || !visiblePaths.some((p) => p.name === selectedPathName)) {
      setSelectedPathName(visiblePaths[0]?.name || null)
    }
  }, [visiblePaths, selectedPathName])

  const selectedPath = useMemo(
    () => visiblePaths.find((p) => p.name === selectedPathName) || visiblePaths[0] || null,
    [visiblePaths, selectedPathName]
  )

  const toggleSavePath = (name: string) => {
    const wasSaved = savedPaths.includes(name)
    setSavedPaths((prev) => (wasSaved ? prev.filter((x) => x !== name) : [...prev, name]))

    if (!user?.id) return

    const action = wasSaved ? removeSavedPath(name) : addSavedPath(name)
    action.catch((err) => {
      console.warn('[LearningPaths] No se pudo actualizar la ruta guardada', err)
      setSavedPaths((prev) => (wasSaved ? [...prev, name] : prev.filter((x) => x !== name)))
    })
  }

  const nextCourseInPath = useMemo(() => {
    if (!selectedPath) return null
    const inProgress = selectedPath.courses.find((c) => {
      const enr = enrollmentMap.get(c.id)
      return enr && enr.status !== 'completed'
    })
    return inProgress || selectedPath.courses[0] || null
  }, [selectedPath, enrollmentMap])

  const pathResources = useMemo(() => {
    if (!selectedPath || !studentResources?.length) return []
    const ids = new Set(selectedPath.courses.map((c) => c.id))
    return studentResources.filter((r) => r.course?.id && ids.has(r.course.id))
  }, [selectedPath, studentResources])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando rutas de aprendizaje...</p>
        </div>
      </div>
    )
  }

  const isSaved = selectedPath ? savedPaths.includes(selectedPath.name) : false
  const ringRadius = 30
  const ringCirc = 2 * Math.PI * ringRadius
  const ringOffset = ringCirc - ((selectedPath?.pct || 0) / 100) * ringCirc

  return (
    <div className="space-y-5">
      {/* Selector superior de rutas + filtro rápido */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="section-title">Rutas de Aprendizaje</h1>
            <p className="section-subtitle mt-0.5">
              Elige una especialidad y avanza paso a paso por sus cursos en orden recomendado.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 bg-white p-1 shrink-0 self-start">
            {[
              { id: 'all' as const, label: `Todas (${allPaths.length})` },
              { id: 'active' as const, label: 'En progreso' },
              { id: 'saved' as const, label: `Guardadas (${savedPaths.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPathFilter(f.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  pathFilter === f.id
                    ? 'bg-primary-600 text-white'
                    : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cápsulas selectoras de cada ruta */}
        {visiblePaths.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {visiblePaths.map((p) => {
              const active = selectedPath?.name === p.name
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setSelectedPathName(p.name)
                    setActiveTab('content')
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'border border-surface-200 bg-white text-surface-700 hover:bg-surface-100 hover:text-surface-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>{p.name}</span>
                  <span className={`tabular-nums text-xs ${active ? 'text-primary-100' : 'text-surface-400'}`}>
                    ({p.courses.length})
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {selectedPath ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
          {/* Columna izquierda: Banner + Tabs + Timeline */}
          <div className="space-y-5 min-w-0">
            {/* Banner de ruta */}
            <section className="relative overflow-hidden rounded-[10px] border border-primary-200/80 bg-[#dbeafe] p-6">
              <img
                src="/assets/pages/4-academy/banner-mis-cursos.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-full sm:w-2/3 object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#dbeafe] via-[#eff6ff]/92 to-transparent"
              />
              <div className="relative z-10 max-w-xl">
                <span className="text-xs font-bold tracking-wider text-primary-700 uppercase">
                  RUTA DE APRENDIZAJE
                </span>
                <h2 className="mt-1 text-[24px] font-extrabold tracking-tight text-surface-900 leading-tight">
                  {selectedPath.name}
                </h2>
                <p className="mt-1.5 text-[13.5px] text-surface-700 leading-relaxed">
                  Domina {selectedPath.name} a través de {selectedPath.courses.length} curso{selectedPath.courses.length !== 1 ? 's' : ''} estructurado{selectedPath.courses.length !== 1 ? 's' : ''} de forma progresiva.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {nextCourseInPath && (
                    <Link
                      to={
                        enrollmentMap.has(nextCourseInPath.id)
                          ? `/academy/app/panel/cursos/${nextCourseInPath.slug}`
                          : `/academy/app/panel/explorar/${nextCourseInPath.slug}`
                      }
                      className="btn-primary"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {selectedPath.enrolledCount > 0 ? 'Continuar ruta' : 'Comenzar ruta'}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSavePath(selectedPath.name)}
                    className={`btn-secondary ${isSaved ? 'border-primary-300 bg-primary-50 text-primary-700' : ''}`}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-primary-600 text-primary-600' : ''}`} />
                    {isSaved ? 'Guardada' : 'Guardar'}
                  </button>
                </div>
              </div>
            </section>

            {/* Tabs internos */}
            <div className="flex flex-wrap items-center gap-1 border-b border-surface-200 pb-0.5">
              {[
                { id: 'content' as const, label: 'Contenido de la ruta', Icon: ListChecks },
                { id: 'description' as const, label: 'Descripción', Icon: Info },
                { id: 'resources' as const, label: 'Recursos', Icon: FolderOpen },
                { id: 'faq' as const, label: 'Preguntas frecuentes', Icon: HelpCircle },
              ].map((t) => {
                const active = activeTab === t.id
                const Icon = t.Icon
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'font-bold text-primary-700'
                        : 'font-medium text-surface-500 hover:text-surface-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-primary-600" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Tab: Contenido de la ruta (Timeline vertical) */}
            {activeTab === 'content' && (
              <div className="relative pl-8 space-y-4">
                <div
                  aria-hidden="true"
                  className="absolute left-[13px] top-6 bottom-6 w-0.5 bg-surface-200"
                />
                {selectedPath.courses.map((course, idx) => {
                  const enr = enrollmentMap.get(course.id)
                  const isCompleted = enr?.status === 'completed'
                  const isEnrolled = Boolean(enr)
                  const prog = progressMap?.[course.id]
                  const pct = isCompleted ? 100 : (prog?.percentage || 0)
                  const targetUrl = isEnrolled
                    ? `/academy/app/panel/cursos/${course.slug}`
                    : `/academy/app/panel/explorar/${course.slug}`

                  return (
                    <div key={course.id} className="relative">
                      {/* Nodo de estado en la línea de tiempo */}
                      <div
                        className={`absolute -left-8 top-6 flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                          isCompleted
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : isEnrolled
                              ? 'border-primary-600 bg-primary-600 text-white'
                              : 'border-surface-300 bg-white text-surface-500'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : isEnrolled ? (
                          <Play className="h-3 w-3 fill-current" />
                        ) : (
                          idx + 1
                        )}
                      </div>

                      <div className="card-hover p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                        <Link
                          to={targetUrl}
                          className="h-20 w-full sm:w-32 shrink-0 overflow-hidden rounded-lg bg-surface-100 block"
                        >
                          {course.image_url ? (
                            <img
                              src={course.image_url}
                              alt={course.title}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-primary-50 text-primary-500">
                              <BookOpen className="h-7 w-7" />
                            </div>
                          )}
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            to={targetUrl}
                            className="card-title hover:text-primary-600 transition-colors block truncate"
                          >
                            {course.title}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-surface-500">
                            {prog && prog.total > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                                {prog.completed}/{prog.total} lecciones
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-surface-400" />
                              {course.duration || 'A tu ritmo'}
                            </span>
                            {course.level && (
                              <span className="text-surface-500">{course.level}</span>
                            )}
                          </div>
                          {isEnrolled && !isCompleted && (
                            <div className="mt-2.5 flex items-center gap-3 max-w-sm">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-200">
                                <div
                                  className="h-full rounded-full bg-primary-600 transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-surface-700 tabular-nums">{pct}%</span>
                            </div>
                          )}
                        </div>

                        <div className="shrink-0">
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Completado
                            </span>
                          ) : isEnrolled ? (
                            <Link
                              to={targetUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-4 py-2 text-[13px] font-semibold text-primary-700 hover:bg-primary-600 hover:border-primary-600 hover:text-white transition-all"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              Continuar
                            </Link>
                          ) : (
                            <Link
                              to={targetUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[12.5px] font-semibold text-surface-700 hover:bg-surface-200 transition-colors"
                            >
                              Ver curso
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Tab: Descripción */}
            {activeTab === 'description' && (
              <div className="card p-6 space-y-3">
                <h3 className="card-title">Acerca de la ruta {selectedPath.name}</h3>
                <p className="text-[13.5px] leading-relaxed text-surface-600">
                  Esta ruta reúne {selectedPath.courses.length} curso{selectedPath.courses.length !== 1 ? 's' : ''} especializado{selectedPath.courses.length !== 1 ? 's' : ''} en <strong>{selectedPath.name}</strong>, ordenados desde nivel inicial hasta práctico para que puedas aplicar cada módulo directamente en tus proyectos.
                </p>
                <ul className="space-y-1.5 pt-2 text-[13px] text-surface-700">
                  {selectedPath.courses.map((c, i) => (
                    <li key={c.id} className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary-600 tabular-nums">{i + 1}.</span>
                      <span>{c.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tab: Recursos */}
            {activeTab === 'resources' && (
              <div className="card p-5 space-y-3">
                <h3 className="card-title">Recursos descargables de esta ruta</h3>
                {pathResources.length > 0 ? (
                  <div className="space-y-2">
                    {pathResources.map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-surface-200 bg-surface-50 p-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <ResourceTypeIcon type={r.type || 'Archivo'} className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-surface-900 truncate">{r.title}</p>
                            <p className="text-xs text-surface-500 truncate">{r.course?.title}</p>
                          </div>
                        </div>
                        {r.file_url && (
                          <a
                            href={r.file_url}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary text-xs shrink-0"
                          >
                            Descargar
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-surface-500">
                    No hay materiales adjuntos en los cursos inscritos de esta ruta todavía.
                  </p>
                )}
              </div>
            )}

            {/* Tab: Preguntas frecuentes */}
            {activeTab === 'faq' && (
              <div className="card p-6 space-y-4">
                <div>
                  <h4 className="card-title">¿Debo seguir los cursos en orden estricto?</h4>
                  <p className="mt-1 text-[13.5px] text-surface-600 leading-relaxed">
                    Recomendamos avanzar en el orden mostrado (de menor a mayor complejidad), aunque puedes acceder a cualquier curso en el que estés inscrito.
                  </p>
                </div>
                <div className="border-t border-surface-100 pt-4">
                  <h4 className="card-title">¿Cómo obtengo el certificado?</h4>
                  <p className="mt-1 text-[13.5px] text-surface-600 leading-relaxed">
                    Al completar el 100% de las lecciones de cada curso, tu certificado queda disponible en la sección Certificaciones.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Columna derecha fija */}
          <aside className="space-y-4 lg:sticky lg:top-[78px]">
            {/* Tu progreso en la ruta */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary-600" />
                <h3 className="card-title">Tu progreso en la ruta</h3>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-20 shrink-0">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
                    <circle cx="36" cy="36" r={ringRadius} fill="none" stroke="#e2e8f0" strokeWidth="6" />
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="#0066ff"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-surface-900 tabular-nums">
                    {selectedPath.pct}%
                  </span>
                </div>
                <p className="text-[13px] text-surface-600 leading-snug">
                  <strong className="font-bold text-surface-900 tabular-nums">{selectedPath.completedCount}</strong> de{' '}
                  <strong className="font-bold text-surface-900 tabular-nums">{selectedPath.courses.length}</strong> cursos completados
                </p>
              </div>
            </div>

            {/* Detalles de la ruta */}
            <div className="card p-5 space-y-3">
              <h3 className="card-title">Detalles de la ruta</h3>
              <ul className="space-y-2.5 text-[13px] text-surface-700">
                <li className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 text-surface-400 shrink-0" />
                  <span>{selectedPath.courses.length} curso{selectedPath.courses.length !== 1 ? 's' : ''}</span>
                </li>
                {selectedPath.totalHours > 0 && (
                  <li className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-surface-400 shrink-0" />
                    <span>{selectedPath.totalHours} h en total</span>
                  </li>
                )}
                {selectedPath.levels.length > 0 && (
                  <li className="flex items-center gap-2.5">
                    <BarChart3 className="h-4 w-4 text-surface-400 shrink-0" />
                    <span>Nivel: {selectedPath.levels.join(' · ')}</span>
                  </li>
                )}
              </ul>
            </div>

            {/* Habilidades que desarrollarás */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary-600" />
                <h3 className="card-title">Habilidades clave</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="badge-primary">{selectedPath.name}</span>
                {selectedPath.levels.map((lvl) => (
                  <span key={lvl} className="rounded-md bg-surface-100 px-2.5 py-1 text-xs font-medium text-surface-700">
                    {lvl}
                  </span>
                ))}
              </div>
            </div>

            {/* Certificado de Ruta */}
            <div className="card p-5 flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="card-title">Certificado de Ruta</h3>
                <p className="mt-1 text-xs text-surface-500 leading-relaxed">
                  Al completar todos los cursos obtendrás los certificados correspondientes de Qaway Academy.
                </p>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
            <Layers className="h-7 w-7" />
          </span>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">Sin rutas en este filtro</h3>
          <p className="text-sm text-surface-500 mb-5">Prueba seleccionando "Todas" para ver las rutas disponibles.</p>
          <button type="button" onClick={() => setPathFilter('all')} className="btn-secondary">
            Ver todas las rutas
          </button>
        </div>
      )}
    </div>
  )
}
