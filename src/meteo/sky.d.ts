export interface Sky {
  sunrise: number
  sunset: number
  sun: { time: number; isDay: boolean }
  lighting: { cloud: string; precipitation: string }
  wind: number
  description: string
  icon: string | null
  clouds: string[]
  density: number
  clear: boolean
  fog: boolean
  count: number
  drops: string[]
}
export function cloudSpeed(wind: number, layer: number): number
export function skyAt(now: number, data: Record<string, unknown> | null): Sky
export function paintSky(target: HTMLElement, scene: Sky): void
