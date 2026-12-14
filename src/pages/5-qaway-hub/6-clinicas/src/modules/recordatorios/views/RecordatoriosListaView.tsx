import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { BellRing } from 'lucide-react'
import { useClinica, formatDate } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildModuleUrl, buildPatientDetailUrl } from '../../../config/routes'
import WorkspaceShell, { FooterButton } from '../../../shared/shell/WorkspaceShell'

const CHANNEL_LABEL: Record<string, string> = { email: 'Email', whatsapp: 'WhatsApp' }
const TYPE_LABEL: Record<string, string> = { vaccine: 'Vacuna', follow_up: 'Seguimiento', medication: 'Medicación', visit: 'Visita' }

export default function RecordatoriosListaView() {
  const { clinic, patients, reminders } = useClinica()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  const patientById = useMemo(() => {
    const map = new Map<string, (typeof patients)[number]>()
    for (const p of patients) map.set(p.id, p)
    return map
  }, [patients])

  const rows = useMemo(
    () =>
      reminders.map((r) => {
        const patient = patientById.get(r.patient_id)
        return {
          ...r,
          patientLabel: patient ? patient.first_name + (patient.last_name ? ` ${patient.last_name}` : '') : profile.patientSingular,
        }
      }),
    [reminders, patientById, profile.patientSingular],
  )

  return (
    <WorkspaceShell
      moduleSlug="recordatorios"
      totalCount={rows.length}
      visibleCount={rows.length}
      footerAction={
        <FooterButton to={buildModuleUrl('vacunas')}>
          Ver Vacunas
        </FooterButton>
      }
    >
      <div className="grid md:grid-cols-2 gap-3">
        {rows.length === 0 && (
          <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center col-span-full">
            No hay recordatorios pendientes.
          </p>
        )}
        {rows.map((r) => (
          <div key={r.id} className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-accent" />
                <h2 className="qw-card-h2 text-slate-900">{r.title}</h2>
              </div>
              <span className="text-xs font-bold rounded-full px-2.5 py-1 bg-ink-3 text-muted-bright border border-line">
                {CHANNEL_LABEL[r.channel] ?? r.channel}
              </span>
            </div>
            <p className="qw-card-p text-muted">{profile.patientSingular}: {r.patientLabel}</p>
            <p className="qw-card-p text-muted">Tipo: {TYPE_LABEL[r.rtype] ?? r.rtype} · Envío: {formatDate(r.send_at.slice(0, 10))}</p>
            {r.message && <p className="qw-card-p text-muted-bright mt-2">{r.message}</p>}
            <div className="mt-3">
              <Link to={buildPatientDetailUrl(r.patient_id)} className="text-xs text-accent hover:underline font-bold">
                Ver ficha
              </Link>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  )
}
