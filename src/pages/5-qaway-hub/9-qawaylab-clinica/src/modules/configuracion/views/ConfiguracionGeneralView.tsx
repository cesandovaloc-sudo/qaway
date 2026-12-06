import { Link, Navigate } from 'react-router-dom'
import { LogOut, Building2, User, Shield } from 'lucide-react'
import { useClinica } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildLoginUrl, buildVerticalHomeUrl } from '../../../config/routes'

export default function ConfiguracionGeneralView() {
  const { clinic, membership, session, signOut } = useClinica()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  if (!session) return <Navigate to={buildLoginUrl()} replace />

  return (
    <div className="min-h-dvh bg-ink text-slate-900">
      <header className="border-b border-line sticky top-0 bg-ink/90 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={buildVerticalHomeUrl(profile.slug)} className="flex items-center gap-3 hover:opacity-80 transition-opacity" title="Ir al inicio">
            <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black">{clinic?.name?.charAt(0)?.toUpperCase() || 'Q'}</span>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">{clinic?.name || profile.appTitle}</h1>
              <p className="text-[11px] text-muted">ConfiguraciÃ³n</p>
            </div>
          </Link>
          <button onClick={signOut} className="text-muted hover:text-slate-900 text-xs p-2 transition-colors" title="Salir">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="font-black text-lg text-slate-900">ConfiguraciÃ³n</h2>
          <p className="text-xs text-muted">Datos de la clÃ­nica y del acceso actual.</p>
        </div>

        <div className="grid gap-4">
          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-accent" />
              <h3 className="font-bold text-slate-900">ClÃ­nica</h3>
            </div>
            <dl className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">Nombre</dt>
                <dd className="text-slate-900">{clinic?.name || 'â€”'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">Tipo</dt>
                <dd className="text-slate-900">{clinic?.clinic_type === 'human' ? 'MÃ©dica' : clinic?.clinic_type === 'veterinary' ? 'Veterinaria' : clinic?.clinic_type === 'mixed' ? 'Mixta' : 'â€”'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">TelÃ©fono</dt>
                <dd className="text-slate-900">{clinic?.phone || 'â€”'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">DirecciÃ³n</dt>
                <dd className="text-slate-900">{clinic?.address || 'â€”'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">Zona horaria</dt>
                <dd className="text-slate-900">{clinic?.timezone || 'â€”'}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-4 h-4 text-accent" />
              <h3 className="font-bold text-slate-900">SesiÃ³n actual</h3>
            </div>
            <dl className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">Usuario</dt>
                <dd className="text-slate-900">{session?.user?.email || 'â€”'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted font-bold mb-1">Rol</dt>
                <dd className="text-slate-900">{membership?.role || 'â€”'}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-accent" />
              <h3 className="font-bold text-slate-900">Seguridad</h3>
            </div>
            <p className="text-sm text-muted">
              El acceso a datos estÃ¡ protegido por RLS en Supabase. Los accesos pÃºblicos solo usan la RPC <span className="text-xs bg-ink-3 px-1.5 py-0.5 rounded">get_public_record(token)</span>.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}

