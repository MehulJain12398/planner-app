'use client'
import { supabaseBrowser } from '@/lib/supabase-browser'

export type TimeBlock = {
  id: string
  title?: string | null
  task_id?: string | null
  start_local: string
  end_local: string
}

export async function fetchBlocks(day?: string): Promise<TimeBlock[]> {
  const supa = supabaseBrowser()
  let q = supa.from('time_blocks').select('id,title,task_id,start_local,end_local').order('start_local')
  if (day) q = q.like('start_local', `${day}%`) // filter by day prefix
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as TimeBlock[]
}

export async function createBlockClient(payload: { title?: string; task_id?: string; start_local: string; end_local: string }) {
  const supa = supabaseBrowser()
  const { error } = await supa.from('time_blocks').insert(payload)
  if (error) throw error
}

export async function updateBlockClient(id: string, patch: Partial<Pick<TimeBlock, 'title' | 'start_local' | 'end_local' | 'task_id'>>) {
  const supa = supabaseBrowser()
  const { error } = await supa.from('time_blocks').update(patch).eq('id', id)
  if (error) throw error
}