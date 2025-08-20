'use client'
import { useState } from 'react'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import BoardCard from './BoardCard'
import type { Task } from '@/lib/types'

export default function BoardColumn({
  columnId,        // 'yyyy-MM-dd' or 'unplanned'
  title,
  tasks,
  onQuickAdd,
}: {
  columnId: string
  title: string
  tasks: Task[]
  onQuickAdd: (title: string) => Promise<void> | void
}) {
  const [text, setText] = useState('')

  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
    data: { type: 'column', columnId }, 
  })

  async function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && text.trim()) {
      await onQuickAdd(text.trim())
      setText('')
    }
  }

  return (
    <div
      className={
        'flex h-full min-w-[260px] max-w-[340px] flex-1 flex-col gap-3 rounded-2xl border border-neutral-800 bg-neutral-950/60 p-3 transition-colors ' +
        (isOver ? 'outline-1 outline-sky-700/40' : '')
      }
    >
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-neutral-200">{title}</div>
        <div className="text-xs text-neutral-500">{tasks.length}</div>
      </div>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKey}
        placeholder="Add task…"
        className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm outline-none focus:border-sky-600"
      />

      {/* Droppable area that also acts as the sortable container */}
      <div ref={setNodeRef} className="flex-1">
    <SortableContext id={columnId} items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-[240px] flex-col gap-2 pb-2"> {/* was 120px */}
        {tasks.map((t) => (
            <BoardCard key={t.id} task={t} />
        ))}
        </div>
    </SortableContext>
    </div>
    </div>
  )
}
