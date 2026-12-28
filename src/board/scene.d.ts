export interface BoardScene {
  render(pitch: number, yaw: number): void
}

export function createBoard(
  context: WebGL2RenderingContext,
  signal: AbortSignal,
): Promise<BoardScene>
