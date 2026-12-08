import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Award, CheckCircle2, Search, ShieldCheck } from 'lucide-react'
import { verifyCertificate, type PublicCertificateVerification } from '@/lib/services/certificates'
import { academyRoutes } from '@/lib/routes'

type VerifyState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'valid'; cert: PublicCertificateVerification }
  | { status: 'invalid'; code: string }

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default function VerifyCertificate() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [query, setQuery] = useState(code || '')
  const [state, setState] = useState<VerifyState>(code ? { status: 'loading' } : { status: 'idle' })

  useEffect(() => {
    let active = true
    const clean = (code || '').trim()

    if (!clean) {
      setState({ status: 'idle' })
      return
    }

    setState({ status: 'loading' })
    verifyCertificate(clean)
      .then((result) => {
        if (!active) return
        if (result.valid) {
          setState({ status: 'valid', cert: result })
        } else {
          setState({ status: 'invalid', code: clean.toUpperCase() })
        }
      })
      .catch(() => {
        if (active) setState({ status: 'invalid', code: clean.toUpperCase() })
      })

    return () => {
      active = false
    }
  }, [code])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const clean = query.trim()
    if (!clean) return
    navigate(academyRoutes.verifyCertificate(clean))
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-primary-600">Qaway Academy</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#19283b] sm:text-3xl">
          Verificar certificado
        </h1>
        <p className="mt-2 text-sm text-surface-500">
          Ingresa el código del certificado para comprobar su autenticidad.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mb-8 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="QWY-XXXXXXXX"
            className="w-full rounded-lg border border-surface-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium uppercase tracking-wide text-surface-900 placeholder:font-normal placeholder:normal-case placeholder:text-surface-400 focus:border-[#0066ff] focus:outline-none focus:ring-2 focus:ring-[#0066ff]/20"
          />
        </div>
        <button type="submit" className="btn-primary justify-center">
          Verificar
        </button>
      </form>

      {state.status === 'idle' && (
        <div className="rounded-2xl border border-surface-200 bg-white px-6 py-10 text-center">
          <Award className="mx-auto h-8 w-8 text-primary-500" />
          <p className="mt-3 text-sm font-semibold text-[#19283b]">
            Ingresa el código que aparece en el certificado
          </p>
          <p className="mt-1 text-xs text-surface-500">
            El código tiene el formato QWY-XXXXXXXX y es único por certificado.
          </p>
        </div>
      )}

      {state.status === 'loading' && (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
        </div>
      )}

      {state.status === 'valid' && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
          <div className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-4">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              Certificado válido
            </p>
          </div>
          <div className="space-y-5 px-6 py-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-surface-400">Otorgado a</p>
              <p className="mt-1 text-xl font-extrabold text-[#19283b]">{state.cert.student_name || '—'}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-surface-400">Curso</p>
                <p className="mt-1 text-sm font-semibold text-[#19283b]">{state.cert.course_title || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-surface-400">Duración</p>
                <p className="mt-1 text-sm font-semibold text-[#19283b]">{state.cert.course_duration || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-surface-400">Instructor</p>
                <p className="mt-1 text-sm font-semibold text-[#19283b]">{state.cert.instructor_name || 'Qaway Academy'}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-surface-400">Emitido el</p>
                <p className="mt-1 text-sm font-semibold text-[#19283b]">{formatDate(state.cert.issued_at)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-50 px-4 py-3">
              <span className="text-xs font-medium text-surface-500">Código de verificación</span>
              <span className="font-mono text-xs font-bold tracking-wider text-[#19283b]">
                {state.cert.code || '—'}
              </span>
            </div>
          </div>
        </div>
      )}

      {state.status === 'invalid' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 px-6 py-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
          <p className="mt-3 text-sm font-bold text-[#19283b]">No encontramos un certificado con ese código</p>
          <p className="mt-1 text-xs text-surface-500">
            Revisa que el código esté completo, por ejemplo <span className="font-mono">QWY-1A2B3C4D</span>.
          </p>
        </div>
      )}

      <div className="mt-10 flex flex-col items-center gap-3 text-center">
        <Link to={academyRoutes.courses()} className="btn-secondary text-xs">
          <Award className="h-4 w-4" />
          Explorar cursos de Qaway Academy
        </Link>
      </div>
    </div>
  )
}
