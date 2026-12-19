/**
 * The account's own look, the same in every game: a calm card, big buttons
 * a young child can hit, light and dark. Tailwind class strings only.
 */

export const CARD =
  "w-full max-w-md rounded-3xl bg-white p-6 text-slate-900 shadow-2xl ring-1 ring-black/5 dark:bg-slate-900 dark:text-slate-50 dark:ring-white/10";

export const HEADING = "text-2xl font-bold leading-tight";

export const BODY =
  "text-base leading-relaxed text-slate-700 dark:text-slate-300";

export const SMALL = "text-sm leading-snug text-slate-500 dark:text-slate-400";

export const FOCUS =
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky-500";

export const INPUT = `min-h-14 w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-lg text-slate-900 placeholder:text-slate-400 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50 ${FOCUS}`;

export const PRIMARY = `flex min-h-16 w-full items-center justify-center rounded-2xl bg-sky-600 px-5 text-xl font-bold text-white shadow-md transition-transform active:translate-y-[2px] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 ${FOCUS}`;

export const SECONDARY = `flex min-h-14 w-full items-center justify-center rounded-2xl bg-slate-100 px-5 text-lg font-semibold text-slate-800 transition-transform active:translate-y-[2px] disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 ${FOCUS}`;

export const LINK_BUTTON = `min-h-11 text-base font-semibold text-sky-700 underline underline-offset-4 dark:text-sky-300 ${FOCUS}`;

export const DANGER = `flex min-h-14 w-full items-center justify-center rounded-2xl bg-rose-50 px-5 text-lg font-semibold text-rose-700 ring-1 ring-rose-200 disabled:opacity-60 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-900 ${FOCUS}`;

export const PROBLEM =
  "text-base leading-snug text-rose-700 dark:text-rose-300";
