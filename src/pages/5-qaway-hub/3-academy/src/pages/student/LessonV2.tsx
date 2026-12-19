import { useEffect, useMemo, useRef, useState } from 'react'
import DOMPurify from 'dompurify'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  HelpCircle,
  Maximize2,
  MessageSquare,
  Minimize2,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { buildModuleTree, flattenLessonsFromTree, getCourseBySlug, getCourseProgress, getLessonNote, normalizeAssessmentSettings, resolveUserCourseAccess, saveLessonNote } from '@/lib/services'
import { formatSeconds, getLessonCheckpoints } from '@/lib/services/checkpoints'
import { getLessonResources, type StudentResource } from '@/lib/services/resources'
import { getLessonQuiz } from '@/lib/services/quizzes'
import { getLessonTasks, type TaskItem } from '@/lib/services/tasks'
import { useVideoProgressV2 } from '@/hooks/useVideoProgressV2'
import { ResourceTypeIcon } from '@/shared/icons/ResourceTypeIcon'
import QuizPlayer from '@/components/student/QuizPlayer'
import TaskSubmitter from '@/components/student/TaskSubmitter'
import ResourcePreview from '@/components/student/ResourcePreview'
import LessonItemCover, { type LessonItemKind } from '@/components/student/LessonItemCover'
import type { Course, CourseAssessmentSettings, CourseProgress, Lesson, Quiz, QuizExamKind, VideoCheckpoint } from '@/lib/types'

function isQuizExamKindEnabled(
  examKind: QuizExamKind | null | undefined,
  settings: CourseAssessmentSettings,
): boolean {
  const kind: QuizExamKind = examKind ?? 'practice'
  if (kind === 'entry') return settings.entry_exam
  if (kind === 'final') return settings.final_exam
  return settings.practice_quizzes
}

interface FlatLesson extends Lesson {
  number: number
  moduleId: string
  moduleTitle: string
  moduleIndex: number
  lessonIndexInModule: number
  parentModuleId: string
  parentModuleTitle: string
  submoduleId: string | null
  submoduleTitle: string | null
  submoduleIndex: number | null
  label: string
}

type LessonTab = 'contenido' | 'transcripcion' | 'notas' | 'preguntas'

/** Quiz y tareas del ítem activo, ligados a la lección para la que se cargaron. */
interface LessonItemMeta {
  lessonId: string | null
  quiz: Quiz | null
  tasks: TaskItem[]
}

type ScrollTarget = 'quiz' | 'task' | 'content'

const EMPTY_ITEM_META: LessonItemMeta = { lessonId: null, quiz: null, tasks: [] }

const ITEM_KIND_META: Record<LessonItemKind, { label: string; icon: typeof Play }> = {
  video: { label: 'Video', icon: Play },
  quiz: { label: 'Evaluación', icon: HelpCircle },
  task: { label: 'Tarea', icon: ClipboardCheck },
  reading: { label: 'Lectura', icon: BookOpen },
}

const PREVIEWABLE_TYPES = ['PDF']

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

function formatVideoTime(sec: number) {
  if (!sec || !Number.isFinite(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function LessonV2() {
  const { slug, lessonId } = useParams()
  const { user } = useAuth()

  const [course, setCourse] = useState<Course | null>(null)
  const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(null)
  const [flatLessons, setFlatLessons] = useState<FlatLesson[]>([])
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [accessDenied, setAccessDenied] = useState(false)
  const [accessError, setAccessError] = useState(false)

  const [openModuleIdx, setOpenModuleIdx] = useState(0)
  const [openSubmoduleId, setOpenSubmoduleId] = useState<string | null>(null)
  const [showLeftPanel, setShowLeftPanel] = useState(true)
  const [showRightPanel, setShowRightPanel] = useState(true)
  const [activeTab, setActiveTab] = useState<LessonTab>('contenido')
  const [resources, setResources] = useState<StudentResource[]>([])
  const [previewResource, setPreviewResource] = useState<StudentResource | null>(null)
  const [isMiniPlayer, setIsMiniPlayer] = useState(false)
  const [showSpeedMenu, setShowSpeedMenu] = useState(false)
  const [showQualityMenu, setShowQualityMenu] = useState(false)
  const speedMenuRef = useRef<HTMLDivElement | null>(null)
  const qualityMenuRef = useRef<HTMLDivElement | null>(null)

  const [noteText, setNoteText] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const quizRef = useRef<HTMLDivElement | null>(null)
  const taskRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  const [itemMeta, setItemMeta] = useState<LessonItemMeta>(EMPTY_ITEM_META)
  const [showQuiz, setShowQuiz] = useState(false)
  const [scrollRequest, setScrollRequest] = useState<{ target: ScrollTarget; seq: number } | null>(null)
  const [checkpoints, setCheckpoints] = useState<VideoCheckpoint[]>([])
  const [seenCheckpointIds, setSeenCheckpointIds] = useState<Set<string>>(() => new Set())
  const [activeCheckpoint, setActiveCheckpoint] = useState<VideoCheckpoint | null>(null)
  const [checkpointOption, setCheckpointOption] = useState<number | null>(null)

  const currentLesson = flatLessons[currentLessonIndex] || null
  const hasVideo = Boolean(currentLesson?.video_url)
  const assessmentSettings = normalizeAssessmentSettings(course?.assessment_settings)
  const checkpointsEnabled = assessmentSettings.video_checkpoints

  const {
    playerContainerRef,
    playerReady,
    isPlaying,
    currentTime,
    duration,
    bufferedPct,
    completed: videoCompleted,
    progressPct,
    isFullscreen,
    volume,
    isMuted,
    playbackRate,
    availablePlaybackRates,
    playbackQuality,
    availableQualities,
    playerError,
    togglePlay,
    pause,
    seekTo,
    seekBy,
    toggleMute,
    setVolume,
    setPlaybackRate,
    setPlaybackQuality,
    toggleFullscreen,
    retry,
    playerRef,
  } = useVideoProgressV2(currentLesson?.video_url ?? null, currentLesson?.id, stageRef)

  // Al abrir una vista previa la página se oculta pero el player sigue montado:
  // pausamos para no dejar audio de fondo.
  useEffect(() => {
    if (previewResource) pause()
  }, [previewResource, pause])

  // Cerrar menús personalizados de velocidad/calidad al hacer clic fuera
  useEffect(() => {
    function handleOutsideMenus(e: globalThis.MouseEvent) {
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target as Node)) {
        setShowSpeedMenu(false)
      }
      if (qualityMenuRef.current && !qualityMenuRef.current.contains(e.target as Node)) {
        setShowQualityMenu(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideMenus)
    return () => document.removeEventListener('mousedown', handleOutsideMenus)
  }, [])

  // Atajos de teclado idénticos al reproductor pro V1
  useEffect(() => {
    function handleShortcuts(event: KeyboardEvent) {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (!playerReady) return

      if (event.code === 'Space') {
        event.preventDefault()
        togglePlay()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        seekBy(-10)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        seekBy(10)
      } else if (event.key.toLowerCase() === 'm') {
        event.preventDefault()
        toggleMute()
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        toggleFullscreen()
      }
    }

    window.addEventListener('keydown', handleShortcuts)
    return () => window.removeEventListener('keydown', handleShortcuts)
  }, [playerReady, seekBy, toggleFullscreen, toggleMute, togglePlay])

  useEffect(() => {
    let active = true
    async function load() {
      if (!slug) return
      // Si ya tenemos el mismo curso cargado, cambiar de lección sin desmontar el reproductor
      if (!course || course.slug !== slug) {
        setLoading(true)
      }
      try {
        const courseData = await getCourseBySlug(slug)
        if (!active || !courseData) return

        const modules = buildModuleTree(courseData.modules || [])
        const flat: FlatLesson[] = flattenLessonsFromTree(modules).map((item) => ({
          ...item.lesson,
          number: item.number,
          moduleId: item.moduleId,
          moduleTitle: item.submoduleTitle || item.parentModuleTitle,
          moduleIndex: item.parentModuleIndex,
          lessonIndexInModule: item.lessonIndexInNode,
          parentModuleId: item.parentModuleId,
          parentModuleTitle: item.parentModuleTitle,
          submoduleId: item.submoduleId,
          submoduleTitle: item.submoduleTitle,
          submoduleIndex: item.submoduleIndex,
          label: item.label,
        }))

        const parsedNum = Number(lessonId)
        const byIdIdx = lessonId ? flat.findIndex((item) => item.id === lessonId) : -1
        const targetIdx =
          byIdIdx >= 0
            ? byIdIdx
            : !Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= flat.length
              ? parsedNum - 1
              : 0

        const targetLessonId = flat[targetIdx]?.id ?? null
        const access = await resolveUserCourseAccess(user?.id, courseData, targetLessonId)
        if (!active) return
        if (!access.hasAccess) {
          setAccessDenied(access.accessType !== 'unknown')
          setAccessError(access.accessType === 'unknown')
          setLoading(false)
          return
        }
        setAccessDenied(false)
        setAccessError(false)

        // Todo lo imprescindible para pintar la lección se aplica en un solo
        // lote: el spinner desaparece exactamente cuando hay lección.
        setCourse({ ...courseData, modules })
        setFlatLessons(flat)
        setCurrentLessonIndex(targetIdx)
        if (flat[targetIdx]) {
          setOpenModuleIdx(flat[targetIdx].moduleIndex)
          setOpenSubmoduleId(flat[targetIdx].submoduleId)
        }
        setLoading(false)

        // El progreso NO bloquea el montaje del reproductor: se resuelve en
        // paralelo y actualiza los indicadores cuando llega.
        if (user?.id && courseData.id) {
          getCourseProgress(user.id, courseData.id)
            .then((prog) => {
              if (active) setCourseProgress(prog)
            })
            .catch(() => {})
        }
      } catch (err) {
        console.error('Error cargando LessonV2:', err)
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [slug, lessonId, user?.id])

  useEffect(() => {
    let active = true
    setShowQuiz(false)
    setScrollRequest(null)
    setSeenCheckpointIds(new Set())
    setActiveCheckpoint(null)
    setCheckpointOption(null)
    if (!currentLesson?.id) {
      setResources([])
      setItemMeta(EMPTY_ITEM_META)
      setCheckpoints([])
      return
    }
    const lessonKey = currentLesson.id
    const shouldLoadCheckpoints = checkpointsEnabled && Boolean(currentLesson.video_url)
    // Recursos, quiz, tareas y checkpoints son independientes: una sola ronda en paralelo.
    Promise.all([
      getLessonResources(lessonKey).catch(() => [] as StudentResource[]),
      getLessonQuiz(lessonKey).catch(() => null),
      getLessonTasks(lessonKey).catch(() => [] as TaskItem[]),
      shouldLoadCheckpoints
        ? getLessonCheckpoints(lessonKey).catch(() => [] as VideoCheckpoint[])
        : Promise.resolve([] as VideoCheckpoint[]),
    ]).then(([res, quiz, tasks, cps]) => {
      if (!active) return
      setResources(res || [])
      setItemMeta({ lessonId: lessonKey, quiz, tasks: tasks || [] })
      setCheckpoints(cps || [])
    })

    setNoteSaved(false)

    if (!user?.id) {
      setNoteText('')
      return
    }

    getLessonNote(currentLesson.id)
      .then((saved) => {
        if (active) setNoteText(saved || '')
      })
      .catch(() => {
        if (active) setNoteText('')
      })

    return () => {
      active = false
    }
  }, [currentLesson?.id, currentLesson?.video_url, checkpointsEnabled, user?.id])

  // Pausas interactivas dentro del video: solo corre cuando hay checkpoints activos.
  useEffect(() => {
    if (!playerReady || !hasVideo || checkpoints.length === 0 || activeCheckpoint) return
    const timer = setInterval(() => {
      const player = playerRef.current
      if (!player?.getCurrentTime) return
      const now = player.getCurrentTime() || 0
      const hit = checkpoints.find(
        (cp) => !seenCheckpointIds.has(cp.id) && now >= cp.at_second,
      )
      if (hit) {
        player.pauseVideo?.()
        setActiveCheckpoint(hit)
        setCheckpointOption(null)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [playerReady, hasVideo, checkpoints, seenCheckpointIds, activeCheckpoint, playerRef])

  const handleContinueCheckpoint = () => {
    if (!activeCheckpoint) return
    if (activeCheckpoint.kind === 'question' && activeCheckpoint.is_required && checkpointOption === null) {
      return
    }
    const cpId = activeCheckpoint.id
    setSeenCheckpointIds((prev) => {
      const next = new Set(prev)
      next.add(cpId)
      return next
    })
    setActiveCheckpoint(null)
    setCheckpointOption(null)
    playerRef.current?.playVideo?.()
  }

  // Scroll suave tras el commit, cuando el destino (quiz/tarea/contenido) ya está montado.
  useEffect(() => {
    if (!scrollRequest) return
    const node =
      scrollRequest.target === 'quiz'
        ? quizRef.current
        : scrollRequest.target === 'task'
          ? taskRef.current
          : contentRef.current
    node?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [scrollRequest])

  const completedIds = useMemo(() => {
    const set = new Set(courseProgress?.completedIds || [])
    if (videoCompleted && currentLesson?.id) set.add(currentLesson.id)
    return set
  }, [courseProgress?.completedIds, videoCompleted, currentLesson?.id])

  const moduleProgress = useMemo(() => {
    if (!currentLesson) return { completed: 0, total: 0, pct: 0 }
    const modLessons = flatLessons.filter((l) => l.moduleIndex === currentLesson.moduleIndex)
    const done = modLessons.filter((l) => completedIds.has(l.id)).length
    const total = modLessons.length
    return {
      completed: done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    }
  }, [flatLessons, currentLesson, completedIds])

  const coursePct = useMemo(() => {
    if (flatLessons.length === 0) return courseProgress?.percentage || 0
    return Math.round((completedIds.size / flatLessons.length) * 100)
  }, [flatLessons.length, completedIds.size, courseProgress?.percentage])

  const prevLesson = currentLessonIndex > 0 ? flatLessons[currentLessonIndex - 1] : null
  const nextLesson =
    currentLessonIndex < flatLessons.length - 1 ? flatLessons[currentLessonIndex + 1] : null

  const refreshProgress = () => {
    if (!user?.id || !course?.id) return
    getCourseProgress(user.id, course.id)
      .then((prog) => setCourseProgress(prog))
      .catch(() => {})
  }

  const handleSaveNote = async () => {
    if (!currentLesson?.id) return
    try {
      await saveLessonNote(currentLesson.id, noteText)
      setNoteSaved(true)
      setTimeout(() => setNoteSaved(false), 1800)
    } catch (err) {
      console.warn('[LessonV2] No se pudo guardar la nota', err)
    }
  }

  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return
    const rect = event.currentTarget.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    seekTo(pct * duration)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando clase...</p>
        </div>
      </div>
    )
  }

  if (accessError || accessDenied) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-6">
        <div className="max-w-md rounded-2xl border border-surface-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold text-surface-900">
            {accessError ? 'No pudimos comprobar tu acceso' : 'Este curso no está disponible para tu cuenta'}
          </h1>
          <p className="mt-2 text-sm text-surface-600">
            {accessError
              ? 'Inténtalo de nuevo en unos momentos. No mostraremos el contenido hasta validar tu inscripción.'
              : 'Inscríbete o completa tu compra para acceder a las lecciones.'}
          </p>
          <Link to={slug ? `/academy/app/cursos/${slug}` : '/academy/app/cursos'} className="mt-6 inline-flex rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700">
            Volver al curso
          </Link>
        </div>
      </div>
    )
  }

  if (!course || !currentLesson) {
    return (
      <div className="card p-10 text-center">
        <BookOpen className="mx-auto h-10 w-10 text-primary-600 mb-3" />
        <h1 className="text-lg font-bold text-[#19283b]">Lección no encontrada</h1>
        <Link to={`/academy/app/panel/cursos/${slug}`} className="btn-primary mt-4 inline-flex">
          Volver al curso
        </Link>
      </div>
    )
  }

  const sanitizedHtml = currentLesson.content ? DOMPurify.sanitize(currentLesson.content) : ''
  const isQuiz = currentLesson.type === 'quiz'
  const itemMetaReady = itemMeta.lessonId === currentLesson.id
  const activeQuiz =
    itemMeta.quiz && isQuizExamKindEnabled(itemMeta.quiz.exam_kind, assessmentSettings)
      ? itemMeta.quiz
      : null
  const isQuizDisabledBySettings = Boolean(itemMeta.quiz && !activeQuiz)
  // Tipo efectivo del ítem: respeta currentLesson.item_type si está definido;
  // si es null/undefined, deriva por prioridad video > evaluación > tarea > lectura.
  const explicitItemType = currentLesson.item_type
  const itemKind: LessonItemKind | null =
    explicitItemType === 'video' ||
    explicitItemType === 'reading' ||
    explicitItemType === 'task' ||
    explicitItemType === 'quiz'
      ? explicitItemType
      : hasVideo
        ? 'video'
        : !itemMetaReady
          ? null
          : isQuiz || activeQuiz
            ? 'quiz'
            : itemMeta.tasks.length > 0
              ? 'task'
              : 'reading'
  const quizInCover = itemKind === 'quiz'
  const requestScroll = (target: ScrollTarget) =>
    setScrollRequest((prev) => ({ target, seq: (prev?.seq ?? 0) + 1 }))
  const handleCoverStart = () => {
    if (itemKind === 'quiz') {
      setShowQuiz(true)
      requestScroll('quiz')
      return
    }
    setActiveTab('contenido')
    requestScroll(itemKind === 'task' ? 'task' : 'content')
  }
  const gridColsClass =
    showLeftPanel && showRightPanel
      ? 'xl:grid-cols-[280px_minmax(0,1fr)_290px]'
      : showLeftPanel
        ? 'xl:grid-cols-[280px_minmax(0,1fr)]'
        : showRightPanel
          ? 'xl:grid-cols-[minmax(0,1fr)_290px]'
          : 'grid-cols-1'

  return (
    <>
      <div className={previewResource ? 'hidden' : 'space-y-4'}>
        {/* Barra de controles compacta: botones de ocultar solo icono + Volver al curso en azul sutil */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLeftPanel((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-[#19283b]"
            data-tooltip={showLeftPanel ? 'Ocultar temario' : 'Mostrar temario'}
            aria-label={showLeftPanel ? 'Ocultar temario' : 'Mostrar temario'}
          >
            {showLeftPanel ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>

          <Link
            to={`/academy/app/panel/cursos/${slug}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 text-xs font-semibold text-[#0066ff] transition-colors hover:border-[#93c5fd] hover:bg-[#dbeafe]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Volver al curso
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowRightPanel((prev) => !prev)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-[#19283b]"
          data-tooltip={showRightPanel ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
          aria-label={showRightPanel ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
        >
          {showRightPanel ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
        </button>
      </div>

      {/* ===== LAYOUT COLAPSABLE: TEMARIO | REPRODUCTOR + CONTENIDO | AVANCE + RECURSOS + NOTAS ===== */}
      <div className={`grid gap-5 items-start ${gridColsClass}`}>
        {/* COLUMNA IZQUIERDA: TEMARIO DEL CURSO */}
        {showLeftPanel && (
          <aside className="card p-4 space-y-3.5">
            <div className="flex items-start gap-3 border-b border-surface-100 pb-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#19283b] text-white">
                <Code2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14.5px] font-bold text-[#19283b] leading-snug line-clamp-2">
                  {course.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-[#0066ff] tabular-nums">
                  {coursePct}% completado
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-200">
                  <div
                    className="h-full rounded-full bg-[#0066ff] transition-all duration-500"
                    style={{ width: `${coursePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Acordeones de módulos y submódulos */}
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
              {(course.modules || []).map((mod, mIdx) => {
                const isOpen = openModuleIdx === mIdx
                const directLessons = flatLessons.filter(
                  (l) => l.moduleIndex === mIdx && !l.submoduleId
                )
                const submodules = mod.submodules || []

                const renderSidebarLesson = (l: FlatLesson) => {
                  const isActive = l.id === currentLesson.id
                  const isDone = completedIds.has(l.id)
                  const activeKindMeta = isActive && itemKind ? ITEM_KIND_META[itemKind] : null
                  const ActiveIcon = activeKindMeta?.icon ?? Play
                  return (
                    <Link
                      key={l.id}
                      to={`/academy/app/panel/cursos/${slug}/leccion/${l.number}`}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#eff6ff] font-bold text-[#0066ff]'
                          : 'font-medium text-surface-600 hover:bg-surface-50 hover:text-[#19283b]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : isActive ? (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0066ff] text-white">
                            <ActiveIcon
                              className={`h-2.5 w-2.5 ${ActiveIcon === Play ? 'fill-current' : ''}`}
                            />
                          </span>
                        ) : (
                          <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-surface-300" />
                        )}
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate">
                            {l.label} {l.title}
                          </span>
                          {activeKindMeta && (
                            <span className="content-meta font-medium">{activeKindMeta.label}</span>
                          )}
                        </span>
                      </div>
                      {l.duration && (
                        <span className="text-xs text-surface-400 shrink-0 tabular-nums">
                          {l.duration}
                        </span>
                      )}
                    </Link>
                  )
                }

                return (
                  <div key={mod.id || mIdx} className="rounded-lg border border-surface-200/80 bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenModuleIdx(isOpen ? -1 : mIdx)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[13.5px] font-bold text-[#19283b] hover:bg-surface-50 transition-colors"
                    >
                      <span className="truncate">
                        {mIdx + 1}. {mod.title}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-surface-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-surface-100 p-1.5 space-y-1.5">
                        {directLessons.map(renderSidebarLesson)}

                        {submodules.map((sub, sIdx) => {
                          const subLessons = flatLessons.filter(
                            (l) => l.moduleIndex === mIdx && l.submoduleId === sub.id
                          )
                          const isSubOpen = openSubmoduleId === sub.id
                          return (
                            <div
                              key={sub.id || `${mIdx}-sub-${sIdx}`}
                              className="rounded-md border border-surface-200/70 bg-surface-50/40"
                            >
                              <button
                                type="button"
                                onClick={() => setOpenSubmoduleId(isSubOpen ? null : sub.id)}
                                className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-[12.5px] font-semibold text-[#19283b] hover:bg-surface-100/70 transition-colors"
                              >
                                <span className="truncate">
                                  {mIdx + 1}.{sIdx + 1} {sub.title}
                                </span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 shrink-0 text-surface-400 transition-transform ${
                                    isSubOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              {isSubOpen && subLessons.length > 0 && (
                                <div className="border-t border-surface-100 p-1 space-y-1 bg-white rounded-b-md">
                                  {subLessons.map(renderSidebarLesson)}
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
          </aside>
        )}

        {/* COLUMNA CENTRAL: REPRODUCTOR PRO + TABS */}
        <div className="min-w-0 space-y-5">
          {!hasVideo &&
            (itemKind && itemKind !== 'video' ? (
              <LessonItemCover
                kind={itemKind}
                label={currentLesson.label}
                title={currentLesson.title}
                quiz={activeQuiz}
                examKind={activeQuiz?.exam_kind}
                tasks={itemMeta.tasks}
                resourcesCount={resources.length}
                content={currentLesson.content}
                onStart={handleCoverStart}
              />
            ) : (
              <div className="card h-56 animate-pulse bg-surface-50" aria-hidden="true" />
            ))}

          {/* Único montaje de QuizPlayer cuando el ítem es una evaluación */}
          {quizInCover && showQuiz && !isQuizDisabledBySettings && (
            <div ref={quizRef} className="card p-5 scroll-mt-4">
              <QuizPlayer lessonId={currentLesson.id} onPassed={refreshProgress} />
            </div>
          )}

          {/* El escenario queda montado (oculto) sin video para no romper YouTube IFrame API */}
          <section
            ref={stageRef}
            className={`overflow-hidden border border-surface-200 bg-black ${
              !hasVideo ? 'hidden' : isFullscreen ? 'min-h-screen border-0' : 'rounded-2xl shadow-sm'
            }`}
          >
              {/* Contenedor siempre montado para no romper YouTube IFrame API */}
              <div className={hasVideo ? '' : 'hidden'}>
                {isMiniPlayer && (
                  <div className="flex aspect-video w-full flex-col items-center justify-center bg-[#0f172a] text-center">
                    <p className="mb-3 text-sm text-white/60">Reproduciendo en Mini Player</p>
                    <button
                      type="button"
                      onClick={() => setIsMiniPlayer(false)}
                      className="btn-primary text-xs"
                    >
                      Restaurar video
                    </button>
                  </div>
                )}

                <div
                  className={
                    isFullscreen
                      ? 'relative min-h-[100dvh] overflow-hidden bg-black'
                      : isMiniPlayer
                        ? 'fixed bottom-6 right-6 z-[60] w-[360px] overflow-hidden rounded-xl border border-surface-200 bg-black shadow-2xl'
                        : 'w-full'
                  }
                >
                  {isMiniPlayer && (
                    <button
                      type="button"
                      onClick={() => setIsMiniPlayer(false)}
                      className="absolute right-2 top-2 z-30 flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white hover:bg-black/85"
                      data-tooltip="Restaurar tamaño"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  )}

                  <div className="relative aspect-video overflow-hidden bg-black">
                    <div ref={playerContainerRef} className="h-full w-full" />

                    {playerError && (
                      <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/85 px-6 text-center text-white">
                        <AlertTriangle className="h-8 w-8 text-red-400" />
                        <p className="mt-3 max-w-sm text-sm text-white/85">{playerError}</p>
                        <button
                          type="button"
                          onClick={retry}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-700"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reintentar
                        </button>
                      </div>
                    )}

                    {!playerReady && !playerError && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75">
                        <div className="text-center text-white">
                          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                          <p className="mt-3 text-xs text-white/75">Cargando reproductor...</p>
                        </div>
                      </div>
                    )}

                    {playerReady && !playerError && (
                      <button
                        type="button"
                        aria-label={isPlaying ? 'Pausar video' : 'Reproducir video'}
                        className="absolute inset-0 z-10 cursor-pointer"
                        onClick={togglePlay}
                      />
                    )}

                    {playerReady && !playerError && !isPlaying && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0066ff]/90 text-white shadow-lg ring-4 ring-white/20 backdrop-blur-sm">
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Barra de controles pro debajo del video (siempre visible, conectada a useVideoProgress como V1) */}
                  <div className="w-full border-t border-surface-200 bg-white p-3.5 text-surface-900">
                    <div className="mb-3">
                      <div
                        className="relative h-2 overflow-hidden rounded-full bg-surface-200 cursor-pointer"
                        onClick={handleSeek}
                      >
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-surface-300"
                          style={{ width: `${bufferedPct}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#0066ff]"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className={`flex flex-col gap-3 ${isMiniPlayer ? '' : 'lg:flex-row lg:items-center lg:justify-between'}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={togglePlay}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0066ff] text-white transition hover:bg-[#0052cc]"
                          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                        >
                          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => seekBy(-10)}
                          className="rounded-lg border border-surface-200 bg-surface-50 px-2.5 py-1.5 text-xs font-semibold text-surface-700 hover:bg-surface-100"
                        >
                          -10s
                        </button>
                        <button
                          type="button"
                          onClick={() => seekBy(10)}
                          className="rounded-lg border border-surface-200 bg-surface-50 px-2.5 py-1.5 text-xs font-semibold text-surface-700 hover:bg-surface-100"
                        >
                          +10s
                        </button>

                        <div className="flex min-w-[140px] items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 px-2.5 py-1.5">
                          <button
                            type="button"
                            onClick={toggleMute}
                            className="text-surface-600 hover:text-[#19283b]"
                            data-tooltip={isMuted || volume === 0 ? 'Activar sonido' : 'Silenciar'}
                          >
                            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                          </button>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={isMuted ? 0 : volume}
                            onChange={(e) => setVolume(Number(e.target.value))}
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-200 accent-[#0066ff]"
                            style={{
                              background: `linear-gradient(to right, #0066ff ${isMuted ? 0 : volume}%, #e2e8f0 ${isMuted ? 0 : volume}%)`,
                            }}
                            aria-label="Volumen"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isMiniPlayer && (
                          <span className="rounded-lg border border-surface-200 bg-surface-50 px-2.5 py-1.5 text-xs font-semibold text-surface-700 tabular-nums">
                            {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
                          </span>
                        )}

                        {/* Selector personalizado de velocidad (estilo app, sin select nativo) */}
                        <div className="relative" ref={speedMenuRef}>
                          <button
                            type="button"
                            onClick={() => {
                              setShowSpeedMenu((prev) => !prev)
                              setShowQualityMenu(false)
                            }}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                              showSpeedMenu
                                ? 'border-[#0066ff] bg-[#eff6ff] text-[#0066ff]'
                                : 'border-surface-200 bg-surface-50 text-surface-700 hover:bg-surface-100'
                            }`}
                            aria-label="Velocidad de reproducción"
                            aria-expanded={showSpeedMenu}
                          >
                            <span className="tabular-nums">{playbackRate}x</span>
                            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showSpeedMenu ? 'rotate-180' : ''}`} />
                          </button>

                          {showSpeedMenu && (
                            <div className="absolute bottom-full right-0 mb-2 w-24 rounded-[12px] border border-surface-200 bg-white p-1 shadow-xl ring-1 ring-black/5 z-40">
                              {(availablePlaybackRates?.length > 1 ? availablePlaybackRates : [0.75, 1, 1.25, 1.5, 2]).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => {
                                    setPlaybackRate(r)
                                    setShowSpeedMenu(false)
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                    playbackRate === r
                                      ? 'bg-[#eff6ff] text-[#0066ff]'
                                      : 'text-surface-700 hover:bg-surface-100'
                                  }`}
                                >
                                  <span className="tabular-nums">{r}x</span>
                                  {playbackRate === r && <Check className="h-3 w-3" />}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {availableQualities && availableQualities.length > 0 && (
                          <div className="relative" ref={qualityMenuRef}>
                            <button
                              type="button"
                              onClick={() => {
                                setShowQualityMenu((prev) => !prev)
                                setShowSpeedMenu(false)
                              }}
                              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                                showQualityMenu
                                  ? 'border-[#0066ff] bg-[#eff6ff] text-[#0066ff]'
                                  : 'border-surface-200 bg-surface-50 text-surface-700 hover:bg-surface-100'
                              }`}
                              aria-label="Calidad de video"
                              aria-expanded={showQualityMenu}
                            >
                              <span>{playbackQuality}</span>
                              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showQualityMenu ? 'rotate-180' : ''}`} />
                            </button>

                            {showQualityMenu && (
                              <div className="absolute bottom-full right-0 mb-2 w-28 rounded-[12px] border border-surface-200 bg-white p-1 shadow-xl ring-1 ring-black/5 z-40">
                                {availableQualities.map((q) => (
                                  <button
                                    key={q}
                                    type="button"
                                    onClick={() => {
                                      setPlaybackQuality(q)
                                      setShowQualityMenu(false)
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                      playbackQuality === q
                                        ? 'bg-[#eff6ff] text-[#0066ff]'
                                        : 'text-surface-700 hover:bg-surface-100'
                                    }`}
                                  >
                                    <span>{q}</span>
                                    {playbackQuality === q && <Check className="h-3 w-3" />}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          data-tooltip={isMiniPlayer ? 'Restaurar reproductor' : 'Mini Player'}
                          onClick={() => {
                            setIsMiniPlayer(!isMiniPlayer)
                            if (isFullscreen && !isMiniPlayer) toggleFullscreen()
                          }}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                            isMiniPlayer
                              ? 'border-[#0066ff] bg-[#0066ff] text-white'
                              : 'border-surface-200 bg-surface-50 text-surface-600 hover:bg-surface-100'
                          }`}
                        >
                          <PictureInPicture2 className="h-4 w-4" />
                        </button>

                        {!isMiniPlayer && (
                          <button
                            type="button"
                            data-tooltip={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                            onClick={toggleFullscreen}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-surface-50 text-surface-600 hover:bg-surface-100"
                          >
                            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

          </section>

          {hasVideo && activeCheckpoint && (
            <div className="card border border-primary-200 bg-primary-50/40 p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="badge-primary tabular-nums">
                    {formatSeconds(activeCheckpoint.at_second)}
                  </span>
                  <span className="text-xs font-semibold text-primary-700">
                    {activeCheckpoint.kind === 'question' ? 'Pausa de aprendizaje' : 'Nota del docente'}
                  </span>
                </div>
                {activeCheckpoint.kind === 'question' && activeCheckpoint.is_required && (
                  <span className="content-meta">Responde para continuar</span>
                )}
              </div>

              <p className="text-sm font-medium text-surface-900 whitespace-pre-line">
                {activeCheckpoint.prompt}
              </p>

              {activeCheckpoint.kind === 'question' && (activeCheckpoint.options?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  {(activeCheckpoint.options || []).map((opt, idx) => {
                    const selected = checkpointOption === idx
                    const answered = checkpointOption !== null
                    const isCorrectOpt = idx === activeCheckpoint.correct_index
                    let cls =
                      'border-surface-200 bg-white text-surface-700 hover:border-primary-300 hover:bg-primary-50/60'
                    if (answered && isCorrectOpt) {
                      cls = 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    } else if (answered && selected && !isCorrectOpt) {
                      cls = 'border-red-300 bg-red-50 text-red-800'
                    } else if (selected) {
                      cls = 'border-primary-400 bg-primary-50 text-primary-800'
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCheckpointOption(idx)}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {answered && isCorrectOpt && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                      </button>
                    )
                  })}

                  {checkpointOption !== null && (
                    <div className="rounded-lg border border-primary-100 bg-white p-3 text-xs space-y-1">
                      <p
                        className={
                          checkpointOption === activeCheckpoint.correct_index
                            ? 'font-semibold text-emerald-700'
                            : 'font-semibold text-red-700'
                        }
                      >
                        {checkpointOption === activeCheckpoint.correct_index
                          ? '¡Respuesta correcta!'
                          : 'Respuesta incorrecta. Revisa la explicación antes de continuar.'}
                      </p>
                      {activeCheckpoint.explanation && (
                        <p className="text-surface-600">{activeCheckpoint.explanation}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleContinueCheckpoint}
                  disabled={
                    activeCheckpoint.kind === 'question' &&
                    activeCheckpoint.is_required &&
                    checkpointOption === null
                  }
                  className="btn-primary text-xs"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Continuar video
                </button>
              </div>
            </div>
          )}

          {/* Título + Anterior / Siguiente */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl font-extrabold text-[#19283b] tracking-tight">
                {currentLesson.label} {currentLesson.title}
              </h1>
              {currentLesson.description && (
                <p className="text-[14.5px] text-surface-600 leading-relaxed">
                  {currentLesson.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {prevLesson ? (
                <Link
                  to={`/academy/app/panel/cursos/${slug}/leccion/${prevLesson.number}`}
                  className="btn-secondary text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Anterior
                </Link>
              ) : (
                <span className="btn-secondary text-xs opacity-40 pointer-events-none">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Anterior
                </span>
              )}
              {nextLesson ? (
                <Link
                  to={`/academy/app/panel/cursos/${slug}/leccion/${nextLesson.number}`}
                  className="btn-primary text-xs"
                >
                  Siguiente
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link to={`/academy/app/panel/cursos/${slug}`} className="btn-primary text-xs">
                  Finalizar curso
                </Link>
              )}
            </div>
          </div>

          {/* Pestañas inferiores */}
          <div className="flex flex-wrap items-center gap-1 border-b border-surface-200">
            {[
              { id: 'contenido' as const, label: 'Contenido', icon: BookOpen },
              { id: 'transcripcion' as const, label: 'Transcripción', icon: FileText },
              { id: 'notas' as const, label: 'Notas', icon: NotebookPen },
              { id: 'preguntas' as const, label: 'Preguntas', icon: HelpCircle },
            ].map((t) => {
              const Icon = t.icon
              const active = activeTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13.5px] font-semibold transition-colors ${
                    active
                      ? 'border-[#0066ff] text-[#0066ff]'
                      : 'border-transparent text-surface-500 hover:text-[#19283b]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              )
            })}
          </div>

          <div ref={contentRef} className="card p-5 scroll-mt-4">
            {activeTab === 'contenido' && (
              <div>
                {sanitizedHtml ? (
                  <div
                    className="prose prose-sm max-w-none text-surface-700"
                    dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[15px] font-bold text-[#19283b]">
                      <Target className="h-4 w-4 text-[#0066ff]" />
                      En esta lección aprenderás:
                    </div>
                    <p className="text-[14.5px] text-surface-600 leading-relaxed">
                      {currentLesson.description ||
                        'Revisa el video completo, descarga los materiales de apoyo y guarda tus apuntes clave en el panel lateral.'}
                    </p>
                  </div>
                )}
                <div ref={taskRef} className="scroll-mt-4">
                  <TaskSubmitter lessonId={currentLesson.id} />
                </div>
                {/* Práctica de una lección con video: único montaje de QuizPlayer en ese caso */}
                {!quizInCover && itemMetaReady && activeQuiz && (
                  <div className="mt-5 border-t border-surface-100 pt-5">
                    <QuizPlayer lessonId={currentLesson.id} onPassed={refreshProgress} />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'transcripcion' && (
              currentLesson.transcript ? (
                <div className="whitespace-pre-line text-[14.5px] text-surface-700 leading-relaxed">
                  {currentLesson.transcript}
                </div>
              ) : (
                <p className="text-sm text-surface-500">
                  La transcripción de esta lección aún no ha sido cargada.
                </p>
              )
            )}

            {activeTab === 'notas' && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-surface-500">
                  Tus apuntes privados para esta lección (guardados en tu cuenta):
                </p>
                <textarea
                  rows={4}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Escribe tus apuntes de esta lección..."
                  className="w-full rounded-lg border border-surface-200 p-3 text-sm text-surface-900 placeholder:text-surface-400 focus:border-[#0066ff] focus:outline-none focus:ring-2 focus:ring-[#0066ff]/20"
                />
                <button type="button" onClick={handleSaveNote} className="btn-primary text-xs">
                  {noteSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Nota guardada
                    </>
                  ) : (
                    'Guardar nota'
                  )}
                </button>
              </div>
            )}

            {activeTab === 'preguntas' && (
              <div className="flex items-start gap-3 text-sm text-surface-600">
                <MessageSquare className="h-5 w-5 text-[#0066ff] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#19283b]">¿Tienes dudas sobre esta clase?</p>
                  <p className="mt-1 text-xs text-surface-500">
                    Próximamente podrás publicar preguntas y recibir respuestas del instructor directamente aquí.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA COLAPSABLE: AVANCE DEL MÓDULO + RECURSOS DE LA LECCIÓN + MIS NOTAS */}
        {showRightPanel && (
          <aside className="space-y-5">
            {/* Avance del módulo */}
            <div className="card p-5 space-y-3">
              <h2 className="text-[15px] font-bold text-[#19283b]">Avance del módulo</h2>
              <p className="text-xs text-surface-500">
                {moduleProgress.completed} de {moduleProgress.total} {moduleProgress.total === 1 ? 'lección' : 'lecciones'} completada{moduleProgress.completed !== 1 ? 's' : ''}
              </p>
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-200">
                  <div
                    className="h-full rounded-full bg-[#0066ff] transition-all duration-500"
                    style={{ width: `${moduleProgress.pct}%` }}
                  />
                </div>
                <span className="text-xs font-bold tabular-nums text-[#19283b]">
                  {moduleProgress.pct}%
                </span>
              </div>
            </div>

            {/* Recursos de la lección */}
            <div className="card p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-[#0066ff]" />
                <h2 className="text-[15px] font-bold text-[#19283b]">Recursos de la lección</h2>
              </div>

              {resources.length > 0 ? (
                <div className="space-y-2.5">
                  {resources.map((r) => {
                    const style = getResourceStyle(r.type)
                    const canPreview = PREVIEWABLE_TYPES.includes(r.type || '') && Boolean(r.file_url)
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-surface-100 bg-surface-50/70 p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconText}`}>
                            <ResourceTypeIcon type={r.type || 'Archivo'} className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#19283b] truncate">{r.title}</p>
                            <p className="text-xs text-surface-500">
                              {r.type || 'Archivo'}{r.file_size ? ` · ${r.file_size}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewResource(r)}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-primary-600 hover:bg-white"
                              data-tooltip="Vista previa"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {r.file_url && (
                            <a
                              href={r.file_url}
                              {...(r.type === 'Enlace' ? {} : { download: true })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex h-7 w-7 items-center justify-center rounded-md text-surface-600 hover:bg-white hover:text-[#0066ff]"
                              data-tooltip={r.type === 'Enlace' ? 'Abrir enlace' : 'Descargar'}
                              aria-label={r.type === 'Enlace' ? `Abrir enlace ${r.title}` : `Descargar ${r.title}`}
                            >
                              {r.type === 'Enlace' ? (
                                <ExternalLink className="h-3.5 w-3.5" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                            </a>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-surface-500">
                  Esta lección no tiene archivos adjuntos.
                </p>
              )}
            </div>

            {/* Mis notas rápidas */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-[#0066ff]" />
                <h2 className="text-[15px] font-bold text-[#19283b]">Mis notas</h2>
              </div>
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Escribe tus apuntes de esta lección..."
                className="w-full rounded-lg border border-surface-200 bg-surface-50/50 p-2.5 text-xs text-surface-900 placeholder:text-surface-400 focus:border-[#0066ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0066ff]/20"
              />
              <button
                type="button"
                onClick={handleSaveNote}
                className="btn-secondary w-full justify-center text-xs"
              >
                {noteSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Nota guardada
                  </>
                ) : (
                  'Guardar nota'
                )}
              </button>
            </div>
          </aside>
        )}
      </div>
      </div>

      {previewResource && (
        <ResourcePreview
          resource={previewResource}
          onClose={() => setPreviewResource(null)}
        />
      )}
    </>
  )
}
