import { act, renderHook } from "@testing-library/react";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { BUG_SAFARI_CLOUD } from "@/lib/bug-safari/cloudSave";
import { meet, newProgress } from "@/lib/bug-safari/progress";
import { NAME_KEY, SAVE_KEY, saveText } from "@/lib/bug-safari/save";
import {
  readProgress,
  reloadProgress,
  useProgress,
  writeProgress,
} from "../progressStore";

it("plays on with the account's game, and nothing of the old one comes back", () => {
  localStorage.setItem(NAME_KEY, "Sam");
  const { result } = renderHook(() => useProgress());
  act(() => writeProgress(meet(readProgress(), "snail").progress));

  const theirs = { ...newProgress(), met: { cicada: 2 } };
  adoptOnDevice(BUG_SAFARI_CLOUD, { [SAVE_KEY]: saveText(theirs) }, Date.now());
  act(() => reloadProgress());
  expect(result.current).toEqual({ ...theirs, name: "Sam" });

  act(() => writeProgress(meet(readProgress(), "ladybug").progress));
  expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).met).toEqual({
    ladybug: 1,
    cicada: 2,
  });
});
