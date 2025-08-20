'use client'
import { DndContext, PointerSensor, useSensor, useSensors, pointerWithin, MeasuringStrategy, DragEndEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchBoard, saveColumnOrder, createTaskInDay } from '@/lib/db/board'
import { weekFrom, isoDate } from '@/lib/week'
import BoardColumn from './BoardColumn'
import type { Task } from '@/lib/types'
import { addDays, format } from 'date-fns'

const UNPLANNED = 'unplanned'
const toPlanned = (col: string | null) => (col === UNPLANNED || col === null ? null : col)

export default function BoardPage() {
  const [anchor, setAnchor] = useState(new Date())
  const week = useMemo(() => weekFrom(anchor, 1), [anchor]) // Monday start
  const from = isoDate(week.start)
  const to = isoDate(addDays(week.start, 6))

  const qc = useQueryClient()
  const { data: tasks = [] } = useQuery({ queryKey: ['board', from, to], queryFn: () => fetchBoard({ from, to }) })

  // ---- Single, sorted source of truth for columns (used by render AND move math)
  const columns = useMemo(() => {
    const col: Record<string, Task[]> = { [UNPLANNED]: [] }
    for (const d of week.days) col[d.id] = []
    for (const t of tasks) (t.planned_date ? col[t.planned_date] : col[UNPLANNED]).push(t)
    const sort = (a: Task, b: Task) => {
      const ao = a.day_order ?? 0, bo = b.day_order ?? 0
      if (ao !== bo) return ao - bo
      return a.title.localeCompare(b.title)
    }
    for (const k of Object.keys(col)) col[k] = col[k].slice().sort(sort)
    return col
  }, [tasks, week.days])

  // DnD
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  // Persist (optimistic)
  const reorderMut = useMutation({
    mutationFn: async (entries: { id: string; planned_date: string | null; day_order: number }[]) => {
      if (entries.length) await saveColumnOrder(entries)
    },
    onMutate: async (entries) => {
      await qc.cancelQueries({ queryKey: ['board', from, to] })
      const prev = qc.getQueryData<Task[]>(['board', from, to]) || []
      // Rewrite planned_date/day_order in cache immediately
      const map = new Map(prev.map((t) => [t.id, { ...t }]))
      for (const e of entries) {
        const t = map.get(e.id)
        if (t) { t.planned_date = e.planned_date; t.day_order = e.day_order }
      }
      qc.setQueryData(['board', from, to], Array.from(map.values()))
      return { prev }
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(['board', from, to], ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['board', from, to] }),
  })

  function buildEntries(taskId: string, srcColId: string, dstColId: string, newIndex: number) {
    const srcIds = columns[srcColId].map((t) => t.id)
    const dstIds = srcColId === dstColId ? srcIds.slice() : columns[dstColId].map((t) => t.id)

    // Remove from source if moving across columns
    if (srcColId !== dstColId) {
      const i = srcIds.indexOf(taskId)
      if (i >= 0) srcIds.splice(i, 1)
    }

    // Insert into destination at computed index
    const insertAt = newIndex < 0 ? dstIds.length : Math.max(0, Math.min(newIndex, dstIds.length))
    let finalDstIds: string[]
    if (srcColId === dstColId) {
      const oldIndex = dstIds.indexOf(taskId)
      finalDstIds = arrayMove(dstIds, oldIndex, insertAt)
    } else {
      finalDstIds = dstIds.slice()
      const exist = finalDstIds.indexOf(taskId)
      if (exist >= 0) finalDstIds.splice(exist, 1)
      finalDstIds.splice(insertAt, 0, taskId)
    }

    // Build sparse day_order sets (1000, 2000, …)
    const entries: { id: string; planned_date: string | null; day_order: number }[] = []
    const push = (ids: string[], colId: string) => {
      const planned_date = toPlanned(colId)
      ids.forEach((id, i) => entries.push({ id, planned_date, day_order: (i + 1) * 1000 }))
    }

    if (srcColId === dstColId) {
      push(finalDstIds, dstColId)
    } else {
      push(srcIds, srcColId)
      push(finalDstIds, dstColId)
    }
    return entries
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over) return
    const taskId = String(active.id)

    // Source column = Sortable container the drag started in
    const srcContainerId = (active.data.current as any)?.sortable?.containerId as string | undefined
    if (!srcContainerId) return
    const srcCol = srcContainerId

    // Destination: if over a card -> that card's container; if over a column body -> that column id
    const overData = over.data.current as any
    const dstContainerId: string =
      (overData?.type === 'card' && overData?.sortable?.containerId) ? overData.sortable.containerId
      : (overData?.type === 'column' ? String(over.id) : String(over.id))
    const dstCol = dstContainerId

    // Determine index within destination column based on the same sorted arrays we render
    let newIndex = -1
    if (overData?.type === 'card') {
      const ids = columns[dstCol].map((t) => t.id)
      const overId = String(over.id)
      const idx = ids.indexOf(overId)
      newIndex = idx >= 0 ? idx : ids.length
    } else {
      // dropped on column body (empty space) → append
      newIndex = -1
    }

    const entries = buildEntries(taskId, srcCol, dstCol, newIndex)
    reorderMut.mutate(entries)
  }

  async function quickAdd(colId: string, title: string) {
    const planned_date = toPlanned(colId)
    await createTaskInDay(title, planned_date)
    qc.invalidateQueries({ queryKey: ['board', from, to] })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Week of {format(week.start, 'MMM dd, yyyy')}</div>
        <div className="flex items-center gap-2">
          <button className="rounded-lg border border-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-900" onClick={() => setAnchor(addDays(anchor, -7))}>← Prev</button>
          <button className="rounded-lg border border-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-900" onClick={() => setAnchor(new Date())}>Today</button>
          <button className="rounded-lg border border-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-900" onClick={() => setAnchor(addDays(anchor, +7))}>Next →</button>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}  // <— recalc hitboxes continuously
        onDragEnd={onDragEnd}
        >
        <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 overflow-x-auto pb-4">
          <BoardColumn
            columnId={UNPLANNED}
            title="Unplanned"
            tasks={columns[UNPLANNED]}
            onQuickAdd={(title) => quickAdd(UNPLANNED, title)}
          />
          {week.days.map((d) => (
            <BoardColumn
              key={d.id}
              columnId={d.id}
              title={d.label}
              tasks={columns[d.id]}
              onQuickAdd={(title) => quickAdd(d.id, title)}
            />
          ))}
        </div>
      </DndContext>
    </div>
  )
}
