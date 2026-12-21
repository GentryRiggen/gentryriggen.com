import type { ReactNode } from "react";
import type { PartGroup } from "@/lib/wingworks/parts/types";
import type { VerdictKind } from "@/lib/wingworks/sim/verdict";

/**
 * Wingworks' icons, drawn for the game on a 24 px grid: thin rounded strokes
 * in `currentColor`, with a few solid shapes. No emoji anywhere.
 */
export type IconName =
  | "undo"
  | "redo"
  | "mirror"
  | "rotate"
  | "bin"
  | "fly"
  | "back"
  | "planes"
  | "sound"
  | "sound-off"
  | "zoom-in"
  | "zoom-out"
  | "reset-view"
  | "plus"
  | "copy"
  | "pencil"
  | "close"
  | "check"
  | "weight"
  | "lift"
  | "speed"
  | "fuel"
  | "cargo"
  | "body"
  | "wings"
  | "tail"
  | "engines"
  | "gear"
  | "clever"
  | "ready"
  | "nose-heavy"
  | "tail-heavy"
  | "lopsided"
  | "backwards"
  | "tabs"
  | "crash"
  | "splash"
  | "landed"
  | "again"
  | "save-off"
  | "view-near"
  | "view-far"
  | "balloon"
  | "balloon-empty"
  | "booster"
  | "parachute"
  | "board"
  | "lock"
  | "star"
  | "star-outline"
  | "cargo-crate"
  | "cargo-apples"
  | "cargo-glass"
  | "cargo-mail"
  | "cargo-tools"
  | "isle-home"
  | "isle-palm"
  | "isle-orchard"
  | "isle-ridge"
  | "arrow"
  | "clock"
  | "plane-whole"
  | "cargo-glass-cracked"
  | "find-lighthouse"
  | "find-wreck"
  | "find-windmill"
  | "find-waterfall";

const PROP_BLADE = "M12 11.2c-.9-2.6-.9-5.6 0-8 .9 2.4.9 5.4 0 8z";

const PATHS: Record<IconName, ReactNode> = {
  undo: (
    <>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  redo: (
    <>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </>
  ),
  mirror: (
    <>
      <path d="M12 3v18" strokeDasharray="2 2.4" />
      <path d="M9.5 6 3 18h6.5z" />
      <path d="M14.5 6 21 18h-6.5z" fill="currentColor" stroke="none" />
    </>
  ),
  rotate: (
    <>
      <path d="M19.5 13.5A7.5 7.5 0 1 1 17 6.2" />
      <path d="M19.5 3.5V8H15" />
    </>
  ),
  bin: (
    <>
      <path d="M4 7h16" />
      <path d="M9.5 7V4.5h5V7" />
      <path d="m6.5 7 1 12.5h9l1-12.5" />
      <path d="M10.3 11v5M13.7 11v5" />
    </>
  ),
  fly: (
    <path
      d="M21.4 12c0-.85-.7-1.45-1.6-1.45h-4.6L10.4 3H8.3l2.4 7.55H6.2L4.6 8.3H3l.9 3.7-.9 3.7h1.6l1.6-2.25h4.5L8.3 21h2.1l4.8-7.55h4.6c.9 0 1.6-.6 1.6-1.45z"
      fill="currentColor"
      stroke="none"
    />
  ),
  back: <path d="m14.5 5-7 7 7 7" />,
  planes: (
    <>
      <path d="M3 20v-7.5a9 9 0 0 1 18 0V20" />
      <path d="M2 20h20" />
      <path d="M7.5 20v-6h9v6" />
      <path d="M7.5 17h9" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
      <path d="M18 6.7a7.5 7.5 0 0 1 0 10.6" />
    </>
  ),
  "sound-off": (
    <>
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </>
  ),
  "zoom-in": <path d="M12 5v14M5 12h14" />,
  "zoom-out": <path d="M5 12h14" />,
  "reset-view": (
    <>
      <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L19.2 8.8a2.3 2.3 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  weight: (
    <>
      <path d="M9 8.2a3 3 0 1 1 6 0" />
      <path d="M6.8 9h10.4l2.3 11H4.5z" />
    </>
  ),
  lift: (
    <>
      <path d="M3 17.2c2.2-2.3 5.6-3.2 9.4-3.2 3.3 0 6.4.9 8.6 2.5-2.6 1.1-6 1.6-9.6 1.6-3.4 0-6.4-.3-8.4-.9z" />
      <path d="M12 11V3M9 6l3-3 3 3" />
    </>
  ),
  speed: (
    <>
      <path d="M4 17.5a8 8 0 1 1 16 0" />
      <path d="m12 17.5 4.2-5.2" />
      <circle cx="12" cy="17.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="M6.5 11.2 7.6 12M12 7.5v1.3M17.5 11.2l-1.1.8" />
    </>
  ),
  fuel: (
    <path d="M12 3.2c3 4.1 6 7.4 6 10.9a6 6 0 0 1-12 0c0-3.5 3-6.8 6-10.9z" />
  ),
  cargo: (
    <>
      <path d="m4 7.8 8-4 8 4v8.4l-8 4-8-4z" />
      <path d="m4 7.8 8 4 8-4M12 11.8v8.4" />
      <path d="m8 5.8 8 4" />
    </>
  ),
  body: (
    <>
      <path d="M2.5 13.2c0-2 2.2-3.6 5.4-3.6h8.6c3 0 5 1.6 5 3.6s-2 3.6-5 3.6H7.9c-3.2 0-5.4-1.6-5.4-3.6z" />
      <path d="M13 9.6c.6-1.9 2.2-3.1 4.3-3.1" />
    </>
  ),
  wings: <path d="M3.5 7.5 20.5 10v4l-17 2.5z" />,
  tail: (
    <>
      <path d="M4 19h15.5v-2.8L11.5 4.5H8.2l1.6 11.2H4z" />
    </>
  ),
  engines: (
    <>
      <g>
        <path d={PROP_BLADE} />
        <path d={PROP_BLADE} transform="rotate(120 12 12)" />
        <path d={PROP_BLADE} transform="rotate(240 12 12)" />
      </g>
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 4v5M12 15v5M4 12h5M15 12h5" />
    </>
  ),
  clever: (
    <path d="m12 3 2.3 6.2L20.5 12l-6.2 2.8L12 21l-2.3-6.2L3.5 12l6.2-2.8z" />
  ),
  ready: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 12.4 2.8 2.8 5.4-5.8" />
    </>
  ),
  "nose-heavy": (
    <>
      <path d="m3 8.5 18 5" />
      <path d="m12 11.3-2.6 7.2h5.2z" />
      <circle cx="18.6" cy="9.6" r="2.3" fill="currentColor" stroke="none" />
    </>
  ),
  "tail-heavy": (
    <>
      <path d="m3 13.5 18-5" />
      <path d="m12 11.3-2.6 7.2h5.2z" />
      <circle cx="5.4" cy="9.6" r="2.3" fill="currentColor" stroke="none" />
    </>
  ),
  lopsided: (
    <>
      <path d="m3 15.5 18-6" />
      <circle cx="12" cy="12.5" r="2.6" />
      <path d="M12 6.5V9.9" />
    </>
  ),
  backwards: (
    <>
      <path d="M20 12H5" />
      <path d="m10 7-5 5 5 5" />
    </>
  ),
  crash: (
    <>
      <path d="m12 3.2 1.9 4.6 4.6-1.6-1.9 4.5 4.2 2.4-4.7 1.1.6 4.9-3.9-2.9-2.9 4-1-4.8-4.8.6 2.9-3.9L3 11.6l4.8-.9-.9-4.9 4 2.8z" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  splash: (
    <>
      <path d="M3 18.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2" />
      <path d="M12 4c1.9 2.6 3.2 4.6 3.2 6.4a3.2 3.2 0 0 1-6.4 0C8.8 8.6 10.1 6.6 12 4z" />
      <path d="M5.5 9.5c.8 1.1 1.3 2 1.3 2.7a1.3 1.3 0 0 1-2.6 0c0-.7.5-1.6 1.3-2.7zM18.5 9.5c.8 1.1 1.3 2 1.3 2.7a1.3 1.3 0 0 1-2.6 0c0-.7.5-1.6 1.3-2.7z" />
    </>
  ),
  landed: (
    <>
      <path d="M2.5 19.5h19" />
      <path d="M5 16.5h3M10.5 16.5h3M16 16.5h3" opacity=".55" />
      <path
        d="M20 11.4c0-.6-.5-1-1.2-1h-3.3L12.2 5.5h-1.5l1.7 4.9H9.3L8.1 8.9H7l.6 2.5-.6 2.5h1.1l1.2-1.5h3.1l-1.7 4.9h1.5l3.3-4.9h3.3c.7 0 1.2-.4 1.2-1z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  again: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.2 4v3.5h3.5" />
    </>
  ),
  "view-near": (
    <>
      <path d="M3.5 8V4.5H7M17 4.5h3.5V8M20.5 16v3.5H17M7 19.5H3.5V16" />
      <path
        d="M18 12c0-.6-.5-1-1.2-1h-3.1L10.3 6.4H8.9l1.6 4.6H7.6l-1.1-1.4h-1l.6 2.4-.6 2.4h1l1.1-1.4h2.9l-1.6 4.6h1.4l3.4-4.6h3.1c.7 0 1.2-.4 1.2-1z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  "view-far": (
    <>
      <path d="M3.5 8V4.5H7M17 4.5h3.5V8M20.5 16v3.5H17M7 19.5H3.5V16" />
      <path
        d="M15 12c0-.3-.3-.5-.6-.5h-1.6l-1.7-2.3h-.7l.8 2.3H9.8l-.5-.7h-.5l.3 1.2-.3 1.2h.5l.5-.7h1.4l-.8 2.3h.7l1.7-2.3h1.6c.3 0 .6-.2.6-.5z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M6.5 15.5c2-1 3.5-1.2 5.5-1.2s3.5.2 5.5 1.2" opacity=".55" />
    </>
  ),
  balloon: (
    <>
      <path d="M12 2.6a6.6 6.6 0 0 0-6.6 6.6c0 3.6 3.3 6.4 5.1 8.1h3c1.8-1.7 5.1-4.5 5.1-8.1A6.6 6.6 0 0 0 12 2.6z" />
      <path d="M12 2.6c-1.9 1.7-2.6 4.4-2.6 6.6 0 3 .5 5.6 1.1 8.1M12 2.6c1.9 1.7 2.6 4.4 2.6 6.6 0 3-.5 5.6-1.1 8.1" />
      <path d="m10.5 17.3.5 2.4M13.5 17.3l-.5 2.4" />
      <rect
        x="10"
        y="19.7"
        width="4"
        height="2"
        rx=".6"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  "balloon-empty": (
    <>
      <path d="M12 9.6c-2.7 0-4.4 1.5-4.4 3.3 0 1.7 1.7 3.1 2.9 4.4h3c1.2-1.3 2.9-2.7 2.9-4.4 0-1.8-1.7-3.3-4.4-3.3z" />
      <path d="M9.4 11.2c.9.5 1.9.3 2.6-.3.7.6 1.7.8 2.6.3" />
      <path d="m10.5 17.3.5 2.4M13.5 17.3l-.5 2.4" />
      <rect
        x="10"
        y="19.7"
        width="4"
        height="2"
        rx=".6"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  booster: (
    <>
      <path d="M12 2.5c2.5 1.9 3.6 4.9 3.6 8.3v5.2H8.4v-5.2c0-3.4 1.1-6.4 3.6-8.3z" />
      <path d="M8.4 11.6 5.6 14.4V18l2.8-2M15.6 11.6l2.8 2.8V18l-2.8-2" />
      <circle cx="12" cy="8.8" r="1.5" />
      <path
        d="M10 17.6h4c0 1.9-.9 3.2-2 4.2-1.1-1-2-2.3-2-4.2z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  parachute: (
    <>
      <path d="M3.2 11a8.8 7.8 0 0 1 17.6 0" />
      <path d="M3.2 11c1.5-1 2.9-1 4.4 0 1.5-1 2.9-1 4.4 0 1.5-1 2.9-1 4.4 0 1.5-1 2.9-1 4.4 0" />
      <path d="M7.6 11c.2-4.2 2-6.9 4.4-7.8 2.4.9 4.2 3.6 4.4 7.8" />
      <path d="m3.2 11 7 7.2M20.8 11l-7 7.2M12 11v7.2" />
      <rect
        x="9.8"
        y="18.2"
        width="4.4"
        height="3.3"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  board: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M9 9.5v10" />
      <path d="M12.5 13h5M12.5 16h3" />
      <circle cx="6.2" cy="13" r=".9" fill="currentColor" stroke="none" />
      <circle cx="6.2" cy="16" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
      <circle cx="12" cy="15.2" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  star: (
    <path
      d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"
      fill="currentColor"
    />
  ),
  "star-outline": (
    <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" />
  ),
  arrow: <path d="M4 12h15M14 6.5l5.5 5.5-5.5 5.5" />,
  "cargo-crate": (
    <>
      <rect x="3.5" y="5.5" width="17" height="14" rx="1.8" />
      <path d="M3.5 10h17" />
      <path d="M9.5 14.2h5" />
    </>
  ),
  "cargo-apples": (
    <>
      <path d="M12 8.2c-1.6-1.5-5.8-1.5-6.8 2.6-.9 3.8 1.4 8.7 4.2 8.7 1 0 1.6-.5 2.6-.5s1.6.5 2.6.5c2.8 0 5.1-4.9 4.2-8.7-1-4.1-5.2-4.1-6.8-2.6z" />
      <path d="M12 8.2c0-1.8.6-3.2 2-4.2" />
      <path
        d="M12.6 5.4c1.4-1.2 3-1 4-.4-.6 1.3-2.4 1.7-4 .4z"
        fill="currentColor"
        stroke="none"
      />
    </>
  ),
  "cargo-glass": (
    <>
      <rect x="5.5" y="3.5" width="13" height="17" rx="1.8" />
      <path d="m9 15.5 5.5-7M9 11l2.5-3.2" opacity=".65" />
    </>
  ),
  "cargo-glass-cracked": (
    <>
      <rect x="5.5" y="3.5" width="13" height="17" rx="1.8" />
      <path d="m12.6 3.5-1.7 4.3 2.7 2.5-2.3 3.8 2 2.5-1.1 3.9" />
      <path d="m10.9 7.8-3.2 1.5M13.6 10.3l3.3-.9M11.3 14.1l-3.4 1.7" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="7.8" />
      <path d="M12 8.6V13l2.9 1.9M9.6 2.9h4.8M12 2.9v2.3" />
    </>
  ),
  "plane-whole": (
    <path d="M12 2.8c.9 0 1.4.9 1.4 2.2v4.4l7.1 4v2.1l-7.1-2v4.1l2.4 1.7v1.6L12 20.1l-3.8.8v-1.6l2.4-1.7v-4.1l-7.1 2v-2.1l7.1-4V5c0-1.3.5-2.2 1.4-2.2z" />
  ),
  "find-lighthouse": (
    <>
      <path d="M3 20.5h18" />
      <path d="M9.6 20.5 10.6 9h2.8l1 11.5M10.3 14.2h3.4" />
      <path d="M10.1 9h3.8M10.8 9V6.4h2.4V9M12 6.4V4.8" />
      <path d="m15.2 6.2 5-1.8M15.2 8.4l5 1.4M8.8 6.2l-5-1.8M8.8 8.4l-5 1.4" />
    </>
  ),
  "find-wreck": (
    <>
      <path d="M2.5 18.6c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0" />
      <path d="m4.6 15.6 2.5-5.8 11.7 3.4-1.5 3.6" />
      <path d="m10.8 10.9-1.4-5.6 3.4 1.4M14.6 12l.3-4.6" />
    </>
  ),
  "find-windmill": (
    <>
      <path d="M3 20.5h18" />
      <path d="m9.5 20.5 1.2-9.3h2.6l1.2 9.3" />
      <path d="M12 9 6.6 3.6M12 9l5.4-5.4M12 9l-5.4 5.4M12 9l5.4 5.4" />
      <circle cx="12" cy="9" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  "find-waterfall": (
    <>
      <path d="M3 20.5h18" />
      <path d="M3 6.8h8.2l1.4 1.8" />
      <path d="M3 6.8v13.7" opacity=".55" />
      <path d="M12.6 8.6c1.1 3.4 1.1 7.8.4 11.9M15.2 9.3c.9 3.2.9 7 .4 11.2" />
      <path d="M17.4 18.8c1.1-.9 2.4-.9 3.4 0" />
    </>
  ),
  "cargo-mail": (
    <>
      <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
      <path d="m4 7.5 8 6 8-6" />
    </>
  ),
  "cargo-tools": (
    <>
      <path d="M14.2 4.3a4.4 4.4 0 0 0-3.6 5.9L4.5 16.3a1.9 1.9 0 0 0 2.7 2.7l6.1-6.1a4.4 4.4 0 0 0 5.9-3.6l-2.6 1.5-2.4-.7-.7-2.4z" />
    </>
  ),
  "isle-home": (
    <>
      <path d="M2.5 19.5h19" />
      <path d="M9.5 19.5 10.6 7h2.8l1.1 12.5" />
      <path d="M10.2 6.8h3.6l-1.8-3.3zM10.4 12h3.2" />
      <path d="M4 19.5c1.4-2 3-2.6 5-2.6M15.6 17c2 0 3.7.7 4.8 2.5" />
    </>
  ),
  "isle-palm": (
    <>
      <path d="M2.5 19.5h19" />
      <path d="M12.8 19.5c.2-4-.1-7-1.2-10" />
      <path d="M11.6 9.5C9.8 7.3 7.2 7 5 8.2c2.1-.2 4 .3 6.6 1.3zM11.6 9.5c1.4-2.8 4-4 6.5-3.4-2.3.3-4 1.3-6.5 3.4zM11.6 9.5c2.4.1 4.6 1.2 6 3.2-2.1-1.4-3.9-2.2-6-3.2zM11.6 9.5c-2.2.5-3.9 1.9-4.7 4 1.5-1.6 2.9-2.7 4.7-4z" />
    </>
  ),
  "isle-orchard": (
    <>
      <path d="M2.5 19.5h19" />
      <path d="M7.5 19.5V14M16.5 19.5V14" />
      <circle cx="7.5" cy="11" r="3.2" />
      <circle cx="16.5" cy="11" r="3.2" />
      <path d="M12 19.5v-3" />
      <circle cx="12" cy="14.6" r="1.8" />
    </>
  ),
  "isle-ridge": (
    <>
      <path d="M2.5 19.5h19" />
      <path d="m3.5 19.5 6.2-11.7 2.6 4.4 2-2.9 6.2 10.2" />
      <path d="M12.3 12.2v7.3" opacity=".6" strokeDasharray="1.6 1.6" />
    </>
  ),
  "save-off": (
    <>
      <path d="M13.5 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5" />
      <path d="M8.5 4v3.5h4M8 20v-5.5h8V20" />
      <path d="m4 4 16 16" />
    </>
  ),
  tabs: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
};

interface IconProps {
  name: IconName;
  className?: string;
  /** Stroke width on the 24 px grid. */
  weight?: number;
}

export default function Icon({
  name,
  className = "size-6",
  weight = 1.8,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}

/** Each part group's tab picture. */
export const GROUP_ICON: Record<PartGroup, IconName> = {
  body: "body",
  wings: "wings",
  tail: "tail",
  engines: "engines",
  fuel: "fuel",
  gear: "gear",
  cargo: "cargo",
  clever: "clever",
};

/** Short captions for the part groups. */
export const GROUP_LABEL: Record<PartGroup, string> = {
  body: "Body",
  wings: "Wings",
  tail: "Tail",
  engines: "Engines",
  fuel: "Fuel",
  gear: "Wheels",
  cargo: "Cargo",
  clever: "Clever",
};

/** The verdict chip's picture and short caption. */
export const VERDICT_LOOK: Record<
  VerdictKind,
  { icon: IconName; caption: string; reason: string }
> = {
  ready: { icon: "ready", caption: "Ready to fly", reason: "" },
  "no-push": {
    icon: "engines",
    caption: "Needs an engine",
    reason: "Add an engine to fly",
  },
  "no-fuel": {
    icon: "fuel",
    caption: "Needs fuel",
    reason: "Needs fuel",
  },
  "needs-wing": {
    icon: "wings",
    caption: "Needs more wing",
    reason: "Wings help it lift off",
  },
  "too-heavy": {
    icon: "weight",
    caption: "Too heavy",
    reason: "Too heavy to lift off",
  },
  "nose-heavy": { icon: "nose-heavy", caption: "Nose heavy", reason: "" },
  "tail-heavy": { icon: "tail-heavy", caption: "Tail heavy", reason: "" },
  lopsided: { icon: "lopsided", caption: "Lopsided", reason: "" },
  "no-wheels": { icon: "gear", caption: "Needs wheels", reason: "" },
  "needs-cargo": {
    icon: "cargo",
    caption: "Needs cargo space",
    reason: "Needs cargo space",
  },
  "engine-backwards": {
    icon: "backwards",
    caption: "Engine backwards",
    reason: "",
  },
};
