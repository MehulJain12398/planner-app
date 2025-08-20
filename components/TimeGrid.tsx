'use client'
import { addMinutes, format } from 'date-fns'
import { useMemo, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchBlocks, createBlockClient, updateBlockClient, TimeBlock } from '@/lib/db/blocks'
import type { Task } from '@/lib/types'
import { fromLocalIso, localDate, localIsoFromDayAndMinutes } from '@/lib/dateTime'
import {
  START_HOUR, END_HOUR, HOUR_HEIGHT, PX_PER_MIN, TOTAL_MIN, TOTAL_HEIGHT,
  clamp, SNAP_MIN, FINE_SNAP_MIN, snapWithHysteresis
} from '@/lib/timeline'

export default function TimeGrid({ tasks }: { tasks: Task[] }) {
  // 00..23 (END is exclusive)
  const hours = useMemo(() => Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i), [])
  const day = localDate(new Date())

  const qc = useQueryClient()
  const { data: blocks = [] } = useQuery({ queryKey: ['blocks', day], queryFn: () => fetchBlocks(day) })

  // -------------------- drag state --------------------
  type Drag =
    | { kind: 'create'; startMin: number; currentMin: number; snap: number }
    | { kind: 'move'; id: string; startMin: number; duration: number; snap: number; grabOffsetMin: number; previewStartMin: number }
    | { kind: 'resize'; id: string; startMin: number; duration: number; edge: 'top' | 'bottom'; snap: number; previewStartMin: number; previewEndMin: number }

  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null) // for rAF
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const lastY = useRef<number | null>(null)

  // -------------------- mutations --------------------
  const createMut = useMutation({
    mutationFn: ({ startMin, endMin, title }: { startMin: number; endMin: number; title?: string }) =>
      createBlockClient({
        title,
        start_local: localIsoFromDayAndMinutes(day, startMin + START_HOUR * 60),
        end_local: localIsoFromDayAndMinutes(day, endMin + START_HOUR * 60),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blocks', day] }),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, startMin, endMin }: { id: string; startMin: number; endMin: number }) =>
      updateBlockClient(id, {
        start_local: localIsoFromDayAndMinutes(day, startMin + START_HOUR * 60),
        end_local: localIsoFromDayAndMinutes(day, endMin + START_HOUR * 60),
      }),
  
    // Optimistic cache update so the block stays where you dropped it
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['blocks', day] })
      const prev = qc.getQueryData<TimeBlock[]>(['blocks', day]) || []
      const next = prev.map((b) =>
        b.id === vars.id
          ? {
              ...b,
              start_local: localIsoFromDayAndMinutes(day, vars.startMin + START_HOUR * 60),
              end_local: localIsoFromDayAndMinutes(day, vars.endMin + START_HOUR * 60),
            }
          : b
      )
      qc.setQueryData(['blocks', day], next)
      return { prev }
    },
  
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['blocks', day], ctx.prev) // rollback on failure
    },
  
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['blocks', day] }) // sync with server truth
    },
  })
  

  // -------------------- helpers --------------------
  function yToMin(y: number) {
    const rect = containerRef.current!.getBoundingClientRect()
    const relY = y - rect.top
    return clamp(relY / PX_PER_MIN, 0, TOTAL_MIN)
  }

  function processPointerMove() {
    if (!dragRef.current || lastY.current == null) return
    const d = dragRef.current
    const rawMin = yToMin(lastY.current)

    if (d.kind === 'create') {
      const next = snapWithHysteresis(rawMin, d.snap, d.currentMin)
      const clamped = clamp(next, 0, TOTAL_MIN)
      const updated = { ...d, currentMin: clamped }
      dragRef.current = updated
      setDrag(updated)
    } else if (d.kind === 'move') {
      // keep the pointer’s grab offset so the block doesn’t jump
      const targetStart = rawMin - d.grabOffsetMin
      const nextStart = snapWithHysteresis(targetStart, d.snap, d.previewStartMin)
      const clamped = clamp(nextStart, 0, TOTAL_MIN - d.duration)
      const updated = { ...d, previewStartMin: clamped }
      dragRef.current = updated
      setDrag(updated)
    } else if (d.kind === 'resize') {
      if (d.edge === 'top') {
        const candidate = snapWithHysteresis(rawMin, d.snap, d.previewStartMin)
        const newStart = clamp(candidate, 0, d.previewEndMin - 5)
        const updated = { ...d, previewStartMin: newStart, duration: d.previewEndMin - newStart }
        dragRef.current = updated
        setDrag(updated)
      } else {
        const candidate = snapWithHysteresis(rawMin, d.snap, d.previewEndMin)
        const newEnd = clamp(candidate, d.previewStartMin + 5, TOTAL_MIN)
        const updated = { ...d, previewEndMin: newEnd, duration: newEnd - d.previewStartMin }
        dragRef.current = updated
        setDrag(updated)
      }
    }
  }

  function scheduleMove(y: number) {
    lastY.current = y
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        processPointerMove()
      })
    }
  }

  // -------------------- rails (aligned to grid height) --------------------
  const hoursRail = (
    <div className="grid" style={{ gridTemplateRows: `repeat(${END_HOUR - START_HOUR}, ${HOUR_HEIGHT}px)` }}>
      {hours.map((h) => (
        <div key={h} className="flex items-start">
          <div className="text-xs text-neutral-500">{String(h).padStart(2, '0')}:00</div>
        </div>
      ))}
    </div>
  )

  const gridLines = (
    <div className="grid" style={{ gridTemplateRows: `repeat(${END_HOUR - START_HOUR}, ${HOUR_HEIGHT}px)` }}>
      {Array.from({ length: END_HOUR - START_HOUR }).map((_, i) => (
        <div key={i} className="border-b border-white/10" />
      ))}
    </div>
  )

  // -------------------- pointer handlers --------------------
  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    const startMin = yToMin(e.clientY)
    const snap = e.shiftKey ? FINE_SNAP_MIN : SNAP_MIN // hold Shift for finer control
    const currentMin = clamp(startMin + 30, 0, TOTAL_MIN)
    const d: Drag = { kind: 'create', startMin, currentMin, snap }
    dragRef.current = d
    setDrag(d)
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!drag) return
    scheduleMove(e.clientY)
  }

  function onPointerUp(_e: React.PointerEvent) {
    if (!dragRef.current) return
    const d = dragRef.current
    if (d.kind === 'create') {
      const start = Math.min(d.startMin, d.currentMin)
      const end = Math.max(d.startMin, d.currentMin)
      if (end - start >= 5) createMut.mutate({ startMin: start, endMin: end })
    }
    dragRef.current = null
    setDrag(null)
  }

  // Move / resize on existing blocks
  function startMove(b: TimeBlock, e: React.PointerEvent) {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    const a = fromLocalIso(b.start_local)
    const z = fromLocalIso(b.end_local)
    const startMin = (a.getHours() * 60 + a.getMinutes()) - START_HOUR * 60
    const duration = (z.getTime() - a.getTime()) / 60000
    const snap = e.shiftKey ? FINE_SNAP_MIN : SNAP_MIN

    // record where inside the block the pointer grabbed
    const pointerMin = yToMin(e.clientY)
    const grabOffsetMin = pointerMin - startMin

    const d: Drag = { kind: 'move', id: b.id, startMin, duration, snap, grabOffsetMin, previewStartMin: startMin }
    dragRef.current = d
    setDrag(d)
  }

  function startResize(b: TimeBlock, edge: 'top' | 'bottom', e: React.PointerEvent) {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    const a = fromLocalIso(b.start_local)
    const z = fromLocalIso(b.end_local)
    const startMin = (a.getHours() * 60 + a.getMinutes()) - START_HOUR * 60
    const duration = (z.getTime() - a.getTime()) / 60000
    const snap = e.shiftKey ? FINE_SNAP_MIN : SNAP_MIN
    const d: Drag = {
      kind: 'resize',
      id: b.id,
      startMin,
      duration,
      edge,
      snap,
      previewStartMin: startMin,
      previewEndMin: startMin + duration,
    }
    dragRef.current = d
    setDrag(d)
  }

  function onDocPointerUp(_e: React.PointerEvent) {
    const d = dragRef.current
    if (!d) return
    if (d.kind === 'move') {
      updateMut.mutate({ id: d.id, startMin: d.previewStartMin, endMin: d.previewStartMin + d.duration })
    } else if (d.kind === 'resize') {
      updateMut.mutate({ id: d.id, startMin: d.previewStartMin, endMin: d.previewEndMin })
    }
    dragRef.current = null
    setDrag(null)
  }

  // -------------------- render helpers --------------------
  function minutesOf(b: TimeBlock) {
    const a = fromLocalIso(b.start_local)
    const z = fromLocalIso(b.end_local)
    const startMin = (a.getHours() * 60 + a.getMinutes()) - START_HOUR * 60
    const endMin = (z.getHours() * 60 + z.getMinutes()) - START_HOUR * 60
    return { startMin, endMin, duration: endMin - startMin }
  }

  const now = new Date()
  const nowMin = (now.getHours() * 60 + now.getMinutes()) - START_HOUR * 60
  const showNow = nowMin >= 0 && nowMin <= TOTAL_MIN
  const nowTop = nowMin * PX_PER_MIN

  return (
    <div className="grid grid-cols-[80px_1fr] gap-4">
      {/* Hour labels aligned to the same row height as the grid */}
      {hoursRail}

      <div
        className="relative select-none"
        style={{ height: TOTAL_HEIGHT }}
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Hour lines (one per hour row) */}
        {gridLines}

        <div className="absolute inset-0" onPointerUp={onDocPointerUp}>
          {showNow && (
            <div className="pointer-events-none absolute left-0 right-0 h-px bg-rose-500/80" style={{ top: nowTop }} />
          )}

          {/* Render blocks; if dragging a block, use the preview minutes for that one */}
          {blocks.map((b) => {
            const m = minutesOf(b)
            const isMove = drag?.kind === 'move' && drag.id === b.id
            const isResize = drag?.kind === 'resize' && drag.id === b.id
            const startMin = isMove || isResize ? (drag as any).previewStartMin : m.startMin
            const duration = isMove || isResize ? (drag as any).duration : m.duration

            const top = startMin * PX_PER_MIN
            const height = duration * PX_PER_MIN

            return (
              <div
                key={b.id}
                className="group absolute left-2 right-2 rounded-xl border border-neutral-700 bg-neutral-800/70 shadow-sm shadow-black/20 hover:bg-neutral-800"
                style={{ top, height }}
                onPointerDown={(e) => startMove(b, e)}
              >
                <div className="pointer-events-none px-2 pt-1 text-xs text-neutral-300">
                  {format(fromLocalIso(b.start_local), 'HH:mm')} – {format(fromLocalIso(b.end_local), 'HH:mm')}
                </div>
                <div className="pointer-events-none px-2 pb-2 text-sm font-medium truncate">
                  {b.title || 'Block'}
                </div>
                {/* Resize handles */}
                <div className="absolute inset-x-2 top-0 h-2 cursor-ns-resize" onPointerDown={(e) => startResize(b, 'top', e)} />
                <div className="absolute inset-x-2 bottom-0 h-2 cursor-ns-resize" onPointerDown={(e) => startResize(b, 'bottom', e)} />
              </div>
            )
          })}

          {/* Draft while creating */}
          {drag?.kind === 'create' && (() => {
            const start = Math.min(drag.startMin, drag.currentMin)
            const end = Math.max(drag.startMin, drag.currentMin)
            const top = start * PX_PER_MIN
            const height = Math.max(3, (end - start) * PX_PER_MIN)
            return (
              <div
                className="absolute left-2 right-2 rounded-xl border border-dashed border-sky-500/70 bg-sky-500/10"
                style={{ top, height }}
              />
            )
          })()}
        </div>
      </div>
    </div>
  )
}
