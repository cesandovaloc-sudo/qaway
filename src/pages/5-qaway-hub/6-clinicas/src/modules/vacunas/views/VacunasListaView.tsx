import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { Syringe } from 'lucide-react'
import { useClinica, formatDate, todayKey } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildModuleUrl, buildPatientDetailUrl } from '../../../config/routes'
import WorkspaceShell, { FooterButton } from '../../../shared/shell/WorkspaceShell'

export default function VacunasListaView() {
  const { clinic, patients, vaccinations } = useClinica()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  const patientById = useMemo(() => {
    const map = new Map<string, (typeof patients)[number]>()
    for (const p of patients) map.set(p.id, p)
    return map
  }, [patients])

  const rows = useMemo(
    () =>
      vaccinations.map((v) => {
        const patient = patientById.get(v.patient_id)
        return {
          ...v,
          patientLabel: patient ? patient.first_name + (patient.last_name ? ` ${patient.last_name}` : '') : profile.patientSingular,
        }
      }),
    [vaccinations, patientById, profile.patientSingular],
  )

  return (
    <WorkspaceShell
      moduleSlug="vacunas"
      totalCount={rows.length}
      visibleCount={rows.length}
      footerAction={
        <FooterButton to={buildModuleUrl('pacientes')}>
          Ir a {profile.patientPlural}
        </FooterButton>
      }
    >
      <div className="grid md:grid-cols-2 gap-3">
        {rows.length === 0 && (
          <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center col-span-full">
            Aún no hay vacunas registradas.
          </p>
        )}
        {rows.map((v) => (
          <div key={v.id} className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Syringe className="w-4 h-4 text-accent" />
                <h2 className="qw-card-h2 text-slate-900">{v.vaccine_name}</h2>
              </div>
              {v.next_due_date && (
                <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${v.next_due_date < todayKey() ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'}`}>
                  Refuerzo: {formatDate(v.next_due_date)}
                </span>
              )}
            </div>
            <p className="qw-card-p text-muted">{profile.patientSingular}: {v.patientLabel}</p>
            <p className="qw-card-p text-muted">Aplicada: {formatDate(v.administered_date)}{v.batch_number ? ` · Lote ${v.batch_number}` : ''}</p>
            {v.notes && <p className="qw-card-p text-muted-bright mt-2">{v.notes}</p>}
            <div className="mt-3">
              <Link to={buildPatientDetailUrl(v.patient_id)} className="text-xs text-accent hover:underline font-bold">
                Ver ficha
              </Link>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  )
}
