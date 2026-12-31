import { CAR_IDS } from "../cars";
import { SHOP_LINES } from "../custom";
import { SECRETS } from "../garage";
import { JOB_IDS, SEA_IDS, SECRET_IDS } from "../ids";
import { JOB_WORDS, jobOf, kindOf } from "../jobs";
import { CARS } from "../looks";
import { SURPRISES } from "../openplay";
import { SEAS } from "../seas";
import {
  carWords,
  foundWords,
  HORN_WORDS,
  jobWords,
  LESSONS,
  seaWords,
  STUNT_WORDS,
  SURPRISE_WORDS,
  TREASURE_HOME,
} from "../words";
import { FAR_LINES } from "../far/words";
import { FLAGS_TO_OPEN, LAND_LINES, LANDS } from "../lands";
import { prizeWords } from "../lands/prizes";
import { TITANIC_LINES } from "../titanic/parts";
import { WONK_IDS, WONKS } from "../wonk";
import { BACK_AGAIN, JOB_END, REMARKS } from "./remarks";

/**
 * Every line the narrator says, whole. A line that isn't here (or was changed
 * and not recorded again) is only written: clips.test.ts minds that.
 */
export function everyLine(): string[] {
  const lines = [
    ...LESSONS,
    HORN_WORDS,
    TREASURE_HOME,
    STUNT_WORDS,
    ...CAR_IDS.map((id) => carWords(CARS[id])),
    ...JOB_IDS.flatMap((id) =>
      jobWords(jobOf(id).name, JOB_WORDS[kindOf(id)].what)
    ),
    ...SEA_IDS.map((id) => seaWords(SEAS[id])),
    ...SEA_IDS.flatMap((id) => SEAS[id].secrets.map((h) => h.clue)),
    ...SECRET_IDS.flatMap((id) => [
      foundWords(SECRETS[id].fact),
      `${SECRETS[id].name}. ${SECRETS[id].fact}`,
    ]),
    ...SURPRISES.map((id) => SURPRISE_WORDS[id].join(" ")),
    ...Object.values(SHOP_LINES),
    ...TITANIC_LINES,
    ...LAND_LINES,
    ...LANDS.map((l) => prizeWords(l.name, true)),
    // Two of them are awake from the start.
    ...LANDS.filter((l) => FLAGS_TO_OPEN[l.id] > 0).map((l) =>
      prizeWords(l.name, false)
    ),
    ...FAR_LINES,
    ...WONK_IDS.flatMap((id) => [
      WONKS[id].name,
      ...WONKS[id].on,
      ...WONKS[id].off,
    ]),
    ...Object.values(REMARKS).flat(),
    ...Object.values(BACK_AGAIN).flat(),
    ...Object.values(JOB_END).flat(),
  ];
  return [...new Set(lines)];
}
