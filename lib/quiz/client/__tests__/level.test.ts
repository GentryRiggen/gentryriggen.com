import {
  decibels,
  HEARD_LEVEL,
  levelIn,
  openMeter,
  ROOM_DB,
  roomAfter,
} from "../level";

/** A steady tone this loud, in dB. */
const tone = (db: number) => {
  const peak = Math.SQRT2 * 10 ** (db / 20);
  return Float32Array.from(
    { length: 1024 },
    (_, i) => peak * Math.sin((2 * Math.PI * 16 * i) / 1024)
  );
};

it("tells talking from a room, and stays between 0 and 1", () => {
  expect(decibels(tone(-35))).toBeCloseTo(-35, 1);
  expect(levelIn(ROOM_DB, decibels(new Float32Array(1024)))).toBe(0);
  expect(levelIn(ROOM_DB, -50)).toBeLessThan(HEARD_LEVEL);
  expect(levelIn(ROOM_DB, -35)).toBeGreaterThan(HEARD_LEVEL);
  expect(levelIn(ROOM_DB, -3)).toBe(1);
});

it("hears a faint microphone once it knows the room", () => {
  expect(levelIn(ROOM_DB, -46)).toBeLessThan(HEARD_LEVEL);
  // The first sound of all is a microphone that hasn't woken up.
  const room = [-120, -63, -46].reduce(roomAfter, ROOM_DB);
  expect(room).toBe(-63);
  expect(levelIn(room, -46)).toBeGreaterThan(HEARD_LEVEL);
  expect(levelIn(room, -60)).toBe(0);
});

it("does without where the browser can't listen in", () => {
  expect(openMeter({} as MediaStream)).toBeNull();
});
