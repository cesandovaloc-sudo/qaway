import React, { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Syringe, AlertTriangle, Pill, Stethoscope, Link2, Copy, Check, Plus, HeartPulse, type LucideIcon } from 'lucide-react'
import { useClinica, formatDate, todayKey } from '../../../clinica/context/ClinicaContext'
import { buildLoginUrl, buildPanelUrl } from '../../../config/routes'

type ModalKind = 'consultation' | 'vaccine' | 'allergy' | 'prescription' | null

// â”€â”€â”€ Modal nueva consulta SOAP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NewConsultationForm({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { saveConsultation, showToast } = useClinica()
  const [form, setForm] = useState({ subjective: '', objective: '', assessment: '', plan: '', weight_kg: '', temperature: '', heart_rate: '' })
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await saveConsultation({ ...form, patient_id: patientId })
    setSaving(false)
    if (!error) { showToast('Consulta guardada'); onClose() }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} onClick={e => e.stopPropagation()} className="bg-ink border border-line rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-black text-lg text-slate-900">Nueva consulta</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-slate-900 text-xl leading-none">Ã—</button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <Field label="Peso (kg)" value={form.weight_kg} onChange={set('weight_kg')} />
          <Field label="Temp. (Â°C)" value={form.temperature} onChange={set('temperature')} />
          <Field label="FC (lpm)" value={form.heart_rate} onChange={set('heart_rate')} />
        </div>

        <div className="space-y-3">
          <TextArea label="S Â· Subjetivo" value={form.subjective} onChange={set('subjective')} placeholder="Motivo de consulta, sÃ­ntomasâ€¦" />
          <TextArea label="O Â· Objetivo" value={form.objective} onChange={set('objective')} placeholder="Hallazgos del examenâ€¦" />
          <TextArea label="A Â· AnÃ¡lisis" value={form.assessment} onChange={set('assessment')} placeholder="DiagnÃ³stico presuntivo / confirmadoâ€¦" />
          <TextArea label="P Â· Plan" value={form.plan} onChange={set('plan')} placeholder="Tratamiento, estudios, seguimientoâ€¦" />
        </div>

        <button type="submit" disabled={saving} className="mt-5 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
          {saving ? 'Guardandoâ€¦' : 'Guardar consulta'}
        </button>
      </form>
    </div>
  )
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="text-[11px] text-muted font-bold mb-1 block">{label}</label>
      <input {...props} className="w-full bg-ink-2 border border-line rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors" />
    </div>
  )
}

function TextArea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div>
      <label className="text-[11px] text-muted font-bold mb-1 block">{label}</label>
      <textarea rows={3} {...props} className="w-full bg-ink-2 border border-line rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors resize-y" />
    </div>
  )
}

// â”€â”€â”€ Modal nueva vacuna â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NewVaccineForm({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { saveVaccination, showToast } = useClinica()
  const [form, setForm] = useState({ vaccine_name: '', batch_number: '', administered_date: todayKey(), next_due_date: '', notes: '' })
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await saveVaccination({ ...form, patient_id: patientId })
    setSaving(false)
    if (!error) { showToast('Vacuna registrada'); onClose() }
  }

  return (
    <Modal title="Registrar vacuna" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Vacuna" value={form.vaccine_name} onChange={set('vaccine_name')} required />
        <Field label="Lote" value={form.batch_number} onChange={set('batch_number')} />
        <Field label="Fecha aplicaciÃ³n" type="date" value={form.administered_date} onChange={set('administered_date')} required />
        <Field label="PrÃ³ximo refuerzo" type="date" value={form.next_due_date} onChange={set('next_due_date')} />
      </div>
      <button onClick={handleSubmit} disabled={saving} className="mt-4 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
        {saving ? 'Guardandoâ€¦' : 'Guardar'}
      </button>
    </Modal>
  )
}

// â”€â”€â”€ Modal nueva alergia â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NewAllergyForm({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { saveAllergy, showToast } = useClinica()
  const [form, setForm] = useState({ allergen: '', severity: 'moderate', reaction_description: '' })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await saveAllergy({ ...form, patient_id: patientId })
    setSaving(false)
    if (!error) { showToast('Alergia registrada'); onClose() }
  }

  return (
    <Modal title="Registrar alergia" onClose={onClose}>
      <div className="space-y-3">
        <Field label="AlÃ©rgeno" value={form.allergen} onChange={e => setForm(f => ({ ...f, allergen: e.target.value }))} required />
        <select value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))} className="w-full bg-ink-2 border border-line rounded-lg px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-accent">
          <option value="mild">Leve</option>
          <option value="moderate">Moderada</option>
          <option value="severe">Severa</option>
          <option value="life-threatening">Pone en riesgo la vida</option>
        </select>
        <TextArea label="ReacciÃ³n" value={form.reaction_description} onChange={e => setForm(f => ({ ...f, reaction_description: e.target.value }))} />
      </div>
      <button onClick={handleSubmit} disabled={saving} className="mt-4 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
        {saving ? 'Guardandoâ€¦' : 'Guardar'}
      </button>
    </Modal>
  )
}

// â”€â”€â”€ Modal nueva receta â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NewPrescriptionForm({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { savePrescription, showToast } = useClinica()
  const [form, setForm] = useState({ medication_name: '', dosage: '', frequency: '', duration: '', instructions: '' })
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await savePrescription({ ...form, patient_id: patientId })
    setSaving(false)
    if (!error) { showToast('Receta guardada'); onClose() }
  }

  return (
    <Modal title="Nueva receta" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Medicamento" value={form.medication_name} onChange={set('medication_name')} required />
        <Field label="Dosis" value={form.dosage} onChange={set('dosage')} />
        <Field label="Frecuencia" value={form.frequency} onChange={set('frequency')} placeholder="cada 12h" />
        <Field label="DuraciÃ³n" value={form.duration} onChange={set('duration')} placeholder="7 dÃ­as" />
      </div>
      <div className="mt-3">
        <TextArea label="Indicaciones" value={form.instructions} onChange={set('instructions')} />
      </div>
      <button onClick={handleSubmit} disabled={saving} className="mt-4 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
        {saving ? 'Guardandoâ€¦' : 'Guardar'}
      </button>
    </Modal>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="bg-ink border border-line rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-black text-lg text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-slate-900 text-xl leading-none">Ã—</button>
        </div>
        {children}
      </div>
    </div>
  )
}

// â”€â”€â”€ Expediente del paciente â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function PacienteDetalleView() {
  const { id } = useParams()
  const { patients, consultations, vaccinations, allergies, prescriptions, patientName, createShareLink, showToast, session } = useClinica()
  const [tab, setTab] = useState<'consultas' | 'vacunas' | 'alergias' | 'recetas'>('consultas')
  const [modal, setModal] = useState<ModalKind>(null)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  if (!session) return <Navigate to={buildLoginUrl()} replace />

  const patient = patients.find(p => p.id === id)
  if (!patient) {
    return (
      <div className="min-h-dvh bg-ink text-slate-900 flex items-center justify-center">
        <p className="text-muted">Paciente no encontrado.</p>
      </div>
    )
  }

  const pConsultations = consultations.filter(c => c.patient_id === id)
  const pVaccines = vaccinations.filter(v => v.patient_id === id)
  const pAllergies = allergies.filter(a => a.patient_id === id)
  const pPrescriptions = prescriptions.filter(p => p.patient_id === id)

  const handleShare = async () => {
    const { url, error } = await createShareLink(id as string)
    if (error) { showToast('No se pudo crear el link', 'err'); return }
    setLink(url as string)
    showToast('Link del dueÃ±o creado')
  }

  const copyLink = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const tabs: { id: 'consultas' | 'vacunas' | 'alergias' | 'recetas'; label: string; icon: LucideIcon; count: number }[] = [
    { id: 'consultas', label: 'Consultas', icon: Stethoscope, count: pConsultations.length },
    { id: 'vacunas', label: 'Vacunas', icon: Syringe, count: pVaccines.length },
    { id: 'alergias', label: 'Alergias', icon: AlertTriangle, count: pAllergies.length },
    { id: 'recetas', label: 'Recetas', icon: Pill, count: pPrescriptions.length },
  ]

  return (
    <div className="min-h-dvh bg-ink text-slate-900">
      <header className="border-b border-line">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <Link to={buildPanelUrl()} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-slate-900 transition-colors mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> Panel
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="w-14 h-14 rounded-2xl bg-accent-soft border border-accent-line flex items-center justify-center">
                <HeartPulse className="w-7 h-7 text-accent" />
              </span>
              <div>
                <h1 className="text-2xl font-black text-slate-900">{patientName(patient)}</h1>
                <p className="text-sm text-muted">
                  {patient.patient_type === 'animal'
                    ? `${patient.species || 'Mascota'}${patient.breed ? ' Â· ' + patient.breed : ''}${patient.gender ? ' Â· ' + patient.gender : ''}`
                    : `${patient.gender || ''}${patient.document_id ? ' Â· DNI ' + patient.document_id : ''}`}
                  {patient.owners?.full_name ? ` Â· ${patient.patient_type === 'animal' ? 'DueÃ±o' : 'Contacto'}: ${patient.owners.full_name}` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {link ? (
                <button onClick={copyLink} className="bg-ink-2 hover:bg-ink-3 border border-line text-xs font-bold rounded-xl px-4 py-2.5 inline-flex items-center gap-1.5 transition-colors text-slate-900">
                  {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Â¡Copiado!' : 'Copiar link de acceso'}
                </button>
              ) : (
                <button onClick={handleShare} className="bg-accent hover:bg-accent-hover text-white text-xs font-bold rounded-xl px-4 py-2.5 inline-flex items-center gap-1.5 transition-colors">
                  <Link2 className="w-3.5 h-3.5" /> {patient.patient_type === 'animal' ? 'Link del tutor' : 'Link del paciente'}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 whitespace-nowrap text-xs font-bold rounded-xl px-4 py-2.5 transition-colors ${tab === t.id ? 'bg-accent text-white' : 'bg-ink-2 border border-line text-muted hover:text-slate-900'}`}>
              <t.icon className="w-3.5 h-3.5" /> {t.label}
              <span className={`text-[10px] rounded-full px-1.5 py-0.5 ${tab === t.id ? 'bg-white/20 text-white' : 'bg-ink-3 text-muted-bright'}`}>{t.count}</span>
            </button>
          ))}
          <button onClick={() => setModal(tab === 'consultas' ? 'consultation' : tab === 'vacunas' ? 'vaccine' : tab === 'alergias' ? 'allergy' : 'prescription')} className="ml-auto bg-ink-2 hover:bg-ink-3 border border-dashed border-line text-xs font-bold rounded-xl px-4 py-2.5 inline-flex items-center gap-1.5 text-muted-bright hover:text-slate-900 transition-colors">
            <Plus className="w-3.5 h-3.5" />
            {tab === 'consultas' && 'Nueva consulta'}
            {tab === 'vacunas' && 'Registrar vacuna'}
            {tab === 'alergias' && 'Registrar alergia'}
            {tab === 'recetas' && 'Nueva receta'}
          </button>
        </div>

        {/* Secciones */}
        {tab === 'consultas' && (
          <div className="space-y-3">
            {pConsultations.length === 0 && <Empty text="AÃºn no hay consultas registradas." />}
            {pConsultations.map(c => (
              <div key={c.id} className="bg-ink-2 border border-line rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted font-bold">{c.created_at ? new Date(c.created_at).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</span>
                  <div className="flex gap-2 text-[10px] text-muted-bright">
                    {c.weight_kg && <span>âš– {c.weight_kg} kg</span>}
                    {c.temperature && <span>ðŸŒ¡ {c.temperature}Â°C</span>}
                    {c.heart_rate && <span>â¤ {c.heart_rate}</span>}
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {c.subjective && <SoapBlock label="S Â· Subjetivo" text={c.subjective} />}
                  {c.objective && <SoapBlock label="O Â· Objetivo" text={c.objective} />}
                  {c.assessment && <SoapBlock label="A Â· AnÃ¡lisis" text={c.assessment} />}
                  {c.plan && <SoapBlock label="P Â· Plan" text={c.plan} />}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'vacunas' && (
          <div className="grid md:grid-cols-2 gap-3">
            {pVaccines.length === 0 && <Empty text="AÃºn no hay vacunas registradas." />}
            {pVaccines.map(v => (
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
                <p className="text-xs text-muted">Aplicada: {formatDate(v.administered_date)}{v.batch_number ? ` Â· Lote ${v.batch_number}` : ''}</p>
                {v.notes && <p className="text-xs text-muted-bright mt-2">{v.notes}</p>}
              </div>
            ))}
          </div>
        )}

        {tab === 'alergias' && (
          <div className="space-y-3">
            {pAllergies.length === 0 && <Empty text="Sin alergias registradas." />}
            {pAllergies.map(a => (
              <div key={a.id} className="bg-ink-2 border border-danger/20 rounded-2xl p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle className={`w-4 h-4 ${a.severity === 'life-threatening' || a.severity === 'severe' ? 'text-danger' : 'text-warning'}`} />
                    {a.allergen}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Severidad: {a.severity === 'mild' ? 'Leve' : a.severity === 'moderate' ? 'Moderada' : a.severity === 'severe' ? 'Severa' : 'Pone en riesgo la vida'}
                    {a.reaction_description ? ` Â· ${a.reaction_description}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'recetas' && (
          <div className="grid md:grid-cols-2 gap-3">
            {pPrescriptions.length === 0 && <Empty text="AÃºn no hay recetas." />}
            {pPrescriptions.map(p => (
              <div key={p.id} className="bg-ink-2 border border-line rounded-2xl p-5">
                <p className="font-bold text-slate-900 flex items-center gap-2"><Pill className="w-4 h-4 text-accent" /> {p.medication_name}</p>
                <div className="mt-2 space-y-0.5 text-xs text-muted-bright">
                  {p.dosage && <p>Dosis: {p.dosage}</p>}
                  {p.frequency && <p>Frecuencia: {p.frequency}</p>}
                  {p.duration && <p>DuraciÃ³n: {p.duration}</p>}
                  {p.instructions && <p className="text-slate-700">{p.instructions}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {modal === 'consultation' && <NewConsultationForm patientId={id as string} onClose={() => setModal(null)} />}
      {modal === 'vaccine' && <NewVaccineForm patientId={id as string} onClose={() => setModal(null)} />}
      {modal === 'allergy' && <NewAllergyForm patientId={id as string} onClose={() => setModal(null)} />}
      {modal === 'prescription' && <NewPrescriptionForm patientId={id as string} onClose={() => setModal(null)} />}
    </div>
  )
}

function SoapBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">{label}</p>
      <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">{text}</p>
}

