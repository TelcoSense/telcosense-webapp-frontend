export const rainColors = [
  '#380070',
  '#3000a8',
  '#0000fc',
  '#006cc0',
  '#00a000',
  '#00bc00',
  '#34d800',
  '#9cdc00',
  '#e0dc00',
  '#fcb000',
  '#fc8400',
  '#fc5800',
  '#fc0000',
  '#a00000',
  '#fcfcfc',
] as const

// Lower edges and RGB stops from chmi-radar-data's legend_bins.
function scale(colors: readonly string[], levels: number[]) {
  return levels.map((value, i) => ({ value, color: colors[i] }))
}

const scales: Record<string, ReturnType<typeof scale>> = {
  maxz: scale(rainColors, [4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60]),
  cappi2km: scale(rainColors, [7.0, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60]),
  merge1h: scale(
    [...rainColors.slice(0, 13), rainColors[14]],
    [0.1, 0.3, 0.6, 1.0, 2.0, 4.0, 6.0, 10.0, 15.0, 20.0, 30.0, 40.0, 60.0, 80.0],
  ),
  raincz: scale(
    ['#2f01a9', ...rainColors.slice(2, 14)],
    [
      0.1, 0.115307, 0.205048, 0.364633, 0.64842, 1.153072, 2.050483, 3.646332, 6.484198, 11.53072,
      20.50483, 36.46332, 64.84198,
    ],
  ),
  rainsum: scale(
    [
      '#2e02a5',
      '#0001fc',
      '#006dbd',
      '#00a000',
      '#00bb02',
      '#35d700',
      '#9fdb00',
      '#dfdd00',
      '#fcb100',
      '#fb8500',
      '#ff5700',
      '#fc0000',
      '#9f0100',
      '#fdfbfd',
    ],
    [0.3, 0.6, 1.0, 2.0, 4.0, 6.0, 10.0, 15.0, 20.0, 30.0, 40.0, 60.0, 80.0, 100.0],
  ),
}

export function rainScale(id: string) {
  return scales[id] ?? []
}

function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}

// The one-hour sum PNG uses a continuous RGB ramp. Match only pixels
// within rounding distance of the segment between neighboring stops.
function sumIndex(hex: string) {
  const sample = rgb(hex)
  const stops = scales.rainsum
  for (let i = 0; i < stops.length - 1; i++) {
    const start = rgb(stops[i].color)
    const delta = rgb(stops[i + 1].color).map((v, j) => v - start[j])
    const dot = (values: number[]) => delta.reduce((n, d, j) => n + d * values[j], 0)
    const t = dot(sample.map((v, j) => v - start[j])) / dot(delta)
    if (t >= 0 && t <= 1 && delta.every((d, j) => Math.abs(start[j] + d * t - sample[j]) < 0.9))
      return i
  }
  return -1
}

export function rainReading(id: string, hex: string) {
  if (hex.length !== 7) return null
  const stops = rainScale(id)
  let i = stops.findIndex((stop) => stop.color === hex.toLowerCase())
  if (i < 0 && id === 'rainsum') i = sumIndex(hex)
  if (i < 0) return null
  const low = stops[i].value
  const high = stops[i + 1]?.value
  const range = high == null ? '≥ ' + low : low + '–' + high
  if (id === 'raincz') return range + ' mm h⁻¹'
  if (id === 'rainsum' || id === 'merge1h') return range + ' mm'
  const rate = Math.pow(Math.pow(10, low / 10) / 200, 1 / 1.6)
  return range + ' dBZ (' + rate.toFixed(1) + ' mm h⁻¹)'
}
