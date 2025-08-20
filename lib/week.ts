import { addDays, startOfWeek, format } from 'date-fns'

export type Week = { start: Date; days: { date: Date; id: string; label: string; short: string }[] }

export function weekFrom(date = new Date(), weekStartsOn: 0 | 1 = 1): Week {
  const start = startOfWeek(date, { weekStartsOn })
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i)
    return {
      date: d,
      id: format(d, 'yyyy-MM-dd'),
      label: format(d, 'EEE dd'),    // Mon 21
      short: format(d, 'EEE'),
    }
  })
  return { start, days }
}

export const isoDate = (d: Date) => format(d, 'yyyy-MM-dd')