import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Users, Syringe, BellRing, Search, PawPrint, User as UserIcon, type LucideIcon } from 'lucide-react'
import { useClinica, formatDate } from '../../../clinica/context/ClinicaContext'
import type { Patient } from '../../../clinica/types'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildModuleUrl, buildPatientDetailUrl } from '../../../config/routes'
import WorkspaceShell from '../../../shared/shell/WorkspaceShell'
import NewPatientModal from '../../../shared/patients/NewPatientModal'

export default function ResumenDashboardView() {
  const { clinic, patients, vaccinations, upcomingVaccines, reminders, patientName } = useClinica()
  const [showNew, setShowNew] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  const filtered = patients.filter((p) => {
    const q = query.toLowerCase()
    return p.first_name.toLowerCase().includes(q) || (p.last_name || '').toLowerCase().includes(q) || (p.species || '').toLowerCase().includes(q)
  })

  const alerts = [
    ...upcomingVaccines.map((v) => ({ type: 'vacuna' as const, id: v.id, text: `${v.vaccine_name} · vence ${formatDate(v.next_due_date)}`, patient: v.patient_id })),
    ...reminders.map((r) => ({ type: r.rtype, id: r.id, text: r.title, patient: r.patient_id })),
  ]

  return (
    <WorkspaceShell
      moduleSlug="resumen"
      title={`Resumen · ${profile.label}`}
      subtitle={`Indicadores clínicos, alertas próximas y ${profile.patientPlural.toLowerCase()}.`}
      totalCount={patients.length}
      visibleCount={filtered.length}
      headerAction={
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="qw-btn bg-accent hover:bg-accent-hover text-white rounded-xl px-4 py-2 inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" /> {profile.newPatientLabel}
        </button>
      }
      footerAction={
        <Link
          to={buildModuleUrl('pacientes')}
          className="qw-btn inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink px-3.5 py-1.5 text-slate-900 hover:bg-ink-3 transition-colors"
        >
          Ver {profile.patientPlural}
        </Link>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Stat icon={Users} label={profile.patientPlural} value={patients.length} />
        <Stat icon={Syringe} label="Vacunas registradas" value={vaccinations.length} />
        <Stat icon={BellRing} label="Alertas pendientes" value={alerts.length} accent />
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <section className="mb-6">
          <h2 className="qw-card-h2 uppercase tracking-wider text-accent mb-3 flex items-center gap-2">
            <BellRing className="w-4 h-4" /> Alertas y recordatorios
          </h2>
          <div className="grid md:grid-cols-2 gap-2">
            {alerts.slice(0, 6).map((a, i) => (
              <div key={i} className="bg-accent-soft border border-accent-line rounded-xl px-4 py-3 flex items-center gap-3 text-sm">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span className="text-slate-700">{a.text}</span>
                {a.patient && (
                  <button
                    type="button"
                    onClick={() => navigate(buildPatientDetailUrl(a.patient))}
                    className="ml-auto text-xs text-accent hover:underline font-bold"
                  >
                    Ver
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Búsqueda + lista */}
      <div className="flex flex-wrap items-center justify-between mb-4 gap-3">
        <h2 className="qw-card-h2 text-slate-900">{profile.patientPlural}</h2>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar…"
            className="bg-ink-2 border border-line rounded-xl pl-9 pr-4 py-2 text-sm text-slate-900 placeholder:text-muted w-56 outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => navigate(buildPatientDetailUrl(p.id))}
            className="text-left bg-ink-2 border border-line rounded-2xl p-5 hover:border-accent-line transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="w-11 h-11 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center">
                {vertical === 'veterinary' ? <PawPrint className="w-5 h-5 text-accent" /> : <UserIcon className="w-5 h-5 text-accent" />}
              </span>
              <div>
                <p className="font-bold text-slate-900">{patientName(p)}</p>
                <p className="qw-card-p text-muted">
                  {p.owners?.full_name ? `${profile.contactShortLabel}: ${p.owners.full_name}` : profile.noContactLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.species && <Tag>{p.species}</Tag>}
              {p.breed && <Tag>{p.breed}</Tag>}
              {p.gender && <Tag>{p.gender}</Tag>}
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center col-span-full">
            {patients.length === 0
              ? `Aún no hay ${profile.patientPlural.toLowerCase()}. Crea el primero con “${profile.newPatientLabel}”.`
              : 'Sin resultados para la búsqueda.'}
          </p>
        )}
      </div>

      {showNew && <NewPatientModal vertical={vertical} onClose={() => setShowNew(false)} />}
    </WorkspaceShell>
  )
}

function Stat({ icon: Icon, label, value, accent }: { icon: LucideIcon; label: string; value: number; accent?: boolean }) {
  return (
    <div className={`bg-ink-2 border rounded-2xl p-5 ${accent ? 'border-accent-line' : 'border-line'}`}>
      <Icon className={`w-5 h-5 mb-2 ${accent ? 'text-accent' : 'text-muted'}`} />
      <p className="text-2xl font-black text-slate-900">{value}</p>
      <p className="qw-card-p text-muted font-bold">{label}</p>
    </div>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return <span className="text-xs bg-ink-3 border border-line rounded-full px-2.5 py-0.5 text-muted-bright">{children}</span>
}

export type { Patient }
