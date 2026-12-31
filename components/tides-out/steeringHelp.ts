import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";

/** Whether she steers a little by herself, round what is in the way. */
export const steeringHelp = createStoredSetting<boolean>({
  key: "tides-out:ui:help",
  parse: (raw) => raw !== "off",
  serialize: (isOn) => (isOn ? null : "off"),
  fallback: true,
});
