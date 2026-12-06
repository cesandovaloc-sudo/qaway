import { supabase } from '../config/supabase'
import type { Session } from '@supabase/supabase-js'
import type { Clinic, ClinicMembership, Owner, Patient, Consultation, Vaccination, Allergy, Prescription, Reminder } from '../clinica/types'
import {
  validateOwner,
  validatePatient,
  validateConsultation,
  validateVaccination,
  validateAllergy,
  validatePrescription,
  validateReminder,
} from '../validations'

type ServiceError = { message: string; validationErrors?: string[] } | unknown

export interface ClinicaService {
  getSession(): Promise<Session | null>
  onAuthStateChange(cb: (session: Session | null) => void): () => void
  signInWithPassword(email: string, password: string): Promise<{ error: { message: string } | null }>
  signOut(): Promise<void>
  getMembership(userId: string): Promise<{ membership: ClinicMembership | null; clinic: Clinic | null }>
  createClinicAndMembership(name: string, slug: string): Promise<{ data: { clinic: Clinic; membership: ClinicMembership } | null; error: ServiceError }>
  fetchAll(clinicId: string): Promise<{ patients: Patient[]; owners: Owner[]; consultations: Consultation[]; vaccinations: Vaccination[]; allergies: Allergy[]; prescriptions: Prescription[]; reminders: Reminder[] }>
  saveOwner(payload: Record<string, unknown>): Promise<{ data: Owner | null; error: ServiceError }>
  savePatient(payload: Record<string, unknown>): Promise<{ data: Patient | null; error: ServiceError }>
  saveConsultation(payload: Record<string, unknown>): Promise<{ data: Consultation | null; error: ServiceError }>
  saveVaccination(payload: Record<string, unknown>): Promise<{ data: Vaccination | null; error: ServiceError }>
  saveAllergy(payload: Record<string, unknown>): Promise<{ data: Allergy | null; error: ServiceError }>
  deleteAllergy(id: string): Promise<{ error: ServiceError }>
  savePrescription(payload: Record<string, unknown>): Promise<{ data: Prescription | null; error: ServiceError }>
  saveReminder(payload: Record<string, unknown>): Promise<{ error: ServiceError }>
  createShareLink(payload: Record<string, unknown>): Promise<{ token?: string; error?: ServiceError }>
  getPublicRecord(token: string): Promise<{ data: unknown; error: ServiceError }>
}

let sessionInFlight: Promise<Session | null> | null = null
const fetchInFlight = new Map<string, Promise<{ patients: Patient[]; owners: Owner[]; consultations: Consultation[]; vaccinations: Vaccination[]; allergies: Allergy[]; prescriptions: Prescription[]; reminders: Reminder[] }>>()

function validationError(errors: string[]): { message: string; validationErrors: string[] } {
  return { message: errors[0] ?? 'Datos inválidos.', validationErrors: errors }
}

async function resolveSession(): Promise<Session | null> {
  if (!sessionInFlight) {
    sessionInFlight = supabase.auth.getSession()
      .then(({ data }) => data.session)
      .finally(() => {
        sessionInFlight = null
      })
  }
  return sessionInFlight
}

export const clinicaService: ClinicaService = {
  async getSession() {
    return resolveSession()
  },

  onAuthStateChange(cb) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session))
    return () => data.subscription.unsubscribe()
  },

  async signInWithPassword(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  },

  async signOut() {
    await supabase.auth.signOut()
  },

  async getMembership(userId) {
    const { data } = await supabase
      .from('clinic_memberships')
      .select('*, clinics(*)')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle()
    if (!data) return { membership: null, clinic: null }
    const { clinics, ...membership } = data
    return { membership: membership as ClinicMembership, clinic: clinics as Clinic }
  },

  async createClinicAndMembership(name, slug) {
    const { data, error } = await supabase.rpc('create_clinic_and_membership', { p_name: name, p_slug: slug })
    return { data: data as { clinic: Clinic; membership: ClinicMembership } | null, error }
  },

  async fetchAll(clinicId) {
    const existing = fetchInFlight.get(clinicId)
    if (existing) return existing

    const request = (async () => {
      const [p, o, c, v, a, pr, r] = await Promise.all([
        supabase.from('patients').select('*, owners(*)').eq('clinic_id', clinicId).order('first_name'),
        supabase.from('owners').select('*').eq('clinic_id', clinicId).order('full_name'),
        supabase.from('consultations').select('*, patients(first_name,last_name)').eq('clinic_id', clinicId).order('created_at', { ascending: false }),
        supabase.from('vaccinations').select('*').eq('clinic_id', clinicId).order('administered_date', { ascending: false }),
        supabase.from('allergies').select('*').eq('clinic_id', clinicId),
        supabase.from('prescriptions').select('*').eq('clinic_id', clinicId).order('created_at', { ascending: false }),
        supabase.from('reminders').select('*').eq('clinic_id', clinicId).eq('status', 'pending').order('send_at'),
      ])
      return {
        patients: (p.data as Patient[]) || [],
        owners: (o.data as Owner[]) || [],
        consultations: (c.data as Consultation[]) || [],
        vaccinations: (v.data as Vaccination[]) || [],
        allergies: (a.data as Allergy[]) || [],
        prescriptions: (pr.data as Prescription[]) || [],
        reminders: (r.data as Reminder[]) || [],
      }
    })().finally(() => {
      fetchInFlight.delete(clinicId)
    })

    fetchInFlight.set(clinicId, request)
    return request
  },

  async saveOwner(payload) {
    const parsed = validateOwner(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = clean.id
      ? await supabase.from('owners').update(clean).eq('id', clean.id as string).select().single()
      : await supabase.from('owners').insert(clean).select().single()
    return { data: data as Owner | null, error }
  },

  async savePatient(payload) {
    const parsed = validatePatient(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = clean.id
      ? await supabase.from('patients').update(clean).eq('id', clean.id as string).select().single()
      : await supabase.from('patients').insert(clean).select().single()
    return { data: data as Patient | null, error }
  },

  async saveConsultation(payload) {
    const parsed = validateConsultation(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = await supabase.from('consultations').insert(clean).select().single()
    return { data: data as Consultation | null, error }
  },

  async saveVaccination(payload) {
    const parsed = validateVaccination(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = await supabase.from('vaccinations').insert(clean).select().single()
    return { data: data as Vaccination | null, error }
  },

  async saveAllergy(payload) {
    const parsed = validateAllergy(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = await supabase.from('allergies').insert(clean).select().single()
    return { data: data as Allergy | null, error }
  },

  async deleteAllergy(id) {
    if (!id || !id.trim()) return { error: validationError(['El identificador de la alergia es obligatorio.']) }
    return await supabase.from('allergies').delete().eq('id', id)
  },

  async savePrescription(payload) {
    const parsed = validatePrescription(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data
    const { data, error } = await supabase.from('prescriptions').insert(clean).select().single()
    return { data: data as Prescription | null, error }
  },

  async saveReminder(payload) {
    const parsed = validateReminder(payload)
    if (!parsed.ok) return { error: validationError(parsed.errors) }
    const { error } = await supabase.from('reminders').insert(parsed.data)
    return { error }
  },

  async createShareLink(payload) {
    const { data, error } = await supabase.from('share_links').insert(payload).select('token').single()
    if (error) return { error }
    return { token: (data as { token: string }).token }
  },

  async getPublicRecord(token) {
    return await supabase.rpc('get_public_record', { p_token: token })
  },
}
