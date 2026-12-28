export function datetimeFormat(datetimeStr: string, timeZone: 'UTC' | 'Europe/Prague'): string {
  const date = new Date(datetimeStr)
  if (!Number.isFinite(date.getTime())) return '—'
  const formatter = new Intl.DateTimeFormat('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  })
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value])
  )
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

export function toUtcDate(dateLike: Date | string): Date {
  const localDate = typeof dateLike === 'string' ? new Date(dateLike) : dateLike
  return new Date(
    Date.UTC(
      localDate.getFullYear(),
      localDate.getMonth(),
      localDate.getDate(),
      localDate.getHours(),
      localDate.getMinutes(),
      localDate.getSeconds(),
    ),
  )
}

// A datetime-local field has no offset. Resolve the wall time in the selected
// map zone, independent of the computer's timezone. Reject skipped DST times.
export function parseMapTime(value: string, zone: 'UTC' | 'Europe/Prague'): number | null {
  const local = Date.parse(value + 'Z')
  if (!Number.isFinite(local)) return null
  if (zone === 'UTC') return local

  let time = local
  for (let attempt = 0; attempt < 3; attempt++) {
    const display = datetimeFormat(new Date(time).toISOString(), zone).replace(' ', 'T')
    const difference = local - Date.parse(display + 'Z')
    if (!difference) return time
    time += difference
  }
  return null
}

export const coordsCzechia = {
  xMin: 12.0905,
  xMax: 18.8591,
  yMin: 48.5525,
  yMax: 51.0557,
}

export const coordsBrno = {
  xMin: 16.4486,
  xMax: 16.7706,
  yMin: 49.0849,
  yMax: 49.3014,
}

export const coordsPraha = {
  xMin: 14.1785,
  xMax: 14.7498,
  yMin: 49.8946,
  yMax: 50.2433,
}
// Leaflet and chart tooltips render HTML outside Vue's escaping.
export function escapeText(value: unknown): string {
  const node = document.createElement('span')
  node.textContent = String(value ?? '')
  return node.innerHTML
}
