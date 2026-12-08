import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Facebook,
  Layers,
  Linkedin,
  MessageCircle,
  MoreHorizontal,
  Play,
  Search,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import {
  getCertificates,
  getCourses,
  getEnrollments,
  getStudentProgressOverview,
} from '@/lib/services'
import type { Certificate, Course, CourseProgress, Enrollment } from '@/lib/types'

type CertTab = 'earned' | 'available' | 'in_progress'

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function parseHours(duration: string | null | undefined): number {
  if (!duration) return 0
  const match = duration.match(/(\d+(?:[.,]\d+)?)/)
  if (!match) return 0
  return Math.round(Number(match[1].replace(',', '.'))) || 0
}

function getCertCode(id: string) {
  return `QWY-${id.slice(0, 8).toUpperCase()}`
}

function getLinkedInAddUrl(cert: Certificate) {
  const issued = cert.issued_at ? new Date(cert.issued_at) : new Date()
  // No enviamos `certUrl`: aún no existe una ruta pública de verificación de
  // certificados (la del panel requiere sesión). Ver deuda en la documentación.
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: cert.course?.title || 'Certificación Qaway Academy',
    organizationName: 'Qaway Academy',
    issueYear: String(issued.getFullYear()),
    issueMonth: String(issued.getMonth() + 1),
    certId: getCertCode(cert.id),
  })
  return `https://www.linkedin.com/profile/add?${params.toString()}`
}

function getLinkedInShareUrl(cert: Certificate) {
  const verifyUrl = `${window.location.origin}/academy/app/panel/certificados?codigo=${encodeURIComponent(getCertCode(cert.id))}`
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`
}

function getSocialShareUrls(cert: Certificate) {
  const code = getCertCode(cert.id)
  const title = cert.course?.title || 'Certificación Qaway Academy'
  const verifyUrl = `${window.location.origin}/academy/app/panel/certificados?codigo=${encodeURIComponent(code)}`
  const shareText = `Obtuve mi certificado en "${title}" en Qaway Academy (Código: ${code})`
  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verifyUrl)}&quote=${encodeURIComponent(shareText)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(verifyUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText} · ${verifyUrl}`)}`,
  }
}

export default function Certificates() {
  const { user, profile } = useAuth()
  const [activeTab, setActiveTab] = useState<CertTab>('earned')
  const [verifyCode, setVerifyCode] = useState('')
  const [verifyResult, setVerifyResult] = useState<
    | { status: 'idle' }
    | { status: 'valid'; cert: Certificate }
    | { status: 'invalid'; code: string }
  >({ status: 'idle' })
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [showShareSocials, setShowShareSocials] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const menuContainerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleOutside(e: globalThis.MouseEvent) {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null)
        setShowShareSocials(false)
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenuId(null)
        setShowShareSocials(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  const { data, loading } = useData(async () => {
    if (!user?.id) {
      return {
        certificates: [] as Certificate[],
        enrollments: [] as Enrollment[],
        publishedCourses: [] as Course[],
        progressMap: {} as Record<string, CourseProgress>,
      }
    }

    const [certificates, enrollments, publishedCourses, progressMap] = await Promise.all([
      getCertificates(user.id).catch(() => [] as Certificate[]),
      getEnrollments(user.id).catch(() => [] as Enrollment[]),
      getCourses({ status: 'published' }).catch(() => [] as Course[]),
      getStudentProgressOverview(user.id).catch(() => ({} as Record<string, CourseProgress>)),
    ])

    return { certificates, enrollments, publishedCourses, progressMap }
  }, [user?.id])

  const certificates = data?.certificates || []
  const enrollments = data?.enrollments || []
  const publishedCourses = data?.publishedCourses || []
  const progressMap = data?.progressMap || ({} as Record<string, CourseProgress>)

  const earnedCourseIds = useMemo(
    () => new Set(certificates.map((c) => c.course_id || c.course?.id).filter(Boolean)),
    [certificates]
  )

  const inProgressEnrollments = useMemo(() => {
    return enrollments.filter((e) => {
      const cid = e.course?.id
      if (!cid || earnedCourseIds.has(cid)) return false
      if (e.status === 'completed') return false
      const pct = progressMap[cid]?.percentage || 0
      return pct > 0 && pct < 100
    })
  }, [enrollments, earnedCourseIds, progressMap])

  const availableCourses = useMemo(() => {
    return publishedCourses.filter((c) => !earnedCourseIds.has(c.id))
  }, [publishedCourses, earnedCourseIds])

  const totalCertifiedHours = useMemo(() => {
    return certificates.reduce((sum, cert) => sum + parseHours(cert.course?.duration), 0)
  }, [certificates])

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = verifyCode.trim().toUpperCase()
    if (!clean) {
      setVerifyResult({ status: 'idle' })
      return
    }
    const normalized = clean.replace(/^QWY-/, '')
    const match = certificates.find(
      (c) =>
        c.id.toUpperCase() === normalized ||
        c.id.toUpperCase().startsWith(normalized) ||
        getCertCode(c.id) === clean
    )
    if (match) {
      setVerifyResult({ status: 'valid', cert: match })
    } else {
      setVerifyResult({ status: 'invalid', code: clean })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando certificaciones...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* ===== COLUMNA PRINCIPAL IZQUIERDA ===== */}
        <div className="min-w-0 space-y-5">
          {/* Banner superior estilo Qaway Academy */}
          <section className="relative overflow-hidden rounded-[12px] border border-primary-200/80 bg-gradient-to-r from-[#eff6ff] via-[#f8faff] to-[#dbeafe] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-lg space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary-600">
                  QAWAY ACADEMY
                </p>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#19283b] sm:text-[26px]">
                  Certificaciones
                </h1>
                <p className="text-sm text-surface-600 leading-relaxed">
                  Valida tus conocimientos y muestra tu progreso con certificaciones oficiales de Qaway Academy.
                </p>
              </div>

              {/* Mini diploma visual decorativo */}
              <div className="hidden sm:flex shrink-0 items-center justify-center">
                <div className="relative w-52 rounded-xl border border-primary-200 bg-white p-4 shadow-md">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-600 text-xs font-extrabold text-white">
                      Q
                    </span>
                    <div className="leading-none">
                      <span className="block text-xs font-extrabold text-[#19283b]">qaway</span>
                      <span className="block text-[9px] font-semibold tracking-wider text-surface-400">
                        ACADEMY
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="h-2 w-3/4 rounded-full bg-surface-200" />
                    <div className="h-2 w-1/2 rounded-full bg-surface-100" />
                    <div className="h-1.5 w-2/3 rounded-full bg-surface-100" />
                  </div>
                  <div className="mt-3 flex justify-end">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-2 ring-primary-100">
                      <Award className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Tabs de estado */}
          <div className="flex flex-wrap items-center gap-1 border-b border-surface-200">
            <button
              type="button"
              onClick={() => setActiveTab('earned')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                activeTab === 'earned'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-surface-500 hover:text-surface-900'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              Mis Certificaciones ({certificates.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('available')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                activeTab === 'available'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-surface-500 hover:text-surface-900'
              }`}
            >
              <Layers className="h-4 w-4" />
              Disponibles ({availableCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('in_progress')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] font-semibold transition-colors ${
                activeTab === 'in_progress'
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-surface-500 hover:text-surface-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              En Progreso ({inProgressEnrollments.length})
            </button>
          </div>

          {/* Contenido según pestaña */}
          {activeTab === 'earned' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#19283b]">
                  Certificaciones obtenidas
                </h2>
                {certificates.length > 0 && (
                  <span className="text-xs font-medium text-surface-500">
                    {certificates.length} emitida{certificates.length !== 1 ? 's' : ''}
                  </span>
                )}
              </div>

              {certificates.length > 0 ? (
                <div className="space-y-3" ref={menuContainerRef}>
                  {certificates.map((cert) => {
                    const course = cert.course
                    const code = getCertCode(cert.id)
                    const isMenuOpen = openMenuId === cert.id

                    return (
                      <div
                        key={cert.id}
                        className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:border-primary-200"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          {/* Miniatura de diploma */}
                          <div className="hidden xs:flex sm:flex h-16 w-24 shrink-0 flex-col justify-between rounded-lg border border-surface-200 bg-gradient-to-br from-white to-primary-50/70 p-2.5 shadow-2xs">
                            <div className="flex items-center gap-1">
                              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px] bg-primary-600 text-[8px] font-extrabold text-white">
                                Q
                              </span>
                              <span className="text-[9px] font-bold text-[#19283b]">qaway</span>
                            </div>
                            <div className="flex items-end justify-between">
                              <div className="space-y-1">
                                <div className="h-1 w-10 rounded-full bg-surface-300" />
                                <div className="h-1 w-7 rounded-full bg-surface-200" />
                              </div>
                              <Award className="h-4 w-4 text-amber-500" />
                            </div>
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-[15px] font-bold text-[#19283b] truncate">
                                {course?.title || 'Curso certificado'}
                              </h3>
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3" />
                                Válido
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-surface-500">
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                                Emitida el {formatDate(cert.issued_at)}
                              </span>
                              {course?.duration && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 text-surface-400" />
                                  {course.duration}
                                </span>
                              )}
                              <span className="font-mono text-[11px] text-surface-400">
                                {code}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="relative flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewCert(cert)}
                            className="btn-secondary text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ver certificado
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(isMenuOpen ? null : cert.id)
                              setShowShareSocials(false)
                            }}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                              isMenuOpen
                                ? 'border-[#0066ff] bg-[#eff6ff] text-[#0066ff]'
                                : 'border-surface-200 bg-white text-surface-500 hover:bg-surface-50 hover:text-surface-900'
                            }`}
                            aria-label="Más opciones del certificado"
                            aria-haspopup="true"
                            aria-expanded={isMenuOpen}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {isMenuOpen && (
                            <div
                              className="absolute right-0 top-full mt-2 w-64 origin-top-right rounded-[12px] border border-surface-200 bg-white p-1.5 shadow-xl ring-1 ring-black/5 z-30"
                              role="menu"
                            >
                              <a
                                href={getLinkedInAddUrl(cert)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  setShowShareSocials(false)
                                }}
                                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-surface-700 transition-colors hover:bg-[#eff6ff] hover:text-[#0066ff]"
                                role="menuitem"
                              >
                                <span className="flex items-center gap-2">
                                  <Linkedin className="h-4 w-4 text-[#0a66c2]" />
                                  Agregar a perfil LinkedIn
                                </span>
                                <ExternalLink className="h-3.5 w-3.5 text-surface-400" />
                              </a>

                              <button
                                type="button"
                                onClick={() => setShowShareSocials((prev) => !prev)}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                                  showShareSocials
                                    ? 'bg-surface-100 text-[#19283b]'
                                    : 'text-surface-700 hover:bg-surface-100'
                                }`}
                                aria-expanded={showShareSocials}
                                role="menuitem"
                              >
                                <span className="flex items-center gap-2">
                                  <Share2 className="h-4 w-4 text-primary-600" />
                                  Compartir en redes sociales
                                </span>
                                <ChevronRight
                                  className={`h-3.5 w-3.5 text-surface-400 transition-transform duration-150 ${
                                    showShareSocials ? 'rotate-90' : ''
                                  }`}
                                />
                              </button>

                              {showShareSocials && (() => {
                                const socials = getSocialShareUrls(cert)
                                return (
                                  <div className="my-1 ml-3 border-l-2 border-surface-200 pl-2 space-y-0.5">
                                    <a
                                      href={getLinkedInShareUrl(cert)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setShowShareSocials(false)
                                      }}
                                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-surface-700 transition-colors hover:bg-[#eff6ff] hover:text-[#0066ff]"
                                      role="menuitem"
                                    >
                                      <span className="flex items-center gap-2">
                                        <Linkedin className="h-3.5 w-3.5 text-[#0a66c2]" />
                                        LinkedIn
                                      </span>
                                      <ExternalLink className="h-3 w-3 text-surface-400" />
                                    </a>
                                    <a
                                      href={socials.whatsapp}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setShowShareSocials(false)
                                      }}
                                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-surface-700 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                                      role="menuitem"
                                    >
                                      <span className="flex items-center gap-2">
                                        <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                                        WhatsApp
                                      </span>
                                      <ExternalLink className="h-3 w-3 text-surface-400" />
                                    </a>
                                    <a
                                      href={socials.facebook}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setShowShareSocials(false)
                                      }}
                                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-surface-700 transition-colors hover:bg-blue-50 hover:text-blue-700"
                                      role="menuitem"
                                    >
                                      <span className="flex items-center gap-2">
                                        <Facebook className="h-3.5 w-3.5 text-[#1877f2]" />
                                        Facebook
                                      </span>
                                      <ExternalLink className="h-3 w-3 text-surface-400" />
                                    </a>
                                    <a
                                      href={socials.x}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        setOpenMenuId(null)
                                        setShowShareSocials(false)
                                      }}
                                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-surface-700 transition-colors hover:bg-surface-100"
                                      role="menuitem"
                                    >
                                      <span className="flex items-center gap-2">
                                        <Share2 className="h-3.5 w-3.5 text-[#19283b]" />
                                        X (Twitter)
                                      </span>
                                      <ExternalLink className="h-3 w-3 text-surface-400" />
                                    </a>
                                  </div>
                                )
                              })()}
                              <button
                                type="button"
                                onClick={async () => {
                                  const text = `Certificado Qaway Academy · ${course?.title || 'Curso'} · Código: ${code}`
                                  try {
                                    await navigator.clipboard.writeText(text)
                                    setCopiedId(cert.id)
                                    setTimeout(() => setCopiedId(null), 1800)
                                  } catch {}
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-surface-700 transition-colors hover:bg-surface-100"
                                role="menuitem"
                              >
                                {copiedId === cert.id ? (
                                  <>
                                    <Check className="h-4 w-4 text-emerald-600" />
                                    <span className="text-emerald-700 font-semibold">Código copiado</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-4 w-4 text-surface-500" />
                                    Copiar código ({code})
                                  </>
                                )}
                              </button>
                              {cert.certificate_url && (
                                <a
                                  href={cert.certificate_url}
                                  download
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setOpenMenuId(null)}
                                  className="mt-1 flex items-center gap-2 border-t border-surface-100 px-2.5 pt-2.5 pb-1.5 text-[13px] font-medium text-surface-700 transition-colors hover:text-primary-600"
                                  role="menuitem"
                                >
                                  <Download className="h-4 w-4 text-surface-500" />
                                  Descargar PDF oficial
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="card p-10 text-center">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
                    <Award className="h-7 w-7" />
                  </span>
                  <h3 className="text-base font-bold text-[#19283b] mb-1.5">
                    Sin certificados aún
                  </h3>
                  <p className="text-sm text-surface-500 mb-5 max-w-md mx-auto">
                    Completa un curso al 100% para obtener tu primer certificado verificable de Qaway Academy.
                  </p>
                  <Link to="/academy/app/panel/explorar" className="btn-primary">
                    Explorar Cursos
                  </Link>
                </div>
              )}
            </div>
          )}

          {activeTab === 'available' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#19283b]">
                  Certificaciones disponibles
                </h2>
                <Link
                  to="/academy/app/panel/explorar"
                  className="text-[13px] font-semibold text-primary-600 hover:underline"
                >
                  Ver catálogo completo →
                </Link>
              </div>
              <div className="space-y-3">
                {availableCourses.slice(0, 6).map((course) => (
                  <div
                    key={course.id}
                    className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-[15px] font-bold text-[#19283b] truncate">
                        {course.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-surface-500">
                        {course.category && (
                          <span className="font-medium text-primary-600">{course.category}</span>
                        )}
                        {course.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-surface-400" />
                            {course.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/academy/app/panel/cursos/${course.slug}`}
                      className="btn-secondary text-xs shrink-0"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Ir al curso
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'in_progress' && (
            <div className="space-y-3.5">
              <h2 className="text-[16px] font-bold text-[#19283b]">
                Certificaciones en progreso
              </h2>
              {inProgressEnrollments.length > 0 ? (
                <div className="space-y-3">
                  {inProgressEnrollments.map((enrollment) => {
                    const course = enrollment.course
                    if (!course) return null
                    const prog = progressMap[course.id]
                    const pct = prog?.percentage || 0

                    return (
                      <div
                        key={enrollment.id}
                        className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[15px] font-bold text-[#19283b] truncate">
                              {course.title}
                            </h3>
                            <span className="text-xs font-bold tabular-nums text-primary-600">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-200">
                            <div
                              className="h-full rounded-full bg-primary-600 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <Link
                          to={`/academy/app/panel/cursos/${course.slug}`}
                          className="btn-primary text-xs shrink-0"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Continuar
                        </Link>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="card p-8 text-center">
                  <p className="text-sm text-surface-500 mb-4">
                    Aún no tienes cursos iniciados sin certificar.
                  </p>
                  <Link to="/academy/app/panel/explorar" className="btn-primary">
                    Explorar Cursos
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ===== COLUMNA LATERAL DERECHA ===== */}
        <aside className="space-y-5">
          {/* Resumen KPI */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#19283b] tabular-nums leading-tight">
                  {certificates.length}
                </p>
                <p className="text-xs font-medium text-surface-500">
                  Certificaciones obtenidas
                </p>
              </div>
            </div>

            <div className="border-t border-surface-100 pt-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#19283b] tabular-nums leading-tight">
                  {totalCertifiedHours} h
                </p>
                <p className="text-xs font-medium text-surface-500">
                  Horas certificadas
                </p>
              </div>
            </div>

            <div className="border-t border-surface-100 pt-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#19283b] tabular-nums leading-tight">
                  {inProgressEnrollments.length}
                </p>
                <p className="text-xs font-medium text-surface-500">
                  Certificaciones en progreso
                </p>
              </div>
            </div>
          </div>

          {/* Verifica tu certificado */}
          <div className="card p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary-600 shrink-0" />
              <h2 className="text-[15px] font-bold text-[#19283b]">
                Verifica tu certificado
              </h2>
            </div>
            <p className="text-xs text-surface-500 leading-relaxed">
              Ingresa el código de verificación para validar la autenticidad de una certificación.
            </p>
            <form onSubmit={handleVerify} className="space-y-2.5">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Ej. QWY-D4D609D6"
                className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-xs text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
              <button type="submit" className="btn-primary w-full justify-center text-xs">
                <Search className="h-3.5 w-3.5" />
                Verificar
              </button>
            </form>

            {verifyResult.status === 'valid' && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Certificado auténtico
                </p>
                <p className="text-emerald-700">
                  {verifyResult.cert.course?.title} · Emitido el {formatDate(verifyResult.cert.issued_at)}
                </p>
              </div>
            )}

            {verifyResult.status === 'invalid' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                No se encontró un certificado con el código <strong>{verifyResult.code}</strong>.
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Modal de vista previa: usa el visor PDF oficial (object/iframe como ResourcePreview) si hay certificate_url, o diploma imprimible si es null */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/60 p-4"
          onClick={() => setPreviewCert(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl border border-surface-200 bg-white p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#19283b] truncate">
                  {previewCert.course?.title || 'Certificado Qaway Academy'}
                </h3>
                <p className="text-xs text-surface-500 font-mono">
                  Código: {getCertCode(previewCert.id)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-100 hover:text-surface-700"
                aria-label="Cerrar vista previa"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {previewCert.certificate_url ? (
              <div className="overflow-hidden rounded-lg border border-surface-200 bg-surface-50">
                <object
                  data={previewCert.certificate_url}
                  type="application/pdf"
                  className="h-[520px] w-full"
                >
                  <div className="p-8 text-center">
                    <p className="text-sm text-surface-500 mb-4">
                      Tu navegador no puede mostrar este PDF incrustado.
                    </p>
                    <a
                      href={previewCert.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary text-xs"
                    >
                      Abrir en nueva pestaña
                    </a>
                  </div>
                </object>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-primary-100 bg-gradient-to-br from-white via-[#f8faff] to-[#eff6ff] p-6 sm:p-8 text-center space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white px-3.5 py-1 text-xs font-bold text-[#19283b]">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-primary-600 text-[11px] font-extrabold text-white">
                    Q
                  </span>
                  Qaway Academy · Certificado Oficial
                </div>

                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-widest text-surface-500">
                    Se otorga a
                  </p>
                  <p className="text-2xl font-extrabold text-[#19283b]">
                    {profile?.full_name || user?.email || 'Estudiante'}
                  </p>
                </div>

                <p className="text-sm text-surface-600">
                  Por haber completado satisfactoriamente el curso
                </p>

                <h4 className="text-xl font-bold text-primary-600">
                  {previewCert.course?.title || 'Curso Qaway Academy'}
                </h4>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-surface-500">
                  <span>Emitido: {formatDate(previewCert.issued_at)}</span>
                  {previewCert.course?.duration && (
                    <span>Duración: {previewCert.course.duration}</span>
                  )}
                  <span className="font-mono">Código: {getCertCode(previewCert.id)}</span>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <a
                href={getLinkedInAddUrl(previewCert)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs"
              >
                <Linkedin className="h-3.5 w-3.5 text-[#0a66c2]" />
                Agregar a LinkedIn
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewCert(null)}
                  className="btn-secondary text-xs"
                >
                  Cerrar
                </button>
                {previewCert.certificate_url ? (
                  <a
                    href={previewCert.certificate_url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar PDF
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-primary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Imprimir / Guardar PDF
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
