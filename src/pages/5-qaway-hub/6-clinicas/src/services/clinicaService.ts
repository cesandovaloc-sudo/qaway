import { supabase } from '../config/supabase'
import { isHubRuntime } from '../config/routes'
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
  listClinics(userId: string): Promise<Clinic[]>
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
  listServicios(clinicId: string): Promise<{ data: unknown[]; error: ServiceError }>
  listConsultas(clinicId: string): Promise<{ data: unknown[]; error: ServiceError }>
  listProductos(clinicId: string): Promise<{ data: unknown[]; error: ServiceError }>
  getCitas(clinicId: string): Promise<{ data: unknown[]; error: ServiceError }>
  asegurarBusiness(): Promise<{ data: unknown; error: ServiceError }>
  agendarCita(pacienteId: string, servicioId: string, inicio: string, origen?: string): Promise<{ data: unknown; error: ServiceError }>
  cobrarConsulta(consultaId: string, items: unknown[], paymentMethod: string): Promise<{ data: unknown; error: ServiceError }>
}

let sessionInFlight: Promise<Session | null> | null = null
const fetchInFlight = new Map<string, Promise<{ patients: Patient[]; owners: Owner[]; consultations: Consultation[]; vaccinations: Vaccination[]; allergies: Allergy[]; prescriptions: Prescription[]; reminders: Reminder[] }>>()

function validationError(errors: string[]): { message: string; validationErrors: string[] } {
  return { message: errors[0] ?? 'Datos inválidos.', validationErrors: errors }
}

/**
 * Tenant activo del usuario (patrón Hub: user_active_context + tenant_memberships).
 * Devuelve null si hay varias membresías sin contexto activo.
 */
const tenantResolveInFlight = new Map<string, Promise<string | null>>()
const loadClinicInFlight = new Map<string, Promise<Clinic | null>>()

async function resolveActiveTenantIdImpl(userId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('get_my_tenant_memberships')
  const rows = (!error && Array.isArray(data) ? data : []) as unknown as Array<{ tenant_id?: string; is_active_context?: boolean }>
  const active = rows.find((r) => r.is_active_context === true && r.tenant_id)
  if (active?.tenant_id) return active.tenant_id

  if (rows.length === 1 && rows[0]?.tenant_id) {
    const only = rows[0].tenant_id
    await supabase.rpc('set_active_tenant', { p_tenant_id: only })
    return only
  }
  if (rows.length > 1) return null

  if (!userId) return null
  const { data: userRow } = await supabase
    .from('core_users')
    .select('tenant_id')
    .eq('id', userId)
    .maybeSingle()
  return ((userRow as { tenant_id?: string | null } | null)?.tenant_id) ?? null
}

function resolveActiveTenantId(userId: string): Promise<string | null> {
  const existing = tenantResolveInFlight.get(userId)
  if (existing) return existing
  const p = resolveActiveTenantIdImpl(userId).finally(() => tenantResolveInFlight.delete(userId))
  tenantResolveInFlight.set(userId, p)
  return p
}

async function loadClinicImpl(empresaId: string): Promise<Clinic | null> {
  const [{ data: tenant }, { data: cfg }] = await Promise.all([
    supabase.from('core_tenants').select('id, name, slug, created_at').eq('id', empresaId).maybeSingle(),
    supabase.from('cli_configuracion').select('clinic_type, timezone, branding').eq('empresa_id', empresaId).eq('is_deleted', false).maybeSingle(),
  ])
  if (!tenant) return null

  return {
    id: String(tenant.id),
    name: String(tenant.name ?? 'Clínica'),
    slug: String(tenant.slug ?? ''),
    clinic_type: (cfg?.clinic_type as Clinic['clinic_type']) ?? 'veterinary',
    timezone: (cfg?.timezone as string) ?? 'America/Lima',
    branding: (cfg?.branding as Record<string, unknown>) ?? {},
    ...(typeof tenant.created_at === 'string' ? { created_at: tenant.created_at } : {}),
  }
}

function loadClinic(empresaId: string): Promise<Clinic | null> {
  const existing = loadClinicInFlight.get(empresaId)
  if (existing) return existing
  const p = loadClinicImpl(empresaId).finally(() => loadClinicInFlight.delete(empresaId))
  loadClinicInFlight.set(empresaId, p)
  return p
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

function mapCustomerToOwner(row: Record<string, unknown>, clinicId = ''): Owner {
  return {
    id: String(row.id ?? ''),
    clinic_id: clinicId,
    full_name: String(row.name ?? row.full_name ?? ''),
    email: (row.email as string | null | undefined) ?? null,
    phone: (row.phone as string | null | undefined) ?? null,
    ...(typeof row.created_at === 'string' ? { created_at: row.created_at } : {}),
  }
}

function mapHubPatient(row: Record<string, unknown>): Patient {
  const customer = row.customers as Record<string, unknown> | null | undefined
  const clinicId = String(row.empresa_id ?? row.clinic_id ?? '')
  return {
    id: String(row.id ?? ''),
    clinic_id: clinicId,
    owner_id: (row.customer_id as string | null | undefined) ?? null,
    patient_type: (row.patient_type as 'animal' | 'human') ?? 'animal',
    first_name: String(row.first_name ?? ''),
    last_name: (row.last_name as string | null | undefined) ?? null,
    species: (row.species as string | null | undefined) ?? null,
    breed: (row.breed as string | null | undefined) ?? null,
    gender: (row.gender as string | null | undefined) ?? null,
    birth_date: (row.birth_date as string | null | undefined) ?? null,
    weight_kg: (row.weight_kg as string | number | null | undefined) ?? null,
    microchip_number: (row.microchip_number as string | null | undefined) ?? null,
    document_id: (row.document_id as string | null | undefined) ?? null,
    notes: (row.notes as string | null | undefined) ?? null,
    owners: customer ? mapCustomerToOwner(customer, clinicId) : null,
    ...(typeof row.created_at === 'string' ? { created_at: row.created_at } : {}),
  }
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

  async listClinics(userId) {
    if (isHubRuntime()) {
      const tenantId = await resolveActiveTenantId(userId)
      if (!tenantId) return []
      const clinic = await loadClinic(tenantId)
      return clinic ? [clinic] : []
    }

    const { data } = await supabase
      .from('clinic_memberships')
      .select('clinics(*)')
      .eq('user_id', userId)
    return ((data as Array<{ clinics?: Clinic | null }> | null) ?? [])
      .map((r) => r.clinics)
      .filter((c): c is Clinic => Boolean(c))
  },

  async getMembership(userId) {
    if (isHubRuntime()) {
      const tenantId = await resolveActiveTenantId(userId)
      if (!tenantId) return { membership: null, clinic: null }
      const clinic = await loadClinic(tenantId)
      if (!clinic) return { membership: null, clinic: null }

      const membership: ClinicMembership = {
        clinic_id: clinic.id,
        user_id: userId,
        role: 'admin',
        clinics: clinic,
      }
      return { membership, clinic }
    }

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
    if (isHubRuntime()) {
      const session = await resolveSession()
      const tenantId = await resolveActiveTenantId(session?.user?.id ?? '')
      if (tenantId) {
        const clinic = await loadClinic(tenantId)
        if (clinic) {
          return {
            data: {
              clinic,
              membership: { clinic_id: clinic.id, user_id: session?.user?.id ?? '', role: 'admin', clinics: clinic },
            },
            error: null,
          }
        }
      }
    }
    const { data, error } = await supabase.rpc('create_clinic_and_membership', { p_name: name, p_slug: slug })
    return { data: data as { clinic: Clinic; membership: ClinicMembership } | null, error }
  },

  async fetchAll(clinicId) {
    const existing = fetchInFlight.get(clinicId)
    if (existing) return existing

    const request = (async () => {
      if (isHubRuntime()) {
        const [p, cust, c, v, a, pr, r] = await Promise.all([
          supabase.from('cli_pacientes').select('*, customers(*)').eq('empresa_id', clinicId).eq('is_deleted', false).order('first_name'),
          supabase.from('hub_customers').select('id, name, email, phone, created_at').eq('tenant_id', clinicId).eq('is_deleted', false).order('name'),
          supabase.from('cli_consultas').select('*, cli_pacientes(first_name,last_name)').eq('empresa_id', clinicId).eq('is_deleted', false).order('created_at', { ascending: false }),
          supabase.from('cli_vacunas').select('*').eq('empresa_id', clinicId).eq('is_deleted', false).order('administered_date', { ascending: false }),
          supabase.from('cli_alergias').select('*').eq('empresa_id', clinicId).eq('is_deleted', false),
          supabase.from('cli_recetas').select('*').eq('empresa_id', clinicId).eq('is_deleted', false).order('created_at', { ascending: false }),
          supabase.from('cli_recordatorios').select('*').eq('empresa_id', clinicId).eq('is_deleted', false).eq('status', 'pending').order('send_at'),
        ])

        return {
          patients: ((p.data as Record<string, unknown>[] | null) ?? []).map(mapHubPatient),
          owners: ((cust.data as Record<string, unknown>[] | null) ?? []).map((row) => mapCustomerToOwner(row, clinicId)),
          consultations: ((c.data as Record<string, unknown>[] | null) ?? []).map((row) => ({
            ...(row as unknown as Consultation),
            clinic_id: String(row.empresa_id ?? clinicId),
            patient_id: String(row.paciente_id ?? ''),
            patients: (row.cli_pacientes as Consultation['patients']) ?? null,
          })),
          vaccinations: ((v.data as Record<string, unknown>[] | null) ?? []).map((row) => ({
            ...(row as unknown as Vaccination),
            clinic_id: String(row.empresa_id ?? clinicId),
            patient_id: String(row.paciente_id ?? ''),
          })),
          allergies: ((a.data as Record<string, unknown>[] | null) ?? []).map((row) => ({
            ...(row as unknown as Allergy),
            clinic_id: String(row.empresa_id ?? clinicId),
            patient_id: String(row.paciente_id ?? ''),
          })),
          prescriptions: ((pr.data as Record<string, unknown>[] | null) ?? []).map((row) => ({
            ...(row as unknown as Prescription),
            clinic_id: String(row.empresa_id ?? clinicId),
            patient_id: String(row.paciente_id ?? ''),
            consultation_id: (row.consulta_id as string | null | undefined) ?? null,
          })),
          reminders: ((r.data as Record<string, unknown>[] | null) ?? []).map((row) => ({
            ...(row as unknown as Reminder),
            clinic_id: String(row.empresa_id ?? clinicId),
            patient_id: String(row.paciente_id ?? ''),
            owner_id: (row.customer_id as string | null | undefined) ?? null,
          })),
        }
      }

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

    if (isHubRuntime()) {
      const session = await resolveSession()
      const tenantId = String(clean.clinic_id ?? '') || (await resolveActiveTenantId(session?.user?.id ?? '')) || ''
      if (!tenantId) return { data: null, error: { message: 'No hay empresa activa para guardar el cliente.' } }

      const customerPayload = {
        tenant_id: tenantId,
        name: clean.full_name,
        email: clean.email ?? null,
        phone: clean.phone ?? null,
        type: 'individual',
        doc_type: 'SIN_DOC',
      }
      const { data, error } = clean.id
        ? await supabase.from('hub_customers').update(customerPayload).eq('id', clean.id as string).eq('tenant_id', tenantId).select().single()
        : await supabase.from('hub_customers').insert(customerPayload).select().single()
      return {
        data: data ? mapCustomerToOwner(data as Record<string, unknown>, tenantId) : null,
        error,
      }
    }

    const { data, error } = clean.id
      ? await supabase.from('owners').update(clean).eq('id', clean.id as string).select().single()
      : await supabase.from('owners').insert(clean).select().single()
    return { data: data as Owner | null, error }
  },

  async savePatient(payload) {
    const parsed = validatePatient(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        customer_id: clean.owner_id ?? null,
        patient_type: clean.patient_type,
        first_name: clean.first_name,
        last_name: clean.last_name ?? null,
        species: clean.species ?? null,
        breed: clean.breed ?? null,
        gender: clean.gender ?? null,
        birth_date: clean.birth_date ?? null,
        weight_kg: clean.weight_kg ?? null,
        microchip_number: clean.microchip_number ?? null,
        document_id: clean.document_id ?? null,
        notes: clean.notes ?? null,
      }
      const { data, error } = clean.id
        ? await supabase.from('cli_pacientes').update(hubPayload).eq('id', clean.id as string).select('*, customers(*)').single()
        : await supabase.from('cli_pacientes').insert(hubPayload).select('*, customers(*)').single()
      return { data: data ? mapHubPatient(data as Record<string, unknown>) : null, error }
    }

    const { data, error } = clean.id
      ? await supabase.from('patients').update(clean).eq('id', clean.id as string).select().single()
      : await supabase.from('patients').insert(clean).select().single()
    return { data: data as Patient | null, error }
  },

  async saveConsultation(payload) {
    const parsed = validateConsultation(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        paciente_id: clean.patient_id,
        subjective: clean.subjective ?? null,
        objective: clean.objective ?? null,
        assessment: clean.assessment ?? null,
        plan: clean.plan ?? null,
        weight_kg: clean.weight_kg ?? null,
        temperature: clean.temperature ?? null,
        heart_rate: clean.heart_rate ?? null,
        respiratory_rate: clean.respiratory_rate ?? null,
      }
      const { data, error } = await supabase.from('cli_consultas').insert(hubPayload).select().single()
      return {
        data: data ? { ...(data as Record<string, unknown>), clinic_id: String(clean.clinic_id), patient_id: String(clean.patient_id) } as Consultation : null,
        error,
      }
    }

    const { data, error } = await supabase.from('consultations').insert(clean).select().single()
    return { data: data as Consultation | null, error }
  },

  async saveVaccination(payload) {
    const parsed = validateVaccination(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        paciente_id: clean.patient_id,
        vaccine_name: clean.vaccine_name,
        batch_number: clean.batch_number ?? null,
        administered_date: clean.administered_date,
        next_due_date: clean.next_due_date ?? null,
        notes: clean.notes ?? null,
      }
      const { data, error } = await supabase.from('cli_vacunas').insert(hubPayload).select().single()
      return {
        data: data ? { ...(data as Record<string, unknown>), clinic_id: String(clean.clinic_id), patient_id: String(clean.patient_id) } as Vaccination : null,
        error,
      }
    }

    const { data, error } = await supabase.from('vaccinations').insert(clean).select().single()
    return { data: data as Vaccination | null, error }
  },

  async saveAllergy(payload) {
    const parsed = validateAllergy(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        paciente_id: clean.patient_id,
        allergen: clean.allergen,
        severity: clean.severity ?? 'moderate',
        reaction_description: clean.reaction_description ?? null,
        notes: clean.notes ?? null,
      }
      const { data, error } = await supabase.from('cli_alergias').insert(hubPayload).select().single()
      return {
        data: data ? { ...(data as Record<string, unknown>), clinic_id: String(clean.clinic_id), patient_id: String(clean.patient_id) } as Allergy : null,
        error,
      }
    }

    const { data, error } = await supabase.from('allergies').insert(clean).select().single()
    return { data: data as Allergy | null, error }
  },

  async deleteAllergy(id) {
    if (!id || !id.trim()) return { error: validationError(['El identificador de la alergia es obligatorio.']) }
    if (isHubRuntime()) {
      return await supabase.from('cli_alergias').update({ is_deleted: true }).eq('id', id)
    }
    return await supabase.from('allergies').delete().eq('id', id)
  },

  async savePrescription(payload) {
    const parsed = validatePrescription(payload)
    if (!parsed.ok) return { data: null, error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        paciente_id: clean.patient_id,
        consulta_id: clean.consultation_id ?? null,
        medication_name: clean.medication_name,
        dosage: clean.dosage ?? null,
        frequency: clean.frequency ?? null,
        duration: clean.duration ?? null,
        instructions: clean.instructions ?? null,
      }
      const { data, error } = await supabase.from('cli_recetas').insert(hubPayload).select().single()
      return {
        data: data ? { ...(data as Record<string, unknown>), clinic_id: String(clean.clinic_id), patient_id: String(clean.patient_id) } as Prescription : null,
        error,
      }
    }

    const { data, error } = await supabase.from('prescriptions').insert(clean).select().single()
    return { data: data as Prescription | null, error }
  },

  async saveReminder(payload) {
    const parsed = validateReminder(payload)
    if (!parsed.ok) return { error: validationError(parsed.errors) }
    const clean = parsed.data

    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: clean.clinic_id,
        paciente_id: clean.patient_id,
        customer_id: clean.owner_id ?? null,
        rtype: clean.rtype,
        title: clean.title,
        message: clean.message ?? null,
        send_at: clean.send_at,
        channel: clean.channel,
        status: clean.status ?? 'pending',
      }
      const { error } = await supabase.from('cli_recordatorios').insert(hubPayload)
      return { error }
    }

    const { error } = await supabase.from('reminders').insert(clean)
    return { error }
  },

  async createShareLink(payload) {
    if (isHubRuntime()) {
      const hubPayload = {
        empresa_id: payload.clinic_id,
        paciente_id: payload.patient_id,
        token: payload.token,
        expires_at: payload.expires_at ?? null,
        is_active: true,
      }
      const { data, error } = await supabase.from('cli_links_compartidos').insert(hubPayload).select('token').single()
      if (error) return { error }
      return { token: (data as { token: string }).token }
    }

    const { data, error } = await supabase.from('share_links').insert(payload).select('token').single()
    if (error) return { error }
    return { token: (data as { token: string }).token }
  },

  async listServicios(clinicId) {
    const { data, error } = await supabase
      .from('cli_servicios_c')
      .select('id, nombre, codigo, duracion_min')
      .eq('empresa_id', clinicId)
      .eq('activo', true)
      .order('orden', { ascending: true })
    return { data: (data as unknown[]) ?? [], error }
  },

  async listConsultas(clinicId) {
    const { data, error } = await supabase
      .from('cli_consultas')
      .select('id, motivo, fecha, paciente_id')
      .eq('empresa_id', clinicId)
      .eq('is_deleted', false)
      .order('fecha', { ascending: false })
      .limit(50)
    return { data: (data as unknown[]) ?? [], error }
  },

  async listProductos(clinicId) {
    const { data, error } = await supabase
      .from('inv_products')
      .select('id, name, price')
      .eq('tenant_id', clinicId)
      .order('name', { ascending: true })
      .limit(200)
    return { data: (data as unknown[]) ?? [], error }
  },

  async asegurarBusiness() {
    const { data, error } = await supabase.rpc('cli_asegurar_business')
    return { data, error }
  },

  async agendarCita(pacienteId, servicioId, inicio, origen = 'panel') {
    const { data, error } = await supabase.rpc('cli_agendar_cita', {
      p_paciente_id: pacienteId,
      p_servicio_id: servicioId,
      p_inicio: inicio,
      p_origen: origen,
    })
    return { data, error }
  },

  async getCitas(clinicId) {
    if (isHubRuntime()) {
      const { data: cfg } = await supabase
        .from('cli_configuracion')
        .select('business_id')
        .eq('empresa_id', clinicId)
        .eq('is_deleted', false)
        .maybeSingle()
      const businessId = (cfg as { business_id?: string | null } | null)?.business_id
      if (!businessId) return { data: [], error: null }
      const { data, error } = await supabase
        .from('agen_citas')
        .select('id, customer_name, start_at, end_at, status')
        .eq('business_id', businessId)
        .order('start_at', { ascending: false })
        .limit(100)
      return { data: (data as unknown[]) ?? [], error }
    }
    return { data: [], error: null }
  },

  async cobrarConsulta(consultaId, items, paymentMethod) {
    const { data, error } = await supabase.rpc('cli_cobrar_consulta', {
      p_consulta_id: consultaId,
      p_items: items,
      p_method: paymentMethod,
    })
    return { data, error }
  },

  async getPublicRecord(token) {
    if (isHubRuntime()) {
      return await supabase.rpc('cli_get_public_record', { p_token: token })
    }
    return await supabase.rpc('get_public_record', { p_token: token })
  },
}
