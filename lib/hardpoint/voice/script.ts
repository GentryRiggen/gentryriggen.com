/**
 * Every line to record (0.45.0), and how to say it (0.58.0): read by
 * scripts/hardpoint-voices.mjs and the test that checks each has its clip.
 * Not for the game itself: it would pull every line into the page.
 */

import { COMMANDER_VOICES } from "../commander/commanderLines";
import { type CommanderId, leaderOf, OPPONENTS } from "../commander/commanders";
import { defeatSpeeches, speechOf } from "../commander/chatter";
import { LEADER_PITCH } from "../commander/leaderPitch";
import { isLeaderId, PEER_LINES } from "../commander/peerLines";
import { RIVAL_VOICES, type RivalTopic } from "../commander/rivalLines";
import { fillLine, STREAK } from "../commander/rivals";
import { RECOGNISED } from "../commander/storyLines";
import { FACTION_IDS } from "../battle/factions";
import { DRILL_COUNT, drillCommander, drillTaunt } from "../drills/drills";
import { DRILL_LINES } from "../drills/leaderLines";
import { stagesOf } from "../drills/progress";
import { upgradeLines } from "../tree/leaderLines";
import { CAST, type CastVoice, type SpeakerId } from "./cast";
import { clipFile, lineKey } from "./clips";
import { DIRECTION, MOOD, type Mood } from "./direction";
import { SPOKEN_TRIGGERS } from "./spoken";
import { NARRATOR_LINES } from "../walker/origin";
import { REBUILT_SAID } from "../walker/stages";

export interface ScriptLine extends CastVoice {
  id: SpeakerId;
  text: string;
  key: string;
  /** Under public/. */
  file: string;
  /** The direction as a paragraph, and as a few words. */
  scene: string;
  style: string;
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

/** What a leader says to their own side, off the battlefield (0.58.0). */
function leaderTalk(id: CommanderId): string[] {
  return FACTION_IDS.filter((faction) => leaderOf(faction).id === id).flatMap(
    (faction) => [
      LEADER_PITCH[faction].pitch,
      LEADER_PITCH[faction].recruit,
      ...DRILL_LINES[faction].before,
      DRILL_LINES[faction].graduated,
      ...upgradeLines(faction),
    ]
  );
}

function partOf(id: CommanderId): [Mood, readonly string[]][] {
  const { lines, victory } = COMMANDER_VOICES[id];
  const known = RECOGNISED[id];
  return [
    ["intro", [...lines.intro, ...drillTaunts(id)]],
    ["rematch", rivalOpeners(id)],
    ["rematch", isLeaderId(id) ? PEER_LINES[id] : []],
    ["memory", known ? [known.line] : []],
    ...SPOKEN_TRIGGERS.map((trigger): [Mood, readonly string[]] => [
      trigger,
      lines[trigger],
    ]),
    ["defeat", defeatSpeeches(id).map((_, i) => speechOf(id, i))],
    ["victory", victory],
    ["ally", leaderTalk(id)],
  ];
}

export function spokenLines(): ScriptLine[] {
  const speakers: SpeakerId[] = [
    ...OPPONENTS.map(({ id }) => id),
    "narrator",
    "farmer",
  ];
  return speakers.flatMap((id) => {
    const moods = new Map<string, Mood>();
    const parts: [Mood, readonly string[]][] =
      id === "narrator"
        ? [["story", NARRATOR_LINES]]
        : id === "farmer"
          ? [["found", Object.values(REBUILT_SAID)]]
          : partOf(id);
    for (const [mood, texts] of parts) {
      for (const text of texts) if (!moods.has(text)) moods.set(text, mood);
    }
    return [...moods].map(([text, mood]) => {
      const key = lineKey(id, text);
      return {
        id,
        text,
        key,
        file: clipFile(id, key),
        scene: `${DIRECTION[id].character} ${MOOD[mood].scene}`,
        style: `${DIRECTION[id].style}, ${MOOD[mood].style}`,
        ...CAST[id],
      };
    });
  });
}
