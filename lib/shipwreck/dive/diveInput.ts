/**
 * The dive's own control beside `walkInput` (which the joystick and the
 * look drag keep writing while diving: forward, strafe, lookDx, lookDy):
 * `rise` −1..1 from the up and down buttons and keys. Mutable on purpose,
 * read by the dive runner every frame, never a React render.
 */
export const diveInput = { rise: 0 };

export function resetDiveInput(): void {
  diveInput.rise = 0;
}
