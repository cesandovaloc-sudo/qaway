// ─── Tipos centrales de Academy (alineados con el schema Supabase) ───

export interface Profile {
  id: string
  email?: string | null
  full_name?: string | null
  avatar_url?: string | null
  phone?: string | null
  role?: 'student' | 'teacher' | 'admin' | 'support' | null
  bio?: string | null
  headline?: string | null
  created_at?: string
}

export interface AcademyTenant {
  id: string
  name: string
}

export interface Instructor {
  id: string
  full_name?: string | null
  avatar_url?: string | null
}

export interface Resource {
  id: string
  title: string
  type?: string | null
  file_url?: string | null
  file_size?: number | null
  created_at?: string
}

export type LessonItemType = 'video' | 'reading' | 'task' | 'quiz'
export type QuizExamKind = 'entry' | 'practice' | 'final'
export type SolutionVisibility = 'after_submit' | 'after_review'

export interface CourseAssessmentSettings {
  entry_exam: boolean
  practice_quizzes: boolean
  final_exam: boolean
  video_checkpoints: boolean
}

export interface VideoCheckpoint {
  id: string
  lesson_id: string
  at_second: number
  kind: 'question' | 'note'
  prompt: string
  options?: string[] | null
  correct_index?: number | null
  explanation?: string | null
  is_required: boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

export interface VideoCheckpointInput {
  at_second: number
  kind: 'question' | 'note'
  prompt: string
  options?: string[] | null
  correct_index?: number | null
  explanation?: string | null
  is_required?: boolean
  sort_order?: number
}

export interface Lesson {
  id: string
  module_id?: string | null
  course_id?: string | null
  title: string
  content?: string | null
  video_url?: string | null
  item_type?: LessonItemType | null
  /** Tipo lógico de la lección. La tabla `acad_lessons` no tiene esta columna:
   *  V2 lo deriva en memoria (video/quiz/text) hasta que exista el campo real. */
  type?: 'video' | 'quiz' | 'text' | string | null
  /** Descripción corta de la lección. No existe en `acad_lessons`; se mantiene
   *  opcional para que V2 pueda renderizar el bloque cuando haya fuente. */
  description?: string | null
  duration?: string | null
  sort_order?: number | null
  status?: 'draft' | 'published' | string | null
  transcript?: string | null
  transcript_status?: string | null
  module?: { id: string; title: string; course_id: string } | null
  resources?: Resource[] | null
  created_at?: string
}

export interface Module {
  id: string
  course_id: string
  parent_id?: string | null
  title: string
  description?: string | null
  sort_order?: number | null
  lessons?: Lesson[] | null
  submodules?: Module[] | null
  created_at?: string
}

export interface Course {
  id: string
  tenant_id?: string | null
  title: string
  slug: string
  description?: string | null
  short_description?: string | null
  category?: string | null
  level?: string | null
  duration?: string | null
  price?: number | string | null
  is_free?: boolean | null
  image_url?: string | null
  status?: string | null
  featured?: boolean | null
  free_preview_lessons?: number | null
  assessment_settings?: CourseAssessmentSettings | null
  what_you_learn?: string[] | null
  requirements?: string[] | null
  target_audience?: string[] | null
  instructor_id?: string | null
  instructor?: Instructor | null
  modules?: Module[] | null
  created_at?: string
}

export interface Enrollment {
  id: string
  tenant_id?: string | null
  student_id: string
  course_id: string
  status?: string | null
  enrolled_at?: string | null
  completed_at?: string | null
  course?: Course | null
  created_at?: string
}

export interface QuizQuestion {
  id: string
  quiz_id?: string | null
  question: string
  options?: string[] | null
  correct_index?: number | null
  explanation?: string | null
  sort_order?: number | null
}

export interface Quiz {
  id: string
  lesson_id: string
  title?: string | null
  passing_score?: number | null
  max_attempts?: number | null
  exam_kind?: QuizExamKind
  questions?: QuizQuestion[] | null
  created_at?: string
}

export interface QuizAttempt {
  id: string
  quiz_id: string
  student_id: string
  answers?: unknown | null
  score?: number | null
  completed?: boolean | null
  attempted_at?: string
  created_at?: string
}

export interface Progress {
  id: string
  student_id: string
  lesson_id: string
  completed?: boolean | null
  seconds_watched?: number | null
  completed_at?: string | null
  updated_at?: string
}

export interface CourseProgress {
  total: number
  completedIds: string[]
  completed: number
  percentage: number
  totalSecondsWatched: number
  totalDurationSeconds: number
  minutesWatched: number
  totalMinutes: number
}

export interface Payment {
  id: string
  tenant_id?: string | null
  student_id?: string | null
  enrollment_id?: string | null
  amount?: number | null
  currency?: string | null
  status?: string | null
  provider?: string | null
  created_at?: string
}

export interface Certificate {
  id: string
  tenant_id?: string | null
  student_id?: string | null
  course_id?: string | null
  url?: string | null
  certificate_url?: string | null
  course?: { id: string; title: string; slug?: string | null; duration?: string | null; instructor?: { full_name?: string | null } | null } | null
  issued_at?: string | null
  created_at?: string
}

export interface Task {
  id: string
  course_id?: string | null
  lesson_id?: string | null
  title: string
  description?: string | null
  due_date?: string | null
  status?: string | null
  has_solution?: boolean
  solution_visibility?: SolutionVisibility
  solution_name?: string | null
  solution_url?: string | null
  created_at?: string
}

export interface Notification {
  id: string
  user_id?: string | null
  type?: string | null
  title?: string | null
  message?: string | null
  link?: string | null
  is_read?: boolean | null
  created_at?: string
}

export interface Category {
  id: string
  tenant_id?: string | null
  tenant_name?: string
  name: string
  slug?: string | null
  icon?: string | null
  description?: string | null
  sort_order?: number | null
  is_active?: boolean | null
  created_at?: string
}
