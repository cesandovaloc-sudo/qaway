import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Paperclip,
  Search,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { getStudentResources, type StudentResource } from '@/lib/services/resources'
import { ResourceTypeIcon } from '@/shared/icons/ResourceTypeIcon'
import ResourcePreview from '@/components/student/ResourcePreview'
import { academyRoutes } from '@/lib/routes'
import type { Course, Module, Lesson } from '@/lib/types'

const PREVIEWABLE_TYPES = ['PDF']
type ViewMode = 'grid' | 'list' | 'folders'

/* ─── Type color config ─── */
const TYPE_STYLES: Record<string, { iconBg: string; iconText: string; badge: string; accent: string }> = {
  PDF:       { iconBg: 'bg-red-50',        iconText: 'text-red-600',        badge: 'badge-danger',                              accent: '#fca5a5' },
  Excel:     { iconBg: 'bg-emerald-50',    iconText: 'text-emerald-600',    badge: 'badge-success',                             accent: '#6ee7b7' },
  Word:      { iconBg: 'bg-blue-50',       iconText: 'text-blue-600',       badge: 'badge-primary',                             accent: '#93c5fd' },
  Video:     { iconBg: 'bg-violet-50',     iconText: 'text-violet-600',     badge: 'badge-primary',                             accent: '#c4b5fd' },
  Enlace:    { iconBg: 'bg-cyan-50',       iconText: 'text-cyan-600',       badge: 'badge-primary',                             accent: '#67e8f9' },
  Ejercicio: { iconBg: 'bg-amber-50',      iconText: 'text-amber-600',      badge: 'badge-warning',                             accent: '#fcd34d' },
  Plantilla: { iconBg: 'bg-orange-50',     iconText: 'text-orange-600',     badge: 'badge-warning',                             accent: '#fdba74' },
  Archivo:   { iconBg: 'bg-surface-100',   iconText: 'text-surface-500',    badge: 'badge bg-surface-100 text-surface-700 border-surface-200', accent: '#cbd5e1' },
}

function typeStyle(type: string | null | undefined) {
  return TYPE_STYLES[type || 'Archivo'] || TYPE_STYLES.Archivo
}

/* ─── Group shapes ─── */
interface LessonGroup {
  lesson: Lesson | { id: string; title: string; sort_order?: number | null }
  resources: StudentResource[]
}

interface ModuleGroup {
  module: Module | { id: string; title: string }
  lessons: Record<string, LessonGroup>
}

interface CourseGroup {
  course: Course | { id: string; title: string; slug?: string | null }
  modules: Record<string, ModuleGroup>
}

function groupByCourse(resources: StudentResource[]): CourseGroup[] {
  const map: Record<string, CourseGroup> = {}
  for (const r of resources || []) {
    const courseId = r.course?.id
    if (!courseId) continue
    if (!map[courseId]) {
      map[courseId] = {
        course: r.course ?? { id: courseId, title: 'Curso' },
        modules: {},
      }
    }
    const moduleId = r.lesson?.module?.id || '__no_module'
    if (!map[courseId].modules[moduleId]) {
      map[courseId].modules[moduleId] = {
        module: r.lesson?.module || { id: '__no_module', title: 'General' },
        lessons: {},
      }
    }
    const lessonId = r.lesson?.id || '__no_lesson'
    if (!map[courseId].modules[moduleId].lessons[lessonId]) {
      map[courseId].modules[moduleId].lessons[lessonId] = {
        lesson: r.lesson || { id: '__no_lesson', title: 'General' },
        resources: [],
      }
    }
    map[courseId].modules[moduleId].lessons[lessonId].resources.push(r)
  }
  return Object.values(map).sort((a, b) => a.course.title.localeCompare(b.course.title))
}

function moduleCount(mod: ModuleGroup): number {
  return Object.values(mod.lessons).reduce((s, l) => s + l.resources.length, 0)
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 text-surface-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  )
}

function ModuleSection({ moduleData, onPreview }: { moduleData: ModuleGroup; onPreview: (r: StudentResource) => void }) {
  const [open, setOpen] = useState(true)
  const count = moduleCount(moduleData)

  return (
    <div className="border-t border-surface-100 first:border-t-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-6 py-3.5 hover:bg-surface-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <Folder className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold text-[#19283b] truncate">{moduleData.module.title}</span>
          <span className="text-xs text-surface-400 shrink-0 tabular-nums">({count})</span>
        </div>
        <ChevronDown open={open} />
      </button>

      {open && (
        <div className="pb-4 space-y-3">
          {Object.values(moduleData.lessons)
            .sort((a, b) => (a.lesson.sort_order || 0) - (b.lesson.sort_order || 0))
            .map((lessonData) => (
              <div key={lessonData.lesson.id} className="ml-6 sm:ml-14 mr-4 sm:mr-6">
                <p className="flex items-center gap-2 mb-2 text-xs font-semibold text-surface-600">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-50 text-[11px] font-bold text-primary-600">
                    {(lessonData.lesson.sort_order || 0) + 1}
                  </span>
                  <span className="truncate">{lessonData.lesson.title}</span>
                </p>
                <div className="space-y-1.5">
                  {lessonData.resources.map((r) => (
                    <ResourceRow key={r.id} resource={r} onPreview={onPreview} />
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}

function ResourceRow({ resource: r, onPreview }: { resource: StudentResource; onPreview: (r: StudentResource) => void }) {
  const style = typeStyle(r.type)
  const canPreview = PREVIEWABLE_TYPES.includes(r.type || '') && Boolean(r.file_url)

  return (
    <div className="group relative flex items-center justify-between gap-3 rounded-lg bg-white px-3.5 py-2.5 border border-surface-200/80 transition-colors hover:border-primary-200 hover:bg-surface-50/70">
      <div className="flex items-center gap-3 min-w-0">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconText}`}>
          <ResourceTypeIcon type={r.type || 'Archivo'} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="content-item-title truncate leading-snug">{r.title}</p>
          <div className="flex flex-wrap items-center gap-2 mt-0.5 content-meta">
            <span className={style.badge}>
              {r.type || 'Archivo'}
            </span>
            {r.course?.title && (
              <span className="truncate max-w-[200px]">{r.course.title}</span>
            )}
            {r.file_size && (
              <>
                <span className="text-surface-300">·</span>
                <span>{r.file_size}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {canPreview && (
          <button
            type="button"
            onClick={() => onPreview(r)}
            className="btn-ghost px-2.5 py-1.5 text-primary-600 font-semibold"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Vista previa</span>
          </button>
        )}
        {r.file_url ? (
          <a
            href={r.file_url}
            {...(r.type === 'Enlace' ? {} : { download: true })}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary px-3 py-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{r.type === 'Enlace' ? 'Abrir enlace' : 'Descargar'}</span>
          </a>
        ) : (
          <span className="content-meta px-2 italic">No disponible</span>
        )}
      </div>
    </div>
  )
}

function ResourceGridCard({ resource: r, onPreview }: { resource: StudentResource; onPreview: (r: StudentResource) => void }) {
  const style = typeStyle(r.type)
  const canPreview = PREVIEWABLE_TYPES.includes(r.type || '') && Boolean(r.file_url)

  return (
    <div className="card p-4 flex flex-col justify-between gap-4 transition-colors hover:border-primary-300">
      <div className="flex items-start gap-3 min-w-0">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.iconBg} ${style.iconText}`}>
          <ResourceTypeIcon type={r.type || 'Archivo'} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="content-item-title line-clamp-2 leading-snug">
            {r.title}
          </h3>
          {r.course?.title && (
            <p className="mt-1 content-meta truncate">
              {r.course.title}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-surface-100 pt-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={style.badge}>
            {r.type || 'Archivo'}
          </span>
          {r.file_size && (
            <span className="content-meta truncate">{r.file_size}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canPreview && (
            <button
              type="button"
              onClick={() => onPreview(r)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-primary-600 transition-colors hover:border-primary-300 hover:bg-primary-50"
              data-tooltip="Vista previa"
              aria-label={`Vista previa de ${r.title}`}
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
          {r.file_url ? (
            <a
              href={r.file_url}
              {...(r.type === 'Enlace' ? {} : { download: true })}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary-200 bg-primary-50 text-primary-600 transition-colors hover:bg-primary-600 hover:text-white"
              data-tooltip={r.type === 'Enlace' ? 'Abrir enlace' : 'Descargar recurso'}
              aria-label={(r.type === 'Enlace' ? 'Abrir enlace ' : 'Descargar ') + r.title}
            >
              <Download className="h-4 w-4" />
            </a>
          ) : (
            <span className="content-meta italic">Sin archivo</span>
          )}
        </div>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
        <p className="mt-3 text-sm text-surface-500">Cargando recursos...</p>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="card p-12 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
        <Paperclip className="h-7 w-7" />
      </span>
      <h3 className="text-lg font-bold text-[#19283b] mb-2">No tienes recursos aún</h3>
      <p className="text-sm text-surface-500 mb-6 max-w-md mx-auto">
        Los materiales descargables, guías y plantillas aparecerán cuando te inscribas en un curso.
      </p>
      <Link to="/academy/app/panel/explorar" className="btn-primary">
        Explorar Cursos
      </Link>
    </div>
  )
}

export default function Resources() {
  const { user } = useAuth()
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null)
  const [previewResource, setPreviewResource] = useState<StudentResource | null>(null)

  const { data: resources, loading } = useData(
    () => (user?.id ? getStudentResources(user.id) : Promise.resolve([])),
    [user?.id]
  )

  const allResources = resources || []

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of allResources) {
      const t = r.type || 'Archivo'
      counts.set(t, (counts.get(t) || 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
  }, [allResources])

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return allResources.filter((r) => {
      const typeOk = selectedType === 'ALL' || (r.type || 'Archivo') === selectedType
      if (!typeOk) return false
      if (!q) return true
      return (
        r.title.toLowerCase().includes(q) ||
        (r.course?.title || '').toLowerCase().includes(q) ||
        (r.lesson?.title || '').toLowerCase().includes(q)
      )
    })
  }, [allResources, selectedType, searchQuery])

  const groups = useMemo(() => groupByCourse(filteredResources), [filteredResources])

  if (loading) return <LoadingState />

  if (previewResource) {
    return (
      <ResourcePreview
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Banner superior estilo Qaway Academy */}
      <section className="relative overflow-hidden rounded-[12px] border border-primary-200/80 bg-gradient-to-r from-[#eff6ff] via-[#f8faff] to-[#dbeafe] p-6">
        <img
          src="/assets/pages/4-academy/banner-mis-cursos.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-full w-64 object-cover opacity-35 mask-image-left hidden md:block"
        />
        <div className="relative z-10 max-w-xl space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-widest text-primary-600">
            QAWAY ACADEMY
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#19283b] sm:text-[26px]">
            Recursos de aprendizaje
          </h1>
          <p className="text-sm text-surface-600 leading-relaxed">
            Material complementario, plantillas, guías y herramientas de tus cursos inscritos para aplicar lo aprendido.
          </p>
        </div>
      </section>

      {allResources.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Chips de filtro por tipo */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedType('ALL')}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                selectedType === 'ALL'
                  ? 'border-[#0066ff] bg-[#0066ff] text-white shadow-xs'
                  : 'border-surface-200 bg-white text-surface-700 hover:border-surface-300 hover:bg-surface-50'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Todos ({allResources.length})
            </button>

            {typeCounts.map(([type, count]) => {
              const active = selectedType === type
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'border-[#0066ff] bg-[#0066ff] text-white shadow-xs'
                      : 'border-surface-200 bg-white text-surface-700 hover:border-surface-300 hover:bg-surface-50'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  {type} ({count})
                </button>
              )
            })}
          </div>

          {/* Toolbar: contador + buscador + selector de vista */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-surface-600">
              <span className="font-bold text-[#19283b] tabular-nums">{filteredResources.length}</span>{' '}
              recurso{filteredResources.length !== 1 ? 's' : ''} encontrado{filteredResources.length !== 1 ? 's' : ''}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-64 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar recurso o curso..."
                  className="w-full rounded-lg border border-surface-200 bg-white py-2 pl-9 pr-8 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex rounded-lg border border-surface-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#0066ff] text-white'
                      : 'text-surface-600 hover:text-surface-900'
                  }`}
                  data-tooltip="Vista en cuadrícula"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Tarjetas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#0066ff] text-white'
                      : 'text-surface-600 hover:text-surface-900'
                  }`}
                  data-tooltip="Vista en lista"
                >
                  <List className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Lista</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('folders')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === 'folders'
                      ? 'bg-[#0066ff] text-white'
                      : 'text-surface-600 hover:text-surface-900'
                  }`}
                  data-tooltip="Agrupado por carpetas de curso"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Carpetas</span>
                </button>
              </div>
            </div>
          </div>

          {filteredResources.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-sm font-semibold text-[#19283b]">
                No se encontraron recursos con ese filtro
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedType('ALL')
                  setSearchQuery('')
                }}
                className="mt-3 text-xs font-semibold text-primary-600 hover:underline"
              >
                Limpiar filtros
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((r) => (
                <ResourceGridCard key={r.id} resource={r} onPreview={setPreviewResource} />
              ))}
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-2">
              {filteredResources.map((r) => (
                <ResourceRow key={r.id} resource={r} onPreview={setPreviewResource} />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => {
                const isOpen = expandedCourse === group.course.id
                const totalResources = Object.values(group.modules).reduce(
                  (sum, m) => sum + moduleCount(m),
                  0
                )

                return (
                  <div
                    key={group.course.id}
                    className={`card overflow-hidden transition-all ${
                      isOpen ? 'border-primary-300 shadow-sm' : 'hover:border-surface-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedCourse(isOpen ? null : group.course.id)}
                      className="flex w-full items-center justify-between p-5 hover:bg-surface-50 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                          <BookOpen className="h-5 w-5" />
                        </span>
                        <div className="text-left min-w-0">
                          <h2 className="text-[15px] font-bold text-[#19283b] truncate">
                            {group.course.title}
                          </h2>
                          <p className="text-xs text-surface-500 mt-0.5">
                            {totalResources} recurso{totalResources !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {group.course.slug && (
                          <Link
                            to={academyRoutes.courseDetail(group.course.slug)}
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-semibold text-primary-600 hover:underline hidden sm:inline-flex"
                          >
                            Ir al curso →
                          </Link>
                        )}
                        <ChevronDown open={isOpen} />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-surface-100 bg-surface-50/40">
                        {Object.values(group.modules)
                          .sort((a, b) => ((a.module as Module).sort_order || 0) - ((b.module as Module).sort_order || 0))
                          .filter((mod) => Object.values(mod.lessons).some((l) => l.resources.length > 0))
                          .map((mod) => (
                            <ModuleSection key={mod.module.id} moduleData={mod} onPreview={setPreviewResource} />
                          ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
