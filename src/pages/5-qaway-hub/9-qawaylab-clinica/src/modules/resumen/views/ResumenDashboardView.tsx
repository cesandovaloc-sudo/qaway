import React, { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { Plus, LogOut, Users, Syringe, BellRing, Search, PawPrint, User as UserIcon, type LucideIcon } from 'lucide-react'
import { useClinica, formatDate } from '../../../clinica/context/ClinicaContext'
import type { Patient } from '../../../clinica/types'
import { VERTICAL_PROFILES, resolveVerticalFromClinicType, type ClinicaVertical } from '../../../config/verticals'
import { buildLoginUrl, buildPatientDetailUrl, buildVerticalHomeUrl } from '../../../config/routes'

// â”€â”€â”€ Formulario nuevo paciente (dedicado por vertical) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NewPatientForm({ vertical, onClose }: { vertical: ClinicaVertical; onClose: () => void }) {
  const { savePatient, saveOwner, showToast } = useClinica()
  const profile = VERTICAL_PROFILES[vertical]
  const isHuman = vertical === 'human'
  const [form, setForm] = useState({
    first_name: '', last_name: '', species: '', breed: '', gender: '',
    birth_date: '', weight_kg: '', microchip_number: '', document_id: '',
  })
  const [ownerForm, setOwnerForm] = useState({ full_name: '', email: '', phone: '' })
  const [saving, setSaving] = useState(false)

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    let ownerId: string | null = null
    if (ownerForm.full_name) {
      const { data: owner } = await saveOwner(ownerForm)
      ownerId = owner?.id ?? null
    }
    const { error } = await savePatient({
      ...form,
      patient_type: profile.defaultPatientType,
      weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
      owner_id: ownerId,
    })
    setSaving(false)
    if (!error) {
      showToast(`${profile.patientSingular} registrado`)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} onClick={e => e.stopPropagation()} className="bg-ink border border-line rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-black text-lg text-slate-900">{profile.newPatientLabel}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-slate-900 text-xl leading-none">Ã—</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Nombre" value={form.first_name} onChange={set('first_name')} required />
          {isHuman && <Input label="Apellido" value={form.last_name} onChange={set('last_name')} />}
          {!isHuman && <Input label="Especie" value={form.species} onChange={set('species')} placeholder="Canino / Felino" />}
          {!isHuman && <Input label="Raza" value={form.breed} onChange={set('breed')} />}
          <Input label="Sexo" value={form.gender} onChange={set('gender')} placeholder={isHuman ? 'M / F' : 'M / H'} />
          <Input label="Nacimiento" type="date" value={form.birth_date} onChange={set('birth_date')} />
          <Input label="Peso (kg)" value={form.weight_kg} onChange={set('weight_kg')} />
          {!isHuman && <Input label="Microchip" value={form.microchip_number} onChange={set('microchip_number')} />}
          {isHuman && <Input label="DNI" value={form.document_id} onChange={set('document_id')} />}
        </div>

        <h3 className="text-xs font-black uppercase tracking-widest text-muted mt-6 mb-3">{profile.contactSectionTitle}</h3>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Nombre completo" value={ownerForm.full_name} onChange={e => setOwnerForm(o => ({ ...o, full_name: e.target.value }))} />
          <Input label="TelÃ©fono" value={ownerForm.phone} onChange={e => setOwnerForm(o => ({ ...o, phone: e.target.value }))} />
          <Input label="Email" className="col-span-2" value={ownerForm.email} onChange={e => setOwnerForm(o => ({ ...o, email: e.target.value }))} />
        </div>

        <button type="submit" disabled={saving} className="mt-6 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
          {saving ? 'Guardandoâ€¦' : `Guardar ${profile.patientSingular.toLowerCase()}`}
        </button>
      </form>
    </div>
  )
}

function Input({ label, className = '', ...props }: { label: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label className="text-[11px] text-muted font-bold mb-1 block">{label}</label>
      <input {...props} className="w-full bg-ink-2 border border-line rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors" />
    </div>
  )
}

// â”€â”€â”€ Dashboard principal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function ResumenDashboardView() {
  const { clinic, patients, vaccinations, upcomingVaccines, reminders, patientName, signOut, session } = useClinica()
  const [showNew, setShowNew] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const vertical = resolveVerticalFromClinicType(clinic?.clinic_type)
  const profile = VERTICAL_PROFILES[vertical]

  if (!session) return <Navigate to={buildLoginUrl()} replace />

  const filtered = patients.filter(p => {
    const q = query.toLowerCase()
    return p.first_name.toLowerCase().includes(q) || (p.last_name || '').toLowerCase().includes(q) || (p.species || '').toLowerCase().includes(q)
  })

  const alerts = [...upcomingVaccines.map(v => ({ type: 'vacuna' as const, id: v.id, text: `${v.vaccine_name} Â· vence ${formatDate(v.next_due_date)}`, patient: v.patient_id })), ...reminders.map(r => ({ type: r.rtype, id: r.id, text: r.title, patient: r.patient_id }))]

  return (
    <div className="min-h-dvh bg-ink text-slate-900">
      <header className="border-b border-line sticky top-0 bg-ink/90 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={buildVerticalHomeUrl(profile.slug)} className="flex items-center gap-3 hover:opacity-80 transition-opacity" title="Ir al inicio">
            <span className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-black">{clinic?.name?.charAt(0)?.toUpperCase() || 'Q'}</span>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900">{clinic?.name || profile.appTitle}</h1>
              <p className="text-[11px] text-muted">{profile.label} Â· {patients.length} {profile.patientPlural.toLowerCase()}</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowNew(true)} className="bg-accent hover:bg-accent-hover text-white text-xs font-bold rounded-xl px-4 py-2.5 inline-flex items-center gap-1.5 transition-colors">
              <Plus className="w-3.5 h-3.5" /> {profile.newPatientLabel}
            </button>
            <button onClick={signOut} className="text-muted hover:text-slate-900 text-xs p-2 transition-colors" title="Salir">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Stat icon={Users} label={profile.patientPlural} value={patients.length} />
          <Stat icon={Syringe} label="Vacunas registradas" value={vaccinations.length} />
          <Stat icon={BellRing} label="Alertas pendientes" value={alerts.length} accent />
        </div>

        {/* Alertas */}
        {alerts.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-black uppercase tracking-widest text-accent mb-3 flex items-center gap-2">
              <BellRing className="w-4 h-4" /> Alertas y recordatorios
            </h2>
            <div className="grid md:grid-cols-2 gap-2">
              {alerts.slice(0, 6).map((a, i) => (
                <div key={i} className="bg-accent-soft border border-accent-line rounded-xl px-4 py-3 flex items-center gap-3 text-sm">
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  <span className="text-slate-700">{a.text}</span>
                  {a.patient && (
                    <button onClick={() => navigate(buildPatientDetailUrl(a.patient))} className="ml-auto text-[11px] text-accent hover:underline font-bold">Ver</button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Busqueda + lista */}
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="font-black text-lg text-slate-900">{profile.patientPlural}</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Buscarâ€¦"
              className="bg-ink-2 border border-line rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-muted w-56 outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(p => (
            <button key={p.id} onClick={() => navigate(buildPatientDetailUrl(p.id))}
              className="text-left bg-ink-2 border border-line rounded-2xl p-5 hover:border-accent-line transition-all hover:-translate-y-0.5">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-11 h-11 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center">
                  {vertical === 'veterinary' ? <PawPrint className="w-5 h-5 text-accent" /> : <UserIcon className="w-5 h-5 text-accent" />}
                </span>
                <div>
                  <p className="font-bold text-slate-900">{patientName(p)}</p>
                  <p className="text-[11px] text-muted">{p.owners?.full_name ? `${profile.contactShortLabel}: ${p.owners.full_name}` : profile.noContactLabel}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {p.species && <Tag>{p.species}</Tag>}
                {p.breed && <Tag>{p.breed}</Tag>}
                {p.gender && <Tag>{p.gender}</Tag>}
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center col-span-full">
              {patients.length === 0 ? `AÃºn no hay ${profile.patientPlural.toLowerCase()}. Crea el primero con â€œ${profile.newPatientLabel}â€.` : 'Sin resultados para la bÃºsqueda.'}
            </p>
          )}
        </div>
      </main>

      {showNew && <NewPatientForm vertical={vertical} onClose={() => setShowNew(false)} />}
    </div>
  )
}

function Stat({ icon: Icon, label, value, accent }: { icon: LucideIcon; label: string; value: number; accent?: boolean }) {
  return (
    <div className={`bg-ink-2 border rounded-2xl p-5 ${accent ? 'border-accent-line' : 'border-line'}`}>
      <Icon className={`w-5 h-5 mb-2 ${accent ? 'text-accent' : 'text-muted'}`} />
      <p className="text-2xl font-black text-slate-900">{value}</p>
      <p className="text-[11px] text-muted font-bold">{label}</p>
    </div>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return <span className="text-[10px] bg-ink-3 border border-line rounded-full px-2.5 py-1 text-muted-bright">{children}</span>
}

export type { Patient }

