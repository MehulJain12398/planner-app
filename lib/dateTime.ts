export function toLocalIso(d: Date) {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
  }
  export const fromLocalIso = (s: string) => new Date(s) // parsed as local
  export const minutesFromStartOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes()

  export function localDate(d: Date) {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  
  export function addMinutesLocalIso(localIso: string, minutes: number) {
    const d = fromLocalIso(localIso)
    d.setMinutes(d.getMinutes() + minutes)
    return toLocalIso(d)
  }
  
  export function localIsoFromDayAndMinutes(day: string, minutes: number) {
    const [Y, M, D] = day.split('-').map(Number)
    const d = new Date()
    d.setFullYear(Y, M - 1, D)
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
    return toLocalIso(d)
  }