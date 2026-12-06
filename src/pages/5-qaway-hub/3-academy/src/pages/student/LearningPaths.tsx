import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Play,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { getCourses, getEnrollments } from '@/lib/services'
import type { Course, Enrollment } from '@/lib/types'

interface LearningPathGroup {
  name: string
  courses: Course[]
  enrolledCount: number
  completedCount: number
}

export default function LearningPaths() {
  const { user } = useAuth()
  const { data: courses, loading } = useData(() => getCourses({ status: 'published' }), [])
  const { data: enrollments } = useData(
    () => (user?.id ? getEnrollments(user.id) : Promise.resolve<Enrollment[]>([])),
    [user?.id]
  )

  const enrollmentMap = useMemo(() => {
    const map = new Map<string, Enrollment>()
    for (const e of enrollments || []) {
      if (e.course?.id) map.set(e.course.id, e)
    }
    return map
  }, [enrollments])

  const paths = useMemo<LearningPathGroup[]>(() => {
    const groups = new Map<string, Course[]>()
    for (const course of courses || []) {
      const key = course.category?.trim() || 'Ruta General'
      const list = groups.get(key) || []
      list.push(course)
      groups.set(key, list)
    }

    return Array.from(groups.entries()).map(([name, list]) => {
      let enrolledCount = 0
      let completedCount = 0
      for (const c of list) {
        const enr = enrollmentMap.get(c.id)
        if (enr) {
          enrolledCount += 1
          if (enr.status === 'completed') completedCount += 1
        }
      }
      return { name, courses: list, enrolledCount, completedCount }
    })
  }, [courses, enrollmentMap])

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="section-title">Rutas de Aprendizaje</h1>
          <p className="section-subtitle mt-1">
            Secuencias organizadas por especialidad para avanzar paso a paso desde fundamentos hasta dominio práctico.
          </p>
        </div>
        <Link to="/academy/app/panel/explorar" className="btn-secondary shrink-0">
          Explorar catálogo completo
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {paths.length > 0 ? (
        <div className="space-y-5">
          {paths.map((path) => {
            const pct = path.courses.length > 0
              ? Math.round((path.completedCount / path.courses.length) * 100)
              : 0

            return (
              <section key={path.name} className="card p-5 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-surface-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="card-title">{path.name}</h2>
                      <p className="card-subtitle">
                        {path.courses.length} curso{path.courses.length !== 1 ? 's' : ''} · {path.enrolledCount} inscrito{path.enrolledCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:w-56">
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-semibold text-surface-600 mb-1">
                        <span>Avance de ruta</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-200">
                        <div
                          className="h-full rounded-full bg-primary-600 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {path.courses.map((course, idx) => {
                    const enr = enrollmentMap.get(course.id)
                    const isCompleted = enr?.status === 'completed'
                    const isEnrolled = Boolean(enr)
                    const targetUrl = isEnrolled
                      ? `/academy/app/panel/cursos/${course.slug}`
                      : `/academy/app/panel/explorar/${course.slug}`

                    return (
                      <Link
                        key={course.id}
                        to={targetUrl}
                        className="flex items-center justify-between gap-3 rounded-lg border border-surface-200 bg-surface-50 p-3.5 transition-colors hover:border-primary-300 hover:bg-white"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700'
                              : isEnrolled
                                ? 'bg-primary-50 text-primary-700'
                                : 'bg-surface-200 text-surface-600'
                          }`}>
                            {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-surface-900 truncate">{course.title}</p>
                            <p className="text-xs text-surface-500 truncate">
                              {course.level || 'Todos los niveles'}
                              {course.duration ? ` · ${course.duration}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-primary-600">
                          {isEnrolled ? <Play className="h-4 w-4 fill-current" /> : <BookOpen className="h-4 w-4" />}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
            <Layers className="h-7 w-7" />
          </span>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">Sin rutas disponibles</h3>
          <p className="text-sm text-surface-500">Pronto publicaremos nuevas rutas de aprendizaje.</p>
        </div>
      )}
    </div>
  )
}
