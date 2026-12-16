/** Fades a Walker's picture to black at its edges, like the shipped ones. */
export function fadeEdges(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const across = ctx.createLinearGradient(0, 0, w, 0);
  const down = ctx.createLinearGradient(0, 0, 0, h);
  for (const [fade, from, to] of [
    [across, 0.1, 0.9],
    [down, 0.07, 0.86],
  ] as const) {
    fade.addColorStop(0, "#000");
    fade.addColorStop(from, "rgba(0,0,0,0)");
    fade.addColorStop(to, "rgba(0,0,0,0)");
    fade.addColorStop(1, "#000");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  }
}
