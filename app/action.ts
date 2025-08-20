'use server'
import { supabaseServer } from '@/lib/supabase-server'

export async function createTask(data: { title: string; start_local?: string; duration_min?: number; priority?: number }) {
  const supa = supabaseServer()
  const { data: { user }, error: userErr } = await supa.auth.getUser()
  if (userErr) throw userErr
  if (!user) throw new Error('not signed in')

  const { error } = await supa.from('tasks').insert({
    user_id: user.id,
    title: data.title,
    start_local: data.start_local ?? null,
    duration_min: data.duration_min ?? null,
    priority: data.priority ?? null,
  })
  if (error) throw error
}
