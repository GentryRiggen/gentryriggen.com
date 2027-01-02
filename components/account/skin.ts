"use client";

import { createContext, useContext } from "react";
import {
  BODY,
  CARD,
  HEADING,
  INPUT,
  LINK_BUTTON,
  PRIMARY,
  PROBLEM,
  SECONDARY,
  SMALL,
} from "./look";

/** What a game may dress the sign-in in: class strings, the same jobs. */
export interface AccountSkin {
  /** Behind the sheet. */
  veil: string;
  card: string;
  /** The invitation's card: colours only, its shape is its own. */
  invite: string;
  close: string;
  heading: string;
  body: string;
  /** The invitation's words: the colour of them. */
  strong: string;
  small: string;
  input: string;
  primary: string;
  secondary: string;
  link: string;
  problem: string;
  /** The number the link may ask for, and what it stands on. */
  tray: string;
  number: string;
}

/** The site's own, in every game that brings nothing of its own. */
const SITE: AccountSkin = {
  veil: "bg-slate-950/60",
  card: CARD,
  invite:
    "bg-white text-slate-900 shadow-2xl ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-50 dark:ring-white/10",
  close: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  heading: HEADING,
  body: BODY,
  strong: "text-slate-900 dark:text-slate-50",
  small: SMALL,
  input: INPUT,
  primary: PRIMARY,
  secondary: SECONDARY,
  link: LINK_BUTTON,
  problem: PROBLEM,
  tray: "bg-sky-50 dark:bg-sky-950",
  number: "text-sky-700 dark:text-sky-300",
};

const Skin = createContext<AccountSkin>(SITE);
/** Put it round whatever opens the sheet or the invitation. */
export const AccountSkinProvider = Skin.Provider;
export const useAccountSkin = (): AccountSkin => useContext(Skin);
