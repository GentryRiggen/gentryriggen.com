/** What moves at each show, for its own rules to change and the picture to
 *  read. All plain numbers. */

export interface Placed {
  x: number;
  y: number;
  z: number;
}

/** The fair itself. */
export interface PlaceShow {
  kind: "place";
  /** How far round the carousel is (radians). */
  turn: number;
  /** The striker's puck: 0 the foot, 1 the bell. */
  puck: number;
  puckV: number;
  /** Seconds since somebody pulled the plug, or -1. */
  dark: number;
}

/** 1: rings that turn, and horses. */
export interface RingsShow {
  kind: "rings";
  turns: [number, number, number];
  /** Seconds since they got off, or -1. */
  off: number;
}

/** 2: from above. */
export interface DodgeShow {
  kind: "dodge";
  isOpen: boolean;
  /** Who has the flag: -1 she has, else which of them. */
  holder: number;
}

/** 3: the wheel from the side. */
export interface WheelShow {
  kind: "wheel";
  x: number;
  y: number;
  turn: number;
  spin: number;
  /** Which cabin the flag is on. */
  flagOn: number;
  /** Which way off its feet: 0 on them, 1 rolling, 2 at rest. */
  stage: 0 | 1 | 2;
  stageT: number;
  /** Which cabin she stands on, or -1. */
  on: number;
  /** How high she is: a floor over her head is no floor. */
  her: number;
}

/** 4: the house. */
export interface GhostShow {
  kind: "ghosts";
  /** Seconds since the sheet came down on her, or -1. */
  sheeted: number;
  /** Seconds since anybody shouted boo. */
  boo: number;
}

/** 5: inside the machine. */
export interface ClawShow {
  kind: "claw";
  x: number;
  y: number;
  z: number;
  /** 0 shut, 1 wide open. */
  open: number;
  swing: number;
  doing: "look" | "down" | "up" | "carry" | "back" | "rest";
  t: number;
  /** What it has: nothing, her, or which prize. */
  has: "none" | "her" | number;
  tries: number;
  /** Where on the floor it is after. */
  mark: Placed;
  isMarked: boolean;
  /** 0 to 1: how pleased the one with the coins is. */
  glee: number;
  isOut: boolean;
}

/** 6: a line of track with bits missing. */
export interface CoasterShow {
  kind: "coaster";
  /** How far the gnomes have got (x). */
  built: number;
  her: number;
  pitch: number;
  /** Seconds since she left the last of it, or -1. */
  flying: number;
  /** Where she has been, newest first: x, y, pitch. */
  trail: number[];
}

export type Show =
  | PlaceShow
  | RingsShow
  | DodgeShow
  | WheelShow
  | GhostShow
  | ClawShow
  | CoasterShow;
