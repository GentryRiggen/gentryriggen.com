/**
 * Every line to record (0.45.0): read by scripts/hardpoint-voices.mjs and
 * the test that checks each has its clip. Not for the game itself: it would
 * pull every line into the page.
 */

import { COMMANDER_VOICES } from "../commander/commanderLines";
import { type CommanderId, OPPONENTS } from "../commander/commanders";
import { isLeaderId, PEER_LINES } from "../commander/peerLines";
import { RIVAL_VOICES, type RivalTopic } from "../commander/rivalLines";
import { fillLine, STREAK } from "../commander/rivals";
import { RECOGNISED, TROPHY_SEEN } from "../commander/storyLines";
import { FACTION_IDS } from "../battle/factions";
import { DRILL_COUNT, drillCommander, drillTaunt } from "../drills/drills";
import { stagesOf } from "../drills/progress";
import { CAST } from "./cast";
import { clipFile, lineKey } from "./clips";
import { battleSpeech } from "./spoken";

export interface ScriptLine {
  id: CommanderId;
  text: string;
  key: string;
  /** Under public/. */
  file: string;
  voice: string;
  rate: number;
}

/**
 * Their openers about your last fight that can be recorded: the ones with no
 * card or number in them, and the streaks at `STREAK`, when they always
 * bring it up.
 */
function rivalOpeners(id: CommanderId): string[] {
  return (Object.keys(RIVAL_VOICES[id]) as RivalTopic[])
    .filter((topic) => topic !== "again")
    .flatMap((topic) => RIVAL_VOICES[id][topic])
    .map((line) => fillLine(line, { streak: STREAK }))
    .filter((line) => !line.includes("{"));
}

/** What they say on the title cards of training. */
function drillTaunts(id: CommanderId): string[] {
  return FACTION_IDS.flatMap((faction) =>
    Array.from({ length: DRILL_COUNT }, (_, i) => i)
      .filter((i) => drillCommander(i, faction) === id)
      .flatMap((i) => stagesOf(i).map((stage) => drillTaunt(i, faction, stage)))
  );
}

export function spokenLines(): ScriptLine[] {
  return OPPONENTS.flatMap(({ id }) => {
    const texts = [
      ...COMMANDER_VOICES[id].lines.intro,
      ...drillTaunts(id),
      ...rivalOpeners(id),
      ...(isLeaderId(id) ? PEER_LINES[id] : []),
      ...(RECOGNISED[id] ? [RECOGNISED[id].line] : []),
      TROPHY_SEEN[id],
      ...battleSpeech(id, 0),
      ...COMMANDER_VOICES[id].victory,
    ];
    return [...new Set(texts)].map((text) => {
      const key = lineKey(id, text);
      return { id, text, key, file: clipFile(id, key), ...CAST[id] };
    });
  });
}
