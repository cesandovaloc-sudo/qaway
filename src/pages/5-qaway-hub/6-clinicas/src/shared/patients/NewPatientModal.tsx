import React, { useState, type ChangeEvent, type FormEvent } from 'react'
import { useClinica } from '../../clinica/context/ClinicaContext'
import { VERTICAL_PROFILES, type ClinicaVertical } from '../../config/verticals'

function Input({ label, className = '', ...props }: { label: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label className="text-xs text-muted font-bold mb-1 block">{label}</label>
      <input
        {...props}
        className="w-full bg-ink-2 border border-line rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors"
      />
    </div>
  )
}

export default function NewPatientModal({ vertical, onClose }: { vertical: ClinicaVertical; onClose: () => void }) {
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
    setForm((f) => ({ ...f, [k]: e.target.value }))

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
      <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="bg-ink border border-line rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-black text-lg text-slate-900">{profile.newPatientLabel}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-slate-900 text-xl leading-none">×</button>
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
          <Input label="Nombre completo" value={ownerForm.full_name} onChange={(e) => setOwnerForm((o) => ({ ...o, full_name: e.target.value }))} />
          <Input label="Teléfono" value={ownerForm.phone} onChange={(e) => setOwnerForm((o) => ({ ...o, phone: e.target.value }))} />
          <Input label="Email" className="col-span-2" value={ownerForm.email} onChange={(e) => setOwnerForm((o) => ({ ...o, email: e.target.value }))} />
        </div>

        <button type="submit" disabled={saving} className="mt-6 w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3 text-sm transition-all">
          {saving ? 'Guardando…' : `Guardar ${profile.patientSingular.toLowerCase()}`}
        </button>
      </form>
    </div>
  )
}
