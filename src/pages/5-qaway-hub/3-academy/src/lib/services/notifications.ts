import { supabase } from '@/lib/supabase'
import type { Notification } from '@/lib/types'

export async function getNotifications(userId: string, { limit = 20 } = {}): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('acad_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data as Notification[]) || []
}

export async function getUnreadCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('acad_notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) throw error
  return count || 0
}

export async function markNotificationRead(id: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('acad_notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('acad_notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) throw error
}

// Realtime: reaccionar a inserciones/actualizaciones de notificaciones del usuario
export function subscribeToNotifications(userId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'acad_notifications', filter: `user_id=eq.${userId}` },
      () => onChange()
    )
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}
