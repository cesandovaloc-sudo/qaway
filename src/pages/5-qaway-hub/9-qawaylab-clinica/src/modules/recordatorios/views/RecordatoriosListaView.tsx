import { Link, Navigate } from 'react-router-dom'
import { BellRing, LogOut } from 'lucide-react'
import { useClinica, formatDate } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildLoginUrl, buildPatientDetailUrl, buildVerticalHomeUrl } from '../../../config/routes'

const CHANNEL_LABEL: Record<string, string> = { email: 'Email', whatsapp: 'WhatsApp' }
const TYPE_LABEL: Record<string, string> = { vaccine: 'Vacuna', follow_up: 'Seguimiento', medication: 'Medicación', visit: 'Visita' }

export default function RecordatoriosListaView() {
  const { clinic, patients, reminders, session, signOut } = useClinica()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  if (!session) return <Navigate to={buildLoginUrl()} replace />

  const rows = reminders.map((r) => {
    const patient = patients.find((p) => p.id === r.patient_id)
    return { ...r, patientLabel: patient ? (patient.first_name + (patient.last_name ? ` ${patient.last_name}` : '')) : 'Paciente' }
  })

  return (
    <div className="min-h-dvh bg-ink text-slate-900">
      <header className="border-b border-line sticky top-0 bg-ink/90 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={buildVerticalHomeUrl(profile.slug)} className="flex items-center gap-3 hover:opacity-80 transition-opacity" title="Ir al inicio">
            <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black">{clinic?.name?.charAt(0)?.toUpperCase() || 'Q'}</span>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">{clinic?.name || profile.appTitle}</h1>
              <p className="text-[11px] text-muted">Recordatorios · {rows.length} pendientes</p>
            </div>
          </Link>
          <button onClick={signOut} className="text-muted hover:text-slate-900 text-xs p-2 transition-colors" title="Salir">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="font-black text-lg text-slate-900">Recordatorios</h2>
          <p className="text-xs text-muted">Alertas automáticas y seguimientos programados.</p>
        </div>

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
                  <p className="font-bold text-slate-900">{r.title}</p>
                </div>
                <span className="text-[10px] font-bold rounded-full px-2.5 py-1 bg-ink-3 text-muted-bright border border-line">
                  {CHANNEL_LABEL[r.channel] ?? r.channel}
                </span>
              </div>
              <p className="text-xs text-muted">Paciente: {r.patientLabel}</p>
              <p className="text-xs text-muted">Tipo: {TYPE_LABEL[r.rtype] ?? r.rtype} · Envío: {formatDate(r.send_at.slice(0, 10))}</p>
              {r.message && <p className="text-xs text-muted-bright mt-2">{r.message}</p>}
              <div className="mt-3">
                <Link to={buildPatientDetailUrl(r.patient_id)} className="text-[11px] text-accent hover:underline font-bold">Ver paciente</Link>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
