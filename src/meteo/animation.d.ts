import type { Sky } from './sky.js'

export class Rain {
  constructor(target: HTMLElement, scene: Sky, context: WebGL2RenderingContext)
  setLighting(lighting: Sky['lighting'], wind: number): void
  pause(): void
  resume(): void
  dispose(): void
}
