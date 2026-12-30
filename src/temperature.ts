// ČHMÚ and TelcoTemp use the same fixed scale in chmi-radar-data. Each value is the lower band edge.
export const chmiStops = [
  { value: -50, color: '#FFFFFF' },
  { value: -40, color: '#F4F7F7' },
  { value: -38, color: '#DAE5E5' },
  { value: -36, color: '#C1D3D3' },
  { value: -34, color: '#A7C1C1' },
  { value: -32, color: '#8EAEAE' },
  { value: -30, color: '#A69AAE' },
  { value: -28, color: '#8E8094' },
  { value: -26, color: '#76657A' },
  { value: -24, color: '#5D4A5F' },
  { value: -22, color: '#453045' },
  { value: -20, color: '#320057' },
  { value: -18, color: '#3F0B81' },
  { value: -16, color: '#4C16AB' },
  { value: -14, color: '#5A22D5' },
  { value: -12, color: '#672DFF' },
  { value: -10, color: '#0051FF' },
  { value: -8, color: '#007CFF' },
  { value: -6, color: '#00A7FF' },
  { value: -4, color: '#00D1FF' },
  { value: -2, color: '#00FCFF' },
  { value: 0, color: '#66BF20' },
  { value: 2, color: '#86CD20' },
  { value: 4, color: '#A5DA20' },
  { value: 6, color: '#C4E820' },
  { value: 8, color: '#E4F520' },
  { value: 10, color: '#FFFF80' },
  { value: 12, color: '#FFE660' },
  { value: 14, color: '#FFCD40' },
  { value: 16, color: '#FFB320' },
  { value: 18, color: '#FF9A00' },
  { value: 20, color: '#FF6E00' },
  { value: 22, color: '#EE5200' },
  { value: 24, color: '#DD3700' },
  { value: 26, color: '#CD1C00' },
  { value: 28, color: '#BC0000' },
  { value: 30, color: '#950021' },
  { value: 32, color: '#AF004A' },
  { value: 34, color: '#CA0074' },
  { value: 36, color: '#E4009D' },
  { value: 38, color: '#FF00C7' },
  { value: 40, color: '#FF6AE2' },
  { value: 42, color: '#FF8BE2' },
  { value: 44, color: '#FFABE2' },
  { value: 46, color: '#FFCCE2' },
]
export function chmiBand(hex: string) {
  const i = chmiStops.findIndex((stop) => stop.color === hex.toUpperCase())
  if (i < 0) return null
  return String(chmiStops[i].value) + '–' + (chmiStops[i + 1]?.value ?? 60)
}

const monthlyRanges = [
  { min: -20, max: 16 }, // January
  { min: -18, max: 18 }, // February
  { min: -16, max: 22 }, // March
  { min: -12, max: 26 }, // April
  { min: -10, max: 32 }, // May
  { min: -6, max: 40 }, // June
  { min: 0, max: 40 }, // July
  { min: 0, max: 40 }, // August
  { min: -6, max: 34 }, // September
  { min: -12, max: 26 }, // October
  { min: -18, max: 20 }, // November
  { min: -20, max: 16 }, // December
]

type TemperatureStop = { value: number; color: string }

export function seasonalStops(stops: TemperatureStop[], timestamp: string | null) {
  const month = timestamp ? new Date(timestamp).getUTCMonth() : new Date().getUTCMonth()
  const range = monthlyRanges[month]
  return range ? stops.filter(({ value }) => value >= range.min && value <= range.max) : stops
}

// Inspect the original PNG, before Leaflet blends it with the base map.
// Ignore transparent pixels and colors outside the product's palette.
export function frameStops(stops: TemperatureStop[], pixels: Uint8ClampedArray) {
  const indices = new Map(stops.map(({ color }, index) => [parseInt(color.slice(1), 16), index]))
  let first = stops.length
  let last = -1
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] !== 255) continue
    const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
    const index = indices.get(rgb)
    if (index === undefined) continue
    first = Math.min(first, index)
    last = Math.max(last, index)
  }
  if (last < 0) return null
  // Leave context on either side, even on a nearly uniform day.
  const pad = Math.max(1, Math.ceil((7 - (last - first + 1)) / 2))
  const from = Math.max(0, Math.min(first - pad, stops.length - 7))
  return stops.slice(from, Math.max(from + 7, last + pad + 1))
}
