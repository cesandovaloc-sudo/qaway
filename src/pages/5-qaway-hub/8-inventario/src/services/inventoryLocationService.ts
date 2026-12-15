import { supabase } from '@/config/supabase'

export interface InventoryLocation {
  id: string
  name: string
  code: string | null
  type: string
  parent_id: string | null
}

export async function getInventoryLocations(): Promise<InventoryLocation[]> {
  const { data, error } = await supabase
    .from('inv_locations')
    .select('id, name, code, type, parent_id')
    .in('type', ['warehouse', 'depot'])
    .order('name', { ascending: true })
  if (error) throw error
  return (data || []) as InventoryLocation[]
}
