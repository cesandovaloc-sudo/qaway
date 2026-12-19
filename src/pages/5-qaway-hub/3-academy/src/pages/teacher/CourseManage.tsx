import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useState, useEffect, useCallback, useMemo, type FormEvent, type ChangeEvent } from 'react'
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  GripVertical,
  Layers,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  Trash2,
  Users,
  Video,
  Youtube,
} from 'lucide-react'
import {
  buildModuleTree,
  flattenLessonsFromTree,
  getCourseBySlug,
  normalizeAssessmentSettings,
  updateCourse,
  createModule,
  updateModule,
  createLesson,
  updateLesson,
  deleteLesson,
  deleteModule,
} from '@/lib/services/courses'
import { getCategories } from '@/lib/services/categories'
import { useTeacherPreview } from '@/contexts/TeacherPreviewContext'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { logActivity } from '@/lib/services/activity'
import {
  MAX_RESOURCE_FILE_BYTES,
  createLinkResource,
  getLessonResources,
  uploadResource,
  deleteResource,
  detectResourceType,
  type StudentResource,
} from '@/lib/services/resources'
import { saveLessonTranscript, autoFetchTranscript } from '@/lib/services/transcript'
import { extractVideoId } from '@/lib/services/video'
import { supabase } from '@/lib/supabase'
import { academyRoutes } from '@/lib/routes'
import { getCurrencySymbol, resolveTenantCurrency } from '@/lib/currency'
import {
  blockInvalidDurationKey,
  formatDurationHours,
  parseDurationHours,
} from '@/lib/duration'
import QuizEditor from '@/components/teacher/QuizEditor'
import TaskEditor from '@/components/teacher/TaskEditor'
import VideoCheckpointsEditor from '@/components/teacher/VideoCheckpointsEditor'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademySelect from '@/components/common/AcademySelect'
import CourseCoverField from '@/components/common/CourseCoverField'
import AcademyViewModeToggle, { type AcademyViewMode } from '@/components/common/AcademyViewModeToggle'
import { useAcademyPermissions } from '@/hooks/useAcademyPermissions'
import type { Course, CourseAssessmentSettings, Module, Lesson, LessonItemType, Category } from '@/lib/types'

type ManageTab = 'content' | 'videos' | 'resources' | 'assessments' | 'students' | 'settings'
type LessonTab = 'video' | 'resources' | 'tasks' | 'quiz'

interface EnrolledStudentRow {
  id: string
  status: string
  enrolled_at: string | null
  student: {
    id: string
    full_name: string | null
    email: string | null
    avatar_url: string | null
  } | null
}

const COURSE_STATUS_META: Record<string, { label: string; badge: string }> = {
  published: { label: 'Publicado', badge: 'badge-success' },
  review: { label: 'En revisión', badge: 'badge-warning' },
  archived: { label: 'Archivado', badge: 'badge' },
  draft: { label: 'Borrador', badge: 'badge-warning' },
}

const LESSON_ITEM_TYPE_OPTIONS: Array<{ value: string; label: string; description: string }> = [
  {
    value: '',
    label: 'Detectar automáticamente',
    description: 'Según lo que agregues (video, tarea o quiz).',
  },
  {
    value: 'video',
    label: 'Video',
    description: 'Muestra el reproductor de video.',
  },
  {
    value: 'reading',
    label: 'Lectura',
    description: 'Carátula de lectura sin video.',
  },
  {
    value: 'task',
    label: 'Tarea',
    description: 'Carátula que lleva a la entrega.',
  },
  {
    value: 'quiz',
    label: 'Evaluación / Quiz',
    description: 'Carátula que lleva al quiz.',
  },
]

const MAX_TRANSCRIPT_CHARS = 50_000

function formatErrorMsg(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message
  if (
    err &&
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message?: unknown }).message === 'string' &&
    (err as { message: string }).message
  ) {
    return (err as { message: string }).message
  }
  const raw = String(err || '')
  return raw && raw !== '[object Object]' ? raw : fallback
}

function formatModuleDisplayTitle(title: string, orderNum: number): string {
  const clean = title.replace(/^m[óo]dulo\s+\d+\s*[:.-]\s*/i, '').trim()
  return `Módulo ${orderNum}: ${clean || title}`
}

function formatLessonDisplayTitle(title: string, orderNum: number): string {
  const clean = title.replace(/^lecci[óo]n\s+\d+\s*[:.-]\s*/i, '').trim()
  return `Lección ${orderNum}: ${clean || title}`
}

function buildSettingsFormFromCourse(data: Course) {
  return {
    title: data.title || '',
    slug: data.slug || '',
    short_description: data.short_description || '',
    description: data.description || '',
    category: data.category || '',
    level: data.level || 'Principiante',
    duration: parseDurationHours(data.duration),
    image_url: data.image_url || '',
    is_free: data.is_free ?? (!data.price || Number(data.price) === 0),
    price: data.is_free ? '' : data.price != null ? String(data.price) : '',
    featured: Boolean(data.featured),
    free_preview_lessons: data.free_preview_lessons ?? 1,
    status: data.status || 'draft',
    assessment_settings: normalizeAssessmentSettings(data.assessment_settings),
  }
}

interface UploadFormProps {
  courseId: string
  lessonId: string
  onUploaded: () => void
  onCancel: () => void
}

function UploadForm({ courseId, lessonId, onUploaded, onCancel }: UploadFormProps) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState('PDF')
  const [file, setFile] = useState<File | null>(null)
  const [linkUrl, setLinkUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const isLink = type === 'Enlace'

  function handleTypeChange(nextType: string) {
    setType(nextType)
    setError('')
    if (nextType === 'Enlace') setFile(null)
    else setLinkUrl('')
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > MAX_RESOURCE_FILE_BYTES) {
      setError('El archivo supera el límite máximo de 20 MB.')
      setFile(null)
      e.target.value = ''
      return
    }
    setError('')
    setFile(f)
    setType(detectResourceType(f.type, f.name))
    if (!title) {
      setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Escribe un título')
      return
    }
    if (isLink) {
      if (!/^https?:\/\//i.test(linkUrl.trim())) {
        setError('Escribe un enlace que empiece con http:// o https://')
        return
      }
    } else if (!file) {
      setError('Selecciona un archivo')
      return
    }

    setUploading(true)
    setError('')
    try {
      if (isLink) {
        await createLinkResource({
          courseId,
          lessonId,
          title: title.trim(),
          url: linkUrl.trim(),
          type,
        })
        setLinkUrl('')
      } else if (file) {
        await uploadResource({
          courseId,
          lessonId,
          file,
          title: title.trim(),
          type,
        })
        setFile(null)
      }
      setTitle('')
      onUploaded()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err) || 'Error al subir el recurso')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-lg border border-primary-200 bg-primary-50/50 p-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label-field text-[13px]">Título del recurso</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-sm"
            placeholder="Ej: Guía de ejercicios"
          />
        </div>
        <div>
          <label className="label-field text-[13px]">Tipo</label>
          <AcademySelect
            ariaLabel="Tipo de recurso"
            value={type}
            onChange={handleTypeChange}
            options={[
              { value: 'PDF', label: 'PDF' },
              { value: 'Excel', label: 'Excel' },
              { value: 'Word', label: 'Word' },
              { value: 'Video', label: 'Video' },
              { value: 'Enlace', label: 'Enlace' },
              { value: 'Ejercicio', label: 'Ejercicio' },
              { value: 'Plantilla', label: 'Plantilla' },
              { value: 'Archivo', label: 'Archivo' },
            ]}
          />
        </div>
        <div>
          {isLink ? (
            <>
              <label className="label-field text-[13px]">Enlace externo</label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="input-field text-sm"
                placeholder="https://..."
              />
            </>
          ) : (
            <>
              <label className="label-field text-[13px]">Archivo (máx. 20 MB)</label>
              <input
                type="file"
                onChange={handleFileChange}
                className="acad-file-input"
              />
            </>
          )}
        </div>
      </div>

      {error && <p className="text-[13px] text-red-600">{error}</p>}

      <div className="flex items-center gap-2 pt-1">
        <button type="submit" disabled={uploading} className="btn-primary btn-sm">
          {uploading ? 'Guardando...' : isLink ? 'Agregar enlace' : 'Subir recurso'}
        </button>
        <button
          type="button"
          disabled={uploading}
          onClick={() => {
            setError('')
            onCancel()
          }}
          className="btn-secondary btn-sm"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}

export default function CourseManage() {
  const { slug } = useParams<{ slug: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const isAdminRoute = location.pathname.includes('/admin/')
  const backRoute = isAdminRoute ? academyRoutes.adminCourses() : academyRoutes.teacherCourses()
  const backLabel = isAdminRoute ? 'Gestión de Cursos' : 'Cursos Docentes'
  const { setCourseData } = useTeacherPreview()
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const { can } = useAcademyPermissions()
  const canManagePricing = can('manage_pricing')
  const [course, setCourse] = useState<Course | null>(null)
  const [currencyCode, setCurrencyCode] = useState('PEN')
  const [coverImgError, setCoverImgError] = useState(false)
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({})
  const [categories, setCategories] = useState<Category[]>([])
  const [resources, setResources] = useState<Record<string, StudentResource[]>>({})
  const [uploadOpenFor, setUploadOpenFor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<ManageTab>('content')
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null)
  const [lessonTab, setLessonTab] = useState<LessonTab>('video')
  const [lessonOrderInput, setLessonOrderInput] = useState<string>('')
  const [lessonMenuOpen, setLessonMenuOpen] = useState(false)
  const [moduleMenuId, setModuleMenuId] = useState<string | null>(null)
  const [expandedResources, setExpandedResources] = useState<Record<string, boolean>>({})
  const [expandedVideoLessons, setExpandedVideoLessons] = useState<Record<string, boolean>>({})
  const [expandedResourceLessons, setExpandedResourceLessons] = useState<Record<string, boolean>>({})
  const [expandedAssessmentLessons, setExpandedAssessmentLessons] = useState<Record<string, boolean>>({})
  const [videoSectionCollapsed, setVideoSectionCollapsed] = useState<Record<string, boolean>>({})
  const [dragModuleId, setDragModuleId] = useState<string | null>(null)
  const [dragLesson, setDragLesson] = useState<{ moduleId: string; lessonId: string } | null>(null)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [statusUpdating, setStatusUpdating] = useState(false)

  // Students lazy tab state
  const [students, setStudents] = useState<EnrolledStudentRow[]>([])
  const [studentsLoaded, setStudentsLoaded] = useState(false)
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentsSearch, setStudentsSearch] = useState('')
  const [studentsViewMode, setStudentsViewMode] = useState<AcademyViewMode>('table')

  // Settings tab state
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    slug: '',
    short_description: '',
    description: '',
    category: '',
    level: 'Principiante',
    duration: '',
    image_url: '',
    is_free: true,
    price: '',
    featured: false,
    free_preview_lessons: 1,
    status: 'draft',
    assessment_settings: normalizeAssessmentSettings(null),
  })
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsView, setSettingsView] = useState<1 | 2>(1)

  // Module & submodule creation / rename state
  const [creatingModule, setCreatingModule] = useState(false)
  const [moduleTitle, setModuleTitle] = useState('')
  const [moduleDescription, setModuleDescription] = useState('')
  const [moduleSaving, setModuleSaving] = useState(false)
  const [creatingSubmoduleFor, setCreatingSubmoduleFor] = useState<string | null>(null)
  const [submoduleTitle, setSubmoduleTitle] = useState('')
  const [submoduleSaving, setSubmoduleSaving] = useState(false)
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null)
  const [editModuleTitle, setEditModuleTitle] = useState('')
  const [editModuleSaving, setEditModuleSaving] = useState(false)

  // Lesson creation state
  const [creatingLessonFor, setCreatingLessonFor] = useState<string | null>(null)
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonSaving, setLessonSaving] = useState(false)

  // Inline editing state
  const [editingLesson, setEditingLesson] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editVideoUrl, setEditVideoUrl] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [transcriptModal, setTranscriptModal] = useState<{
    lessonId: string
    lessonTitle: string
    text: string
  } | null>(null)
  const [savingTranscript, setSavingTranscript] = useState(false)

  const [dialogLoading, setDialogLoading] = useState(false)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    title: string
    message: string
    variant: 'primary' | 'danger' | 'info'
    confirmLabel?: string
    hideCancel?: boolean
    onConfirm?: () => Promise<void> | void
  }>({ open: false, title: '', message: '', variant: 'primary' })

  function showAlert(title: string, message: string, variant: 'primary' | 'danger' | 'info' = 'danger') {
    setDialogState({
      open: true,
      title,
      message,
      variant,
      confirmLabel: 'Entendido',
      hideCancel: true,
    })
  }

  function patchLessonTranscriptInState(
    lessonId: string,
    status: 'auto' | 'manual',
    transcriptText?: string
  ) {
    setCourse((prev) => {
      if (!prev?.modules) return prev
      return {
        ...prev,
        modules: prev.modules.map((m) => ({
          ...m,
          lessons: (m.lessons || []).map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  transcript_status: status,
                  ...(transcriptText !== undefined ? { transcript: transcriptText } : {}),
                }
              : l
          ),
        })),
      }
    })
  }

  async function handleSaveTranscriptModal(e: FormEvent) {
    e.preventDefault()
    if (!transcriptModal) return
    const cleanText = transcriptModal.text.trim()
    if (!cleanText) {
      showAlert('Texto requerido', 'Pega la transcripción del video antes de guardar.', 'primary')
      return
    }
    if (cleanText.length > MAX_TRANSCRIPT_CHARS) {
      showAlert(
        'Límite excedido',
        `La transcripción no puede superar ${MAX_TRANSCRIPT_CHARS.toLocaleString('es-PE')} caracteres.`,
        'danger'
      )
      return
    }
    setSavingTranscript(true)
    try {
      await saveLessonTranscript(transcriptModal.lessonId, cleanText, 'manual')
      patchLessonTranscriptInState(transcriptModal.lessonId, 'manual', cleanText)
      setTranscriptModal(null)
      showAlert('Transcripción guardada', 'Transcripción guardada correctamente', 'info')
    } catch (err) {
      showAlert('Error al guardar', formatErrorMsg(err, 'No se pudo guardar la transcripción.'))
    } finally {
      setSavingTranscript(false)
    }
  }

  async function handleDialogConfirm() {
    if (!dialogState.onConfirm) {
      setDialogState((prev) => ({ ...prev, open: false }))
      return
    }
    setDialogLoading(true)
    try {
      await dialogState.onConfirm()
    } finally {
      setDialogLoading(false)
    }
  }

  const syncSettingsFromCourse = useCallback((data: Course) => {
    setSettingsForm(buildSettingsFormFromCourse(data))
  }, [])

  function handleCancelSettings() {
    if (!course) return
    setSettingsForm(buildSettingsFormFromCourse(course))
    showAlert('Cambios descartados', 'Se restauró la última información guardada del curso.', 'info')
  }

  const loadAllResources = useCallback(async (courseData: Course) => {
    const resourceMap: Record<string, StudentResource[]> = {}
    const promises: Promise<void>[] = []
    for (const mod of courseData.modules || []) {
      for (const lesson of mod.lessons || []) {
        promises.push(
          getLessonResources(lesson.id).then((r) => {
            resourceMap[lesson.id] = r || []
          })
        )
      }
    }
    await Promise.all(promises)
    setResources(resourceMap)
  }, [])

  const loadCourse = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getCourseBySlug(slug as string)
      if (!data) {
        setError('Curso no encontrado')
        setLoading(false)
        return
      }
      setCourse(data)
      setCourseData(data)
      syncSettingsFromCourse(data)
      await loadAllResources(data)
    } catch (err) {
      setError(formatErrorMsg(err, 'Error al cargar el curso'))
    } finally {
      setLoading(false)
    }
  }, [slug, setCourseData, syncSettingsFromCourse, loadAllResources])

  useEffect(() => {
    if (!slug) return
    loadCourse()
  }, [slug, loadCourse])

  const effectiveTenantId = course?.tenant_id || tenantId
  useEffect(() => {
    if (!effectiveTenantId) {
      setCurrencyCode('PEN')
      return
    }
    let active = true
    supabase
      .from('core_tenants')
      .select('payment_settings')
      .eq('id', effectiveTenantId)
      .maybeSingle()
      .then(
        ({ data }) => {
          if (!active) return
          const settings = (data as { payment_settings?: Record<string, unknown> | null } | null)
            ?.payment_settings
          setCurrencyCode(resolveTenantCurrency(settings))
        },
        () => {
          if (active) setCurrencyCode('PEN')
        },
      )
    return () => {
      active = false
    }
  }, [effectiveTenantId])

  useEffect(() => {
    getCategories({ activeOnly: true })
      .then((data) => setCategories(data || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!lessonMenuOpen && !moduleMenuId && !showMoreMenu) return

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null
      if (target && target.closest('[data-acad-menu]')) return
      setLessonMenuOpen(false)
      setModuleMenuId(null)
      setShowMoreMenu(false)
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setLessonMenuOpen(false)
        setModuleMenuId(null)
        setShowMoreMenu(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [lessonMenuOpen, moduleMenuId, showMoreMenu])

  useEffect(() => {
    if (activeTab !== 'students' || studentsLoaded || !course?.id) return
    let cancelled = false
    setStudentsLoading(true)
    ;(async () => {
      try {
        const { data, error: enrErr } = await supabase
          .from('acad_enrollments')
          .select('id, status, enrolled_at, student:core_users(id, full_name, email, avatar_url)')
          .eq('course_id', course.id)
          .order('enrolled_at', { ascending: false })
          .limit(200)
        if (!cancelled && !enrErr && data) {
          setStudents(
            data.map((row: any) => ({
              id: row.id,
              status: row.status,
              enrolled_at: row.enrolled_at,
              student: Array.isArray(row.student) ? row.student[0] : row.student,
            }))
          )
        }
      } finally {
        if (!cancelled) {
          setStudentsLoaded(true)
          setStudentsLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [activeTab, studentsLoaded, course?.id])

  async function handleUploaded() {
    setUploadOpenFor(null)
    if (!course) return
    await loadAllResources(course)
  }

  function handleDeleteResource(resourceId: string, fileUrl: string | null) {
    setDialogState({
      open: true,
      title: 'Eliminar recurso',
      message: '¿Eliminar este recurso?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        try {
          await deleteResource(resourceId, fileUrl)
          await handleUploaded()
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert('Error al eliminar', 'Error al eliminar: ' + (err instanceof Error ? err.message : String(err)))
        }
      },
    })
  }

  function handleConfirmLeaveTeacherView(targetUrl: string, label: string) {
    setDialogState({
      open: true,
      title: 'Salir de vista Docente',
      message: `¿Deseas abrir «${label}»? Saldrás temporalmente del panel de Docente para ver la vista de Estudiante.`,
      variant: 'info',
      confirmLabel: 'Continuar',
      hideCancel: false,
      onConfirm: () => {
        setDialogState((prev) => ({ ...prev, open: false }))
        navigate(targetUrl)
      },
    })
  }

  function handleChangeCourseStatus(nextStatus: 'published' | 'draft' | 'archived') {
    if (!course) return
    const isPublishing = nextStatus === 'published'
    const isArchiving = nextStatus === 'archived'
    setShowMoreMenu(false)
    setDialogState({
      open: true,
      title: isPublishing
        ? 'Publicar curso'
        : isArchiving
          ? 'Archivar curso'
          : 'Pasar curso a borrador',
      message: isPublishing
        ? `¿Publicar "${course.title}"? Quedará visible en el catálogo para los estudiantes.`
        : isArchiving
          ? `¿Archivar "${course.title}"? Dejará de mostrarse en el catálogo activo.`
          : `¿Pasar "${course.title}" a borrador? Dejará de estar visible para nuevos estudiantes.`,
      variant: isArchiving ? 'danger' : 'primary',
      confirmLabel: isPublishing ? 'Publicar curso' : isArchiving ? 'Archivar' : 'Pasar a borrador',
      hideCancel: false,
      onConfirm: async () => {
        setStatusUpdating(true)
        try {
          await updateCourse(course.id, { status: nextStatus })
          if (user?.id) {
            const statusLabel = COURSE_STATUS_META[nextStatus]?.label || nextStatus
            void logActivity(
              user.id,
              `Estado del curso actualizado a ${statusLabel}: ${course.title}`,
              'course',
              course.id,
              { status: nextStatus },
              course.tenant_id ?? tenantId ?? null,
            ).catch(() => {})
          }
          setCourse((prev) => (prev ? { ...prev, status: nextStatus } : prev))
          setSettingsForm((prev) => ({ ...prev, status: nextStatus }))
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert(
            'Error al actualizar estado',
            'No se pudo cambiar el estado: ' + (err instanceof Error ? err.message : String(err))
          )
        } finally {
          setStatusUpdating(false)
        }
      },
    })
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!course || !settingsForm.title.trim()) return
    const nextSlug = settingsForm.slug.trim() || course.slug
    const parsedPrice = settingsForm.is_free
      ? null
      : settingsForm.price.trim()
        ? parseFloat(settingsForm.price.replace(/[^0-9.]/g, ''))
        : null
    const finalPrice = parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null
    const finalIsFree = settingsForm.is_free || finalPrice === null
    setSavingSettings(true)
    try {
      const payload: Record<string, unknown> = {
        title: settingsForm.title.trim(),
        slug: nextSlug,
        short_description: settingsForm.short_description.trim() || null,
        description: settingsForm.description.trim() || null,
        category: settingsForm.category.trim() || null,
        level: settingsForm.level || null,
        duration: formatDurationHours(settingsForm.duration) || null,
        image_url: settingsForm.image_url.trim() || null,
        featured: Boolean(settingsForm.featured),
        free_preview_lessons: Math.max(
          0,
          Math.min(99, parseInt(String(settingsForm.free_preview_lessons), 10) || 0)
        ),
        status: settingsForm.status || 'draft',
        assessment_settings: settingsForm.assessment_settings,
      }
      if (canManagePricing) {
        payload.is_free = finalIsFree
        payload.price = finalIsFree ? null : finalPrice
      }
      await updateCourse(course.id, payload)
      setCourse((prev) => (prev ? { ...prev, ...payload } : prev))
      setCoverImgError(false)
      showAlert('Cambios guardados', 'La información del curso se actualizó correctamente.', 'info')
      if (nextSlug !== course.slug) {
        navigate(
          isAdminRoute
            ? academyRoutes.adminCourseEdit(nextSlug)
            : academyRoutes.teacherCourseManage(nextSlug),
          { replace: true }
        )
      }
    } catch (err) {
      showAlert('Error al guardar', 'No se pudo actualizar: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSavingSettings(false)
    }
  }

  /* ─── Module & Submodule CRUD ─── */
  async function handleCreateModule(e: FormEvent) {
    e.preventDefault()
    if (!moduleTitle.trim() || !course) return
    setModuleSaving(true)
    try {
      await createModule(course.id, moduleTitle.trim(), moduleDescription.trim(), null)
      setModuleTitle('')
      setModuleDescription('')
      setCreatingModule(false)
      await loadCourse()
    } catch (err) {
      showAlert('Error al crear módulo', 'Error al crear módulo: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setModuleSaving(false)
    }
  }

  async function handleCreateSubmodule(parentId: string) {
    if (!submoduleTitle.trim() || !course) return
    setSubmoduleSaving(true)
    try {
      await createModule(course.id, submoduleTitle.trim(), '', parentId)
      setSubmoduleTitle('')
      setCreatingSubmoduleFor(null)
      await loadCourse()
    } catch (err) {
      showAlert('Error al crear submódulo', 'Error al crear submódulo: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSubmoduleSaving(false)
    }
  }

  async function handleRenameModule(moduleId: string) {
    if (!editModuleTitle.trim()) return
    setEditModuleSaving(true)
    try {
      await updateModule(moduleId, { title: editModuleTitle.trim() })
      setEditingModuleId(null)
      setEditModuleTitle('')
      await loadCourse()
    } catch (err) {
      showAlert('Error al renombrar', 'No se pudo renombrar: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setEditModuleSaving(false)
    }
  }

  /* ─── Lesson CRUD ─── */
  async function handleCreateLesson(moduleId: string) {
    if (!lessonTitle.trim()) return
    setLessonSaving(true)
    try {
      await createLesson(moduleId, lessonTitle.trim())
      setLessonTitle('')
      setCreatingLessonFor(null)
      await loadCourse()
    } catch (err) {
      showAlert('Error al crear lección', 'Error al crear lección: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setLessonSaving(false)
    }
  }

  async function handleUpdateLesson(lessonId: string) {
    if (!editTitle.trim()) return
    setEditSaving(true)
    try {
      await updateLesson(lessonId, {
        title: editTitle.trim(),
        video_url: editVideoUrl.trim() || null,
      })
      setEditingLesson(null)
      await loadCourse()
    } catch (err) {
      showAlert(
        'Error al actualizar lección',
        'Error al actualizar lección: ' + (err instanceof Error ? err.message : String(err))
      )
    } finally {
      setEditSaving(false)
    }
  }

  async function handleUpdateLessonStatus(lessonId: string, status: string) {
    try {
      await updateLesson(lessonId, { status })
      await loadCourse()
    } catch (err) {
      showAlert(
        'Error al cambiar estado',
        'Error al cambiar estado: ' + (err instanceof Error ? err.message : String(err))
      )
    }
  }

  async function handleUpdateLessonItemType(lessonId: string, itemType: LessonItemType | null) {
    try {
      await updateLesson(lessonId, { item_type: itemType })
      await loadCourse()
    } catch (err) {
      showAlert(
        'Error al cambiar tipo de lección',
        'Error al cambiar tipo de lección: ' + (err instanceof Error ? err.message : String(err))
      )
    }
  }

  async function handleUpdateLessonSortOrder(lessonId: string, currentOrder: number, rawValue: string) {
    const parsed = parseInt(rawValue, 10)
    if (Number.isNaN(parsed) || parsed < 0) {
      setLessonOrderInput(String(currentOrder))
      return
    }
    if (parsed === currentOrder) return
    try {
      await updateLesson(lessonId, { sort_order: parsed })
      await loadCourse()
    } catch (err) {
      setLessonOrderInput(String(currentOrder))
      showAlert(
        'Error al actualizar orden',
        'Error al actualizar orden: ' + (err instanceof Error ? err.message : String(err))
      )
    }
  }

  function startEditingLesson(lesson: Lesson) {
    setEditSaving(false)
    setEditingLesson(lesson.id)
    setEditTitle(lesson.title)
    setEditVideoUrl(lesson.video_url || '')
  }

  function handleDeleteLesson(lessonId: string) {
    setDialogState({
      open: true,
      title: 'Eliminar lección',
      message: '¿Eliminar esta lección permanentemente?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        try {
          await deleteLesson(lessonId)
          await loadCourse()
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert(
            'Error al eliminar lección',
            'Error al eliminar lección: ' + (err instanceof Error ? err.message : String(err))
          )
        }
      },
    })
  }

  function handleDeleteModule(moduleId: string, isSubmodule = false) {
    setDialogState({
      open: true,
      title: isSubmodule ? 'Eliminar submódulo' : 'Eliminar módulo',
      message: isSubmodule
        ? '¿Eliminar este submódulo y todas sus lecciones?'
        : '¿Eliminar este módulo, sus submódulos y todas sus lecciones?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        try {
          await deleteModule(moduleId)
          await loadCourse()
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert(
            isSubmodule ? 'Error al eliminar submódulo' : 'Error al eliminar módulo',
            (isSubmodule ? 'Error al eliminar submódulo: ' : 'Error al eliminar módulo: ') +
              (err instanceof Error ? err.message : String(err))
          )
        }
      },
    })
  }

  async function handleDropModule(targetModuleId: string, parentId: string | null = null) {
    if (!dragModuleId || dragModuleId === targetModuleId || !course?.modules) {
      setDragModuleId(null)
      return
    }
    const allMods = course.modules
    const dragMod = allMods.find((m) => m.id === dragModuleId)
    const targetMod = allMods.find((m) => m.id === targetModuleId)
    const dragParent = dragMod?.parent_id ?? null
    const targetParent = targetMod?.parent_id ?? parentId ?? null
    if (!dragMod || !targetMod || dragParent !== targetParent) {
      setDragModuleId(null)
      return
    }

    const siblings = allMods
      .filter((m) => (m.parent_id ?? null) === targetParent)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    const fromIdx = siblings.findIndex((m) => m.id === dragModuleId)
    const toIdx = siblings.findIndex((m) => m.id === targetModuleId)
    setDragModuleId(null)
    if (fromIdx < 0 || toIdx < 0) return

    const [moved] = siblings.splice(fromIdx, 1)
    siblings.splice(toIdx, 0, moved)
    const reorderedMap = new Map(siblings.map((m, idx) => [m.id, idx + 1]))

    setCourse((prev) =>
      prev
        ? {
            ...prev,
            modules: (prev.modules || []).map((m) =>
              reorderedMap.has(m.id) ? { ...m, sort_order: reorderedMap.get(m.id)! } : m
            ),
          }
        : prev
    )
    try {
      await Promise.all(siblings.map((m, idx) => updateModule(m.id, { sort_order: idx + 1 })))
    } catch (err) {
      showAlert(
        'Error al reordenar módulos',
        err instanceof Error ? err.message : 'No se pudo guardar el nuevo orden.'
      )
      await loadCourse()
    }
  }

  async function handleDropLesson(targetModuleId: string, targetLessonId: string | null) {
    if (!dragLesson || !course?.modules) {
      setDragLesson(null)
      return
    }
    if (dragLesson.moduleId === targetModuleId && dragLesson.lessonId === targetLessonId) {
      setDragLesson(null)
      return
    }

    const sourceMod = course.modules.find((m) => m.id === dragLesson.moduleId)
    const targetMod = course.modules.find((m) => m.id === targetModuleId)
    if (!sourceMod || !targetMod) {
      setDragLesson(null)
      return
    }

    const sameModule = dragLesson.moduleId === targetModuleId
    const sourceList = [...(sourceMod.lessons || [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    const fromIdx = sourceList.findIndex((l) => l.id === dragLesson.lessonId)
    if (fromIdx < 0) {
      setDragLesson(null)
      return
    }

    const [movedLesson] = sourceList.splice(fromIdx, 1)
    const targetList = sameModule
      ? sourceList
      : [...(targetMod.lessons || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))

    let toIdx = targetList.length
    if (targetLessonId) {
      const idx = targetList.findIndex((l) => l.id === targetLessonId)
      if (idx >= 0) toIdx = idx
    }
    targetList.splice(toIdx, 0, { ...movedLesson, module_id: targetModuleId })

    const updatedTarget = targetList.map((l, idx) => ({
      ...l,
      module_id: targetModuleId,
      sort_order: idx + 1,
    }))
    const updatedSource = sameModule
      ? updatedTarget
      : sourceList.map((l, idx) => ({ ...l, sort_order: idx + 1 }))

    setDragLesson(null)
    setCourse((prev) =>
      prev
        ? {
            ...prev,
            modules: (prev.modules || []).map((m) => {
              if (m.id === targetModuleId) return { ...m, lessons: updatedTarget }
              if (!sameModule && m.id === dragLesson.moduleId) return { ...m, lessons: updatedSource }
              return m
            }),
          }
        : prev
    )

    try {
      const updates: Promise<unknown>[] = updatedTarget.map((l, idx) =>
        updateLesson(l.id, { module_id: targetModuleId, sort_order: idx + 1 })
      )
      if (!sameModule) {
        updates.push(
          ...updatedSource.map((l, idx) => updateLesson(l.id, { sort_order: idx + 1 }))
        )
      }
      await Promise.all(updates)
    } catch (err) {
      showAlert(
        'Error al reordenar lecciones',
        err instanceof Error ? err.message : 'No se pudo guardar el nuevo orden.'
      )
      await loadCourse()
    }
  }

  const moduleTree = useMemo(() => buildModuleTree(course?.modules || []), [course?.modules])

  const allLessons = useMemo(
    () =>
      flattenLessonsFromTree(moduleTree).map((item) => ({
        ...item.lesson,
        moduleId: item.moduleId,
        parentModuleId: item.parentModuleId,
        parentModuleTitle: item.parentModuleTitle,
        submoduleTitle: item.submoduleTitle,
        label: item.label,
        moduleTitle: item.submoduleTitle
          ? `${item.parentModuleTitle} / ${item.submoduleTitle}`
          : item.parentModuleTitle,
        lIdx: item.lessonIndexInNode,
      })),
    [moduleTree]
  )

  const selectedLessonEntry = useMemo(() => {
    if (allLessons.length === 0) return null
    const found = selectedLessonId
      ? allLessons.find((item) => item.id === selectedLessonId)
      : null
    const chosen = found || allLessons[0]
    return { lesson: chosen, lIdx: chosen.lIdx, label: chosen.label }
  }, [allLessons, selectedLessonId])

  useEffect(() => {
    if (selectedLessonEntry) {
      setLessonOrderInput(String(selectedLessonEntry.lesson.sort_order ?? 0))
    } else {
      setLessonOrderInput('')
    }
  }, [selectedLessonEntry?.lesson.id, selectedLessonEntry?.lesson.sort_order])

  const allResourcesFlat = useMemo(() => {
    const items: Array<StudentResource & { lessonTitle: string }> = []
    for (const l of allLessons) {
      for (const r of resources[l.id] || []) {
        items.push({ ...r, lessonTitle: l.title })
      }
    }
    return items
  }, [allLessons, resources])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="card p-10 text-center">
        <p className="text-red-500">{error || 'Curso no encontrado'}</p>
        <Link to={backRoute} className="btn-primary mt-4 inline-block">
          Volver a {backLabel}
        </Link>
      </div>
    )
  }

  const modulesCount = moduleTree.length
  const lessonsCount = allLessons.length
  const resourcesCount = allResourcesFlat.length
  const statusMeta = COURSE_STATUS_META[course.status || 'draft'] || COURSE_STATUS_META.draft
  const isPublished = course.status === 'published'

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="acad-breadcrumb" aria-label="Ruta de navegación">
        <Link
          to={backRoute}
          className="acad-breadcrumb-back"
          aria-label={`Volver a ${backLabel}`}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Link to={backRoute}>
          {backLabel}
        </Link>
        <span>/</span>
        <span className="acad-breadcrumb-current">{course.title}</span>
      </nav>

      {/* Tarjeta resumen superior (patrón ficha TeacherDetail) */}
      <div className="card p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex aspect-video w-28 sm:w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-50 text-primary-600 border border-surface-200">
              {course.image_url && !coverImgError ? (
                <img
                  src={course.image_url}
                  alt={course.title}
                  onError={() => setCoverImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <BookOpen className="h-7 w-7" />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="section-title truncate">{course.title}</h1>
                <span className={statusMeta.badge}>{statusMeta.label}</span>
              </div>
              <p className="section-subtitle truncate">
                Gestiona el contenido, recursos, evaluaciones y configuración de tu curso.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 content-meta pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                  {lessonsCount} {lessonsCount === 1 ? 'lección' : 'lecciones'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-surface-400" />
                  {modulesCount} {modulesCount === 1 ? 'módulo' : 'módulos'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FolderOpen className="h-3.5 w-3.5 text-surface-400" />
                  {resourcesCount} {resourcesCount === 1 ? 'recurso' : 'recursos'}
                </span>
                {course.created_at && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-surface-400" />
                    Creado {new Date(course.created_at).toLocaleDateString('es-PE')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleConfirmLeaveTeacherView(academyRoutes.courseDetail(course.slug), 'Vista previa del curso')
              }
              className="btn-secondary text-[13px] cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              Vista previa
            </button>

            <button
              type="button"
              disabled={statusUpdating}
              onClick={() => handleChangeCourseStatus(isPublished ? 'draft' : 'published')}
              className={isPublished ? 'btn-secondary text-[13px]' : 'btn-primary text-[13px]'}
            >
              <Send className="h-4 w-4" />
              {isPublished ? 'Pasar a borrador' : 'Publicar curso'}
            </button>

            <div className="relative" data-acad-menu>
              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-surface-300 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-surface-900 cursor-pointer"
                aria-label="Más acciones del curso"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {showMoreMenu && (
                <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg z-30">
                  {activeTab !== 'settings' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false)
                        setActiveTab('settings')
                        setSettingsView(1)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar información
                    </button>
                  )}
                  {course.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleChangeCourseStatus('archived')}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Archivar curso
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pestañas transversales (patrón TeacherDetail) */}
      <div className="acad-tabs">
        {[
          { id: 'content' as const, label: 'Contenido', Icon: Layers },
          { id: 'videos' as const, label: 'Videos y Transcripciones', Icon: Video },
          { id: 'resources' as const, label: `Recursos (${resourcesCount})`, Icon: FileText },
          { id: 'assessments' as const, label: 'Tareas y Evaluaciones', Icon: ClipboardCheck },
          { id: 'students' as const, label: 'Alumnos', Icon: Users },
          { id: 'settings' as const, label: 'Configuración', Icon: Settings },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`acad-tab ${active ? 'is-active' : ''}`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: CONTENIDO (3 columnas: Estructura + Editor + Configuración de la lección) */}
      {activeTab === 'content' && (
        <div className="acad-lesson-grid">
          {/* Panel izquierdo: Árbol de módulos y lecciones */}
          <aside className="card flex flex-col flex-1 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-surface-200 px-4 py-3.5 bg-surface-100">
              <h2 className="card-title">Contenido del curso</h2>
              <button
                type="button"
                onClick={() => setCreatingModule((prev) => !prev)}
                className="btn-secondary btn-sm cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Módulo
              </button>
            </div>

            <div className="p-3 space-y-2.5">
              {creatingModule && (
                <form
                  onSubmit={handleCreateModule}
                  className="rounded-[10px] border border-primary-200 bg-primary-50/30 p-3 space-y-2.5"
                >
                  <input
                    type="text"
                    value={moduleTitle}
                    onChange={(e) => setModuleTitle(e.target.value)}
                    placeholder="Título del módulo..."
                    className="input-field text-[13px]"
                    autoFocus
                    required
                  />
                  <input
                    type="text"
                    value={moduleDescription}
                    onChange={(e) => setModuleDescription(e.target.value)}
                    placeholder="Descripción (opcional)"
                    className="input-field text-[13px]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={moduleSaving}
                      className="btn-primary btn-sm"
                    >
                      {moduleSaving ? 'Creando...' : 'Crear módulo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingModule(false)
                        setModuleTitle('')
                        setModuleDescription('')
                      }}
                      className="btn-secondary btn-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {moduleTree.length === 0 && !creatingModule && (
                <div className="rounded-[10px] border border-dashed border-surface-200 p-6 text-center text-[13px] text-surface-400">
                  Aún no hay módulos. Pulsa <strong>+ Módulo</strong> para comenzar.
                </div>
              )}

              {moduleTree.map((mod: Module, modIdx: number) => {
                const isCollapsed = Boolean(collapsedModules[mod.id])
                const modLessons = mod.lessons || []
                const submodules = mod.submodules || []
                const cleanModTitle = formatModuleDisplayTitle(mod.title, modIdx + 1)

                const renderLessonItem = (ownerId: string, lesson: Lesson, lIdx: number) => {
                  const isSelected = selectedLessonEntry?.lesson.id === lesson.id
                  return (
                    <div
                      key={lesson.id}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation()
                        setDragLesson({ moduleId: ownerId, lessonId: lesson.id })
                      }}
                      onDragOver={(e) => {
                        if (dragLesson && dragLesson.lessonId !== lesson.id) {
                          e.preventDefault()
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        void handleDropLesson(ownerId, lesson.id)
                      }}
                      onDragEnd={() => setDragLesson(null)}
                      onClick={() => {
                        setSelectedLessonId(lesson.id)
                        setEditingLesson(null)
                        setLessonMenuOpen(false)
                      }}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-primary-50 border border-primary-200 text-primary-700'
                          : 'border border-transparent text-surface-700 hover:bg-surface-50'
                      } ${dragLesson?.lessonId === lesson.id ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="h-3.5 w-3.5 shrink-0 text-surface-300 cursor-grab active:cursor-grabbing" />
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                            isSelected
                              ? 'bg-primary-600 text-white'
                              : 'bg-primary-50 text-primary-600'
                          }`}
                        >
                          <Play className="h-3 w-3" />
                        </span>
                        <span className="text-[13px] font-bold truncate">
                          {formatLessonDisplayTitle(lesson.title, lIdx + 1)}
                        </span>
                      </div>
                    </div>
                  )
                }

                const renderCreateLessonForm = (ownerId: string) => (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleCreateLesson(ownerId)
                    }}
                    className="p-2 space-y-2 rounded-lg border border-primary-200 bg-primary-50/30"
                  >
                    <input
                      type="text"
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="Título de la lección..."
                      className="input-field text-[13px]"
                      autoFocus
                      required
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={lessonSaving}
                        className="btn-primary btn-sm"
                      >
                        {lessonSaving ? '...' : 'Crear'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreatingLessonFor(null)
                          setLessonTitle('')
                        }}
                        className="btn-secondary btn-sm"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )

                return (
                  <div
                    key={mod.id}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation()
                      setDragModuleId(mod.id)
                    }}
                    onDragOver={(e) => {
                      if (dragModuleId && dragModuleId !== mod.id) {
                        const dragMod = (course.modules || []).find((m) => m.id === dragModuleId)
                        if (dragMod && !dragMod.parent_id) e.preventDefault()
                      } else if (dragLesson) {
                        e.preventDefault()
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragModuleId) void handleDropModule(mod.id, null)
                      else if (dragLesson) void handleDropLesson(mod.id, null)
                    }}
                    onDragEnd={() => setDragModuleId(null)}
                    className={`rounded-[10px] border border-surface-200 bg-white overflow-hidden transition-shadow ${
                      dragModuleId === mod.id ? 'opacity-60 ring-2 ring-primary-400/50' : ''
                    }`}
                  >
                    <div className="relative flex items-center justify-between gap-2 bg-primary-50 px-3 py-2.5 border-b border-primary-100">
                      {editingModuleId === mod.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            void handleRenameModule(mod.id)
                          }}
                          className="flex flex-1 items-center gap-2 min-w-0"
                        >
                          <input
                            type="text"
                            value={editModuleTitle}
                            onChange={(e) => setEditModuleTitle(e.target.value)}
                            className="input-field text-[13px] py-1"
                            autoFocus
                            required
                          />
                          <button type="submit" disabled={editModuleSaving} className="btn-primary btn-sm">
                            {editModuleSaving ? '...' : 'Guardar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingModuleId(null)
                              setEditModuleTitle('')
                            }}
                            className="btn-secondary btn-sm"
                          >
                            Cancelar
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                            }
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className="inline-flex cursor-grab active:cursor-grabbing text-surface-400 hover:text-primary-600"
                              data-tooltip="Arrastra para reordenar módulo"
                            >
                              <GripVertical className="h-3.5 w-3.5 shrink-0" />
                            </span>
                            {isCollapsed ? (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-surface-500" />
                            ) : (
                              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-surface-500" />
                            )}
                            <FolderOpen className="h-4 w-4 shrink-0 text-primary-600" />
                            <span className="text-[13px] font-semibold text-surface-900 truncate">
                              {cleanModTitle}
                            </span>
                          </button>

                          <div className="relative shrink-0" data-acad-menu>
                            <button
                              type="button"
                              onClick={() => setModuleMenuId((prev) => (prev === mod.id ? null : mod.id))}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-500 hover:bg-white/80 hover:text-surface-900 cursor-pointer"
                              aria-label="Opciones del módulo"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                            {moduleMenuId === mod.id && (
                              <div className="absolute right-0 mt-1 w-48 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg z-30">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModuleMenuId(null)
                                    setCollapsedModules((prev) => ({ ...prev, [mod.id]: false }))
                                    setCreatingSubmoduleFor(mod.id)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                                >
                                  <Layers className="h-3.5 w-3.5 text-primary-600" />
                                  Añadir submódulo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModuleMenuId(null)
                                    setCollapsedModules((prev) => ({ ...prev, [mod.id]: false }))
                                    setCreatingLessonFor(mod.id)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5 text-primary-600" />
                                  Añadir lección
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModuleMenuId(null)
                                    setEditingModuleId(mod.id)
                                    setEditModuleTitle(mod.title)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Renombrar módulo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModuleMenuId(null)
                                    handleDeleteModule(mod.id, false)
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Eliminar módulo
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {!isCollapsed && (
                      <div className="p-2 space-y-2">
                        {modLessons.length > 0 && (
                          <div className="space-y-1">
                            {modLessons.map((lesson: Lesson, lIdx: number) =>
                              renderLessonItem(mod.id, lesson, lIdx)
                            )}
                          </div>
                        )}

                        {submodules.map((sub: Module, subIdx: number) => {
                          const isSubCollapsed = Boolean(collapsedModules[sub.id])
                          const subLessons = sub.lessons || []
                          return (
                            <div
                              key={sub.id}
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation()
                                setDragModuleId(sub.id)
                              }}
                              onDragOver={(e) => {
                                if (dragModuleId && dragModuleId !== sub.id) {
                                  const dragMod = (course.modules || []).find((m) => m.id === dragModuleId)
                                  if (dragMod && dragMod.parent_id === mod.id) e.preventDefault()
                                } else if (dragLesson) {
                                  e.preventDefault()
                                }
                              }}
                              onDrop={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                if (dragModuleId) void handleDropModule(sub.id, mod.id)
                                else if (dragLesson) void handleDropLesson(sub.id, null)
                              }}
                              onDragEnd={() => setDragModuleId(null)}
                              className={`rounded-lg border border-surface-200 bg-surface-50/40 overflow-hidden transition-shadow ${
                                dragModuleId === sub.id ? 'opacity-60 ring-2 ring-primary-400/50' : ''
                              }`}
                            >
                              <div className="relative flex items-center justify-between gap-2 bg-surface-100/80 px-2.5 py-2 border-b border-surface-200/80">
                                {editingModuleId === sub.id ? (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault()
                                      void handleRenameModule(sub.id)
                                    }}
                                    className="flex flex-1 items-center gap-1.5 min-w-0"
                                  >
                                    <input
                                      type="text"
                                      value={editModuleTitle}
                                      onChange={(e) => setEditModuleTitle(e.target.value)}
                                      className="input-field text-[12px] py-1"
                                      autoFocus
                                      required
                                    />
                                    <button type="submit" disabled={editModuleSaving} className="btn-primary btn-sm">
                                      {editModuleSaving ? '...' : 'Ok'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingModuleId(null)
                                        setEditModuleTitle('')
                                      }}
                                      className="btn-secondary btn-sm"
                                    >
                                      No
                                    </button>
                                  </form>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCollapsedModules((prev) => ({ ...prev, [sub.id]: !prev[sub.id] }))
                                      }
                                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                                    >
                                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-surface-400 cursor-grab active:cursor-grabbing" />
                                      {isSubCollapsed ? (
                                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-surface-500" />
                                      ) : (
                                        <ChevronUp className="h-3.5 w-3.5 shrink-0 text-surface-500" />
                                      )}
                                      <span className="inline-flex items-center rounded bg-primary-50 px-1.5 py-0.5 text-[11px] font-bold text-primary-700 tabular-nums shrink-0">
                                        {modIdx + 1}.{subIdx + 1}
                                      </span>
                                      <span className="text-[12.5px] font-semibold text-surface-800 truncate">
                                        {sub.title}
                                      </span>
                                    </button>

                                    <div className="relative shrink-0" data-acad-menu>
                                      <button
                                        type="button"
                                        onClick={() => setModuleMenuId((prev) => (prev === sub.id ? null : sub.id))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-surface-500 hover:bg-white hover:text-surface-900 cursor-pointer"
                                        aria-label="Opciones del submódulo"
                                      >
                                        <MoreHorizontal className="h-3.5 w-3.5" />
                                      </button>
                                      {moduleMenuId === sub.id && (
                                        <div className="absolute right-0 mt-1 w-44 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg z-30">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setModuleMenuId(null)
                                              setCollapsedModules((prev) => ({ ...prev, [sub.id]: false }))
                                              setCreatingLessonFor(sub.id)
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                                          >
                                            <Plus className="h-3.5 w-3.5 text-primary-600" />
                                            Añadir lección
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setModuleMenuId(null)
                                              setEditingModuleId(sub.id)
                                              setEditModuleTitle(sub.title)
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Renombrar submódulo
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setModuleMenuId(null)
                                              handleDeleteModule(sub.id, true)
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-red-600 hover:bg-red-50 cursor-pointer"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Eliminar submódulo
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>

                              {!isSubCollapsed && (
                                <div className="p-1.5 space-y-1 bg-white">
                                  {subLessons.map((lesson: Lesson, lIdx: number) =>
                                    renderLessonItem(sub.id, lesson, lIdx)
                                  )}
                                  {creatingLessonFor === sub.id ? (
                                    renderCreateLessonForm(sub.id)
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setCreatingLessonFor(sub.id)}
                                      className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-primary-600 hover:bg-primary-50/60 transition-colors cursor-pointer"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      Añadir lección
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        })}

                        {creatingSubmoduleFor === mod.id && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault()
                              void handleCreateSubmodule(mod.id)
                            }}
                            className="p-2 space-y-2 rounded-lg border border-primary-200 bg-primary-50/30"
                          >
                            <input
                              type="text"
                              value={submoduleTitle}
                              onChange={(e) => setSubmoduleTitle(e.target.value)}
                              placeholder="Título del submódulo..."
                              className="input-field text-[13px]"
                              autoFocus
                              required
                            />
                            <div className="flex items-center gap-2">
                              <button type="submit" disabled={submoduleSaving} className="btn-primary btn-sm">
                                {submoduleSaving ? 'Creando...' : 'Crear submódulo'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCreatingSubmoduleFor(null)
                                  setSubmoduleTitle('')
                                }}
                                className="btn-secondary btn-sm"
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        )}

                        {creatingLessonFor === mod.id ? (
                          renderCreateLessonForm(mod.id)
                        ) : (
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            <button
                              type="button"
                              onClick={() => setCreatingLessonFor(mod.id)}
                              className="flex flex-1 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-primary-600 hover:bg-primary-50/60 transition-colors cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Añadir lección
                            </button>
                            <button
                              type="button"
                              onClick={() => setCreatingSubmoduleFor(mod.id)}
                              className="btn-secondary btn-sm cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Submódulo
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </aside>

          {/* Panel derecho: Editor de la lección seleccionada */}
          <div className="min-w-0 flex flex-col">
            {!selectedLessonEntry ? (
              <div className="card flex-1 flex flex-col items-center justify-center p-12 text-center space-y-2">
                <BookOpen className="mx-auto h-8 w-8 text-surface-300" />
                <p className="content-item-title">Selecciona o crea una lección</p>
                <p className="content-meta">
                  Elige una lección en el panel izquierdo para gestionar su video, recursos, tareas y quiz.
                </p>
              </div>
            ) : (
              (() => {
                const { lesson, lIdx } = selectedLessonEntry
                const lessonResources = resources[lesson.id] || []
                const isEditing = editingLesson === lesson.id
                return (
                  <div className="card flex-1 flex flex-col overflow-hidden">
                    {/* Cabecera de lección seleccionada */}
                    <div className="flex items-center justify-between gap-3 border-b border-surface-200 bg-surface-100 px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <Play className="h-4 w-4" />
                        </span>
                        <h2 className="card-title truncate">
                          {formatLessonDisplayTitle(lesson.title, lIdx + 1)}
                        </h2>
                      </div>

                      <div className="relative shrink-0" data-acad-menu>
                        <button
                          type="button"
                          onClick={() => setLessonMenuOpen((prev) => !prev)}
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-surface-300 bg-white text-surface-600 hover:bg-surface-50 hover:text-surface-900 cursor-pointer"
                          aria-label="Acciones de la lección"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {lessonMenuOpen && (
                          <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setLessonMenuOpen(false)
                                startEditingLesson(lesson)
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Editar título y video
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLessonMenuOpen(false)
                                handleConfirmLeaveTeacherView(
                                  academyRoutes.studentLesson(slug || '', lesson.id),
                                  'Vista de estudiante'
                                )
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-surface-700 hover:bg-surface-50 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Ver como estudiante
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLessonMenuOpen(false)
                                handleDeleteLesson(lesson.id)
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Eliminar lección
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Sub-pestañas de la lección */}
                    <div className="acad-tabs acad-tabs--sub">
                      {[
                        { id: 'video' as const, label: 'Video', Icon: Video },
                        { id: 'resources' as const, label: `Recursos (${lessonResources.length})`, Icon: FileText },
                        { id: 'tasks' as const, label: 'Tareas', Icon: ClipboardCheck },
                        { id: 'quiz' as const, label: 'Quiz', Icon: Layers },
                      ].map(({ id, label, Icon }) => {
                        const active = lessonTab === id
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setLessonTab(id)}
                            className={`acad-tab ${active ? 'is-active' : ''}`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{label}</span>
                          </button>
                        )
                      })}
                    </div>

                    {/* Cuerpo del editor de lección */}
                    <div className="p-5 space-y-4">
                      {lessonTab === 'video' && (
                        <div className="acad-section-card">
                          <div className="acad-section-header">
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setVideoSectionCollapsed((prev) => ({
                                    ...prev,
                                    [lesson.id]: !(prev[lesson.id] ?? false),
                                  }))
                                }
                                className="acad-section-toggle"
                                aria-expanded={!(videoSectionCollapsed[lesson.id] ?? false)}
                                aria-label={
                                  videoSectionCollapsed[lesson.id] ? 'Expandir video' : 'Contraer video'
                                }
                              >
                                {videoSectionCollapsed[lesson.id] ? (
                                  <ChevronDown className="acad-section-chevron" />
                                ) : (
                                  <ChevronUp className="acad-section-chevron" />
                                )}
                                <Video className="h-4 w-4 shrink-0 text-primary-600" />
                                <span className="whitespace-nowrap">Video de la lección</span>
                              </button>
                            </div>
                          </div>
                          {!(videoSectionCollapsed[lesson.id] ?? false) && (
                            <div className="p-4 space-y-3">
                          {isEditing ? (
                            <div className="space-y-3">
                              <div>
                                <label className="label-field text-[13px]">Título de la lección</label>
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  className="input-field text-[13px]"
                                  placeholder="Título de la lección"
                                />
                              </div>
                              <div>
                                <label className="label-field text-[13px]">URL del video</label>
                                <input
                                  type="text"
                                  value={editVideoUrl}
                                  onChange={(e) => setEditVideoUrl(e.target.value)}
                                  className="input-field text-[13px]"
                                  placeholder="https://www.youtube.com/watch?v=... o dejar vacío"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLesson(lesson.id)}
                                  disabled={editSaving}
                                  className="btn-primary btn-sm"
                                >
                                  {editSaving ? 'Guardando...' : 'Guardar cambios'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingLesson(null)}
                                  className="btn-secondary btn-sm"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : (() => {
                            const ytId = extractVideoId(lesson.video_url)
                            return (
                            <div className="acad-video-card">
                              <div className="acad-video-card-head">
                                <div className="acad-video-card-badges">
                                  {lesson.video_url ? (
                                    <span className="badge-success shrink-0 whitespace-nowrap rounded-full">Video cargado</span>
                                  ) : (
                                    <span className="badge-warning shrink-0 whitespace-nowrap rounded-full">Sin video</span>
                                  )}
                                  {lesson.transcript_status === 'auto' && (
                                    <span className="badge-success shrink-0 whitespace-nowrap rounded-full">Transcripción automática</span>
                                  )}
                                  {lesson.transcript_status === 'manual' && (
                                    <span className="badge-primary shrink-0 whitespace-nowrap rounded-full">Transcripción manual</span>
                                  )}
                                </div>
                                <p
                                  className="content-meta acad-video-card-url"
                                  title={lesson.video_url || undefined}
                                >
                                  {lesson.video_url || 'Agrega una URL de YouTube o video para esta lección.'}
                                </p>
                              </div>
                              <div className="acad-video-card-body">
                                {ytId && !brokenThumbs[ytId] ? (
                                  <img
                                    src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                                    alt={lesson.title}
                                    onError={() => setBrokenThumbs((prev) => ({ ...prev, [ytId]: true }))}
                                    className="acad-video-card-thumb shadow-xs"
                                  />
                                ) : (
                                  <div className="acad-video-card-thumb flex items-center justify-center bg-gradient-to-br from-primary-600 to-primary-800 text-white shadow-xs">
                                    <Play className="h-8 w-8" />
                                  </div>
                                )}
                                <div className="acad-video-card-actions">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      startEditingLesson(lesson)
                                      setVideoSectionCollapsed((prev) => ({ ...prev, [lesson.id]: false }))
                                    }}
                                    className="acad-video-card-btn text-surface-700"
                                  >
                                    <Pencil className="h-3.5 w-3.5 shrink-0" />
                                    {lesson.video_url ? 'Editar video / título' : 'Agregar video'}
                                  </button>
                                  {lesson.video_url && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          const result = await autoFetchTranscript(lesson.video_url || '')
                                          if (result.success && result.transcript) {
                                            await saveLessonTranscript(lesson.id, result.transcript, 'auto')
                                            patchLessonTranscriptInState(lesson.id, 'auto', result.transcript)
                                            showAlert(
                                              'Transcripción obtenida',
                                              'Transcripción obtenida automáticamente de YouTube',
                                              'info'
                                            )
                                          } else {
                                            showAlert(
                                              'Sin transcripción disponible',
                                              'El video no tiene transcripción disponible. Puedes subirla manualmente.',
                                              'primary'
                                            )
                                          }
                                        } catch (err) {
                                          showAlert(
                                            'Error al obtener transcripción',
                                            'Error al obtener transcripción: ' +
                                              (err instanceof Error ? err.message : String(err))
                                          )
                                        }
                                      }}
                                      className="acad-video-card-btn text-surface-700"
                                    >
                                      <Youtube className="h-3.5 w-3.5 shrink-0 text-red-600" />
                                      Obtener de YouTube
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTranscriptModal({
                                        lessonId: lesson.id,
                                        lessonTitle: lesson.title,
                                        text: lesson.transcript || '',
                                      })
                                    }
                                    className="acad-video-card-btn acad-video-card-btn--primary"
                                  >
                                    <FileText className="h-3.5 w-3.5 shrink-0" />
                                    {lesson.transcript_status && lesson.transcript_status !== 'none'
                                      ? 'Reemplazar transcripción'
                                      : 'Subir transcripción'}
                                  </button>
                                </div>
                              </div>
                            </div>
                            )
                          })()}
                            </div>
                          )}
                        </div>
                      )}

                      {lessonTab === 'resources' && (() => {
                        return (
                        <div className="acad-section-card">
                          <div
                            className={`acad-section-header acad-section-header--resources ${
                              lessonResources.length > 0 || uploadOpenFor === lesson.id
                                ? 'is-open'
                                : ''
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-surface-900">
                              <FileText className="h-4 w-4 text-sky-600" />
                              Recursos ({lessonResources.length})
                            </span>
                            <div className="acad-section-actions">
                              {uploadOpenFor !== lesson.id && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpandedResources((prev) => ({
                                      ...prev,
                                      [lesson.id]: true,
                                    }))
                                    setUploadOpenFor(lesson.id)
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Subir recurso
                                </button>
                              )}
                            </div>
                          </div>

                          <>
                              {lessonResources.length > 0 && (
                                <div className="divide-y divide-surface-100">
                                  {lessonResources.map((r) => (
                                    <div
                                      key={r.id}
                                      className="acad-section-item"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <FileText className="h-4 w-4 shrink-0 text-red-500" />
                                        <span className="acad-item-title truncate">
                                          {r.title}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="badge border-surface-200 bg-surface-100 text-surface-600">
                                          {r.type || 'Archivo'}
                                          {r.file_size ? ` · ${r.file_size}` : ''}
                                        </span>
                                        {r.file_url && (
                                          <a
                                            href={r.file_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-surface-100 hover:text-primary-600 transition-colors"
                                            data-tooltip={r.type === 'Enlace' ? 'Abrir enlace' : 'Descargar recurso'}
                                            aria-label={(r.type === 'Enlace' ? 'Abrir enlace ' : 'Descargar ') + r.title}
                                          >
                                            {r.type === 'Enlace' ? (
                                              <ExternalLink className="h-3.5 w-3.5" />
                                            ) : (
                                              <Download className="h-3.5 w-3.5" />
                                            )}
                                          </a>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteResource(r.id, r.file_url || null)}
                                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                                          data-tooltip="Eliminar recurso"
                                          aria-label="Eliminar recurso"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {uploadOpenFor === lesson.id && (
                                <div className="p-3.5 border-t border-surface-100">
                                  <UploadForm
                                    courseId={course.id}
                                    lessonId={lesson.id}
                                    onUploaded={handleUploaded}
                                    onCancel={() => setUploadOpenFor(null)}
                                  />
                                </div>
                              )}
                          </>
                        </div>
                        )
                      })()}

                      <div className={lessonTab === 'video' ? '' : 'hidden'}>
                        {normalizeAssessmentSettings(course.assessment_settings).video_checkpoints && (
                          <VideoCheckpointsEditor
                            lessonId={lesson.id}
                            hasVideo={Boolean(lesson.video_url)}
                            defaultCollapsed={false}
                          />
                        )}
                      </div>

                      <div className={lessonTab === 'tasks' ? '' : 'hidden'}>
                        <TaskEditor lessonId={lesson.id} courseId={course.id} defaultCollapsed={false} />
                      </div>

                      <div className={lessonTab === 'quiz' ? '' : 'hidden'}>
                        <QuizEditor
                          lessonId={lesson.id}
                          defaultCollapsed={false}
                          assessmentSettings={normalizeAssessmentSettings(course.assessment_settings)}
                        />
                      </div>
                    </div>
                  </div>
                )
              })()
            )}
          </div>

          {/* Panel derecho: Configuración de la lección */}
          <aside className="card acad-lesson-aside">
            {!selectedLessonEntry ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center space-y-2">
                <Settings className="h-6 w-6 text-surface-300" />
                <p className="content-meta">
                  Selecciona una lección para ajustar su configuración.
                </p>
              </div>
            ) : (
              (() => {
                const { lesson } = selectedLessonEntry
                const currentItemTypeValue = lesson.item_type ?? ''
                const activeItemTypeOption =
                  LESSON_ITEM_TYPE_OPTIONS.find((opt) => opt.value === currentItemTypeValue) ||
                  LESSON_ITEM_TYPE_OPTIONS[0]
                return (
                  <>
                    <div className="acad-lesson-aside-header">
                      <Settings className="h-4 w-4 shrink-0 text-primary-600" />
                      <h2 className="card-title">Configuración de la lección</h2>
                    </div>

                    <div className="acad-lesson-aside-field">
                      <label htmlFor={`lesson-item-type-${lesson.id}`} className="label-field">
                        Tipo de contenido
                      </label>
                      <AcademySelect
                        id={`lesson-item-type-${lesson.id}`}
                        ariaLabel={`Tipo de contenido de ${lesson.title}`}
                        value={currentItemTypeValue}
                        onChange={(nextVal) => {
                          const val = nextVal as LessonItemType | ''
                          void handleUpdateLessonItemType(lesson.id, val === '' ? null : val)
                        }}
                        options={LESSON_ITEM_TYPE_OPTIONS}
                      />
                      <p className="content-meta">{activeItemTypeOption.description}</p>
                    </div>

                    <div className="acad-lesson-aside-field">
                      <label className="label-field">Estado</label>
                      <AcademySelect
                        ariaLabel={`Estado de ${lesson.title}`}
                        value={lesson.status || 'draft'}
                        onChange={(nextStatus) => handleUpdateLessonStatus(lesson.id, nextStatus)}
                        options={[
                          { value: 'draft', label: 'Borrador' },
                          { value: 'review', label: 'En revisión' },
                          { value: 'published', label: 'Publicada' },
                        ]}
                      />
                    </div>

                    <div className="acad-lesson-aside-field">
                      <label htmlFor={`lesson-sort-order-${lesson.id}`} className="label-field">
                        Orden en el módulo
                      </label>
                      <input
                        id={`lesson-sort-order-${lesson.id}`}
                        type="number"
                        min={0}
                        className="input-field"
                        value={lessonOrderInput}
                        onChange={(e) => setLessonOrderInput(e.target.value)}
                        onBlur={() =>
                          void handleUpdateLessonSortOrder(
                            lesson.id,
                            lesson.sort_order ?? 0,
                            lessonOrderInput
                          )
                        }
                      />
                    </div>

                    <div className="acad-lesson-aside-footer">
                      <button
                        type="button"
                        onClick={() =>
                          handleConfirmLeaveTeacherView(
                            academyRoutes.studentLesson(course.slug, lesson.id),
                            `Vista previa: ${lesson.title}`
                          )
                        }
                        className="btn-secondary btn-sm w-full cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Vista previa
                      </button>
                      <p className="content-meta">Los cambios se guardan automáticamente.</p>
                    </div>
                  </>
                )
              })()
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: VIDEOS Y TRANSCRIPCIONES */}
      {activeTab === 'videos' && (
        <div className="space-y-4">
          {allLessons.length === 0 ? (
            <div className="card p-10 text-center text-sm text-surface-400">
              Crea al menos una lección en la pestaña Contenido para gestionar sus videos y transcripciones.
            </div>
          ) : (
            allLessons.map((lesson, idx) => {
              const ytId = extractVideoId(lesson.video_url)
              const hasTranscript = Boolean(lesson.transcript && lesson.transcript.trim())
              const isVideoExpanded = expandedVideoLessons[lesson.id] ?? idx === 0
              return (
                <div key={lesson.id} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-200 bg-[#f8fafc] px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedVideoLessons((prev) => ({
                          ...prev,
                          [lesson.id]: !(prev[lesson.id] ?? idx === 0),
                        }))
                      }
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      aria-expanded={isVideoExpanded}
                    >
                      {isVideoExpanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-surface-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-surface-500" />
                      )}
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                        <Play className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="content-item-title">
                            {formatLessonDisplayTitle(lesson.title, idx + 1)}
                          </p>
                          <span
                            className={
                              lesson.transcript_status && lesson.transcript_status !== 'none'
                                ? 'badge-success'
                                : 'badge-warning'
                            }
                          >
                            {lesson.transcript_status && lesson.transcript_status !== 'none'
                              ? 'Transcripción lista'
                              : 'Sin transcripción'}
                          </span>
                        </div>
                        <p className="content-meta">{lesson.moduleTitle}</p>
                      </div>
                    </button>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {lesson.video_url && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const result = await autoFetchTranscript(lesson.video_url || '')
                              if (result.success && result.transcript) {
                                await saveLessonTranscript(lesson.id, result.transcript, 'auto')
                                patchLessonTranscriptInState(lesson.id, 'auto', result.transcript)
                                showAlert(
                                  'Transcripción obtenida',
                                  'Transcripción obtenida automáticamente de YouTube',
                                  'info'
                                )
                              } else {
                                showAlert(
                                  'Sin transcripción disponible',
                                  'El video no tiene transcripción disponible. Puedes subirla manualmente.',
                                  'primary'
                                )
                              }
                            } catch (err) {
                              showAlert(
                                'Error al obtener transcripción',
                                formatErrorMsg(err, 'No se pudo obtener la transcripción.')
                              )
                            }
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-surface-700 hover:bg-surface-50 cursor-pointer"
                        >
                          <Youtube className="h-3.5 w-3.5 text-red-600" />
                          Obtener de YouTube
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setTranscriptModal({
                            lessonId: lesson.id,
                            lessonTitle: lesson.title,
                            text: lesson.transcript || '',
                          })
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {hasTranscript ? 'Editar transcripción' : 'Subir transcripción'}
                      </button>
                    </div>
                  </div>

                  {isVideoExpanded && (
                    <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    {/* Video preview */}
                    <div className="flex flex-col gap-2">
                      {ytId ? (
                        <div className="aspect-video w-full overflow-hidden rounded-xl border border-surface-200 bg-surface-900">
                          <iframe
                            src={`https://www.youtube.com/embed/${ytId}`}
                            title={lesson.title}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : lesson.video_url ? (
                        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-surface-200 bg-surface-50 p-6 text-center">
                          <Video className="h-8 w-8 text-primary-600" />
                          <p className="text-[13px] font-medium text-surface-700 break-all">
                            {lesson.video_url}
                          </p>
                          <a
                            href={lesson.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary !min-h-0 h-8 !py-0 px-3 text-[13px]"
                          >
                            Abrir enlace de video
                          </a>
                        </div>
                      ) : (
                        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-surface-200 bg-surface-50/60 p-6 text-center">
                          <Video className="h-7 w-7 text-surface-400" />
                          <p className="text-[13px] text-surface-500">
                            Esta lección aún no tiene un video asignado.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLessonId(lesson.id)
                              setActiveTab('content')
                            }}
                            className="btn-secondary !min-h-0 h-8 !py-0 px-3 text-[13px] cursor-pointer"
                          >
                            Ir a Contenido para agregar video
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Transcripción */}
                    <div className="flex flex-col rounded-xl border border-surface-200 bg-surface-50/50 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 border-b border-surface-200 bg-white px-4 py-2.5">
                        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-surface-900">
                          <FileText className="h-4 w-4 text-primary-600" />
                          Transcripción
                        </span>
                        {hasTranscript && (
                          <span className="content-meta tabular-nums">
                            {lesson.transcript!.length.toLocaleString('es-PE')} caracteres
                          </span>
                        )}
                      </div>
                      <div className="flex-1 p-4 max-h-[260px] overflow-y-auto">
                        {hasTranscript ? (
                          <p className="text-[13px] leading-relaxed text-surface-700 whitespace-pre-wrap">
                            {lesson.transcript}
                          </p>
                        ) : (
                          <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center">
                            <p className="text-[13px] text-surface-400">
                              Aún no hay texto de transcripción para esta lección.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* TAB 3: RECURSOS (Organizados por lección, igual que Tareas y Evaluaciones) */}
      {activeTab === 'resources' && (
        <div className="space-y-4">
          {allLessons.length === 0 ? (
            <div className="card p-10 text-center text-sm text-surface-400">
              Crea al menos una lección en la pestaña Contenido para subir recursos.
            </div>
          ) : (
            allLessons.map((lesson, idx) => {
              const lessonResources = resources[lesson.id] || []
              const isResourceExpanded =
                (expandedResourceLessons[lesson.id] ?? (idx === 0 || uploadOpenFor === lesson.id))
              return (
                <div key={lesson.id} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-200 bg-[#f8fafc] px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedResourceLessons((prev) => ({
                          ...prev,
                          [lesson.id]: !(prev[lesson.id] ?? idx === 0),
                        }))
                      }
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      aria-expanded={isResourceExpanded}
                    >
                      {isResourceExpanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-surface-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-surface-500" />
                      )}
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                        <Play className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="content-item-title">
                          {formatLessonDisplayTitle(lesson.title, idx + 1)}
                        </p>
                        <p className="content-meta">{lesson.moduleTitle}</p>
                      </div>
                    </button>
                  </div>

                  {isResourceExpanded && (
                    <div className="p-5 space-y-3">
                    <div className="acad-section-card">
                    <div
                      className={`acad-section-header acad-section-header--resources ${
                        lessonResources.length > 0 || uploadOpenFor === lesson.id
                          ? 'is-open'
                          : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-surface-900">
                        <FileText className="h-4 w-4 text-sky-600" />
                        Recursos ({lessonResources.length})
                      </span>
                      {uploadOpenFor !== lesson.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedResourceLessons((prev) => ({ ...prev, [lesson.id]: true }))
                            setUploadOpenFor(lesson.id)
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Subir recurso
                        </button>
                      )}
                    </div>

                    {lessonResources.length > 0 && (
                      <div className="divide-y divide-surface-100">
                        {lessonResources.map((r) => (
                          <div
                            key={r.id}
                            className="acad-section-item"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 shrink-0 text-red-500" />
                              <span className="acad-item-title truncate">
                                {r.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="rounded-md border border-surface-200 bg-surface-50 px-2.5 py-0.5 text-[13px] font-medium text-surface-600">
                                {r.type || 'Archivo'}
                                {r.file_size ? ` · ${r.file_size}` : ''}
                              </span>
                              {r.file_url && (
                                <a
                                  href={r.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-surface-100 hover:text-primary-600 transition-colors"
                                  data-tooltip="Descargar recurso"
                                  aria-label="Descargar recurso"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteResource(r.id, r.file_url || null)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                                data-tooltip="Eliminar recurso"
                                aria-label="Eliminar recurso"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {uploadOpenFor === lesson.id && (
                      <div className="p-3.5 border-t border-surface-100">
                        <UploadForm
                          courseId={course.id}
                          lessonId={lesson.id}
                          onUploaded={handleUploaded}
                          onCancel={() => setUploadOpenFor(null)}
                        />
                      </div>
                    )}
                    </div>
                  </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* TAB 3: TAREAS Y EVALUACIONES */}
      {activeTab === 'assessments' && (
        <div className="space-y-4">
          {allLessons.length === 0 ? (
            <div className="card p-10 text-center text-sm text-surface-400">
              Crea al menos una lección en la pestaña Contenido para agregar tareas y quizzes.
            </div>
          ) : (
            allLessons.map((lesson, idx) => {
              const isAssessmentExpanded = expandedAssessmentLessons[lesson.id] ?? idx === 0
              return (
                <div key={lesson.id} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-200 bg-[#f8fafc] px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAssessmentLessons((prev) => ({
                          ...prev,
                          [lesson.id]: !(prev[lesson.id] ?? idx === 0),
                        }))
                      }
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      aria-expanded={isAssessmentExpanded}
                    >
                      {isAssessmentExpanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-surface-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-surface-500" />
                      )}
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                        <Play className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="content-item-title">
                          {formatLessonDisplayTitle(lesson.title, idx + 1)}
                        </p>
                        <p className="content-meta">{lesson.moduleTitle}</p>
                      </div>
                    </button>
                  </div>
                  {isAssessmentExpanded && (
                    <div className="p-5 space-y-3">
                      <TaskEditor lessonId={lesson.id} courseId={course.id} />
                      <QuizEditor
                        lessonId={lesson.id}
                        assessmentSettings={normalizeAssessmentSettings(course.assessment_settings)}
                      />
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {/* TAB 5: ALUMNOS */}
      {activeTab === 'students' && (() => {
        const q = studentsSearch.trim().toLowerCase()
        const filteredStudents = q
          ? students.filter(
              (st) =>
                (st.student?.full_name || '').toLowerCase().includes(q) ||
                (st.student?.email || '').toLowerCase().includes(q)
            )
          : students

        const getInitials = (name: string | null | undefined) => {
          const parts = (name || 'E').trim().split(/\s+/)
          return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'E'
        }

        return (
          <div className="space-y-4">
            <div className="card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="card-title">Alumnos inscritos ({students.length})</h2>
                <p className="card-subtitle">Estudiantes matriculados actualmente en este curso.</p>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                  <input
                    type="text"
                    value={studentsSearch}
                    onChange={(e) => setStudentsSearch(e.target.value)}
                    placeholder="Buscar alumno o correo..."
                    className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                  />
                </div>
                <AcademyViewModeToggle value={studentsViewMode} onChange={setStudentsViewMode} />
              </div>
            </div>

            {studentsLoading ? (
              <div className="card flex items-center justify-center py-12">
                <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="card p-10 text-center text-sm text-surface-400">
                {students.length === 0
                  ? 'Aún no hay alumnos inscritos en este curso.'
                  : 'Ningún alumno coincide con tu búsqueda.'}
              </div>
            ) : studentsViewMode === 'table' ? (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-surface-200 uppercase tracking-wider">
                        <th className="py-3 pl-4 pr-3">Alumno</th>
                        <th className="py-3 px-3">Correo</th>
                        <th className="py-3 px-3">Estado</th>
                        <th className="py-3 pl-3 pr-4">Fecha de inscripción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100">
                      {filteredStudents.map((st) => (
                        <tr key={st.id} className="bg-white transition-colors hover:bg-surface-50/70">
                          <td className="py-3.5 pl-4 pr-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                                {st.student?.avatar_url ? (
                                  <img
                                    src={st.student.avatar_url}
                                    alt={st.student.full_name || 'Estudiante'}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <span>{getInitials(st.student?.full_name)}</span>
                                )}
                              </div>
                              <p className="content-item-title truncate">
                                {st.student?.full_name || 'Estudiante'}
                              </p>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="content-meta truncate block max-w-[260px]">
                              {st.student?.email || '—'}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className={st.status === 'active' ? 'badge-success' : 'badge-warning'}>
                              {st.status === 'active' ? 'Activo' : st.status}
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 pr-4">
                            <span className="content-meta tabular-nums">
                              {st.enrolled_at
                                ? new Date(st.enrolled_at).toLocaleDateString('es-PE')
                                : '—'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : studentsViewMode === 'grid' ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredStudents.map((st) => (
                  <div key={st.id} className="card p-4 flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                      {st.student?.avatar_url ? (
                        <img
                          src={st.student.avatar_url}
                          alt={st.student.full_name || 'Estudiante'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{getInitials(st.student?.full_name)}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="content-item-title truncate">
                          {st.student?.full_name || 'Estudiante'}
                        </p>
                        <span className={st.status === 'active' ? 'badge-success' : 'badge-warning'}>
                          {st.status === 'active' ? 'Activo' : st.status}
                        </span>
                      </div>
                      <p className="content-meta truncate">{st.student?.email || '—'}</p>
                      <p className="content-meta tabular-nums">
                        Inscrito:{' '}
                        {st.enrolled_at ? new Date(st.enrolled_at).toLocaleDateString('es-PE') : '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card divide-y divide-surface-100 overflow-hidden">
                {filteredStudents.map((st) => (
                  <div
                    key={st.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-50/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-[13px] font-bold text-primary-700">
                        {st.student?.avatar_url ? (
                          <img
                            src={st.student.avatar_url}
                            alt={st.student.full_name || 'Estudiante'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{getInitials(st.student?.full_name)}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="content-item-title truncate">
                          {st.student?.full_name || 'Estudiante'}
                        </p>
                        <p className="content-meta truncate">{st.student?.email || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={st.status === 'active' ? 'badge-success' : 'badge-warning'}>
                        {st.status === 'active' ? 'Activo' : st.status}
                      </span>
                      <span className="content-meta tabular-nums">
                        {st.enrolled_at
                          ? new Date(st.enrolled_at).toLocaleDateString('es-PE')
                          : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })()}

      {/* TAB 5: CONFIGURACIÓN */}
      {activeTab === 'settings' && (() => {
        const categoryOptions = categories.map((cat) => ({ value: cat.name, label: cat.name }))
        if (
          settingsForm.category &&
          !categoryOptions.some((opt) => opt.value === settingsForm.category)
        ) {
          categoryOptions.unshift({ value: settingsForm.category, label: settingsForm.category })
        }
        const assessmentItems: Array<{
          key: keyof CourseAssessmentSettings
          label: string
          description: string
        }> = [
          {
            key: 'entry_exam',
            label: 'Examen de entrada opcional',
            description: 'Diagnóstico inicial para medir conocimientos previos.',
          },
          {
            key: 'practice_quizzes',
            label: 'Prácticas y evaluaciones intermedias',
            description: 'Quizzes y ejercicios entre lecciones o módulos.',
          },
          {
            key: 'final_exam',
            label: 'Examen final / de salida',
            description: 'Evaluación integradora al cierre del curso.',
          },
          {
            key: 'video_checkpoints',
            label: 'Pausas interactivas dentro del video',
            description: 'Preguntas o hitos que aparecen durante la reproducción.',
          },
        ]
        const settingsViews: Array<{ num: 1 | 2; label: string }> = [
          { num: 1, label: 'Información general' },
          { num: 2, label: 'Configuración y publicación' },
        ]
        return (
          <form onSubmit={handleSaveSettings} className="acad-course-form">
            <nav aria-label="Secciones de configuración" className="card p-2 sm:p-2.5">
              <div className="acad-course-stepper">
                {settingsViews.map((item) => {
                  const isActive = settingsView === item.num
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => setSettingsView(item.num)}
                      aria-current={isActive ? 'step' : undefined}
                      className={`acad-course-step${isActive ? ' is-active' : ''}`}
                    >
                      <span className="acad-course-step-num">{item.num}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </nav>

            {settingsView === 1 ? (
              <div className="acad-course-form-grid">
                {/* Columna principal (izquierda) */}
                <div className="acad-course-form-main">
                  {/* 1. Información general */}
                  <div className="card acad-course-form-card">
                    <div className="acad-course-form-card-head">
                      <div className="acad-course-form-icon">
                        <Settings className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="card-title">Información general</h2>
                        <p className="card-subtitle">Actualiza los datos principales, categoría y estado del curso.</p>
                      </div>
                    </div>

                    <div className="acad-course-form-fields">
                      <div className="acad-course-inline-field">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Título del curso</label>
                        </div>
                        <div className="acad-course-inline-control">
                          <input
                            type="text"
                            required
                            value={settingsForm.title}
                            onChange={(e) => setSettingsForm((p) => ({ ...p, title: e.target.value }))}
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="acad-course-inline-field">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Slug (URL)</label>
                        </div>
                        <div className="acad-course-inline-control">
                          <input
                            type="text"
                            required
                            value={settingsForm.slug}
                            onChange={(e) => setSettingsForm((p) => ({ ...p, slug: e.target.value }))}
                            className="input-field"
                            placeholder="ej-mi-curso"
                          />
                        </div>
                      </div>

                      <div className="acad-course-inline-field">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Categoría</label>
                        </div>
                        <div className="acad-course-inline-control">
                          <AcademySelect
                            ariaLabel="Categoría del curso"
                            searchable={categoryOptions.length > 6}
                            searchPlaceholder="Buscar categoría..."
                            emptyMessage="Aún no hay categorías"
                            placeholder="Seleccionar"
                            value={settingsForm.category}
                            onChange={(val) => setSettingsForm((p) => ({ ...p, category: val }))}
                            options={categoryOptions}
                          />
                        </div>
                      </div>

                      <div className="acad-course-inline-field acad-course-inline-field--top">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Descripción completa</label>
                          <span className="acad-course-form-counter">
                            {settingsForm.description.length} / 500
                          </span>
                        </div>
                        <div className="acad-course-inline-control">
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={settingsForm.description}
                            onChange={(e) => setSettingsForm((p) => ({ ...p, description: e.target.value }))}
                            className="input-field acad-course-form-textarea"
                            placeholder="Describe en detalle el contenido y objetivos del curso"
                          />
                        </div>
                      </div>

                      <div className="acad-course-inline-field acad-course-inline-field--top">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Descripción corta</label>
                          <span className="acad-course-form-counter">
                            {settingsForm.short_description.length} / 120
                          </span>
                        </div>
                        <div className="acad-course-inline-control">
                          <textarea
                            rows={2}
                            maxLength={120}
                            value={settingsForm.short_description}
                            onChange={(e) => setSettingsForm((p) => ({ ...p, short_description: e.target.value }))}
                            className="input-field acad-course-form-textarea acad-course-form-textarea--short"
                            placeholder="Resumen breve (máx. 120 caracteres)"
                          />
                        </div>
                      </div>

                      <div className="acad-course-inline-field">
                        <div className="acad-course-inline-label">
                          <label className="label-field">Nivel</label>
                        </div>
                        <div className="acad-course-inline-control acad-course-inline-control--split">
                          <AcademySelect
                            ariaLabel="Nivel del curso"
                            value={settingsForm.level}
                            onChange={(val) => setSettingsForm((p) => ({ ...p, level: val }))}
                            options={[
                              { value: 'Principiante', label: 'Principiante' },
                              { value: 'Intermedio', label: 'Intermedio' },
                              { value: 'Avanzado', label: 'Avanzado' },
                            ]}
                          />
                          <div className="acad-course-inline-subfield">
                            <label htmlFor="manage-course-duration" className="label-field">
                              Duración estimada
                            </label>
                            <div className="acad-duration-input-wrap">
                              <input
                                id="manage-course-duration"
                                type="number"
                                min={0}
                                max={500}
                                step={0.5}
                                inputMode="decimal"
                                value={settingsForm.duration}
                                onChange={(e) => setSettingsForm((p) => ({ ...p, duration: e.target.value }))}
                                onKeyDown={blockInvalidDurationKey}
                                className="input-field acad-duration-input"
                                placeholder="Ej. 4"
                              />
                              <span className="acad-duration-suffix" aria-hidden="true">
                                h
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Columna lateral (derecha): Imagen de portada */}
                <div className="acad-course-form-aside">
                  <div className="card acad-course-form-card--compact">
                    <h2 className="card-title">Imagen de portada</h2>
                    <CourseCoverField
                      value={settingsForm.image_url}
                      onChange={(url) => setSettingsForm((p) => ({ ...p, image_url: url }))}
                      tenantId={course.tenant_id ?? tenantId}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="acad-course-form-grid">
                {/* Columna principal (izquierda) */}
                <div className="acad-course-form-main">
                  {/* 2. Evaluaciones y dinámicas del curso */}
                  <div className="card acad-course-form-card">
                    <div className="acad-course-form-card-head">
                      <div className="acad-course-form-icon">
                        <ClipboardCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="card-title">Evaluaciones y dinámicas del curso</h2>
                        <p className="card-subtitle">Define qué dinámicas de evaluación se habilitan en este curso.</p>
                      </div>
                    </div>

                    <div className="acad-course-check-grid">
                      {assessmentItems.map(({ key, label, description }) => {
                        const isChecked = settingsForm.assessment_settings[key]
                        return (
                          <label
                            key={key}
                            className={`acad-course-check-card${isChecked ? ' is-checked' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) =>
                                setSettingsForm((p) => ({
                                  ...p,
                                  assessment_settings: {
                                    ...p.assessment_settings,
                                    [key]: e.target.checked,
                                  },
                                }))
                              }
                              className="acad-course-checkbox"
                            />
                            <span>
                              <span className="acad-course-check-title">{label}</span>
                              <span className="acad-course-check-desc">{description}</span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  {/* 3. Precio y visibilidad */}
                  <div className="card acad-course-form-card">
                    <div className="acad-course-form-card-head">
                      <div className="acad-course-form-icon">
                        <Eye className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="card-title">Precio y visibilidad</h2>
                        <p className="card-subtitle">Configura el acceso, precio, destacado y vista previa gratuita.</p>
                      </div>
                    </div>

                    <div className="acad-course-form-fields acad-course-form-fields--spaced">
                      <div className="acad-course-form-row">
                        <div>
                          <label htmlFor="settings-is-free" className="acad-course-toggle-row">
                            <input
                              type="checkbox"
                              id="settings-is-free"
                              disabled={!canManagePricing}
                              checked={settingsForm.is_free}
                              onChange={(e) =>
                                setSettingsForm((p) => ({
                                  ...p,
                                  is_free: e.target.checked,
                                  ...(e.target.checked ? { price: '' } : {}),
                                }))
                              }
                              className="acad-course-checkbox"
                            />
                            <span>Curso gratuito</span>
                          </label>
                          {!canManagePricing && (
                            <p className="acad-course-form-note">
                              Requiere permiso de precios (Administrador).
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="label-field">Precio</label>
                          <div className="acad-price-input-wrap">
                            <span className="acad-price-currency-prefix" aria-hidden="true">
                              {getCurrencySymbol(currencyCode)}
                            </span>
                            <input
                              type="text"
                              disabled={!canManagePricing || settingsForm.is_free}
                              value={settingsForm.price}
                              onChange={(e) => setSettingsForm((p) => ({ ...p, price: e.target.value }))}
                              className="input-field acad-price-input disabled:bg-surface-100 disabled:text-surface-400"
                              placeholder={settingsForm.is_free ? 'Gratis' : 'Ej. 49.99'}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="acad-course-form-row">
                        <div>
                          <label htmlFor="settings-featured" className="acad-course-toggle-row">
                            <input
                              type="checkbox"
                              id="settings-featured"
                              checked={settingsForm.featured}
                              onChange={(e) => setSettingsForm((p) => ({ ...p, featured: e.target.checked }))}
                              className="acad-course-checkbox"
                            />
                            <span>Curso destacado</span>
                          </label>
                        </div>

                        <div>
                          <label className="label-field">Lecciones de vista previa gratis</label>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            value={settingsForm.free_preview_lessons}
                            onChange={(e) =>
                              setSettingsForm((p) => ({
                                ...p,
                                free_preview_lessons: parseInt(e.target.value, 10) || 0,
                              }))
                            }
                            className="input-field acad-course-preview-input"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Columna lateral (derecha): Publicación y resumen */}
                <div className="acad-course-form-aside">
                  <div className="card acad-course-form-card--compact">
                    <div className="acad-course-form-card-head">
                      <div className="acad-course-form-icon">
                        <Send className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="card-title">Publicación</h2>
                        <p className="card-subtitle">Elige el estado y confirma los datos.</p>
                      </div>
                    </div>

                    <div>
                      <label className="label-field">Estado</label>
                      <AcademySelect
                        ariaLabel="Estado del curso"
                        value={settingsForm.status}
                        onChange={(val) => setSettingsForm((p) => ({ ...p, status: val }))}
                        options={[
                          { value: 'draft', label: 'Borrador' },
                          { value: 'review', label: 'En revisión' },
                          { value: 'published', label: 'Publicado' },
                          { value: 'archived', label: 'Archivado' },
                        ]}
                      />
                    </div>

                    <div className="acad-course-summary">
                      {settingsForm.image_url && (
                        <img
                          src={settingsForm.image_url}
                          alt={settingsForm.title || 'Portada del curso'}
                          className="acad-course-summary-thumb"
                        />
                      )}
                      <dl className="acad-course-summary-list">
                        <div className="acad-course-summary-row">
                          <dt>Título</dt>
                          <dd>{settingsForm.title.trim() || '—'}</dd>
                        </div>
                        <div className="acad-course-summary-row">
                          <dt>Slug</dt>
                          <dd>{settingsForm.slug.trim() || '—'}</dd>
                        </div>
                        <div className="acad-course-summary-row">
                          <dt>Categoría</dt>
                          <dd>{settingsForm.category || '—'}</dd>
                        </div>
                        <div className="acad-course-summary-row">
                          <dt>Nivel</dt>
                          <dd>{settingsForm.level}</dd>
                        </div>
                        {formatDurationHours(settingsForm.duration) && (
                          <div className="acad-course-summary-row">
                            <dt>Duración</dt>
                            <dd>{formatDurationHours(settingsForm.duration)}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Footer inferior */}
            <div className="acad-course-form-footer">
              <button
                type="button"
                disabled={savingSettings}
                onClick={handleCancelSettings}
                className="btn-secondary"
              >
                Cancelar cambios
              </button>
              <button type="submit" disabled={savingSettings} className="btn-primary">
                {savingSettings ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        )
      })()}

      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        hideCancel={dialogState.hideCancel}
        loading={dialogLoading || statusUpdating}
        onConfirm={handleDialogConfirm}
        onCancel={() => !dialogLoading && !statusUpdating && setDialogState((prev) => ({ ...prev, open: false }))}
      />

      {transcriptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
          <div className="card w-full max-w-lg bg-white p-6 shadow-xl space-y-4">
            <div>
              <h3 className="card-title">Transcripción del video</h3>
              <p className="card-subtitle mt-0.5 truncate">{transcriptModal.lessonTitle}</p>
            </div>
            <form onSubmit={handleSaveTranscriptModal} className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="label-field">Texto de transcripción</label>
                  <span className="content-meta tabular-nums">
                    {transcriptModal.text.length.toLocaleString('es-PE')} /{' '}
                    {MAX_TRANSCRIPT_CHARS.toLocaleString('es-PE')}
                  </span>
                </div>
                <textarea
                  rows={6}
                  required
                  maxLength={MAX_TRANSCRIPT_CHARS}
                  value={transcriptModal.text}
                  onChange={(e) =>
                    setTranscriptModal((prev) => (prev ? { ...prev, text: e.target.value } : null))
                  }
                  placeholder="Pega la transcripción del video (texto plano, con o sin [timestamp])"
                  className="input-field resize-y"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingTranscript}
                  onClick={() => setTranscriptModal(null)}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={savingTranscript} className="btn-primary">
                  {savingTranscript ? 'Guardando...' : 'Guardar transcripción'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
