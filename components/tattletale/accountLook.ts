import type { AccountSkin } from "@/components/account/skin";
import { DISPLAY, FOCUS, TEXT } from "./ui/style";

const PRESS =
  "flex w-full cursor-pointer touch-manipulation items-center justify-center rounded-full px-5 transition-transform active:scale-[.98] disabled:opacity-50 motion-reduce:transition-none";

/** The sign-in, as part of this night: the menu's blue, lamplight to press. */
export const TATTLETALE_ACCOUNT: AccountSkin = {
  veil: "bg-[#070a1a]/70",
  card: `w-full max-w-md rounded-3xl bg-[#171d38] p-6 text-[#fbf0d9] shadow-[0_24px_80px_rgba(4,6,18,.7)] ring-1 ring-[#fbf0d9]/10 ${TEXT}`,
  invite: `bg-[#171d38] text-[#fbf0d9] shadow-[0_18px_60px_rgba(4,6,18,.7)] ring-1 ring-[#fbf0d9]/10 ${TEXT}`,
  close: `cursor-pointer text-[#fbf0d9]/80 hover:text-white ${FOCUS}`,
  heading: `text-3xl leading-tight ${DISPLAY}`,
  body: "text-lg leading-snug text-[#fbf0d9]/85",
  strong: "text-[#fbf0d9]",
  small: "text-base leading-snug text-[#fbf0d9]/65",
  input: `min-h-14 w-full rounded-2xl bg-[#0b1026] px-4 text-lg text-[#fbf0d9] ring-1 ring-[#fbf0d9]/20 placeholder:text-[#fbf0d9]/40 ${FOCUS}`,
  primary: `min-h-14 bg-[linear-gradient(180deg,#ffe2a3,#ffbf5e)] pb-0.5 text-xl text-[#3a1d12] ${DISPLAY} ${PRESS} ${FOCUS}`,
  secondary: `min-h-14 text-lg text-[#fbf0d9] hover:text-white ${PRESS} ${FOCUS}`,
  link: `min-h-11 text-lg text-[#ffcf7a] underline decoration-[#ffcf7a]/50 underline-offset-4 ${FOCUS}`,
  problem: "text-base leading-snug text-[#ffb09a]",
  tray: "bg-[#0b1026]",
  number: "text-[#ffcf7a]",
};
