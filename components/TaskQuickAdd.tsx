'use client'
import { useState, KeyboardEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTaskClient } from '@/lib/db/tasks'
import { toLocalIso } from '@/lib/dateTime'
import { toast } from 'sonner'
import { createBlockClient } from '@/lib/db/blocks'
import { addMinutesLocalIso } from '@/lib/dateTime'

export default function TaskQuickAdd() {
  const [value, setValue] = useState('')
  const qc = useQueryClient();

  const { mutateAsync: createTask, isPending } = useMutation({
    mutationFn: createTaskClient,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  async function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && value.trim()) {
      const parsed = parseQuick(value)
      try {
        const result = await createTask({
            title: parsed.title,
            start_local: parsed.start_local,
            priority: parsed.priority,
            duration_min: parsed.duration_min,
            status: parsed.start_local ? 'todo' : 'inbox',
          })
          
          if (parsed.start_local) {
            await createBlockClient({
              title: parsed.title,
              task_id: result.id,
              start_local: parsed.start_local,
              end_local: addMinutesLocalIso(parsed.start_local, parsed.duration_min),
            })
            qc.invalidateQueries({ queryKey: ['blocks'], exact: false });
          }
        toast.success('Task added')
        setValue('')
      } catch (err: any) {
        toast.error(err?.message || 'Failed to add task')
      }
    }
  }
  

  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKey}
      disabled={isPending}
      placeholder="Quick add (e.g. Standup @09:30 !3)"
      className="w-72 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none ring-0 placeholder:text-neutral-500 focus:border-sky-500 disabled:opacity-60"
    />
  )
}

function parseQuick(input: string) {
  // Very simple parser: Title @HH:mm !priority → default duration 30m
  const timeMatch = input.match(/@([0-2][0-9]:[0-5][0-9])/)
  const prioMatch = input.match(/!([0-9])/)
  const title = input.replace(/@([0-2][0-9]:[0-5][0-9])/, '').replace(/!([0-9])/, '').trim()
  let start_local: string | undefined
  if (timeMatch) {
    const [h, m] = timeMatch[1].split(':').map(Number)
    const d = new Date()
    d.setHours(h, m, 0, 0)
    start_local = toLocalIso(d)
  }
  const priority = prioMatch ? (Number(prioMatch[1]) as 0 | 1 | 2 | 3) : undefined
  const duration_min = 30
  return { title, start_local, priority, duration_min }
}