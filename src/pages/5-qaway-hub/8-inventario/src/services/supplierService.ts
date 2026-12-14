import { supabase } from '@/config/supabase'
import { ilikeOr } from '@/lib/postgrestFilters'
import { assertValidModulePayload } from '@/validations'
import type { Customer } from '@/types'

export interface SupplierRecord {
  id: string
  name: string
  doc_type: string | null
  doc_number: string | null
  address: string | null
  phone: string | null
  email: string | null
  type: string
  extra_data: Record<string, unknown> | null
  notes: string | null
  is_deleted?: boolean
}

export interface CreateSupplierInput {
  name: string
  doc_type?: string | null
  doc_number?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  notes?: string | null
  contact_name?: string | null
  contact_phone?: string | null
  contact_email?: string | null
}

/**
 * Servicio dedicado de proveedores.
 * Centraliza el acceso a `customers` (marcado con extra_data.is_supplier = true)
 * filtrando `is_deleted = false` para no mezclar proveedores con clientes del Hub.
 */
export const supplierService = {
  async getSuppliers(): Promise<SupplierRecord[]> {
    const { data, error } = await supabase
      .from('hub_customers')
      .select('*')
      .eq('is_deleted', false)
      .eq('type', 'company')
      .contains('extra_data', { is_supplier: true })
      .order('name')

    if (error) throw error
    return (data || []) as SupplierRecord[]
  },

  async searchSuppliers(query: string): Promise<Customer[]> {
    if (!query.trim()) return []
    const supplierFilter = ilikeOr(['name', 'doc_number'], query)
    let req = supabase
      .from('hub_customers')
      .select('*')
      .eq('is_deleted', false)
      .eq('type', 'company')
      .contains('extra_data', { is_supplier: true })

    if (supplierFilter) req = req.or(supplierFilter)

    const { data, error } = await req.order('name').limit(8)
    if (error) throw error
    return (data || []) as unknown as Customer[]
  },

  async createSupplier(input: CreateSupplierInput): Promise<Customer> {
    assertValidModulePayload('proveedores', input)
    const { data, error } = await supabase
      .from('hub_customers')
      .insert({
        name: input.name.trim(),
        type: 'company',
        doc_type: input.doc_type ?? null,
        doc_number: input.doc_number?.trim() || null,
        address: input.address?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        notes: input.notes?.trim() || null,
        extra_data: {
          is_supplier: true,
          contact_name: input.contact_name?.trim() || null,
          contact_phone: input.contact_phone?.trim() || null,
          contact_email: input.contact_email?.trim() || null,
        },
      })
      .select()
      .single()

    if (error) throw error
    return data as unknown as Customer
  },

  async deleteSupplier(id: string): Promise<void> {
    const { error } = await supabase
      .from('hub_customers')
      .update({ is_deleted: true })
      .eq('id', id)

    if (error) throw error
  },
}
