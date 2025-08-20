'use client'
import { supabaseBrowser } from '@/lib/supabase-browser'
import type { Task } from '@/lib/types'

export type BoardQuery = { from: string; to: string } // inclusive range

export async function fetchBoard({ from, to }: BoardQuery): Promise<Task[]> {
  const supa = supabaseBrowser()
  // Fetch tasks planned for the week range
  const { data: ranged, error: e1 } = await supa
    .from('tasks')
    .select('id,title,status,priority,planned_date,day_order,start_local,duration_min')
    .gte('planned_date', from)
    .lte('planned_date', to)
    .order('planned_date', { ascending: true, nullsFirst: true })
    .order('day_order', { ascending: true, nullsFirst: true })
  if (e1) throw e1

  // Also include unplanned (planned_date is null)
  const { data: unplanned, error: e2 } = await supa
    .from('tasks')
    .select('id,title,status,priority,planned_date,day_order,start_local,duration_min')
    .is('planned_date', null)
    .order('day_order', { ascending: true, nullsFirst: true })
  if (e2) throw e2

  return [...(ranged ?? []), ...(unplanned ?? [])] as Task[]
}

export async function updateTaskPlan(id: string, planned_date: string | null, day_order: number) {
  const supa = supabaseBrowser()
  const { error } = await supa.from('tasks').update({ planned_date, day_order }).eq('id', id)
  if (error) throw error
}

export async function saveColumnOrder(
    entries: { id: string; planned_date: string | null; day_order: number }[]
  ) {
    const supa = supabaseBrowser()
    // Update each row explicitly; this avoids the brittle upsert+columns path.
    for (const e of entries) {
      const { error } = await supa
        .from('tasks')
        .update({ planned_date: e.planned_date, day_order: e.day_order })
        .eq('id', e.id)
      if (error) throw error
    }
  }

export async function createTaskInDay(title: string, planned_date: string | null) {
  const supa = supabaseBrowser()
  // place at the end (use large step to reduce reindexing)
  const { data: maxRow } = await supa
    .from('tasks')
    .select('day_order')
    .eq('planned_date', planned_date)
    .order('day_order', { ascending: false, nullsFirst: true })
    .limit(1)
    .maybeSingle()
  const nextOrder = (maxRow?.day_order ?? 0) + 1000
  const { data, error } = await supa
    .from('tasks')
    .insert({ title, status: 'todo', planned_date, day_order: nextOrder })
    .select('id')
    .single()
  if (error) throw error
  return data!.id as string
}