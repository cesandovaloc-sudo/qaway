import { useState, useEffect, useCallback } from 'react'
import { ChevronDown, ChevronUp, GripVertical, HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { getLessonQuiz, createQuiz, deleteQuiz, addQuestion, deleteQuestion, updateQuiz, type QuizQuestionInput } from '@/lib/services/quizzes'
import type { Quiz } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

const lessonQuizCache = new Map<string, Quiz | null>()

export default function QuizEditor({
  lessonId,
  defaultCollapsed = false,
}: {
  lessonId: string
  defaultCollapsed?: boolean
}) {
  const [quiz, setQuiz] = useState<Quiz | null>(() => lessonQuizCache.get(lessonId) ?? null)
  const [loading, setLoading] = useState(() => !lessonQuizCache.has(lessonId))
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [editing, setEditing] = useState(false)
  const [showNewQuestion, setShowNewQuestion] = useState(false)
  const [saving, setSaving] = useState(false)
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
    } catch (err) {
      console.error('Error loading quiz:', err)
    } finally {
      setLoading(false)
    }
  }, [lessonId])

  useEffect(() => {
    if (!lessonId) return
    loadQuiz()
  }, [lessonId, loadQuiz])

  async function handleCreateQuiz() {
    setSaving(true)
    try {
      const data = await createQuiz(lessonId)
      lessonQuizCache.set(lessonId, data)
      setQuiz(data)
      setEditing(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      showAlert('Error al crear quiz', 'Error al crear quiz: ' + message)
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
          setQuiz(null)
          setEditing(false)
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

  async function handleAddQuestion(data: QuizQuestionInput) {
    if (!quiz) return
    setSaving(true)
    try {
      await addQuestion(quiz.id, {
        ...data,
        sort_order: (quiz.questions?.length || 0),
      })
      await loadQuiz()
      setShowNewQuestion(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      showAlert('Error al agregar pregunta', 'Error al agregar pregunta: ' + message)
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
        try {
          await deleteQuestion(questionId)
          await loadQuiz()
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

  async function handleUpdateSettings(passingScore: number, maxAttempts: number) {
    if (!quiz) return
    setSaving(true)
    try {
      await updateQuiz(quiz.id, {
        passing_score: passingScore || 70,
        max_attempts: maxAttempts || 0,
      })
      await loadQuiz()
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      showAlert('Error al actualizar', 'Error al actualizar: ' + message)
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

  if (!quiz && !loading) {
    return (
      <div>
        <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-2 bg-violet-50/70 px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-surface-900">
              <GripVertical className="h-3.5 w-3.5 text-surface-400" />
              <HelpCircle className="h-4 w-4 text-violet-600" />
              Quiz (0)
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCollapsed(false)
                  void handleCreateQuiz()
                }}
                disabled={saving}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {saving ? 'Creando...' : 'Crear quiz'}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-surface-500 hover:bg-white/70 transition-colors cursor-pointer"
                aria-label={collapsed ? 'Expandir quiz' : 'Contraer quiz'}
              >
                {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
        {confirmModal}
      </div>
    )
  }

  if (!quiz) return null

  const questionCount = quiz.questions?.length || 0

  return (
    <div>
      <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-2 bg-violet-50/70 px-3.5 py-2.5 ${
            !collapsed ? 'border-b border-violet-100' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripVertical className="h-3.5 w-3.5 text-surface-400 shrink-0" />
            <HelpCircle className="h-4 w-4 text-violet-600 shrink-0" />
            <span className="text-[13px] font-semibold text-surface-900 truncate">
              Quiz: {quiz.title}
            </span>
            <span className="rounded-md border border-violet-200 bg-white px-2.5 py-0.5 text-[13px] font-medium text-violet-700 shrink-0">
              {questionCount} {questionCount === 1 ? 'pregunta' : 'preguntas'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCollapsed(false)
                setEditing(!editing)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-surface-700 hover:bg-surface-50 transition-colors cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              {editing ? 'Listo' : 'Editar'}
            </button>
            <button
              type="button"
              onClick={handleDeleteQuiz}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
              data-tooltip="Eliminar quiz"
              aria-label="Eliminar quiz"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-surface-500 hover:bg-white/70 transition-colors cursor-pointer"
              aria-label={collapsed ? 'Expandir quiz' : 'Contraer quiz'}
            >
              {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {!collapsed && (
          <>
            {/* Settings */}
            {editing && (
              <div className="flex flex-wrap items-center gap-4 px-3.5 py-2.5 bg-surface-50/50 border-b border-surface-100">
                <div>
                  <label className="text-[13px] font-medium text-surface-600 block mb-0.5">Nota mínima (%)</label>
                  <input
                    type="number"
                    defaultValue={quiz.passing_score ?? 70}
                    min={0}
                    max={100}
                    className="input-field text-[13px] w-24 py-1"
                    onBlur={e => handleUpdateSettings(Number(e.target.value), quiz.max_attempts ?? 0)}
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-surface-600 block mb-0.5">Intentos máx.</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      defaultValue={quiz.max_attempts ?? 0}
                      min={0}
                      className="input-field text-[13px] w-24 py-1"
                      onBlur={e => handleUpdateSettings(quiz.passing_score ?? 70, Number(e.target.value))}
                    />
                    <span className="text-[13px] text-surface-400">0 = ilimitado</span>
                  </div>
                </div>
              </div>
            )}

            {/* Questions list */}
            {quiz.questions && quiz.questions.length > 0 && (
              <div className="divide-y divide-surface-100">
                {quiz.questions.map((q, idx) => (
                  <div key={q.id} className="px-3.5 py-2.5 hover:bg-surface-50/70">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-medium text-surface-800 flex-1">
                        {idx + 1}. {q.question}
                      </p>
                      {editing && (
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                          data-tooltip="Eliminar pregunta"
                          aria-label="Eliminar pregunta"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {(q.options || []).map((opt, optIdx) => {
                        if (!String(opt || '').trim()) return null
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center gap-1.5 text-[13px] ${
                              optIdx === q.correct_index ? 'text-emerald-700 font-medium' : 'text-surface-500'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[13px] font-semibold shrink-0 ${
                                optIdx === q.correct_index
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-surface-100 text-surface-500'
                              }`}
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                            {optIdx === q.correct_index && <span className="text-emerald-500">✓</span>}
                          </div>
                        )
                      })}
                    </div>
                    {q.explanation && (
                      <p className="mt-1.5 text-[13px] text-surface-400 italic">{q.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add question button / form */}
            {editing && !showNewQuestion && (
              <div className={`px-3.5 py-2.5 ${questionCount > 0 ? 'border-t border-surface-100' : ''}`}>
                <button
                  type="button"
                  onClick={() => setShowNewQuestion(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar pregunta
                </button>
              </div>
            )}

            {editing && showNewQuestion && (
              <div className={`px-3.5 py-3 bg-surface-50/40 ${questionCount > 0 ? 'border-t border-surface-100' : ''}`}>
                <NewQuestionForm
                  onSave={handleAddQuestion}
                  onCancel={() => setShowNewQuestion(false)}
                  saving={saving}
                />
              </div>
            )}

            {!editing && questionCount === 0 && (
              <p className="px-3.5 py-3 text-[13px] text-surface-400 text-center">
                Sin preguntas aún. Edita para agregar.
              </p>
            )}
          </>
        )}
      </div>
      {confirmModal}
    </div>
  )
}

function NewQuestionForm({
  onSave,
  onCancel,
  saving,
}: {
  onSave: (data: QuizQuestionInput) => void
  onCancel: () => void
  saving: boolean
}) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [explanation, setExplanation] = useState('')
  const [error, setError] = useState('')

  function handleOptionChange(idx: number, value: string) {
    setOptions(prev => {
      const next = [...prev]
      next[idx] = value
      return next
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!question.trim()) { setError('Escribe la pregunta'); return }
    const validOptions = options.filter(o => o.trim())
    if (validOptions.length < 2) { setError('Agrega al menos 2 opciones'); return }
    if (correctIndex >= options.length || !options[correctIndex]?.trim()) {
      setError('Selecciona una respuesta correcta válida')
      return
    }

    onSave({
      question: question.trim(),
      options,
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
          onChange={e => setQuestion(e.target.value)}
          className="input-field text-[13px] py-1.5"
          rows={2}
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
              >
                {String.fromCharCode(65 + idx)}
              </button>
              <input
                type="text"
                value={opt}
                onChange={e => handleOptionChange(idx, e.target.value)}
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
          onChange={e => setExplanation(e.target.value)}
          className="input-field text-[13px] py-1.5"
          placeholder="Se muestra después de responder"
        />
      </div>

      {error && <p className="text-[13px] text-red-600">{error}</p>}

      <div className="flex items-center gap-2">
        <button type="submit" disabled={saving} className="btn-primary !min-h-0 h-8 !py-0 px-3.5 text-[13px]">
          {saving ? 'Guardando...' : 'Agregar pregunta'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary !min-h-0 h-8 !py-0 px-3 text-[13px]">
          Cancelar
        </button>
      </div>
    </form>
  )
}
