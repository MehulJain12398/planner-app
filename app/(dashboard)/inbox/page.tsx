'use client'
import TaskItem from '@/components/TaskItem'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchTasks, updateTaskStatusClient } from '@/lib/db/tasks'

export default function InboxPage() {
  const qc = useQueryClient()
  const { data: tasks = [], isLoading } = useQuery({ queryKey: ['tasks'], queryFn: fetchTasks })
  const inbox = tasks.filter((t) => t.status === 'inbox')
  const { mutate: toggle } = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => updateTaskStatusClient(id, done ? 'done' : 'todo'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">Inbox</h2>
      {isLoading ? (
        <p className="text-sm text-neutral-400">Loading…</p>
      ) : inbox.length === 0 ? (
        <p className="text-sm text-neutral-400">Nothing here. Use the quick add to capture.</p>
      ) : (
        <div className="space-y-2">
          {inbox.map((t) => (
            <TaskItem key={t.id} task={t} onToggle={(done) => toggle({ id: t.id, done })} />
          ))}
        </div>
      )}
    </div>
  )
}