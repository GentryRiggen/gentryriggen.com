import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { recapAloud } from "@/components/quiz/EndScreen";
import { noteAloud } from "@/components/quiz/KidHome";
import { keyAloud } from "@/components/quiz/boat/BoatKey";
import { roomAloud } from "@/components/quiz/boat/RoomCard";
import { ALL_ROOMS } from "@/components/quiz/boat/rooms";
import {
  aloud as lineAloud,
  boatSays,
  todayHere,
} from "@/components/quiz/boat/words";
import { levelsBoat, monthBoat, newBoat } from "@/e2e/support/boats";
import { askAbout, checked } from "@/functions/quiz/src/checkDunno";
import { leadFor } from "@/functions/quiz/src/leads";
import { CHEERS } from "@/lib/quiz/client/parentToday";
import type { Sheet } from "@/lib/quiz/boat/view";
import { ALL_PAGES, MUDDLES, QUESTIONS } from "@/lib/quiz/curriculum";
import type { Feedback } from "@/lib/quiz/round/machine";
import { aloud } from "@/scripts/quiz/voice/aloud";
import { boatTexts } from "@/scripts/quiz/voice/boat";
import { HIGHEST, spokenLines } from "@/scripts/quiz/voice/lines";
import { folderOf, VOICE_IDS, type VoiceId } from "../cast";
import { clipsFor, fileName, unpack, type ClipList } from "../clips";
import { clipKey, sentencesOf, wordsOf } from "../sentences";

// Something Dunno says was added or changed? Then record it, for nothing and
// on this computer, and commit what it makes:
const DO_THIS = "Run: node scripts/quiz/run.mjs voices --check";

const root = process.cwd();
const lines = spokenLines();
const listOf = (id: VoiceId) =>
  JSON.parse(
    readFileSync(join(root, `lib/quiz/voice/${id}.json`), "utf8")
  ) as ClipList;

const ALWAYS = { isTyped: false, isReading: false };
const TURNS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/** By the function and by the screens, with their own code. */
function putTogether(): string[] {
  const pages = Object.values(ALL_PAGES);
  const texts = [
    ...CHEERS.map(noteAloud),
    recapAloud({ known: [], later: [] }),
  ];
  pages.forEach((page, i) => {
    texts.push(recapAloud({ known: [page], later: pages.slice(i, i + 2) }));
    texts.push(
      ...TURNS.map((n) => leadFor("yes", "right", n, page.page, ALWAYS))
    );
  });
  for (const { hint, answer, lesson } of QUESTIONS) {
    const { open, openAgain, steps } = lesson;
    const said: [Feedback, string][] = [
      ["hint", hint],
      ["answer", answer],
      ["lesson", open],
      ["explain_again", openAgain],
      ...steps.flatMap((step): [Feedback, string][] => [
        ["hint", step.hint],
        ["step_answer", step.answer],
      ]),
    ];
    for (const [feedback, text] of said) {
      for (const verdict of [
        "wrong",
        "close",
        "dont_know",
        "unclear",
      ] as const) {
        for (const isReading of [false, true]) {
          for (const turn of TURNS) {
            const how = { isTyped: turn % 2 === 0, isReading };
            texts.push(leadFor(feedback, verdict, turn, text, how));
          }
        }
      }
    }
  }
  for (const muddle of MUDDLES) {
    const { questionId } = muddle;
    for (const at of ["claim", "then"] as const) {
      const { say, choices = [] } = askAbout(muddle, at);
      texts.push(say, ...choices.map(({ label }) => label));
      for (const verdict of ["right", "wrong", "dont_know"] as const) {
        for (const turn of TURNS) {
          const { lead } = checked({ questionId, at }, muddle, verdict, turn);
          if (lead) texts.push(lead);
        }
      }
    }
  }
  return [...texts, ...boatTexts(HIGHEST), ...onBoard()];
}

/** Some boats as the page really gets them, today and in every month. */
function onBoard(): string[] {
  // Theirs is made up. What is on a sheet comes from a real question.
  const [{ page, about }] = Object.values(ALL_PAGES);
  const real = (sheet?: Sheet) =>
    sheet && { ...sheet, about, ...(sheet.page && { page }) };
  const days = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 25, 12));
  return [new Date(), ...days].flatMap((now) =>
    [newBoat(), monthBoat(now), levelsBoat(now)].flatMap((boat) => {
      const today = todayHere(now);
      return [
        lineAloud(boatSays(boat, today)),
        keyAloud(boat),
        ...ALL_ROOMS.map((info) => {
          const room = boat.rooms[info.id];
          const [then, now] = [real(room.then), real(room.now)];
          return roomAloud(info, { ...room, then, now }, today, null);
        }),
      ];
    })
  );
}

describe.each(VOICE_IDS)("the %s's clips", (id) => {
  const { clips, often } = listOf(id);
  const folder = join(root, "public", folderOf(id));

  it("has one for every sentence there is to say", () => {
    const missing = lines
      .filter(({ key }) => !clips[key])
      .map(({ from, text }) => `${from}: ${text}`);
    // The first few are enough to know what was changed.
    const some = missing.slice(0, 10);
    expect([missing.length, some, DO_THIS]).toEqual([0, [], DO_THIS]);
  });

  it("has all of what is put together from parts, as it is really said", () => {
    const missing = Array.from(new Set(putTogether()))
      .filter((text) => !clipsFor(text, { clips, often }, id))
      .slice(0, 10);
    expect([missing, DO_THIS]).toEqual([[], DO_THIS]);
  });

  it("has the file of each, and no other", () => {
    const wanted = Object.entries(clips).map(([key, clip]) =>
      fileName(key, unpack(clip).take)
    );
    const there = existsSync(folder) ? readdirSync(folder) : [];
    const [has, needs] = [new Set(there), new Set(wanted)];
    const missing = wanted.filter((name) => !has.has(name));
    const extra = there.filter((name) => !needs.has(name));
    const unused = Object.keys(clips).length - lines.length;
    expect([missing.length, extra.length, unused, DO_THIS]).toEqual([
      0,
      0,
      0,
      DO_THIS,
    ]);
  });

  it("knows when each word starts", () => {
    for (const { key, text } of lines) {
      if (!clips[key]) continue;
      const { seconds, starts } = unpack(clips[key]);
      expect([text, starts.length]).toEqual([text, wordsOf(text).length]);
      expect(starts.at(-1)).toBeLessThan(seconds);
      expect(seconds).toBeLessThan(30);
    }
  });

  it("never says in the list what a clip says", () => {
    for (const [key, clip] of Object.entries(clips)) {
      expect(key).toMatch(/^[0-9a-z]{11}$/);
      expect(clip).toMatch(/^[0-9a-f]{5}(\.[0-9a-z]+)+$/);
    }
    expect(often.every((key) => clips[key])).toBe(true);
    expect(Object.keys(listOf(id)).sort()).toEqual(["clips", "often"]);
  });
});

it("has every sentence once, and nothing it can't read out", () => {
  expect(new Set(lines.map(({ key }) => key)).size).toBe(lines.length);
  for (const { key, text } of lines) {
    expect(sentencesOf(text)).toEqual([{ text, at: 0 }]);
    expect(clipKey(text)).toBe(key);
    expect(aloud(text)).toHaveLength(wordsOf(text).length);
  }
});
