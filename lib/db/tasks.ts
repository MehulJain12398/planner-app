'use client'
import { supabaseBrowser } from '@/lib/supabase-browser'
import type { Task } from '@/lib/types'

export type CreateTaskPayload = {
  title: string
  start_local?: string
  duration_min?: number
  priority?: number
  status?: Task['status']
}

export async function fetchTasks(): Promise<Task[]> {
  const supa = supabaseBrowser()
  const { data, error } = await supa
    .from('tasks')
    .select('id,title,notes,status,start_local,duration_min,priority,created_at,updated_at')
    .order('start_local', { ascending: true, nullsFirst: true })
  if (error) throw error
  return (data ?? []) as unknown as Task[]
}

export async function createTaskClient(payload: CreateTaskPayload): Promise<{ id: string }> {
  const supa = supabaseBrowser()
  const { data, error } = await supa
    .from('tasks')
    .insert({
      title: payload.title,
      status: payload.status ?? 'todo',
      start_local: payload.start_local ?? null,
      duration_min: payload.duration_min ?? null,
      priority: payload.priority ?? null,
    })
    .select('id')
    .single()
  if (error) throw error
  return { id: data!.id as string }
}

export async function updateTaskStatusClient(id: string, status: Task['status']) {
  const supa = supabaseBrowser()
  const { error } = await supa.from('tasks').update({ status }).eq('id', id)
  if (error) throw error
}