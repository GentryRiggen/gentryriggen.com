import { act, renderHook } from "@testing-library/react";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { TIDES_OUT_CLOUD } from "@/lib/tides-out/cloudSave";
import { newProgress, type Progress } from "@/lib/tides-out/progress";
import { SAVE_KEY, saveText } from "@/lib/tides-out/save";
import {
  readProgress,
  reloadProgress,
  startOver,
  useProgress,
  writeProgress,
} from "../progressStore";

const found = (secrets: Progress["secrets"]): Progress => ({
  ...newProgress(),
  secrets,
});

it("plays on with the account's game, and nothing of the old one comes back", () => {
  const { result } = renderHook(() => useProgress());
  act(() => writeProgress({ ...readProgress(), secrets: ["sock"] }));

  const theirs = found(["cat"]);
  adoptOnDevice(TIDES_OUT_CLOUD, { [SAVE_KEY]: saveText(theirs) }, Date.now());
  act(() => reloadProgress());
  expect(result.current).toEqual(theirs);

  act(() => writeProgress({ ...readProgress(), flips: 2 }));
  expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).secrets).toEqual(["cat"]);
});

it("starts over, here and in storage", () => {
  const { result } = renderHook(() => useProgress());
  act(() => writeProgress(found(["sock"])));
  act(() => startOver());
  expect(result.current).toEqual(newProgress());
  expect(localStorage.getItem(SAVE_KEY)).toBe(saveText(newProgress()));
});
