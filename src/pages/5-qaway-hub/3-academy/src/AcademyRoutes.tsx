import { Suspense, lazy, type ReactElement } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import AcademyTooltipLayer from '@/components/common/AcademyTooltipLayer'
import RouteFallback from '@/components/common/RouteFallback'
import SimpleLayout from '@/layouts/SimpleLayout'
import LessonLayout from '@/layouts/LessonLayout'
import StudentLayout from '@/layouts/StudentLayout'
import TeacherLayout from '@/layouts/TeacherLayout'
import AdminLayout from '@/layouts/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'
import { TeacherPreviewProvider } from '@/contexts/TeacherPreviewContext'
import { hasPendingPasswordChange } from '../../../../components/auth/UpdatePasswordCard'

export type AcademyMode = 'hub' | 'standalone'

// Público
const Courses = lazy(() => import('@/pages/public/Courses'))
const CourseDetail = lazy(() => import('@/pages/public/CourseDetail'))
const Login = lazy(() => import('@/pages/public/Login'))
const Register = lazy(() => import('@/pages/public/Register'))
const Recover = lazy(() => import('@/pages/public/Recover'))
const VerifyCertificate = lazy(() => import('@/pages/public/VerifyCertificate'))

// Alumno
const StudentPanel = lazy(() => import('@/pages/student/Panel'))
const CourseHub = lazy(() => import('@/pages/student/CourseHub'))
const LessonV2 = lazy(() => import('@/pages/student/LessonV2'))
const Resources = lazy(() => import('@/pages/student/Resources'))
const Certificates = lazy(() => import('@/pages/student/Certificates'))
const Settings = lazy(() => import('@/pages/student/Settings'))
const MyCourses = lazy(() => import('@/pages/student/MyCourses'))
const ExploreCourses = lazy(() => import('@/pages/student/ExploreCourses'))
const LearningPaths = lazy(() => import('@/pages/student/LearningPaths'))

// Docente
const TeacherDashboard = lazy(() => import('@/pages/teacher/Dashboard'))
const TeacherCourses = lazy(() => import('@/pages/teacher/Courses'))
const CourseManage = lazy(() => import('@/pages/teacher/CourseManage'))
const TaskReview = lazy(() => import('@/pages/teacher/TaskReview'))
const TeacherContent = lazy(() => import('@/pages/teacher/Content'))
const TeacherStudents = lazy(() => import('@/pages/teacher/Students'))

// Administración
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'))
const AdminStudentPerformance = lazy(() =>
  import('@/pages/admin/TeacherPerformance').then((m) => ({ default: m.AdminStudentPerformance }))
)
const AdminStudentDetail = lazy(() =>
  import('@/pages/admin/TeacherDetail').then((m) => ({ default: m.AdminStudentDetail }))
)
const AdminUsers = lazy(() => import('@/pages/admin/Users'))
const AdminUserDetail = lazy(() =>
  import('@/pages/admin/TeacherDetail').then((m) => ({ default: m.AdminUserDetail }))
)
const AdminTeacherPerformance = lazy(() => import('@/pages/admin/TeacherPerformance'))
const AdminTeacherDetail = lazy(() => import('@/pages/admin/TeacherDetail'))
const AdminCourses = lazy(() => import('@/pages/admin/Courses'))
const CourseNew = lazy(() => import('@/pages/admin/CourseNew'))
const Permissions = lazy(() => import('@/pages/admin/Permissions'))
const AdminCategories = lazy(() => import('@/pages/admin/Categories'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-50">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
        <p className="mt-3 text-sm text-surface-500">Cargando...</p>
      </div>
    </div>
  )
}

function withSuspense(element: ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>
}

/**
 * En el Hub, las rutas de acceso delegan en el login central de la web.
 * El modo standalone conserva sus propias pantallas de autenticación.
 */
function RedirectToHubAuth({ base = '/login' }: { base?: string }) {
  const [searchParams] = useSearchParams()
  const raw = searchParams.get('redirect')
  const safe = raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/academy/app'
  return <Navigate to={`${base}?redirect=${encodeURIComponent(safe)}`} replace />
}

/**
 * Entrada neutral de Academy. Resuelve el panel inicial según el cargo real del
 * usuario (`admin`, `teacher`, `student`) para que los enlaces genéricos
 * ("Acceder", "Mi panel", waffle del Hub) no caigan en la vista de estudiante.
 * Las rutas profundas (/panel/cursos/:slug, /docente/..., /admin/...) siguen
 * intactas: nadie es redirigido desde una URL explícita.
 */
function RoleAwareHome({ mode }: { mode: AcademyMode }) {
  const { user, profile, loading } = useAuth()
  const isHub = mode === 'hub'

  if (loading) return <PageFallback />

  if (!user) {
    return <Navigate to={isHub ? '/academy/app/cursos' : 'cursos'} replace />
  }

  const prefix = isHub ? '/academy/app' : ''
  const roleRoutes: Record<string, string> = {
    admin: `${prefix}/admin`,
    support: `${prefix}/admin`,
    teacher: `${prefix}/docente`,
    editor: `${prefix}/docente`,
    student: `${prefix}/panel`,
  }
  const target = roleRoutes[profile?.role || ''] || `${prefix}/panel`
  return <Navigate to={target} replace />
}

/**
 * Puerta de acceso para la lección de estudiante: mismo layout que la pública,
 * con la protección de roles que antes daba StudentLayout.
 */
function StudentLessonGate({ mode }: { mode: AcademyMode }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageFallback />

  if (!user) {
    if (mode === 'hub') {
      const target = `${location.pathname}${location.search}`
      return <Navigate to={`/login?redirect=${encodeURIComponent(target)}`} replace />
    }
    return <Navigate to="/acceder" replace />
  }

  if (hasPendingPasswordChange(user)) {
    const target = `${location.pathname}${location.search}` || '/academy/app/panel'
    const url = `/update-password?redirect=${encodeURIComponent(target)}`
    if (mode === 'hub') return <Navigate to={url} replace />
    window.location.replace(url)
    return <PageFallback />
  }

  if (mode === 'standalone') {
    const roleRoutes: Record<string, string> = {
      teacher: '/docente',
      editor: '/docente',
      admin: '/admin',
      support: '/admin',
    }
    const target = roleRoutes[profile?.role || '']
    if (target) return <Navigate to={target} replace />
  }

  return <LessonV2 />
}

/**
 * Árbol de rutas único de Academy. Las dos entradas (Hub y standalone) montan
 * el mismo árbol para que una ruta nueva no haya que declararla dos veces.
 */
export default function AcademyRoutes({ mode = 'hub' }: { mode?: AcademyMode }) {
  const isHub = mode === 'hub'

  return (
    <>
      <Routes>
      <Route index element={<RoleAwareHome mode={mode} />} />

      {/* Público: en el Hub el layout global ya da navbar/footer; standalone usa SimpleLayout */}
      {isHub ? (
        <>
          <Route path="cursos" element={withSuspense(<Courses />)} />
          <Route path="cursos/:slug" element={withSuspense(<CourseDetail />)} />
          <Route path="verificar" element={withSuspense(<VerifyCertificate />)} />
          <Route path="verificar/:code" element={withSuspense(<VerifyCertificate />)} />
        </>
      ) : (
        <Route element={<SimpleLayout />}>
          <Route path="cursos" element={withSuspense(<Courses />)} />
          <Route path="cursos/:slug" element={withSuspense(<CourseDetail />)} />
          <Route path="verificar" element={withSuspense(<VerifyCertificate />)} />
          <Route path="verificar/:code" element={withSuspense(<VerifyCertificate />)} />
        </Route>
      )}

      {/* Lecciones privadas: V2 es la única entrada funcional. */}
      <Route element={<LessonLayout />}>
        <Route path="panel/cursos/:slug/leccion/:lessonId" element={<StudentLessonGate mode={mode} />} />
      </Route>

      {/* Autenticación */}
      {isHub ? (
        <>
          <Route path="acceder" element={<RedirectToHubAuth base="/login" />} />
          <Route path="registro" element={<RedirectToHubAuth base="/registrarse" />} />
          <Route path="recuperar" element={<RedirectToHubAuth base="/login" />} />
        </>
      ) : (
        <Route element={<SimpleLayout />}>
          <Route path="acceder" element={withSuspense(<Login />)} />
          <Route path="registro" element={withSuspense(<Register />)} />
          <Route path="recuperar" element={withSuspense(<Recover />)} />
        </Route>
      )}

      {/* Alumno */}
      <Route path="panel" element={<StudentLayout mode={mode} />}>
        <Route index element={<StudentPanel />} />
        <Route path="cursos" element={<MyCourses />} />
        <Route path="cursos/:slug" element={<CourseHub />} />
        <Route path="cursos/:slug/leccion/:lessonId" element={<LessonV2 />} />
        <Route path="explorar" element={<ExploreCourses />} />
        <Route path="explorar/:slug" element={<CourseDetail />} />
        <Route path="rutas" element={<LearningPaths />} />
        <Route path="recursos" element={<Resources />} />
        <Route path="certificados" element={<Certificates />} />
        <Route path="configuracion" element={<Settings />} />
      </Route>

      {/* Docente */}
      <Route path="docente" element={<TeacherLayout mode={mode} />}>
        <Route index element={<TeacherDashboard />} />
        <Route path="cursos" element={<TeacherCourses />} />
        <Route path="cursos/nuevo" element={<CourseNew />} />
        <Route path="cursos/:slug" element={<CourseManage />} />
        <Route path="contenido" element={<TeacherContent />} />
        <Route path="alumnos" element={<TeacherStudents />} />
        <Route path="tareas" element={<TaskReview />} />
      </Route>

      {/* Administración */}
      <Route path="admin" element={<AdminLayout mode={mode} />}>
        <Route index element={<AdminDashboard />} />
        <Route path="alumnos" element={<AdminStudentPerformance />} />
        <Route path="alumnos/:id" element={<AdminStudentDetail />} />
        <Route path="empresas" element={<AdminUsers mode="empresas" />} />
        <Route path="usuarios" element={<AdminUsers mode="personal" />} />
        <Route path="usuarios/:id" element={<AdminUserDetail />} />
        <Route path="docentes" element={<AdminTeacherPerformance />} />
        <Route path="docentes/:id" element={<AdminTeacherDetail />} />
        <Route path="cursos" element={<AdminCourses />} />
        <Route path="cursos/nuevo" element={<CourseNew />} />
        <Route
          path="cursos/:slug/editar"
          element={
            <TeacherPreviewProvider>
              <CourseManage />
            </TeacherPreviewProvider>
          }
        />
        <Route path="permisos" element={<Permissions />} />
        <Route path="categorias" element={<AdminCategories />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={withSuspense(<NotFound />)} />
    </Routes>
    <AcademyTooltipLayer />
    </>
  )
}
