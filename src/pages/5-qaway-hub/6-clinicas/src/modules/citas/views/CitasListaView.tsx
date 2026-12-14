import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Plus } from 'lucide-react'
import { useClinica } from '../../../clinica/context/ClinicaContext'
import { clinicaService } from '../../../services/clinicaService'
import { buildModuleUrl } from '../../../config/routes'
import WorkspaceShell from '../../../shared/shell/WorkspaceShell'

type Servicio = { id: string; nombre: string; duracion_min: number }

export default function CitasListaView() {
  const { clinic, patients } = useClinica()
  const [rows, setRows] = useState<unknown[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [pacienteId, setPacienteId] = useState('')
  const [servicioId, setServicioId] = useState('')
  const [inicio, setInicio] = useState('')
  const [origen, setOrigen] = useState('panel')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!clinic?.id) return
    setLoading(true)
    setError(null)
    Promise.all([
      clinicaService.getCitas(clinic.id),
      clinicaService.listServicios(clinic.id),
    ])
      .then(([citasRes, servRes]) => {
        if (citasRes.error) setError((citasRes.error as { message?: string })?.message ?? 'Error al cargar citas.')
        else setRows(citasRes.data ?? [])
        if (servRes.error) setError((servRes.error as { message?: string })?.message ?? 'Error al cargar servicios.')
        else setServicios((servRes.data as Servicio[]) ?? [])
      })
      .finally(() => setLoading(false))
  }, [clinic?.id])

  const reload = () => {
    if (!clinic?.id) return
    clinicaService.getCitas(clinic.id).then(({ data, error }) => {
      if (error) setError((error as { message?: string })?.message ?? 'Error al cargar citas.')
      else setRows(data ?? [])
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pacienteId || !servicioId || !inicio) return
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    const { data, error } = await clinicaService.agendarCita(pacienteId, servicioId, inicio, origen)
    setSubmitting(false)
    if (error) {
      setError((error as { message?: string })?.message ?? 'Error al agendar cita.')
      return
    }
    setSuccess(`Cita agendada (${String(data)}).`)
    setPacienteId('')
    setServicioId('')
    setInicio('')
    reload()
  }

  return (
    <WorkspaceShell
      moduleSlug="citas"
      totalCount={rows.length}
      visibleCount={rows.length}
      footerAction={
        <Link
          to={buildModuleUrl('pacientes')}
          className="qw-btn inline-flex items-center gap-1.5 rounded-xl border border-line bg-ink px-3.5 py-1.5 text-slate-900 hover:bg-ink-3 transition-colors"
        >
          Ir a Pacientes
        </Link>
      }
    >
      {/* Formulario de agendamiento */}
      <form onSubmit={handleSubmit} className="bg-ink-2 border border-line rounded-2xl p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <Plus className="w-4 h-4 text-accent" />
          <h2 className="qw-card-h2 text-slate-900">Agendar cita</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="text-xs text-muted font-bold mb-1 block">Paciente</span>
            <select
              value={pacienteId}
              onChange={(e) => setPacienteId(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
              required
            >
              <option value="">Seleccionar…</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.first_name} {p.last_name ?? ''}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-xs text-muted font-bold mb-1 block">Servicio</span>
            <select
              value={servicioId}
              onChange={(e) => setServicioId(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
              required
            >
              <option value="">Seleccionar…</option>
              {servicios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} ({s.duracion_min} min)
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-xs text-muted font-bold mb-1 block">Inicio</span>
            <input
              type="datetime-local"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
              required
            />
          </label>
          <label className="text-sm">
            <span className="text-xs text-muted font-bold mb-1 block">Origen</span>
            <select
              value={origen}
              onChange={(e) => setOrigen(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
            >
              <option value="panel">Panel</option>
              <option value="web">Web</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telefono">Teléfono</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="qw-btn inline-flex items-center gap-1.5 rounded-xl bg-accent text-white px-4 py-2 font-bold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Agendando…' : 'Agendar'}
          </button>
          {success && <span className="text-sm text-accent">{success}</span>}
          {error && <span className="text-sm text-danger">{error}</span>}
        </div>
      </form>

      {loading && (
        <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">
          Cargando citas…
        </p>
      )}
      {!loading && rows.length === 0 && (
        <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">
          Sin citas registradas.
        </p>
      )}
      {!loading && rows.length > 0 && (
        <div className="grid md:grid-cols-2 gap-3">
          {rows.map((r) => {
            const row = r as { id: string; customer_name?: string; start_at?: string; status?: string }
            return (
              <div key={row.id} className="bg-ink-2 border border-line rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-accent" />
                  <h2 className="qw-card-h2 text-slate-900">{row.customer_name ?? 'Cita'}</h2>
                </div>
                {row.start_at && <p className="qw-card-p text-muted">{new Date(row.start_at).toLocaleString()}</p>}
                {row.status && <p className="qw-card-p text-muted-bright mt-1">Estado: {row.status}</p>}
              </div>
            )
          })}
        </div>
      )}
    </WorkspaceShell>
  )
}
