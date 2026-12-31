import type { WonkId } from "@/lib/tides-out/wonk";
import { about, type Effect } from "../kit";
import { ball } from "./ball";
import { balloon } from "./balloon";
import { carpet } from "./carpet";
import { carrot } from "./carrot";
import { gnomes } from "./gnomes";
import { legs } from "./legs";
import { long } from "./long";
import { magnet } from "./magnet";
import { pogo } from "./pogo";
import { snail } from "./snail";
import type { WonkVoice } from "./types";

export const WONK_VOICES: Readonly<Record<WonkId, WonkVoice>> = {
  legs,
  snail,
  gnomes,
  magnet,
  carrot,
  ball,
  long,
  carpet,
  balloon,
  pogo,
};

/** A slide whistle and a poof: up when it starts, down when it is over. */
const ON: Effect = (k) => {
  k.crowd(0, 0.4, 500, 1500, 0.3);
  k.bend(
    0.02,
    0.5,
    (x) => about(380, 0.01) * (1 + 1.9 * x * x) * (1 + 0.03 * Math.sin(x * 70)),
    0.2
  );
  k.ring(0.5, 0.35, 1320, 0.09);
};
const OFF: Effect = (k) => {
  k.crowd(0, 0.4, 1500, 450, 0.3);
  k.bend(
    0.02,
    0.5,
    (x) => 1050 * (1 - 0.68 * x) * (1 + 0.03 * Math.sin(x * 60)),
    0.2
  );
  k.low(0.45, 0.2, 420, 0.4);
};

export const wonkEffect = (id: WonkId, what: string): Effect | undefined =>
  WONK_VOICES[id].sounds[what] ??
  (what === "on" ? ON : what === "off" ? OFF : undefined);
export const wonkGap = (id: WonkId, what: string): number =>
  WONK_VOICES[id].gaps?.[what] ?? 0.05;
