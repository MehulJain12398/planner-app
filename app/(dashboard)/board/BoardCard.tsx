'use client'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '@/lib/types'

export default function BoardCard({ task }: { task: Task }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, data: { type: 'card' } }) 
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.9 : 1,
  } as React.CSSProperties
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className="cursor-grab active:cursor-grabbing rounded-xl border border-neutral-800 bg-neutral-900/60 p-3 hover:bg-neutral-900">
      <div className="text-sm font-medium text-neutral-100">{task.title}</div>
      {typeof task.priority === 'number' ? (
        <div className="mt-1 text-xs text-neutral-400">Priority {task.priority}</div>
      ) : null}
    </div>
  )
}