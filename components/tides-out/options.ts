import { createStoredSetting } from "@/components/ship-builder/hooks/createStoredSetting";

const onOff = (name: string) =>
  createStoredSetting<boolean>({
    key: `tides-out:ui:${name}`,
    parse: (raw) => raw !== "off",
    serialize: (isOn) => (isOn ? null : "off"),
    fallback: true,
  });

/** Whether she steers a little by herself, round what is in the way. */
export const steeringHelp = onOff("help");
/** Whether what is said is written, too. */
export const captions = onOff("captions");
