import { useMemo, type ComponentType } from 'react'
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  HelpCircle,
  ListChecks,
  Paperclip,
  RotateCcw,
  Target,
} from 'lucide-react'
import type { Quiz, QuizExamKind } from '@/lib/types'
import type { TaskItem } from '@/lib/services/tasks'

export type LessonItemKind = 'video' | 'quiz' | 'task' | 'reading'
export type LessonCoverKind = Exclude<LessonItemKind, 'video'>

interface LessonItemCoverProps {
  kind: LessonCoverKind
  label: string
  title: string
  quiz: Quiz | null
  examKind?: QuizExamKind | null
  tasks: TaskItem[]
  resourcesCount: number
  content?: string | null
  onStart: () => void
}

interface ExpectItem {
  icon: ComponentType<{ className?: string }>
  text: string
}

const COVER_COPY: Record<
  LessonCoverKind,
  { eyebrow: string; cta: string; icon: ComponentType<{ className?: string }> }
> = {
  quiz: { eyebrow: 'Evaluación', cta: 'Comenzar evaluación', icon: HelpCircle },
  task: { eyebrow: 'Tarea práctica', cta: 'Ver tarea', icon: ClipboardCheck },
  reading: { eyebrow: 'Lectura', cta: 'Leer lección', icon: BookOpen },
}

const EXAM_KIND_LABEL: Record<QuizExamKind, string> = {
  entry: 'Examen de entrada',
  practice: 'Evaluación de práctica',
  final: 'Examen final',
}

const PREVIEW_MAX_CHARS = 280

/** Texto plano del HTML de la lección. DOMParser no ejecuta scripts y el resultado se pinta como texto. */
function htmlToPlainText(html: string): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim()
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`
}

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export default function LessonItemCover({
  kind,
  label,
  title,
  quiz,
  examKind,
  tasks,
  resourcesCount,
  content,
  onStart,
}: LessonItemCoverProps) {
  const copy = COVER_COPY[kind]
  const Icon = copy.icon
  const resolvedExamKind = kind === 'quiz' ? (examKind ?? quiz?.exam_kind ?? null) : null
  const eyebrowText = resolvedExamKind ? EXAM_KIND_LABEL[resolvedExamKind] : copy.eyebrow

  const { description, note, expect } = useMemo(() => {
    if (kind === 'quiz') {
      const questionsCount = quiz?.questions?.length ?? 0
      const passingScore = quiz?.passing_score ?? 0
      const maxAttempts = quiz?.max_attempts ?? 0
      const items: ExpectItem[] = [
        { icon: ListChecks, text: plural(questionsCount, 'pregunta', 'preguntas') },
        { icon: Target, text: `${passingScore}% para aprobar` },
        {
          icon: RotateCcw,
          text: maxAttempts === 0 ? 'Intentos ilimitados' : plural(maxAttempts, 'intento', 'intentos'),
        },
      ]
      return {
        description: 'Este es un ejercicio para comprobar si has entendido el tema.',
        note:
          passingScore > 0
            ? `Para aprobar necesitas obtener ${passingScore}% o más.`
            : 'Completa todas las preguntas para registrar tu avance.',
        expect: items,
      }
    }

    if (kind === 'task') {
      const firstDescription = tasks[0]?.description?.trim()
      const hasAttachment = tasks.some((t) => Boolean(t.attachment_path || t.attachment_name))
      const items: ExpectItem[] = [
        { icon: ClipboardCheck, text: plural(tasks.length, 'tarea por entregar', 'tareas por entregar') },
        {
          icon: Paperclip,
          text: hasAttachment ? 'Incluye archivo adjunto' : 'Sin archivo adjunto',
        },
      ]
      return {
        description: firstDescription
          ? truncate(firstDescription, PREVIEW_MAX_CHARS)
          : 'Aplica lo aprendido y envía tu entrega para que el docente la revise.',
        note: null,
        expect: items,
      }
    }

    const plain = content ? htmlToPlainText(content) : ''
    return {
      description: plain
        ? truncate(plain, PREVIEW_MAX_CHARS)
        : 'Revisa el contenido de esta lección y los materiales de apoyo adjuntos.',
      note: null,
      expect: [
        { icon: FileText, text: plural(resourcesCount, 'recurso adjunto', 'recursos adjuntos') },
      ] as ExpectItem[],
    }
  }, [kind, quiz, tasks, resourcesCount, content])

  return (
    <section className="card acad-cover overflow-hidden">
      <div className="acad-cover-hero flex items-center justify-between gap-6 border-b border-primary-100 bg-primary-50">
        <div className="min-w-0 space-y-3">
          <span className="acad-cover-eyebrow">{eyebrowText}</span>
          <h2 className="acad-cover-title">
            {label} {title}
          </h2>
          <button type="button" onClick={onStart} className="btn-primary text-sm">
            {copy.cta}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div
          aria-hidden="true"
          className="acad-cover-art hidden shrink-0 items-center justify-center border border-primary-100 bg-white text-primary-600 sm:flex"
        >
          <Icon className="h-10 w-10" />
        </div>
      </div>

      <div className="acad-cover-body grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-2">
          <p className="acad-cover-desc">{description}</p>
          {note && <p className="content-meta">{note}</p>}
        </div>
        <aside className="acad-cover-expect">
          <h3 className="acad-item-title mb-2">Qué esperar</h3>
          <ul className="space-y-2">
            {expect.map((item) => {
              const ItemIcon = item.icon
              return (
                <li key={item.text} className="flex items-center gap-2 text-sm text-surface-700">
                  <ItemIcon className="h-4 w-4 shrink-0 text-primary-600" />
                  {item.text}
                </li>
              )
            })}
          </ul>
        </aside>
      </div>
    </section>
  )
}
