export type Priority = 0 | 1 | 2 | 3
export type Task = {
  id: string
  title: string
  notes?: string
  status: 'inbox' | 'todo' | 'doing' | 'done'
  start_local?: string
  duration_min?: number
  priority?: Priority
  // Board fields
  planned_date?: string | null  // 'YYYY-MM-DD'
  day_order?: number | null
  project_id?: string
  tags?: string[]
  subtasks?: { id: string; title: string; done: boolean }[]
}