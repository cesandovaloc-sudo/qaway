import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import QawayCleanLoader from '@/components/ui/QawayCleanLoader'
import NavbarV2 from '@/pages/14-web-v2/shared/NavbarV2'
import '@/pages/14-web-v2/shared/tokens.css'

// Logos de proyectos activos (prueba social)
const CLIENT_LOGOS = [
  { name: 'Gelato Gourmet', initials: 'GG', color: 'bg-sky-400' },
  { name: 'Nóra Moda', initials: 'NM', color: 'bg-indigo-400' },
  { name: 'Finix Soluciones', initials: 'FS', color: 'bg-blue-400' },
  { name: 'Lumina Estética', initials: 'LE', color: 'bg-cyan-400' },
]

export default function AuthShell() {
  const [searchParams] = useSearchParams()
  const isVerified = searchParams.get('verified') === '1'
  const hasAuthHash = typeof window !== 'undefined' && window.location.hash && (window.location.hash.includes('access_token') || window.location.hash.includes('type=signup'))

  // Si el usuario viene de confirmar su correo, mostramos pantalla limpia a pantalla completa (#f7f7f8) sin mostrar la vista de login.
  if (isVerified || hasAuthHash) {
    return <QawayCleanLoader fullScreen={true} />
  }

  return (
    <div className="qw-v2 min-h-screen bg-[var(--qw2-bg-light)] font-sans">
      <NavbarV2 variant="light" />

      <div className="flex min-h-screen flex-col pt-20 lg:flex-row">
        {/* ── Panel Izquierdo: Branding Web v2 ─────────────────────────────── */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#0057ff] via-[#0046d5] to-[#0b1f52] lg:flex lg:w-1/2 lg:items-center lg:justify-center">
          <div className="absolute -bottom-[18%] -left-[10%] h-[460px] w-[460px] rounded-full bg-sky-400/20 blur-[120px]" />
          <div className="absolute right-[8%] top-[10%] h-[300px] w-[300px] rounded-full bg-white/10 blur-[100px]" />

          <div className="relative z-10 max-w-lg p-12 text-white">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Volver al inicio</span>
            </Link>

            <Link to="/" className="group block">
              <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xl transition-transform duration-200 group-hover:scale-105">
                <span className="text-2xl font-black text-[#0057ff]">Q</span>
              </div>
              <h1 className="mb-5 text-5xl font-black leading-tight tracking-tight text-white">
                Qaway Lab <br />
                <span className="text-white/75">Workspace</span>
              </h1>
            </Link>

            <p className="text-lg font-medium leading-relaxed text-white/80">
              El ecosistema centralizado para la gestión de leads, automatización de marketing y operaciones comerciales de alto impacto.
            </p>

            {/* Proyectos activos — Prueba social */}
            <div className="mt-10">
              <p className="mb-3.5 text-xs font-bold uppercase tracking-widest text-white/65">
                Proyectos activos
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {CLIENT_LOGOS.map((c) => (
                  <div
                    key={c.name}
                    className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-sm"
                  >
                    <div className={`flex h-5 w-5 items-center justify-center rounded-full ${c.color}`}>
                      <span className="text-[9px] font-bold text-white">{c.initials}</span>
                    </div>
                    <span className="text-xs font-medium text-white/90">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-white/75">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
              <span>Acceso Restringido · Encriptación E2E</span>
            </div>
          </div>
        </div>

        {/* ── Panel Derecho: Formulario ─────────────────────────────────────── */}
        <div className="flex w-full flex-1 items-center justify-center bg-[var(--qw2-bg-light)] p-6 sm:p-10 lg:w-1/2">
          <div className="w-full max-w-md rounded-2xl border border-[var(--qw2-border-light)] bg-white p-6 shadow-sm sm:p-8">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}