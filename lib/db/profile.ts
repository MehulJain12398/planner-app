'use client'
import { supabaseBrowser } from '@/lib/supabase-browser'

export async function ensureProfileWithTZ() {
  const supa = supabaseBrowser()
  const { data: { user } } = await supa.auth.getUser()
  if (!user) return
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const { error } = await supa.from('profiles').upsert({ id: user.id, tz }, { onConflict: 'id' })
  if (error) throw error
}