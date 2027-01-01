import { act, renderHook } from "@testing-library/react";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { TATTLETALE_CLOUD } from "@/lib/tattletale/cloudSave";
import { newSave, type Save, SAVE_KEY } from "@/lib/tattletale/save";
import {
  readSave,
  reloadSave,
  startOver,
  useSave,
  writeSave,
} from "../progress";

const hid = { never: true, fooled: false, home: false };
const text = (patch: Partial<Save>) =>
  JSON.stringify({ ...newSave(), ...patch });
const stored = (): Save => JSON.parse(localStorage.getItem(SAVE_KEY)!);

beforeEach(() => {
  localStorage.clear();
  act(() => reloadSave());
});

it("plays on with the account's game, and nothing of the old one comes back", () => {
  const { result } = renderHook(() => useSave());
  act(() => writeSave({ ...readSave(), marks: { 1: hid }, rounds: 1 }));

  adoptOnDevice(
    TATTLETALE_CLOUD,
    { [SAVE_KEY]: text({ reached: 5, marks: { 4: hid }, rounds: 12 }) },
    Date.now()
  );
  act(() => reloadSave());
  expect(result.current).toMatchObject({ reached: 5, marks: { 4: hid } });

  act(() => writeSave({ ...readSave(), rounds: 13 }));
  expect(stored()).toMatchObject({ marks: { 4: hid }, rounds: 13 });
  expect(stored().marks[1]).toBeUndefined();
});

it("another player's game put here unseen is never joined with the last one's", () => {
  renderHook(() => useSave());
  act(() => writeSave({ ...readSave(), marks: { 1: hid, 2: hid } }));
  // No event says so: a page kept asleep, a copy got back on /account.
  localStorage.setItem(SAVE_KEY, text({ marks: { 6: hid } }));
  act(() => writeSave({ ...readSave(), rounds: 1 }));
  expect(Object.keys(stored().marks)).toEqual(["6"]);
});

it("starting over stays started over", () => {
  const { result } = renderHook(() => useSave());
  act(() => writeSave({ ...readSave(), marks: { 1: hid }, reached: 2 }));
  act(() => startOver());
  expect(result.current).toEqual(newSave());
  expect(stored()).toEqual(newSave());
});
