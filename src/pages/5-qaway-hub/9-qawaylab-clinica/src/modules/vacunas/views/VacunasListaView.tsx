import { Link, Navigate } from 'react-router-dom'
import { Syringe, LogOut } from 'lucide-react'
import { useClinica, formatDate, todayKey } from '../../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildLoginUrl, buildPatientDetailUrl, buildVerticalHomeUrl } from '../../../config/routes'

export default function VacunasListaView() {
  const { clinic, patients, vaccinations, session, signOut } = useClinica()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  if (!session) return <Navigate to={buildLoginUrl()} replace />

  const rows = vaccinations.map((v) => {
    const patient = patients.find((p) => p.id === v.patient_id)
    return { ...v, patientLabel: patient ? (patient.first_name + (patient.last_name ? ` ${patient.last_name}` : '')) : 'Paciente' }
  })

  return (
    <div className="min-h-dvh bg-ink text-slate-900">
      <header className="border-b border-line sticky top-0 bg-ink/90 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={buildVerticalHomeUrl(profile.slug)} className="flex items-center gap-3 hover:opacity-80 transition-opacity" title="Ir al inicio">
            <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black">{clinic?.name?.charAt(0)?.toUpperCase() || 'Q'}</span>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">{clinic?.name || profile.appTitle}</h1>
              <p className="text-[11px] text-muted">Vacunas · {rows.length} registros</p>
            </div>
          </Link>
          <button onClick={signOut} className="text-muted hover:text-slate-900 text-xs p-2 transition-colors" title="Salir">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="font-black text-lg text-slate-900">Vacunas</h2>
          <p className="text-xs text-muted">Control de esquemas aplicados y próximos refuerzos.</p>
        </div>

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
                  <p className="font-bold text-slate-900">{v.vaccine_name}</p>
                </div>
                {v.next_due_date && (
                  <span className={`text-[10px] font-bold rounded-full px-2.5 py-1 ${v.next_due_date < todayKey() ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'}`}>
                    Refuerzo: {formatDate(v.next_due_date)}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">Paciente: {v.patientLabel}</p>
              <p className="text-xs text-muted">Aplicada: {formatDate(v.administered_date)}{v.batch_number ? ` · Lote ${v.batch_number}` : ''}</p>
              {v.notes && <p className="text-xs text-muted-bright mt-2">{v.notes}</p>}
              <div className="mt-3">
                <Link to={buildPatientDetailUrl(v.patient_id)} className="text-[11px] text-accent hover:underline font-bold">Ver paciente</Link>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
