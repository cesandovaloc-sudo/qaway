import { Building2, User, Shield } from 'lucide-react'
import { useClinica } from '../../../clinica/context/ClinicaContext'
import WorkspaceShell from '../../../shared/shell/WorkspaceShell'

export default function ConfiguracionGeneralView() {
  const { clinic, membership, session } = useClinica()

  return (
    <WorkspaceShell moduleSlug="configuracion" totalCount={3} visibleCount={3}>
      <div className="grid gap-4 max-w-4xl">
        <section className="bg-ink-2 border border-line rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-accent" />
            <h2 className="qw-card-h2 text-slate-900">Clínica</h2>
          </div>
          <dl className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Nombre</dt>
              <dd className="text-slate-900">{clinic?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Tipo</dt>
              <dd className="text-slate-900">
                {clinic?.clinic_type === 'human'
                  ? 'Médica'
                  : clinic?.clinic_type === 'veterinary'
                    ? 'Veterinaria'
                    : clinic?.clinic_type === 'mixed'
                      ? 'Mixta'
                      : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Teléfono</dt>
              <dd className="text-slate-900">{clinic?.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Dirección</dt>
              <dd className="text-slate-900">{clinic?.address || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Zona horaria</dt>
              <dd className="text-slate-900">{clinic?.timezone || '—'}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-ink-2 border border-line rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-accent" />
            <h2 className="qw-card-h2 text-slate-900">Sesión actual</h2>
          </div>
          <dl className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Usuario</dt>
              <dd className="text-slate-900">{session?.user?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted font-bold mb-1">Rol</dt>
              <dd className="text-slate-900">{membership?.role || '—'}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-ink-2 border border-line rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-accent" />
            <h2 className="qw-card-h2 text-slate-900">Seguridad</h2>
          </div>
          <p className="qw-card-p text-muted">
            El acceso a datos está protegido por RLS en Supabase. Los accesos públicos solo usan la RPC{' '}
            <span className="text-xs bg-ink-3 px-1.5 py-0.5 rounded">get_public_record(token)</span>.
          </p>
        </section>
      </div>
    </WorkspaceShell>
  )
}
