import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, PawPrint, User as UserIcon } from 'lucide-react'
import { useClinica } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildPatientDetailUrl } from '../../../config/routes'
import WorkspaceShell from '../../../shared/shell/WorkspaceShell'
import NewPatientModal from '../../../shared/patients/NewPatientModal'

export default function PacientesListaView() {
  const { clinic, patients, patientName } = useClinica()
  const [showNew, setShowNew] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  const filtered = patients.filter((p) => {
    const q = query.toLowerCase()
    return p.first_name.toLowerCase().includes(q) || (p.last_name || '').toLowerCase().includes(q) || (p.species || '').toLowerCase().includes(q)
  })

  return (
    <WorkspaceShell
      moduleSlug="pacientes"
      title={profile.patientPlural}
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
        filtered[0] ? (
          <button
            type="button"
            onClick={() => navigate(buildPatientDetailUrl(filtered[0]!.id))}
            className="qw-btn inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink px-3.5 py-1.5 text-slate-900 hover:bg-ink-3 transition-colors"
          >
            Ver Detalle
          </button>
        ) : undefined
      }
    >
      <div className="flex flex-wrap items-center justify-between mb-4 gap-3">
        <h2 className="qw-card-h2 text-slate-900">Directorio de {profile.patientPlural.toLowerCase()}</h2>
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

function Tag({ children }: { children: ReactNode }) {
  return <span className="text-xs bg-ink-3 border border-line rounded-full px-2.5 py-0.5 text-muted-bright">{children}</span>
}
