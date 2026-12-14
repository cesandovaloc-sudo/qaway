import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus, Users, Syringe, BellRing, Calendar, Receipt, Settings,
  Stethoscope, ArrowRight, ChevronRight, type LucideIcon,
} from 'lucide-react'
import { useClinica, formatDate, todayKey } from '../../../clinica/context/ClinicaContext'
import type { Patient } from '../../../clinica/types'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType } from '../../../config/verticals'
import { buildModuleUrl, buildPatientDetailUrl } from '../../../config/routes'
import WorkspaceShell, { FooterButton } from '../../../shared/shell/WorkspaceShell'
import NewPatientModal from '../../../shared/patients/NewPatientModal'

interface QuickTile {
  slug: 'pacientes' | 'vacunas' | 'recordatorios' | 'citas' | 'cobros' | 'configuracion'
  title: string
  subtitle: string
  icon: LucideIcon
}

export default function ResumenDashboardView() {
  const {
    clinic,
    patients,
    consultations,
    upcomingVaccines,
    reminders,
    patientName,
  } = useClinica()
  const [showNew, setShowNew] = useState(false)
  const navigate = useNavigate()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]
  const today = todayKey()

  const todayConsultations = useMemo(
    () => consultations.filter((c) => (c.created_at || '').slice(0, 10) === today),
    [consultations, today],
  )

  const recentConsultations = useMemo(
    () =>
      [...consultations]
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
        .slice(0, 5),
    [consultations],
  )

  const patientById = useMemo(() => {
    const map = new Map<string, Patient>()
    for (const p of patients) map.set(p.id, p)
    return map
  }, [patients])

  const alerts = useMemo(
    () => [
      ...upcomingVaccines.map((v) => ({
        type: 'vacuna' as const,
        id: v.id,
        text: `${v.vaccine_name} · vence ${formatDate(v.next_due_date)}`,
        patient: v.patient_id,
      })),
      ...reminders.map((r) => ({
        type: r.rtype,
        id: r.id,
        text: r.title,
        patient: r.patient_id,
      })),
    ],
    [upcomingVaccines, reminders],
  )

  const quickTiles: QuickTile[] = [
    {
      slug: 'pacientes',
      title: `${profile.patientPlural} y ${profile.contactSectionTitle}`,
      subtitle: 'Expedientes y fichas SOAP',
      icon: Users,
    },
    {
      slug: 'citas',
      title: 'Agenda de Citas',
      subtitle: 'Programación y reservas',
      icon: Calendar,
    },
    {
      slug: 'vacunas',
      title: 'Vacunas y Prevención',
      subtitle: 'Esquemas y refuerzos',
      icon: Syringe,
    },
    {
      slug: 'cobros',
      title: 'Cobros y Caja',
      subtitle: 'Consultas e insumos',
      icon: Receipt,
    },
    {
      slug: 'recordatorios',
      title: 'Recordatorios',
      subtitle: 'Alertas email y WhatsApp',
      icon: BellRing,
    },
    {
      slug: 'configuracion',
      title: 'Configuración',
      subtitle: 'Clínica y preferencias',
      icon: Settings,
    },
  ]

  return (
    <WorkspaceShell
      moduleSlug="resumen"
      title={`Resumen · ${profile.label}`}
      subtitle={`Indicadores clínicos, accesos rápidos y ${profile.patientPlural.toLowerCase()}.`}
      totalCount={patients.length}
      visibleCount={patients.length}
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
        <FooterButton to={buildModuleUrl('pacientes')}>
          Ver {profile.patientPlural}
        </FooterButton>
      }
    >
      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={Stethoscope} label="Consultas hoy" value={todayConsultations.length} />
        <Stat icon={Users} label={`${profile.patientPlural} activos`} value={patients.length} />
        <Stat icon={Syringe} label="Vacunas por aplicar" value={upcomingVaccines.length} />
        <Stat icon={BellRing} label="Alertas pendientes" value={alerts.length} accent={alerts.length > 0} />
      </div>

      {/* Grid principal: Gestión clínica + Últimas atenciones | Agenda + Recordatorios */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Botones grandes centrales (Gestión clínica) */}
          <section>
            <h2 className="qw-card-h2 text-slate-900 mb-3">Gestión clínica</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {quickTiles.map((tile) => {
                const Icon = tile.icon
                return (
                  <button
                    key={tile.slug}
                    type="button"
                    onClick={() => navigate(buildModuleUrl(tile.slug))}
                    className="group text-left bg-ink-2 border border-line rounded-2xl p-5 hover:border-accent-line hover:bg-ink-3/60 transition-all hover:-translate-y-0.5 flex flex-col items-center text-center gap-2.5"
                  >
                    <span className="w-12 h-12 rounded-2xl bg-accent-soft border border-accent-line flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Icon className="w-6 h-6 text-accent" />
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 leading-snug">{tile.title}</p>
                      <p className="qw-card-p text-muted mt-0.5">{tile.subtitle}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Últimas atenciones */}
          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="qw-card-h2 text-slate-900">Últimas atenciones</h2>
              <Link
                to={buildModuleUrl('pacientes')}
                className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                Ver {profile.patientPlural.toLowerCase()} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {recentConsultations.length === 0 ? (
              <p className="text-sm text-muted py-4 text-center">
                Aún no hay consultas registradas.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {recentConsultations.map((c) => {
                  const pat = patientById.get(c.patient_id)
                  return (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {pat ? patientName(pat) : profile.patientSingular}
                        </p>
                        <p className="qw-card-p text-muted truncate">
                          {c.assessment || c.subjective || 'Consulta clínica'} · {formatDate((c.created_at || '').slice(0, 10))}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(buildPatientDetailUrl(c.patient_id))}
                        className="shrink-0 text-sm font-semibold text-accent bg-accent-soft border border-accent-line rounded-xl px-3 py-1.5 hover:bg-accent hover:text-white transition-colors"
                      >
                        Ver
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        {/* Columna derecha: Agenda de hoy + Recordatorios */}
        <div className="space-y-6">
          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="qw-card-h2 text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent" /> Agenda de hoy
              </h2>
              <Link
                to={buildModuleUrl('citas')}
                className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                Ver agenda <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {todayConsultations.length === 0 ? (
              <p className="text-sm text-muted py-4 text-center">
                Sin atenciones registradas para hoy.
              </p>
            ) : (
              <div className="space-y-2.5">
                {todayConsultations.slice(0, 4).map((c) => {
                  const pat = patientById.get(c.patient_id)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigate(buildPatientDetailUrl(c.patient_id))}
                      className="w-full text-left bg-ink border border-line rounded-xl px-3.5 py-2.5 hover:border-accent-line transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {pat ? patientName(pat) : profile.patientSingular}
                        </p>
                        <p className="qw-card-p text-muted truncate">{c.assessment || c.subjective || 'Consulta'}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted shrink-0" />
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          <section className="bg-ink-2 border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="qw-card-h2 text-slate-900 flex items-center gap-2">
                <BellRing className="w-4 h-4 text-accent" /> Recordatorios
              </h2>
              <span className="text-xs font-bold bg-accent-soft text-accent border border-accent-line rounded-full px-2.5 py-0.5">
                {alerts.length}
              </span>
            </div>
            {alerts.length === 0 ? (
              <p className="text-sm text-muted py-4 text-center">
                No hay alertas pendientes.
              </p>
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 4).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      a.patient
                        ? navigate(buildPatientDetailUrl(a.patient))
                        : navigate(buildModuleUrl('recordatorios'))
                    }
                    className="w-full text-left bg-ink border border-line rounded-xl px-3.5 py-2.5 hover:border-accent-line transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="text-sm text-slate-700 truncate">{a.text}</span>
                    <ChevronRight className="w-4 h-4 text-muted shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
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

export type { Patient }
