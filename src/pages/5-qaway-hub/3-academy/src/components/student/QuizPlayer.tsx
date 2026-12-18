import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, RotateCcw } from 'lucide-react'
import {
  getLessonQuiz,
  getStudentAttempts,
  submitQuizAttempt,
  type QuizAnswerInput,
} from '@/lib/services/quizzes'
import { updateLessonProgressV2 } from '@/lib/services/progressV2'
import { useAuth } from '@/contexts/AuthContext'
import type { Quiz, QuizAttempt, QuizExamKind } from '@/lib/types'

const EXAM_KIND_BADGE: Record<QuizExamKind, string> = {
  entry: 'Examen de entrada',
  final: 'Examen final',
  practice: 'Práctica',
}

interface AttemptResult {
  score: number
  correctCount: number
  total: number
  answers: QuizAnswerInput[]
}

type PlayerPhase = 'overview' | 'taking' | 'results'

export default function QuizPlayer({
  lessonId,
  onPassed,
}: {
  lessonId: string
  onPassed?: () => void
}) {
  const { user } = useAuth()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(true)
  const [phase, setPhase] = useState<PlayerPhase>('overview')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({})
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null)
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [markedComplete, setMarkedComplete] = useState(false)

  const loadQuiz = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getLessonQuiz(lessonId)
      setQuiz(data)
      if (data && user) {
        const studentAttempts = await getStudentAttempts(data.id, user.id)
        setAttempts(studentAttempts)
      } else {
        setAttempts([])
      }
    } catch (err) {
      console.error('Error loading quiz:', err)
      setError('No se pudo cargar la práctica. Intenta recargar la página.')
    } finally {
      setLoading(false)
    }
  }, [lessonId, user])

  useEffect(() => {
    if (!lessonId) return
    setPhase('overview')
    setAttemptResult(null)
    setSelectedAnswers({})
    setCurrentIndex(0)
    setMarkedComplete(false)
    loadQuiz()
  }, [lessonId, loadQuiz])

  function handleSelect(questionId: string, optionIndex: number) {
    if (phase !== 'taking') return
    setError(null)
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }))
  }

  function startAttempt() {
    if (!quiz) return
    const maxAttempts = quiz.max_attempts ?? 0
    if (maxAttempts > 0 && attempts.length >= maxAttempts) return
    setSelectedAnswers({})
    setAttemptResult(null)
    setError(null)
    setMarkedComplete(false)
    setCurrentIndex(0)
    setPhase('taking')
  }

  async function handleSubmit() {
    if (!quiz || !user) return
    const questions = quiz.questions || []
    if (questions.length === 0) return
    const answered = questions.filter((q) => selectedAnswers[q.id] !== undefined).length
    if (answered < questions.length) {
      setError('Responde todas las preguntas antes de enviar.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const answers: QuizAnswerInput[] = questions.map((q) => ({
        question_id: q.id,
        selected_index: selectedAnswers[q.id],
        correct: selectedAnswers[q.id] === q.correct_index,
      }))

      const correctCount = answers.filter((a) => a.correct).length
      const score = Math.round((correctCount / questions.length) * 100)

      await submitQuizAttempt(quiz.id, user.id, answers, score)

      const passingScore = quiz.passing_score ?? 0
      const passed = score >= passingScore
      setAttemptResult({ score, correctCount, total: questions.length, answers })

      const refreshedAttempts = await getStudentAttempts(quiz.id, user.id)
      setAttempts(refreshedAttempts)
      setPhase('results')

      // Aprobar la práctica completa la lección sin borrar el avance del video.
      if (passed) {
        try {
          await updateLessonProgressV2(lessonId, {
            secondsWatched: 0,
            lastPosition: 0,
            completed: true,
          })
          setMarkedComplete(true)
          onPassed?.()
        } catch (progressErr) {
          console.warn('No se pudo marcar la lección como completada tras aprobar el quiz:', progressErr)
        }
      }
    } catch (err) {
      console.error('Error submitting quiz:', err)
      setError('No se pudo enviar la práctica. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <div className="card-soft p-8 text-center">
        <HelpCircle className="mx-auto mb-3 h-8 w-8 text-surface-400" />
        <h3 className="card-title mb-1">Sin práctica disponible</h3>
        <p className="content-meta">Esta lección no tiene preguntas de práctica.</p>
      </div>
    )
  }

  const questions = quiz.questions
  const passingScore = quiz.passing_score ?? 0
  const maxAttempts = quiz.max_attempts ?? 0
  const attemptsUsed = attempts.length
  const canAttempt = maxAttempts === 0 || attemptsUsed < maxAttempts
  const bestAttempt = attempts.reduce<QuizAttempt | null>((best, attempt) => {
    if (!best) return attempt
    return (attempt.score ?? 0) > (best.score ?? 0) ? attempt : best
  }, null)
  const hasAttempts = attemptsUsed > 0 && Boolean(bestAttempt)

  // ─── Vista de resultados ───
  if (phase === 'results' && (attemptResult || bestAttempt)) {
    const bestAnswers = (bestAttempt?.answers as QuizAnswerInput[] | null) || []
    const result: AttemptResult = attemptResult || {
      score: bestAttempt?.score ?? 0,
      correctCount: bestAnswers.filter((a) => a.correct).length,
      total: questions.length,
      answers: bestAnswers,
    }
    const passed = result.score >= passingScore
    const showingBest = !attemptResult && Boolean(bestAttempt)

    return (
      <div className="space-y-5">
        <div className="card-soft p-6 text-center">
          <div
            className={`mb-3 inline-flex h-16 w-16 items-center justify-center rounded-full ${
              passed ? 'badge-success' : 'badge-warning'
            }`}
          >
            <span className="text-2xl font-bold">{result.score}%</span>
          </div>
          <h3 className="card-title mb-1">
            {passed ? '¡Aprobado!' : 'Sigue practicando'}
          </h3>
          <p className="content-meta">
            {result.correctCount} de {result.total} respuestas correctas
            {passingScore > 0 && ` · Mínimo para aprobar: ${passingScore}%`}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {showingBest && (
              <span className="badge-primary">Mejor intento</span>
            )}
            {maxAttempts > 0 ? (
              <span className="badge">
                Intento {Math.min(attemptsUsed, maxAttempts)} de {maxAttempts}
              </span>
            ) : (
              <span className="badge">Intentos ilimitados</span>
            )}
            {markedComplete && (
              <span className="badge-success">Lección completada</span>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {canAttempt ? (
              <button type="button" onClick={startAttempt} className="btn-primary">
                <RotateCcw className="h-4 w-4" />
                {showingBest ? 'Intentar de nuevo' : 'Intentar de nuevo'}
              </button>
            ) : (
              <p className="badge-warning">
                Alcanzaste el límite de intentos de esta práctica.
              </p>
            )}
            {showingBest && (
              <button
                type="button"
                onClick={() => setPhase('overview')}
                className="btn-ghost"
              >
                Volver al inicio
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="card-title">Revisión de respuestas</h4>
          {questions.map((q, idx) => {
            const answer = result.answers?.find((a) => a.question_id === q.id)
            const isCorrect = answer?.correct
            return (
              <div
                key={q.id}
                className={`rounded-lg border p-4 ${
                  isCorrect
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-red-200 bg-red-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="flex-1 text-sm font-medium text-surface-900">
                    {idx + 1}. {q.question}
                  </p>
                  <span className={`shrink-0 ${isCorrect ? 'badge-success' : 'badge-danger'}`}>
                    {isCorrect ? 'Correcto' : 'Incorrecto'}
                  </span>
                </div>
                <div className="mt-2 space-y-1">
                  {(q.options || []).map((opt, optIdx) => (
                    <div
                      key={optIdx}
                      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs ${
                        optIdx === q.correct_index
                          ? 'bg-emerald-100 font-medium text-emerald-800'
                          : optIdx === answer?.selected_index && !isCorrect
                            ? 'bg-red-100 text-red-800'
                            : 'bg-white text-surface-500'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-xs font-bold ${
                          optIdx === q.correct_index
                            ? 'bg-emerald-500 text-white'
                            : optIdx === answer?.selected_index && !isCorrect
                              ? 'bg-red-500 text-white'
                              : 'bg-surface-200 text-surface-500'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      {opt}
                      {optIdx === q.correct_index && (
                        <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-emerald-600" />
                      )}
                    </div>
                  ))}
                </div>
                {q.explanation && (
                  <p className="mt-2 rounded-lg bg-white/60 px-3 py-2 text-xs italic text-surface-600">
                    {q.explanation}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ─── Vista inicial (resumen antes de comenzar) ───
  if (phase === 'overview') {
    return (
      <div className="space-y-4">
        <div className="card-soft p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <HelpCircle className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="card-title">{quiz.title || 'Práctica de la lección'}</h3>
                {quiz.exam_kind && (
                  <span className="badge-primary">{EXAM_KIND_BADGE[quiz.exam_kind]}</span>
                )}
              </div>
              <p className="content-meta mt-1">
                {questions.length} {questions.length === 1 ? 'pregunta' : 'preguntas'} de opción múltiple
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-surface-200 bg-white px-3 py-2">
              <p className="content-meta">Aprobación</p>
              <p className="card-title mt-0.5">{passingScore}%</p>
            </div>
            <div className="rounded-lg border border-surface-200 bg-white px-3 py-2">
              <p className="content-meta">Intentos</p>
              <p className="card-title mt-0.5">
                {maxAttempts > 0 ? `${attemptsUsed} de ${maxAttempts}` : 'Ilimitados'}
              </p>
            </div>
            <div className="rounded-lg border border-surface-200 bg-white px-3 py-2">
              <p className="content-meta">Mejor resultado</p>
              <p className="card-title mt-0.5">
                {hasAttempts ? `${bestAttempt?.score ?? 0}%` : 'Sin intentos'}
              </p>
            </div>
          </div>

          {hasAttempts && (
            <p className="content-meta mt-3">
              {(bestAttempt?.score ?? 0) >= passingScore
                ? 'Ya aprobaste esta práctica.'
                : 'Aún no alcanzas el porcentaje para aprobar.'}
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 text-[13px] text-red-600">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {canAttempt ? (
              <button type="button" onClick={startAttempt} className="btn-primary">
                {hasAttempts ? 'Intentar de nuevo' : 'Comenzar práctica'}
              </button>
            ) : (
              <span className="badge-warning">Límite de intentos alcanzado</span>
            )}
            {hasAttempts && (
              <button
                type="button"
                onClick={() => setPhase('results')}
                className="btn-secondary"
              >
                Revisar respuestas
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ─── Vista de preguntas ───
  const currentQuestion = questions[currentIndex]
  const answeredCount = Object.keys(selectedAnswers).length
  const allAnswered = answeredCount === questions.length
  const missingCount = questions.length - answeredCount

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="card-title truncate">{quiz.title || 'Práctica de la lección'}</h3>
          <p className="content-meta mt-0.5">
            Pregunta {currentIndex + 1} de {questions.length} · Mínimo {passingScore}%
          </p>
        </div>
        <span className="content-meta">{answeredCount} de {questions.length} respondidas</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-surface-100">
        <div
          className="h-full rounded-full bg-primary-500 transition-all duration-300"
          style={{ width: `${(answeredCount / questions.length) * 100}%` }}
        />
      </div>

      <div className="rounded-lg border border-surface-200 p-5">
        <p className="mb-4 text-sm font-medium text-surface-900">
          {currentQuestion.question}
        </p>
        <div className="space-y-2">
          {(currentQuestion.options || []).map((option, idx) => {
            const isSelected = selectedAnswers[currentQuestion.id] === idx
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(currentQuestion.id, idx)}
                aria-pressed={isSelected}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-all ${
                  isSelected
                    ? 'border-primary-300 bg-primary-50 text-primary-700 ring-1 ring-primary-200'
                    : 'border-surface-200 bg-white text-surface-700 hover:border-surface-300 hover:bg-surface-50'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isSelected
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface-100 text-surface-500'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1">{option}</span>
                {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-600" />}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {currentIndex > 0 && (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i - 1)}
              className="btn-ghost text-sm"
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </button>
          )}
          {currentIndex < questions.length - 1 && (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="btn-primary text-sm"
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!allAnswered && (
            <span className="content-meta">
              {missingCount === 1
                ? 'Falta 1 pregunta por responder'
                : `Faltan ${missingCount} preguntas por responder`}
            </span>
          )}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !allAnswered}
            className="btn-primary text-sm"
          >
            {submitting ? 'Enviando...' : 'Enviar respuestas'}
          </button>
        </div>
      </div>

      <div className="flex justify-center gap-1.5">
        {questions.map((q, idx) => {
          const answered = selectedAnswers[q.id] !== undefined
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Ir a la pregunta ${idx + 1}${answered ? ' (respondida)' : ''}`}
              aria-current={idx === currentIndex ? 'step' : undefined}
              className={`h-2.5 w-2.5 rounded-full transition-all ${
                idx === currentIndex
                  ? 'scale-125 bg-primary-600'
                  : answered
                    ? 'bg-primary-300'
                    : 'bg-surface-200 hover:bg-surface-300'
              }`}
            />
          )
        })}
      </div>
    </div>
  )
}
