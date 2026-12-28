// Interpolated ČHMÚ product from chmi-radar-data. Each value is the lower band edge.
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
  return String(chmiStops[i].value) + ' to ' + (chmiStops[i + 1]?.value ?? 60)
}

export const telcoStops = [
  { value: -20, color: '#7000d8' },
  { value: -18, color: '#6200de' },
  { value: -16, color: '#5300e4' },
  { value: -14, color: '#3f10e8' },
  { value: -12, color: '#2a28eb' },
  { value: -10, color: '#1540ee' },
  { value: -9, color: '#0d50ee' },
  { value: -8, color: '#0660ed' },
  { value: -7, color: '#0170eb' },
  { value: -6, color: '#007fe8' },
  { value: -5, color: '#038ee3' },
  { value: -4, color: '#069cdc' },
  { value: -3, color: '#0caad4' },
  { value: -2, color: '#15b8cb' },
  { value: -1, color: '#1fc5c1' },
  { value: 0, color: '#22cfe1' },
  { value: 1, color: '#18d7df' },
  { value: 2, color: '#10dddb' },
  { value: 3, color: '#0ce3d4' },
  { value: 4, color: '#0ce8ca' },
  { value: 5, color: '#0eebbd' },
  { value: 6, color: '#12edaf' },
  { value: 7, color: '#18ef9c' },
  { value: 8, color: '#24ef82' },
  { value: 9, color: '#37ec61' },
  { value: 10, color: '#52e52b' },
  { value: 11, color: '#74de1d' },
  { value: 12, color: '#97db1b' },
  { value: 13, color: '#badc1b' },
  { value: 14, color: '#d8df1a' },
  { value: 15, color: '#ecd81a' },
  { value: 16, color: '#f5c619' },
  { value: 17, color: '#fcb019' },
  { value: 18, color: '#ff871b' },
  { value: 19, color: '#ff8019' },
  { value: 20, color: '#ff681c' },
  { value: 21, color: '#ff5021' },
  { value: 22, color: '#ff3a27' },
  { value: 23, color: '#ff1d2e' },
  { value: 24, color: '#ff0e36' },
  { value: 25, color: '#fa0241' },
  { value: 26, color: '#e8004b' },
  { value: 27, color: '#d60055' },
  { value: 28, color: '#c3005d' },
  { value: 29, color: '#b00065' },
  { value: 30, color: '#9d006a' },
  { value: 31, color: '#89006d' },
  { value: 32, color: '#75006f' },
  { value: 33, color: '#62006f' },
  { value: 34, color: '#4f006c' },
  { value: 35, color: '#3d0067' },
  { value: 40, color: '#21003b' },
]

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
