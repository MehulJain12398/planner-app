'use client'
import TimeGrid from '@/components/TimeGrid'
import TaskItem from '@/components/TaskItem'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchBlocks } from '@/lib/db/blocks'
import { localDate } from '@/lib/dateTime'
import { fetchTasks, updateTaskStatusClient } from '@/lib/db/tasks'

export default function TodayPage() {
  const qc = useQueryClient()
  const { data: tasks = [], isLoading, isError } = useQuery({ queryKey: ['tasks'], queryFn: fetchTasks })
  const { mutate: toggle } = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => updateTaskStatusClient(id, done ? 'done' : 'todo'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  })

  const day = localDate(new Date())
    useQuery({ queryKey: ['blocks', day], queryFn: () => fetchBlocks(day) })

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-lg font-semibold">Timeline</h2>
        <TimeGrid tasks={tasks} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Today</h2>
        {isLoading ? (
          <p className="text-sm text-neutral-400">Loading…</p>
        ) : isError ? (
          <p className="text-sm text-rose-400">Failed to load tasks.</p>
        ) : (
          <div className="space-y-2">
            {tasks.map((t) => (
              <TaskItem key={t.id} task={t} onToggle={(done) => toggle({ id: t.id, done })} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}