import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  GraduationCap,
  Plus,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { academyRoutes } from '@/lib/routes'
import AcademySelect from '@/components/common/AcademySelect'

export type PersonPerformanceMode = 'teacher' | 'student'

type TeacherStatusTab = 'all' | 'active' | 'draft' | 'no_courses'
type StudentStatusTab = 'all' | 'with_courses' | 'completed' | 'no_courses'

interface TeacherCourseItem {
  id: string
  title: string
  slug: string
  status: string
  instructor_id: string
  updated_at: string | null
  enrollmentsCount: number
}

interface TeacherRow {
  id: string
  full_name: string | null
  email: string | null
  avatar_url: string | null
  role: string
  created_at: string
  courses: TeacherCourseItem[]
  totalCourses: number
  publishedCourses: number
  totalStudents: number
  publishPct: number
  lastActivity: string | null
  statusKind: 'active' | 'draft' | 'no_courses'
}

interface StudentCourseItem {
  id: string
  title: string
  slug: string
  status: string
  progressPct: number
  isCompleted: boolean
}

interface StudentRow {
  id: string
  full_name: string | null
  email: string | null
  avatar_url: string | null
  role: string
  created_at: string
  courses: StudentCourseItem[]
  totalCourses: number
  completedCourses: number
  avgProgressPct: number
  lastActivity: string | null
  statusKind: 'active' | 'completed' | 'no_courses'
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function maxIsoDate(...dates: Array<string | null | undefined>): string | null {
  let best: string | null = null
  for (const d of dates) {
    if (!d) continue
    if (!best || d > best) best = d
  }
  return best
}

async function loadTeachersPerformance(tenantId: string | null) {
  let teacherIds: string[] = []
  const membershipByUser = new Map<string, { role: string; created_at: string }>()

  if (tenantId) {
    const { data: memberships, error: mErr } = await supabase
      .from('core_tenant_memberships')
      .select('user_id, role, created_at')
      .eq('status', 'active')
      .eq('tenant_id', tenantId)
      .in('role', ['admin', 'editor'])
    if (mErr) throw mErr
    for (const m of memberships || []) {
      membershipByUser.set(m.user_id, { role: m.role, created_at: m.created_at })
    }
    teacherIds = [...membershipByUser.keys()]
  } else {
    const [globalCoursesRes, globalUsersRes] = await Promise.all([
      supabase.from('acad_courses').select('instructor_id').is('tenant_id', null),
      supabase
        .from('core_users')
        .select('id, role, created_at')
        .is('tenant_id', null)
        .in('role', ['admin', 'editor']),
    ])
    if (globalCoursesRes.error) throw globalCoursesRes.error
    if (globalUsersRes.error) throw globalUsersRes.error

    for (const u of globalUsersRes.data || []) {
      membershipByUser.set(u.id, { role: u.role || 'editor', created_at: u.created_at })
    }
    for (const c of globalCoursesRes.data || []) {
      if (c.instructor_id && !membershipByUser.has(c.instructor_id)) {
        membershipByUser.set(c.instructor_id, { role: 'editor', created_at: new Date().toISOString() })
      }
    }
    teacherIds = [...membershipByUser.keys()]
  }

  if (!teacherIds.length) {
    return { teachers: [] as TeacherRow[], totalCourses: 0, totalEnrollments: 0, publishedCourses: 0 }
  }

  let coursesQuery = supabase
    .from('acad_courses')
    .select('id, title, slug, status, instructor_id, updated_at, enrollments:acad_enrollments(id)')
    .in('instructor_id', teacherIds)

  coursesQuery = tenantId
    ? coursesQuery.eq('tenant_id', tenantId)
    : coursesQuery.is('tenant_id', null)

  const [usersRes, coursesRes] = await Promise.all([
    supabase.from('core_users').select('id, full_name, email, avatar_url, created_at').in('id', teacherIds),
    coursesQuery,
  ])

  if (usersRes.error) throw usersRes.error
  if (coursesRes.error) throw coursesRes.error

  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const coursesByInstructor = new Map<string, TeacherCourseItem[]>()

  let totalCourses = 0
  let publishedCourses = 0
  let totalEnrollments = 0

  for (const raw of coursesRes.data || []) {
    const enrollCount = Array.isArray(raw.enrollments) ? raw.enrollments.length : 0
    totalCourses += 1
    if (raw.status === 'published') publishedCourses += 1
    totalEnrollments += enrollCount

    const item: TeacherCourseItem = {
      id: raw.id,
      title: raw.title,
      slug: raw.slug,
      status: raw.status,
      instructor_id: raw.instructor_id,
      updated_at: raw.updated_at,
      enrollmentsCount: enrollCount,
    }
    const list = coursesByInstructor.get(raw.instructor_id) || []
    list.push(item)
    coursesByInstructor.set(raw.instructor_id, list)
  }

  const teachers: TeacherRow[] = teacherIds.map((id) => {
    const m = membershipByUser.get(id)
    const u = usersById.get(id)
    const list = coursesByInstructor.get(id) || []
    const pub = list.filter((c) => c.status === 'published').length
    const students = list.reduce((acc, c) => acc + c.enrollmentsCount, 0)
    const publishPct = list.length ? Math.round((pub / list.length) * 100) : 0
    const latest = list.reduce<string | null>((best, c) => {
      if (!c.updated_at) return best
      return !best || c.updated_at > best ? c.updated_at : best
    }, null)

    const statusKind: TeacherRow['statusKind'] =
      pub > 0 ? 'active' : list.length > 0 ? 'draft' : 'no_courses'

    return {
      id,
      full_name: u?.full_name || null,
      email: u?.email || null,
      avatar_url: u?.avatar_url || null,
      role: m?.role === 'admin' ? 'Administrador' : 'Docente',
      created_at: m?.created_at || u?.created_at || new Date().toISOString(),
      courses: list,
      totalCourses: list.length,
      publishedCourses: pub,
      totalStudents: students,
      publishPct,
      lastActivity: latest || m?.created_at || u?.created_at || null,
      statusKind,
    }
  })

  return { teachers, totalCourses, publishedCourses, totalEnrollments }
}

interface EnrollmentDbRow {
  id: string
  student_id: string
  course_id: string
  status: string
  enrolled_at: string | null
  completed_at: string | null
}

interface CourseStructureDbRow {
  id: string
  title: string
  slug: string
  modules: Array<{
    id: string
    lessons: Array<{ id: string }> | null
  }> | null
}

async function loadStudentsPerformance(tenantId: string | null) {
  const studentIdSet = new Set<string>()
  const membershipCreatedByUser = new Map<string, string>()

  if (tenantId) {
    const [membershipsRes, enrollmentsRes] = await Promise.all([
      supabase
        .from('core_tenant_memberships')
        .select('user_id, role, created_at')
        .eq('status', 'active')
        .eq('tenant_id', tenantId),
      supabase
        .from('acad_enrollments')
        .select('id, student_id, course_id, status, enrolled_at, completed_at')
        .eq('tenant_id', tenantId)
        .in('status', ['active', 'completed']),
    ])

    if (membershipsRes.error) throw membershipsRes.error
    if (enrollmentsRes.error) throw enrollmentsRes.error

    for (const m of membershipsRes.data || []) {
      membershipCreatedByUser.set(m.user_id, m.created_at)
      if (m.role === 'viewer') {
        studentIdSet.add(m.user_id)
      }
    }

    const enrollments = (enrollmentsRes.data || []) as EnrollmentDbRow[]
    for (const e of enrollments) {
      if (e.student_id) studentIdSet.add(e.student_id)
    }

    return buildStudentRows([...studentIdSet], enrollments, membershipCreatedByUser)
  } else {
    const [enrollmentsRes, globalUsersRes] = await Promise.all([
      supabase
        .from('acad_enrollments')
        .select('id, student_id, course_id, status, enrolled_at, completed_at')
        .is('tenant_id', null)
        .in('status', ['active', 'completed']),
      supabase
        .from('core_users')
        .select('id, role, created_at')
        .is('tenant_id', null),
    ])

    if (enrollmentsRes.error) throw enrollmentsRes.error
    if (globalUsersRes.error) throw globalUsersRes.error

    for (const u of globalUsersRes.data || []) {
      membershipCreatedByUser.set(u.id, u.created_at)
      if (!u.role || u.role === 'viewer' || u.role === 'student') {
        studentIdSet.add(u.id)
      }
    }

    const enrollments = (enrollmentsRes.data || []) as EnrollmentDbRow[]
    for (const e of enrollments) {
      if (e.student_id) studentIdSet.add(e.student_id)
    }

    return buildStudentRows([...studentIdSet], enrollments, membershipCreatedByUser)
  }
}

async function buildStudentRows(
  studentIds: string[],
  enrollments: EnrollmentDbRow[],
  membershipCreatedByUser: Map<string, string>
) {
  if (!studentIds.length) {
    return {
      students: [] as StudentRow[],
      totalEnrollments: 0,
      avgProgressPct: 0,
      availableCourses: [] as Array<{ id: string; title: string }>,
    }
  }

  const courseIds = [...new Set(enrollments.map((e) => e.course_id).filter(Boolean))]

  const [usersRes, acadRes, coursesRes, progressRes] = await Promise.all([
    supabase
      .from('core_users')
      .select('id, full_name, email, avatar_url, last_active_at, created_at')
      .in('id', studentIds),
    supabase
      .from('acad_profiles')
      .select('id, full_name, email, role')
      .in('id', studentIds),
    courseIds.length > 0
      ? supabase
          .from('acad_courses')
          .select('id, title, slug, modules:acad_modules(id, lessons:acad_lessons(id))')
          .in('id', courseIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from('acad_progress')
      .select('student_id, lesson_id, completed, completed_at, updated_at')
      .in('student_id', studentIds),
  ])

  if (usersRes.error) throw usersRes.error
  if (coursesRes.error) throw coursesRes.error
  if (progressRes.error) throw progressRes.error

  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const acadById = new Map((acadRes.data || []).map((p) => [p.id, p]))

  const courseMap = new Map<string, { id: string; title: string; slug: string; lessonIds: Set<string> }>()
  for (const c of (coursesRes.data || []) as unknown as CourseStructureDbRow[]) {
    const lessonIds = new Set<string>()
    for (const mod of c.modules || []) {
      for (const les of mod.lessons || []) {
        lessonIds.add(les.id)
      }
    }
    courseMap.set(c.id, { id: c.id, title: c.title, slug: c.slug, lessonIds })
  }

  const completedLessonsByStudent = new Map<string, Set<string>>()
  const latestProgressByStudent = new Map<string, string>()

  for (const p of progressRes.data || []) {
    if (p.completed && p.lesson_id) {
      const set = completedLessonsByStudent.get(p.student_id) || new Set<string>()
      set.add(p.lesson_id)
      completedLessonsByStudent.set(p.student_id, set)
    }
    const ts = p.updated_at || p.completed_at
    if (ts) {
      const prev = latestProgressByStudent.get(p.student_id)
      if (!prev || ts > prev) latestProgressByStudent.set(p.student_id, ts)
    }
  }

  const enrollmentsByStudent = new Map<string, EnrollmentDbRow[]>()
  for (const e of enrollments) {
    const list = enrollmentsByStudent.get(e.student_id) || []
    list.push(e)
    enrollmentsByStudent.set(e.student_id, list)
  }

  let totalEnrollments = 0
  let sumAllStudentAvg = 0
  let studentsWithCoursesCount = 0

  const students: StudentRow[] = studentIds.map((id) => {
    const u = usersById.get(id)
    const acad = acadById.get(id)
    const rawEnrollments = enrollmentsByStudent.get(id) || []

    // Deduplicate by course_id keeping latest/completed
    const byCourse = new Map<string, EnrollmentDbRow>()
    for (const e of rawEnrollments) {
      const existing = byCourse.get(e.course_id)
      if (!existing || e.status === 'completed') {
        byCourse.set(e.course_id, e)
      }
    }
    const uniqueEnrollments = [...byCourse.values()]
    totalEnrollments += uniqueEnrollments.length

    const studentCompletedSet = completedLessonsByStudent.get(id) || new Set<string>()

    let completedCourses = 0
    let sumCoursePct = 0
    let latestEnrollDate: string | null = null

    const courseItems: StudentCourseItem[] = uniqueEnrollments.map((enr) => {
      latestEnrollDate = maxIsoDate(latestEnrollDate, enr.enrolled_at, enr.completed_at)
      const courseInfo = courseMap.get(enr.course_id)
      const totalLessons = courseInfo?.lessonIds.size || 0
      let completedInCourse = 0
      if (courseInfo && totalLessons > 0) {
        for (const lId of courseInfo.lessonIds) {
          if (studentCompletedSet.has(lId)) completedInCourse += 1
        }
      }

      const progressPct =
        enr.status === 'completed'
          ? 100
          : totalLessons > 0
            ? Math.round((completedInCourse / totalLessons) * 100)
            : 0

      const isCompleted = enr.status === 'completed' || (totalLessons > 0 && progressPct === 100)
      if (isCompleted) completedCourses += 1
      sumCoursePct += progressPct

      return {
        id: enr.course_id,
        title: courseInfo?.title || 'Curso',
        slug: courseInfo?.slug || '',
        status: enr.status,
        progressPct,
        isCompleted,
      }
    })

    const totalCourses = courseItems.length
    const avgProgressPct = totalCourses > 0 ? Math.round(sumCoursePct / totalCourses) : 0
    if (totalCourses > 0) {
      studentsWithCoursesCount += 1
      sumAllStudentAvg += avgProgressPct
    }

    const lastActivity = maxIsoDate(
      latestProgressByStudent.get(id),
      latestEnrollDate,
      u?.last_active_at,
      membershipCreatedByUser.get(id),
      u?.created_at
    )

    const statusKind: StudentRow['statusKind'] =
      totalCourses === 0
        ? 'no_courses'
        : completedCourses > 0 && completedCourses === totalCourses
          ? 'completed'
          : 'active'

    return {
      id,
      full_name: u?.full_name || acad?.full_name || null,
      email: u?.email || acad?.email || null,
      avatar_url: u?.avatar_url || null,
      role: acad?.role || 'student',
      created_at: membershipCreatedByUser.get(id) || u?.created_at || new Date().toISOString(),
      courses: courseItems,
      totalCourses,
      completedCourses,
      avgProgressPct,
      lastActivity,
      statusKind,
    }
  })

  const availableCourses = [...courseMap.values()]
    .map((c) => ({ id: c.id, title: c.title }))
    .sort((a, b) => a.title.localeCompare(b.title))

  return {
    students,
    totalEnrollments,
    avgProgressPct: studentsWithCoursesCount > 0 ? Math.round(sumAllStudentAvg / studentsWithCoursesCount) : 0,
    availableCourses,
  }
}

const PAGE_SIZE = 8

export function PersonPerformanceView({ mode = 'teacher' }: { mode?: PersonPerformanceMode }) {
  if (mode === 'student') {
    return <StudentPerformanceView />
  }
  return <TeacherPerformanceView />
}

function TeacherPerformanceView() {
  const navigate = useNavigate()
  const { tenantId } = useTenant()
  const [statusTab, setStatusTab] = useState<TeacherStatusTab>('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const { data, loading, error } = useData(
    () => loadTeachersPerformance(tenantId),
    [tenantId]
  )

  const teachers = data?.teachers || []

  const counts = useMemo(() => {
    let active = 0
    let draft = 0
    let noCourses = 0
    for (const t of teachers) {
      if (t.statusKind === 'active') active += 1
      else if (t.statusKind === 'draft') draft += 1
      else noCourses += 1
    }
    return { total: teachers.length, active, draft, noCourses }
  }, [teachers])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return teachers.filter((t) => {
      if (statusTab !== 'all' && t.statusKind !== statusTab) return false
      if (roleFilter !== 'all' && t.role !== roleFilter) return false
      if (!q) return true
      return (
        (t.full_name || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        t.courses.some((c) => c.title.toLowerCase().includes(q))
      )
    })
  }, [teachers, statusTab, roleFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  )

  const handleExportCsv = () => {
    const headers = ['Docente', 'Correo', 'Rol', 'Cursos', 'Publicados', 'Alumnos', 'Última actividad']
    const rows = filtered.map((t) => [
      t.full_name || 'Sin nombre',
      t.email || '',
      t.role,
      String(t.totalCourses),
      String(t.publishedCourses),
      String(t.totalStudents),
      formatDate(t.lastActivity),
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'docentes-academy.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-10 text-center text-sm text-surface-500">
        No se pudo cargar el seguimiento de docentes.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Encabezado + Exportar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">Docentes</h1>
            <p className="text-sm text-surface-500">
              Supervisa tus docentes, cursos publicados y alumnos asignados.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="btn-secondary text-sm self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Exportar
        </button>
      </div>

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.total}
              </span>
            </div>
            <p className="content-meta font-medium truncate">Docentes activos</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.active}
              </span>
              <span className="content-meta font-bold tabular-nums">
                {counts.total ? Math.round((counts.active / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="content-meta font-medium truncate">Con publicados</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.noCourses + counts.draft}
              </span>
              <span className="content-meta font-bold tabular-nums">
                {counts.total ? Math.round(((counts.noCourses + counts.draft) / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="content-meta font-medium truncate">Sin publicar</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.totalCourses || 0}
              </span>
            </div>
            <p className="content-meta font-medium truncate">Cursos creados</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.totalEnrollments || 0}
              </span>
            </div>
            <p className="content-meta font-medium truncate">Alumnos inscritos</p>
          </div>
        </div>
      </section>

      {/* Filtros + Buscador + Selector rol */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {[
            { id: 'all' as TeacherStatusTab, label: 'Todos', count: counts.total },
            { id: 'active' as TeacherStatusTab, label: 'Con publicados', count: counts.active },
            { id: 'draft' as TeacherStatusTab, label: 'En borrador', count: counts.draft },
            { id: 'no_courses' as TeacherStatusTab, label: 'Sin cursos', count: counts.noCourses },
          ].map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusTab(tab.id)
                  setPage(1)
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar docente o curso..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por rol"
              value={roleFilter}
              onChange={(v) => {
                setRoleFilter(v)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'Todos los roles' },
                { value: 'Docente', label: 'Docente' },
                { value: 'Administrador', label: 'Administrador' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Tabla de docentes */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-surface-200 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-3">Docente</th>
                <th className="py-3 px-3">Cursos</th>
                <th className="py-3 px-3">Publicación</th>
                <th className="py-3 px-3">Alumnos</th>
                <th className="py-3 px-3">Última actividad</th>
                <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-surface-500">
                    No hay docentes que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                paginated.map((t) => (
                  <tr key={t.id} className="bg-white transition-colors hover:bg-surface-50/70">
                    <td className="py-3.5 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                          {(t.full_name || t.email || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="content-item-title truncate">
                            {t.full_name || 'Sin nombre'}
                          </p>
                          <p className="content-meta truncate">
                            {t.email || t.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      {t.totalCourses} {t.totalCourses === 1 ? 'curso' : 'cursos'}
                      <span className="ml-1.5 content-meta">({t.publishedCourses} pub.)</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 max-w-[180px]">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-100">
                          <div
                            className="h-full rounded-full bg-primary-600 transition-all duration-300"
                            style={{ width: `${t.publishPct}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-9 text-right">
                          {t.publishPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 tabular-nums">
                      {t.totalStudents}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-surface-400" />
                        {formatDate(t.lastActivity)}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(academyRoutes.adminTeacherDetail(t.id))}
                        title="Ver perfil del docente"
                        aria-label="Ver perfil del docente"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#e2e8f0] px-5 py-3 content-meta">
            <span>
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function StudentPerformanceView() {
  const navigate = useNavigate()
  const { tenantId } = useTenant()
  const [statusTab, setStatusTab] = useState<StudentStatusTab>('all')
  const [courseFilter, setCourseFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState({ full_name: '', email: '', password: '' })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [creds, setCreds] = useState<{ label: string; email?: string | null; password: string } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)

  const { data, loading, error, refetch } = useData(
    () => loadStudentsPerformance(tenantId),
    [tenantId]
  )

  const students = data?.students || []
  const availableCourses = data?.availableCourses || []

  const counts = useMemo(() => {
    let withCourses = 0
    let completed = 0
    let noCourses = 0
    for (const s of students) {
      if (s.totalCourses > 0) withCourses += 1
      if (s.completedCourses > 0) completed += 1
      if (s.totalCourses === 0) noCourses += 1
    }
    return { total: students.length, withCourses, completed, noCourses }
  }, [students])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return students.filter((s) => {
      if (statusTab === 'with_courses' && s.totalCourses === 0) return false
      if (statusTab === 'completed' && s.completedCourses === 0) return false
      if (statusTab === 'no_courses' && s.totalCourses > 0) return false
      if (courseFilter !== 'all' && !s.courses.some((c) => c.id === courseFilter)) return false
      if (!q) return true
      return (
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        s.courses.some((c) => c.title.toLowerCase().includes(q))
      )
    })
  }, [students, statusTab, courseFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  )

  const handleCopyCredentials = async (c: { label: string; email?: string | null; password: string }) => {
    const loginUrl = `${window.location.origin}/login?redirect=/academy/app/panel`
    const message = [
      `Hola ${c.label},`,
      '',
      'Se han generado tus credenciales provisionales para ingresar a Qaway Academy:',
      ...(c.email ? [`• Usuario / Correo: ${c.email}`] : []),
      `• Contraseña temporal: ${c.password}`,
      `• Enlace de acceso: ${loginUrl}`,
      '',
      'Por seguridad, al ingresar se te pedirá cambiar tu contraseña.',
    ].join('\n')
    await navigator.clipboard?.writeText(message)
    setCopiedCreds(true)
    window.setTimeout(() => setCopiedCreds(false), 2500)
  }

  async function handleCreateStudent(e: FormEvent) {
    e.preventDefault()
    if (!createForm.email.trim() || !createForm.password) return
    setCreating(true)
    setCreateError('')
    try {
      if (!tenantId) throw new Error('Selecciona una empresa activa para crear alumnos')
      const email = createForm.email.trim()
      const fullName = createForm.full_name.trim()
      const { data: fnData, error: fnError } = await supabase.functions.invoke('admin-provision-user', {
        body: {
          action: 'create',
          email,
          password: createForm.password,
          tenant_id: tenantId,
          role: 'viewer',
          app_slugs: ['academia'],
          full_name: fullName || null,
          must_change_password: false,
        },
      })
      if (fnError) throw fnError
      if (fnData?.status === 'belongs_to_other_tenant') {
        throw new Error('Este correo ya pertenece a otra empresa y no puede ser agregado a este tenant.')
      }
      if (fnData?.error) throw new Error(fnData.error)
      setCreds({
        label: fullName || email,
        email,
        password: fnData?.provisional_password || createForm.password,
      })
      setShowCreateModal(false)
      setCreateForm({ full_name: '', email: '', password: '' })
      refetch()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err) || 'Error al crear alumno')
    } finally {
      setCreating(false)
    }
  }

  const handleExportCsv = () => {
    const headers = ['Alumno', 'Correo', 'Cursos', 'Progreso', 'Completados', 'Última actividad']
    const rows = filtered.map((s) => [
      s.full_name || 'Sin nombre',
      s.email || '',
      String(s.totalCourses),
      `${s.avgProgressPct}%`,
      String(s.completedCourses),
      formatDate(s.lastActivity),
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'alumnos-academy.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-10 text-center text-sm text-surface-500">
        No se pudo cargar el seguimiento de alumnos.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Encabezado + Exportar + Nuevo Alumno */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">Alumnos</h1>
            <p className="text-sm text-surface-500">
              Supervisa tus alumnos, cursos inscritos y progreso de aprendizaje.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="btn-secondary text-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Exportar
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError('')
              setShowCreateModal(true)
            }}
            className="btn-primary text-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo Alumno
          </button>
        </div>
      </div>

      {/* Banner de credenciales provisionales */}
      {creds && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-bold uppercase tracking-wider text-emerald-700">
              Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo
            </p>
            <p className="mt-1 text-sm font-bold text-[#19283b]">
              {creds.label}{creds.email ? ` (${creds.email})` : ''} · {creds.password}
            </p>
            <p className="mt-0.5 content-meta">
              Al copiar se incluye el saludo, contraseña temporal y enlace de acceso para enviárselo al alumno.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyCredentials(creds)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3.5 text-[13px] font-semibold text-emerald-700 transition hover:border-emerald-400"
            >
              {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
            </button>
            <button
              type="button"
              onClick={() => setCreds(null)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300 bg-white text-[#475569] transition hover:text-[#19283b]"
              aria-label="Cerrar credenciales"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.total}
              </span>
            </div>
            <p className="content-meta font-medium truncate">Alumnos activos</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.withCourses}
              </span>
              <span className="content-meta font-bold tabular-nums">
                {counts.total ? Math.round((counts.withCourses / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="content-meta font-medium truncate">Con cursos</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.completed}
              </span>
              <span className="content-meta font-bold tabular-nums">
                {counts.total ? Math.round((counts.completed / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="content-meta font-medium truncate">Con completados</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.totalEnrollments || 0}
              </span>
            </div>
            <p className="content-meta font-medium truncate">Inscripciones</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.avgProgressPct || 0}%
              </span>
            </div>
            <p className="content-meta font-medium truncate">Progreso promedio</p>
          </div>
        </div>
      </section>

      {/* Filtros + Buscador + Selector curso */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {[
            { id: 'all' as StudentStatusTab, label: 'Todos', count: counts.total },
            { id: 'with_courses' as StudentStatusTab, label: 'Con cursos', count: counts.withCourses },
            { id: 'completed' as StudentStatusTab, label: 'Completados', count: counts.completed },
            { id: 'no_courses' as StudentStatusTab, label: 'Sin cursos', count: counts.noCourses },
          ].map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusTab(tab.id)
                  setPage(1)
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar alumno o curso..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por curso"
              value={courseFilter}
              onChange={(v) => {
                setCourseFilter(v)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'Todos los cursos' },
                ...availableCourses.map((c) => ({ value: c.id, label: c.title })),
              ]}
            />
          </div>
        </div>
      </div>

      {/* Tabla de alumnos */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-surface-200 uppercase tracking-wider">
                <th className="py-3 pl-4 pr-3">Alumno</th>
                <th className="py-3 px-3">Cursos</th>
                <th className="py-3 px-3">Progreso</th>
                <th className="py-3 px-3">Completados</th>
                <th className="py-3 px-3">Última actividad</th>
                <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-surface-500">
                    No hay alumnos que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                paginated.map((s) => (
                  <tr key={s.id} className="bg-white transition-colors hover:bg-surface-50/70">
                    <td className="py-3.5 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                          {s.avatar_url ? (
                            <img
                              src={s.avatar_url}
                              alt={s.full_name || 'Alumno'}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            (s.full_name || s.email || '?').charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="content-item-title truncate">
                            {s.full_name || 'Sin nombre'}
                          </p>
                          <p className="content-meta truncate">
                            {s.email || 'Alumno'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      {s.totalCourses} {s.totalCourses === 1 ? 'curso' : 'cursos'}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 max-w-[180px]">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-100">
                          <div
                            className="h-full rounded-full bg-primary-600 transition-all duration-300"
                            style={{ width: `${s.avgProgressPct}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-9 text-right">
                          {s.avgProgressPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 tabular-nums">
                      {s.completedCourses}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-surface-400" />
                        {formatDate(s.lastActivity)}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(academyRoutes.adminStudentDetail(s.id))}
                        title="Ver perfil del alumno"
                        aria-label="Ver perfil del alumno"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#e2e8f0] px-5 py-3 content-meta">
            <span>
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Nuevo Alumno */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
          <div className="card w-full max-w-md bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-surface-900 mb-4">Crear Nuevo Alumno</h3>
            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{createError}</div>
            )}
            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  className="input-field"
                  placeholder="Nombre del alumno"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="input-field"
                  placeholder="alumno@empresa.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="input-field"
                  placeholder="Mínimo 8 caracteres"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creando...' : 'Crear Alumno'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminTeacherPerformance() {
  return <PersonPerformanceView mode="teacher" />
}

export function AdminStudentPerformance() {
  return <PersonPerformanceView mode="student" />
}
