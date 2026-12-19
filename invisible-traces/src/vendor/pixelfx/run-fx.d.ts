export type RunFxKind = 'collect' | 'poof' | 'spark';
export function createRunFx(): { spawn(kind: RunFxKind, x: number, y: number): void; draw(ctx: CanvasRenderingContext2D, now: number): void };
