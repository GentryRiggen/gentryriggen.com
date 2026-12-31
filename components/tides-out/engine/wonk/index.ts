import type { WonkId } from "@/lib/tides-out/wonk";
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
import type { MakeWonk } from "./types";

export const WONK_VIEWS: Readonly<Record<WonkId, MakeWonk>> = {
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
