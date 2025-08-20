'use client'
import { Task } from '@/lib/types'
import { CheckCircle2, Circle, Flag, Clock } from 'lucide-react'
import { format } from 'date-fns'
import { fromLocalIso } from '@/lib/dateTime'

export default function TaskItem({ task, onToggle }: { task: Task; onToggle?: (done: boolean) => void }) {
  const done = task.status === 'done'
  const time = task.start_local ? format(fromLocalIso(task.start_local), 'HH:mm') : null
  return (
    <div className="group flex items-start gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3 hover:bg-neutral-900">
      <button onClick={() => onToggle?.(!done)} className="mt-1">
        {done ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Circle className="h-5 w-5 text-neutral-500" />}
      </button>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <div className={done ? 'line-through text-neutral-500' : ''}>{task.title}</div>
          {typeof task.priority === 'number' ? <Flag className="h-3.5 w-3.5 text-red-400" /> : null}
          {time ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs text-neutral-300">
              <Clock className="h-3 w-3" /> {time}
            </span>
          ) : null}
        </div>
        {task.notes ? <p className="mt-1 text-sm text-neutral-400">{task.notes}</p> : null}
      </div>
    </div>
  )
}