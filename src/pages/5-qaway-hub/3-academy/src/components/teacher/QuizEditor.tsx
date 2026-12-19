import { useState, useEffect, useCallback, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  deleteQuiz,
  getLessonQuiz,
  updateQuestion,
  updateQuiz,
  type QuizQuestionInput,
} from '@/lib/services/quizzes'
import { normalizeAssessmentSettings } from '@/lib/services/courses'
import type { CourseAssessmentSettings, Quiz, QuizExamKind, QuizQuestion } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

const EXAM_KIND_OPTIONS: Array<{
  value: QuizExamKind
  label: string
  settingKey: keyof Pick<CourseAssessmentSettings, 'entry_exam' | 'practice_quizzes' | 'final_exam'>
}> = [
  { value: 'entry', label: 'Examen de entrada', settingKey: 'entry_exam' },
  { value: 'practice', label: 'Práctica / intermedia', settingKey: 'practice_quizzes' },
  { value: 'final', label: 'Examen final', settingKey: 'final_exam' },
]

const lessonQuizCache = new Map<string, Quiz | null>()

export default function QuizEditor({
  lessonId,
  defaultCollapsed = false,
  assessmentSettings,
}: {
  lessonId: string
  defaultCollapsed?: boolean
  assessmentSettings?: CourseAssessmentSettings
}) {
  const normalizedSettings = normalizeAssessmentSettings(assessmentSettings)
  const hasEnabledExamKind =
    normalizedSettings.entry_exam ||
    normalizedSettings.practice_quizzes ||
    normalizedSettings.final_exam
  const [quiz, setQuiz] = useState<Quiz | null>(() => lessonQuizCache.get(lessonId) ?? null)
  const [loading, setLoading] = useState(() => !lessonQuizCache.has(lessonId))
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [editingSettings, setEditingSettings] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null)
  const [expandedQuestionIds, setExpandedQuestionIds] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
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

  useEffect(() => {
    setCollapsed(defaultCollapsed)
  }, [defaultCollapsed, lessonId])

  useEffect(() => {
    setFormOpen(false)
    setEditingQuestionId(null)
    setExpandedQuestionIds({})
    setEditingSettings(false)
    setSuccessMsg(null)
    setActionError(null)
  }, [lessonId])

  useEffect(() => {
    if (!successMsg) return
    const timer = window.setTimeout(() => setSuccessMsg(null), 4000)
    return () => window.clearTimeout(timer)
  }, [successMsg])

  const loadQuiz = useCallback(async () => {
    const cached = lessonQuizCache.get(lessonId)
    if (cached !== undefined) {
      setQuiz(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    try {
      const data = await getLessonQuiz(lessonId)
      lessonQuizCache.set(lessonId, data)
      setQuiz(data)
      setActionError(null)
    } catch (err) {
      console.error('Error loading quiz:', err)
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setActionError('Error al cargar quiz: ' + message)
    } finally {
      setLoading(false)
    }
  }, [lessonId])

  useEffect(() => {
    if (!lessonId) return
    loadQuiz()
  }, [lessonId, loadQuiz])

  function closeQuestionForm() {
    setFormOpen(false)
    setEditingQuestionId(null)
  }

  function toggleQuestionExpanded(questionId: string) {
    setExpandedQuestionIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }))
  }

  function applyQuizUpdate(updater: (prev: Quiz) => Quiz) {
    setQuiz((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      lessonQuizCache.set(lessonId, next)
      return next
    })
  }

  async function handleCreateQuiz() {
    setSaving(true)
    setActionError(null)
    setSuccessMsg(null)
    try {
      const data = await createQuiz(lessonId)
      const normalized: Quiz = { ...data, questions: data.questions ?? [] }
      lessonQuizCache.set(lessonId, normalized)
      setQuiz(normalized)
      setCollapsed(false)
      setEditingSettings(false)
      setSuccessMsg('Quiz creado correctamente')
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setActionError('Error al crear quiz: ' + message)
    } finally {
      setSaving(false)
    }
  }

  function handleDeleteQuiz() {
    if (!quiz) return
    const quizId = quiz.id
    setDialogState({
      open: true,
      title: 'Eliminar quiz',
      message: '¿Eliminar todo el quiz y sus preguntas?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        setSaving(true)
        try {
          await deleteQuiz(quizId)
          lessonQuizCache.set(lessonId, null)
          setQuiz(null)
          setEditingSettings(false)
          closeQuestionForm()
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
          showAlert('Error al eliminar', 'Error al eliminar: ' + message)
        } finally {
          setSaving(false)
        }
      },
    })
  }

  async function handleSaveQuestion(data: QuizQuestionInput) {
    if (!quiz) return
    setSaving(true)
    setActionError(null)
    setSuccessMsg(null)
    const isEditing = Boolean(editingQuestionId)
    try {
      if (editingQuestionId) {
        const current = (quiz.questions || []).find((q) => q.id === editingQuestionId)
        const updated = await updateQuestion(editingQuestionId, {
          ...data,
          sort_order: current?.sort_order ?? 0,
        })
        applyQuizUpdate((prev) => ({
          ...prev,
          questions: (prev.questions || []).map((q) => (q.id === editingQuestionId ? updated : q)),
        }))
      } else {
        const created = await addQuestion(quiz.id, {
          ...data,
          sort_order: quiz.questions?.length || 0,
        })
        applyQuizUpdate((prev) => ({
          ...prev,
          questions: [...(prev.questions || []), created],
        }))
      }
      closeQuestionForm()
      setSuccessMsg(isEditing ? 'Pregunta actualizada correctamente' : 'Pregunta agregada correctamente')
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setActionError(
        (isEditing ? 'Error al actualizar pregunta: ' : 'Error al agregar pregunta: ') + message,
      )
    } finally {
      setSaving(false)
    }
  }

  function handleDeleteQuestion(questionId: string) {
    setDialogState({
      open: true,
      title: 'Eliminar pregunta',
      message: '¿Eliminar esta pregunta?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        setSaving(true)
        setActionError(null)
        setSuccessMsg(null)
        try {
          await deleteQuestion(questionId)
          if (editingQuestionId === questionId) closeQuestionForm()
          applyQuizUpdate((prev) => ({
            ...prev,
            questions: (prev.questions || []).filter((q) => q.id !== questionId),
          }))
          setSuccessMsg('Pregunta eliminada')
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
          setActionError('Error al eliminar pregunta: ' + message)
          setDialogState((prev) => ({ ...prev, open: false }))
        } finally {
          setSaving(false)
        }
      },
    })
  }

  async function handleUpdateSettings(updates: {
    title: string
    passing_score: number
    max_attempts: number
    exam_kind: QuizExamKind
  }) {
    if (!quiz) return
    setSaving(true)
    setActionError(null)
    setSuccessMsg(null)
    try {
      const updated = await updateQuiz(quiz.id, updates)
      applyQuizUpdate((prev) => ({
        ...prev,
        ...updated,
        questions: prev.questions,
      }))
      setSuccessMsg('Ajustes del quiz guardados correctamente')
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setActionError('Error al actualizar ajustes del quiz: ' + message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  const confirmModal = (
    <AcademyConfirmModal
      open={dialogState.open}
      title={dialogState.title}
      message={dialogState.message}
      variant={dialogState.variant}
      confirmLabel={dialogState.confirmLabel}
      hideCancel={dialogState.hideCancel}
      loading={dialogLoading}
      onConfirm={handleDialogConfirm}
      onCancel={() => !dialogLoading && setDialogState((prev) => ({ ...prev, open: false }))}
    />
  )

  const feedbackBanner = (
    <>
      {successMsg && (
        <div className="px-3.5 pt-2.5 pb-1">
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        </div>
      )}
      {actionError && (
        <div className="px-3.5 pt-2.5 pb-1">
          <InlineError message={actionError} onClose={() => setActionError(null)} />
        </div>
      )}
    </>
  )

  if (!quiz && !loading) {
    return (
      <div>
        <div className="acad-section-card">
          <div className="acad-section-header acad-section-header--quiz">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="acad-section-toggle"
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expandir quiz' : 'Contraer quiz'}
            >
              {collapsed ? (
                <ChevronDown className="acad-section-chevron" />
              ) : (
                <ChevronUp className="acad-section-chevron" />
              )}
              <HelpCircle className="h-4 w-4 shrink-0 text-violet-600" />
              <span className="truncate">Quiz (0)</span>
            </button>
            <div className="acad-section-actions">
              <button
                type="button"
                onClick={() => {
                  setCollapsed(false)
                  void handleCreateQuiz()
                }}
                disabled={saving || !hasEnabledExamKind}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Creando…
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Crear quiz
                  </>
                )}
              </button>
            </div>
          </div>
          {!hasEnabledExamKind && (
            <div className="px-3.5 py-2.5 text-[13px] text-amber-800 bg-amber-50 border-t border-amber-200/70">
              No hay tipos de evaluación habilitados en este curso. Actívalos en la pestaña{' '}
              <strong>Configuración</strong> del curso para crear un quiz.
            </div>
          )}
          {feedbackBanner}
        </div>
        {confirmModal}
      </div>
    )
  }

  if (!quiz) return null

  const questionCount = quiz.questions?.length || 0
  const editingQuestion: QuizQuestion | null =
    editingQuestionId ? (quiz.questions || []).find((q) => q.id === editingQuestionId) ?? null : null

  return (
    <div>
      <div className="acad-section-card">
        {/* Header */}
        <div
          className={`acad-section-header acad-section-header--quiz ${
            !collapsed ? 'is-open' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="acad-section-toggle"
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expandir quiz' : 'Contraer quiz'}
            >
              {collapsed ? (
                <ChevronDown className="acad-section-chevron" />
              ) : (
                <ChevronUp className="acad-section-chevron" />
              )}
              <HelpCircle className="h-4 w-4 text-violet-600 shrink-0" />
              <span className="truncate">Quiz ({questionCount})</span>
            </button>
            <span className="content-meta shrink-0">
              · {quiz.passing_score}% ·{' '}
              {quiz.max_attempts === 0 ? 'Ilimitados' : `${quiz.max_attempts} int.`}
              {quiz.exam_kind === 'entry' && (
                <span className="ml-2 inline-flex items-center rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700">
                  Entrada
                </span>
              )}
              {quiz.exam_kind === 'final' && (
                <span className="ml-2 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  Final
                </span>
              )}
            </span>
          </div>
          <div className="acad-section-actions">
            {!formOpen && (
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg(null)
                  setEditingQuestionId(null)
                  setFormOpen(true)
                  setCollapsed(false)
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar pregunta
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCollapsed(false)
                setEditingSettings((prev) => !prev)
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                editingSettings
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-surface-400 hover:bg-primary-50 hover:text-primary-600'
              }`}
              title="Ajustes del quiz"
              data-tooltip="Ajustes del quiz"
              aria-label="Ajustes del quiz"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDeleteQuiz}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
              data-tooltip="Eliminar quiz"
              aria-label="Eliminar quiz"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {feedbackBanner}

        {!collapsed && (
          <>
            {/* Settings */}
            {editingSettings && (
              <QuizSettingsForm
                key={quiz.id}
                quiz={quiz}
                assessmentSettings={normalizedSettings}
                saving={saving}
                onSave={handleUpdateSettings}
                onCancel={() => setEditingSettings(false)}
              />
            )}

            {/* Questions list */}
            {quiz.questions && quiz.questions.length > 0 && (
              <div className="divide-y divide-surface-100">
                {quiz.questions.map((q, idx) => {
                  const isExpanded = Boolean(expandedQuestionIds[q.id])
                  const nonEmptyOptions = (q.options || [])
                    .map((opt, optIdx) => ({ opt: String(opt || ''), optIdx }))
                    .filter(({ opt }) => opt.trim().length > 0)
                  const correctIdx = q.correct_index ?? -1
                  const correctOptionText =
                    correctIdx >= 0 ? String(q.options?.[correctIdx] || '').trim() : ''
                  return (
                    <div key={q.id} className="acad-section-item">
                      <div className="min-w-0 flex-1">
                        <p className="acad-item-title">
                          {idx + 1}. {q.question}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-normal leading-[1.5] text-surface-700">
                          <span className="inline-flex min-w-0 items-center gap-1 font-medium text-emerald-700">
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="truncate">{correctOptionText || 'Sin respuesta correcta'}</span>
                          </span>
                          <span className="shrink-0">
                            · {nonEmptyOptions.length}{' '}
                            {nonEmptyOptions.length === 1 ? 'alternativa' : 'alternativas'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleQuestionExpanded(q.id)}
                            aria-expanded={isExpanded}
                            className="ml-1 inline-flex shrink-0 cursor-pointer items-center gap-0.5 font-medium text-primary-600 hover:underline"
                          >
                            <span>{isExpanded ? 'Ocultar alternativas' : 'Ver alternativas'}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        {isExpanded && (
                          <div className="mt-2 space-y-1.5 border-l-2 border-surface-200 pl-3">
                            {nonEmptyOptions.map(({ opt, optIdx }) => (
                              <div
                                key={optIdx}
                                className={`flex items-center gap-1.5 text-[13px] ${
                                  optIdx === q.correct_index ? 'font-medium text-emerald-700' : 'text-surface-500'
                                }`}
                              >
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                                    optIdx === q.correct_index
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-surface-100 text-surface-500'
                                  }`}
                                >
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                                <span>{opt}</span>
                                {optIdx === q.correct_index && (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                )}
                              </div>
                            ))}
                            {q.explanation && (
                              <p className="pt-1 text-[13px] italic text-surface-500">{q.explanation}</p>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestionId(q.id)
                            setFormOpen(true)
                            setCollapsed(false)
                          }}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-surface-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                          data-tooltip="Editar pregunta"
                          aria-label="Editar pregunta"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-surface-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          data-tooltip="Eliminar pregunta"
                          aria-label="Eliminar pregunta"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Question form */}
            {formOpen && (
              <div className={`px-3.5 py-3 bg-surface-100/60 ${questionCount > 0 ? 'border-t border-surface-100' : ''}`}>
                <p className="mb-2 text-[13px] font-semibold text-surface-700">
                  {editingQuestionId ? 'Editar pregunta' : 'Nueva pregunta'}
                </p>
                <QuestionForm
                  key={editingQuestionId ?? 'new'}
                  initial={
                    editingQuestion
                      ? {
                          question: editingQuestion.question,
                          options: editingQuestion.options || ['', '', '', ''],
                          correct_index: editingQuestion.correct_index ?? 0,
                          explanation: editingQuestion.explanation || '',
                        }
                      : undefined
                  }
                  onSave={handleSaveQuestion}
                  onCancel={closeQuestionForm}
                  saving={saving}
                />
              </div>
            )}

            {questionCount === 0 && !formOpen && !editingSettings && (
              <p className="px-3.5 py-3 text-[13px] text-surface-400 text-center">
                Sin preguntas aún. Usa «+ Agregar pregunta» para empezar.
              </p>
            )}
          </>
        )}
      </div>
      {confirmModal}
    </div>
  )
}

function InlineError({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-700"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
      <span className="min-w-0 flex-1 font-medium">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
        aria-label="Cerrar error"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  )
}

function QuizSettingsForm({
  quiz,
  assessmentSettings,
  saving,
  onSave,
  onCancel,
}: {
  quiz: Quiz
  assessmentSettings: CourseAssessmentSettings
  saving: boolean
  onSave: (updates: {
    title: string
    passing_score: number
    max_attempts: number
    exam_kind: QuizExamKind
  }) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(quiz.title || 'Quiz de la lección')
  const [passingScore, setPassingScore] = useState(String(quiz.passing_score ?? 70))
  const [maxAttempts, setMaxAttempts] = useState(String(quiz.max_attempts ?? 0))
  const [examKind, setExamKind] = useState<QuizExamKind>(quiz.exam_kind ?? 'practice')
  const [error, setError] = useState('')
  const currentKind: QuizExamKind = quiz.exam_kind ?? 'practice'
  const availableExamOptions = EXAM_KIND_OPTIONS.filter(
    (opt) => assessmentSettings[opt.settingKey] || opt.value === currentKind,
  )

  useEffect(() => {
    setTitle(quiz.title || 'Quiz de la lección')
    setPassingScore(String(quiz.passing_score ?? 70))
    setMaxAttempts(String(quiz.max_attempts ?? 0))
    setExamKind(quiz.exam_kind ?? 'practice')
  }, [quiz.title, quiz.passing_score, quiz.max_attempts, quiz.exam_kind])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setError('Escribe un título para el quiz.')
      return
    }
    const passing = Number(passingScore)
    if (!Number.isFinite(passing) || passing < 0 || passing > 100) {
      setError('El porcentaje para aprobar debe estar entre 0 y 100.')
      return
    }
    const attempts = Number(maxAttempts)
    if (!Number.isFinite(attempts) || attempts < 0 || !Number.isInteger(attempts)) {
      setError('Los intentos máximos deben ser un número entero mayor o igual a 0.')
      return
    }

    await onSave({
      title: cleanTitle,
      passing_score: Math.round(passing),
      max_attempts: attempts,
      exam_kind: examKind,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 border-b border-surface-100 bg-surface-100/60 px-3.5 py-3"
    >
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-[220px] flex-1">
          <label className="label-field text-[13px]">Título del quiz</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-[13px] py-1.5"
            placeholder="Ej: Comprueba tus conocimientos"
          />
        </div>
        <div>
          <label className="label-field text-[13px]">Porcentaje para aprobar (%)</label>
          <input
            type="number"
            value={passingScore}
            onChange={(e) => setPassingScore(e.target.value)}
            min={0}
            max={100}
            className="input-field text-[13px] w-24 py-1.5"
          />
        </div>
        <div>
          <label className="label-field text-[13px]">Intentos máximos</label>
          <input
            type="number"
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
            min={0}
            className="input-field text-[13px] w-24 py-1.5"
          />
        </div>
        <div>
          <label className="label-field text-[13px]">Tipo de evaluación</label>
          <select
            value={examKind}
            onChange={(e) => setExamKind(e.target.value as QuizExamKind)}
            className="input-field text-[13px] py-1.5"
          >
            {availableExamOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
                {!assessmentSettings[opt.settingKey] ? ' (deshabilitado)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="submit" disabled={saving} className="btn-primary btn-sm">
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Guardando…
              </>
            ) : (
              'Guardar ajustes'
            )}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setError('')
              onCancel()
            }}
            className="btn-secondary btn-sm"
          >
            Cancelar
          </button>
        </div>
      </div>
      <p className="content-meta">
        El porcentaje solo define si la práctica se muestra como aprobada y completa la lección al aprobar.
        No asigna nota al curso. Usa 0 intentos para permitir intentos ilimitados.
      </p>
      {error && <InlineError message={error} onClose={() => setError('')} />}
    </form>
  )
}

function QuestionForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: QuizQuestionInput
  onSave: (data: QuizQuestionInput) => Promise<void> | void
  onCancel: () => void
  saving: boolean
}) {
  const [question, setQuestion] = useState(initial?.question || '')
  const [options, setOptions] = useState<string[]>(() => {
    const base = [...(initial?.options || ['', '', '', ''])]
    while (base.length < 4) base.push('')
    return base.slice(0, 4)
  })
  const [correctIndex, setCorrectIndex] = useState(initial?.correct_index ?? 0)
  const [explanation, setExplanation] = useState(initial?.explanation || '')
  const [error, setError] = useState('')

  function handleOptionChange(idx: number, value: string) {
    setOptions((prev) => {
      const next = [...prev]
      next[idx] = value
      return next
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (!question.trim()) { setError('Escribe la pregunta'); return }
    const validOptions = options.filter((o) => o.trim())
    if (validOptions.length < 2) { setError('Agrega al menos 2 opciones'); return }
    if (correctIndex >= options.length || !options[correctIndex]?.trim()) {
      setError('Selecciona una respuesta correcta válida')
      return
    }

    const cleanOptions = options.map((o) => o.trim())
    await onSave({
      question: question.trim(),
      options: cleanOptions,
      correct_index: correctIndex,
      explanation: explanation.trim(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="label-field text-[13px]">Pregunta</label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="input-field acad-desc-textarea text-[13px] py-2"
          rows={3}
          placeholder="¿Cuál es la capital de Francia?"
        />
      </div>

      <div>
        <label className="label-field text-[13px] mb-1">Opciones</label>
        <div className="space-y-1.5">
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCorrectIndex(idx)}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 cursor-pointer ${
                  correctIndex === idx
                    ? 'bg-emerald-500 text-white ring-2 ring-emerald-200'
                    : 'bg-surface-100 text-surface-500'
                }`}
                data-tooltip={`Opción ${String.fromCharCode(65 + idx)}${correctIndex === idx ? ' (correcta)' : ''}`}
                aria-label={`Marcar opción ${String.fromCharCode(65 + idx)} como correcta`}
              >
                {String.fromCharCode(65 + idx)}
              </button>
              <input
                type="text"
                value={opt}
                onChange={(e) => handleOptionChange(idx, e.target.value)}
                className="input-field text-[13px] py-1.5 flex-1"
                placeholder={`Opción ${String.fromCharCode(65 + idx)}`}
              />
              {correctIndex === idx && (
                <span className="text-[13px] text-emerald-600 font-medium shrink-0">Correcta</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="label-field text-[13px]">Explicación (opcional)</label>
        <input
          type="text"
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          className="input-field text-[13px] py-1.5"
          placeholder="Se muestra después de responder"
        />
      </div>

      {error && <InlineError message={error} onClose={() => setError('')} />}

      <div className="flex items-center gap-2">
        <button type="submit" disabled={saving} className="btn-primary btn-sm">
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Guardando…
            </>
          ) : initial ? (
            'Guardar pregunta'
          ) : (
            'Agregar pregunta'
          )}
        </button>
        <button
          type="button"
          disabled={saving}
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
