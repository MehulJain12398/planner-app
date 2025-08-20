// Timeline sizing / math used by the day editor

// Show a full 24h day: 00:00 → 23:00 (END is exclusive)
export const START_HOUR = 0
export const END_HOUR = 24 // exclusive

// Make dragging feel slower & smoother by increasing px/hour
export const HOUR_HEIGHT = 72 // px per hour (was 48)
export const PX_PER_MIN = HOUR_HEIGHT / 60

// Snapping
export const SNAP_MIN = 15      // default snap during drag
export const FINE_SNAP_MIN = 5  // hold Shift to use this finer snap

export const TOTAL_MIN = (END_HOUR - START_HOUR) * 60
export const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// Apply snap; small hysteresis so we don't jump on micro-moves
export function snapWithHysteresis(mins: number, snap: number, prev?: number) {
  const snapped = Math.round(mins / snap) * snap
  if (prev === undefined) return snapped
  // require ~1/3 snap step delta before switching buckets
  const threshold = snap / 3
  return Math.abs(snapped - prev) >= threshold ? snapped : prev
}
