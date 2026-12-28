type Series = { time: string[]; values: number[] }
type Field = 'temp' | 'humi' | 'rain' | 'windSpeed'
type Graph = Partial<Record<Field, Series>>

const minute = 60_000
const hour = 60 * minute
const duration = 12 * hour

// Meteo returns sorted one-minute readings. Average wind over five minutes as
// on the full dashboard, but use the original readings for all extrema.
function trend(series: Series | undefined, start: number, field: Field) {
  if (!Array.isArray(series?.time) || !Array.isArray(series.values)) return
  const step = field === 'windSpeed' ? 5 : 1
  const bins: { sum: number; count: number }[] = []
  let min = Infinity
  let max = -Infinity
  let latest: number | undefined
  for (const [i, stamp] of series.time.entries()) {
    const value = series.values[i]
    if (typeof value !== 'number' || !Number.isFinite(value)) continue
    const elapsed = Date.parse(stamp) - start
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > duration) continue
    const index = Math.floor(elapsed / (minute * step))
    const bin = (bins[index] ??= { sum: 0, count: 0 })
    bin.sum += value
    bin.count++
    min = Math.min(min, value)
    max = Math.max(max, value)
    if (duration - elapsed < 10 * minute) latest = value
  }

  let path = ''
  bins.forEach(({ sum, count }, index) => {
    const y = min === max ? 16 : (32 * (max - sum / count)) / (max - min)
    // Resume with a move after gaps rather than drawing across an outage.
    path += (bins[index - 1] ? 'L' : 'M') + index * step + ' ' + y.toFixed(1)
  })
  if (path.includes('L')) return { path, min, max, latest }
}

export function stationHistory(graph: Graph, now = Date.now()) {
  const start = Math.floor(now / minute) * minute - duration
  const temp = trend(graph.temp, start, 'temp')
  const humi = trend(graph.humi, start, 'humi')
  const rain = trend(graph.rain, start, 'rain')
  const windSpeed = trend(graph.windSpeed, start, 'windSpeed')
  const lastHour = Math.floor(now / hour) * hour
  const ticks = [10, 8, 6, 4, 2, 0].map((offset) => {
    const time = lastHour - offset * hour
    return { time, x: (time - start) / minute }
  })
  if (temp || humi || rain || windSpeed) return { temp, humi, rain, windSpeed, ticks }
}
