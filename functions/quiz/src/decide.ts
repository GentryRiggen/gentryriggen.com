import type { AnswerRecord, Concern } from "@/lib/quiz/api";
import {
  codeJudge,
  isNothingHeard,
  judgeTap,
} from "@/lib/quiz/judge/codeJudge";
import { hasWorry, isAnotherStory } from "@/lib/quiz/judge/anotherStory";
import { scoreReading } from "@/lib/quiz/judge/readAloud";
import { hasUpsetSounds, withoutSoundTags } from "@/lib/quiz/judge/soundTags";
import { askWithoutNames } from "@/lib/quiz/judge/prompt";
import type { Ask } from "@/lib/quiz/types";
import type { App, Family } from "./db";
import { codeOf } from "./log";
import { isLooped } from "./loops";
import { heardSay, type Current } from "./play";
import type { Sent } from "./reserve";
import { isSilent, loudness, samplesOf } from "./wav";
import { within } from "./within";

export type Decision = Pick<
  AnswerRecord,
  | "words"
  | "tapped"
  | "verdict"
  | "decidedBy"
  | "reason"
  | "tellGrownUp"
  | "reading"
  | "hearMs"
> & {
  concern: Concern | null;
  isClipKept: boolean;
  /** Said, and nothing was heard: a quiet voice, not a wrong answer. */
  isUnheard: boolean;
};

export const NOBODY: Decision = {
  words: null,
  tapped: null,
  verdict: "failed",
  decidedBy: "nobody",
  reason: null,
  tellGrownUp: false,
  concern: null,
  reading: null,
  hearMs: null,
  isClipKept: false,
  isUnheard: false,
};

/** Code first, then Claude. Tapped and pressed answers never get here. */
async function judgeWords(
  app: App,
  home: Family,
  ask: Ask,
  words: string,
  { wasHeard, isOwn }: { wasHeard: boolean; isOwn: boolean }
): Promise<Pick<Decision, "verdict" | "decidedBy" | "reason" | "tellGrownUp">> {
  let verdict = codeJudge(ask, words);
  // The transcriber got stuck, so this may not be what the child said, and only
  // "right" is believed. The words are kept as they came.
  const isStuck = wasHeard && isLooped(words);
  if (wasHeard && verdict !== "right" && isNothingHeard(words)) {
    verdict = "unclear";
  }
  if (verdict) {
    const isSure = verdict === "right" || verdict === "dont_know";
    return {
      verdict: isStuck && !isSure ? "unclear" : verdict,
      decidedBy: "code",
      reason: null,
      tellGrownUp: false,
    };
  }
  const kids = await home.kids.get();
  const names = kids.docs.map((doc) => doc.data().name);
  // Stuck or not, somebody has to see "he hits me, he hits me, he hits me".
  const judged = await app.services.judge(
    // A grown-up may have written a name in their own question.
    isOwn ? askWithoutNames(ask, names) : ask,
    words,
    names
  );
  if (isStuck && judged.verdict !== "right") {
    return {
      verdict: "unclear",
      decidedBy: "code",
      // It is about another verdict, unless it is about a worry.
      reason: judged.tellGrownUp ? judged.reason.toWellFormed() : null,
      tellGrownUp: judged.tellGrownUp,
    };
  }
  return {
    verdict: judged.verdict,
    decidedBy: "claude",
    reason: judged.reason.toWellFormed(),
    tellGrownUp: judged.tellGrownUp,
  };
}

/** What an answer comes to. A machine that fails is an answer too: "failed". */
export async function decide(
  app: App,
  home: Family,
  sent: Sent,
  was: Current,
  /** null: a recording that mustn't be kept. */
  clipPath: string | null
): Promise<Decision> {
  const { given } = sent;
  const ask: Ask = { ...was.ask, say: heardSay(was, sent.wording) };
  if (given.by === "no_mic") return { ...NOBODY, verdict: "no_mic" };
  if (given.by === "dont_know") {
    return { ...NOBODY, verdict: "dont_know", decidedBy: "code" };
  }
  if (given.by === "tapped") {
    const isIt = ({ id }: { id: string }) => id === given.choiceId;
    const { label } = was.ask.choices!.find(isIt)!;
    const verdict = judgeTap(ask, label);
    return { ...NOBODY, tapped: label, verdict, decidedBy: "code" };
  }

  const deadline = Date.now() + app.deadlineMs;
  const left = () => Math.max(0, deadline - Date.now());
  const failed = (event: string) => (error: unknown) => {
    app.log("ERROR", { event, code: codeOf(error), answerId: sent.answerId });
    return null;
  };

  let keeping: Promise<true | null> = Promise.resolve(null);
  let words: string | null;
  let hearMs: number | null = null;
  if (given.by === "said") {
    if (clipPath !== null) {
      keeping = app.clips
        .save(clipPath, given.wav)
        .then(() => true as const)
        .catch(failed("clip-not-saved"));
    }
    const began = Date.now();
    words = await within(left(), app.services.transcribe(given.wav)).catch(
      failed("transcribe-failed")
    );
    hearMs = Date.now() - began;
    const sound = samplesOf(given.wav);
    if (words === "" && isSilent(sound)) {
      // To see from real rounds whether the level is right.
      const level = loudness(sound);
      app.log("INFO", {
        event: "clip-silent",
        answerId: sent.answerId,
        level,
      });
    }
  } else {
    words = given.words;
  }
  // The database takes no half characters, and would refuse them every time.
  words = words && words.toWellFormed();
  const judged =
    words === null
      ? null
      : await within(
          left(),
          judgeWords(app, home, ask, words, {
            wasHeard: given.by === "said",
            isOwn: was.item.own !== undefined,
          })
        ).catch(failed("judge-failed"));
  const isClipKept = (await keeping) === true;

  const { expected, passage = "" } = ask;
  const spoken = withoutSoundTags(words ?? "");
  const reading =
    expected.kind === "readAloud" && words !== null
      ? scoreReading(passage, spoken, expected.targets)
      : null;
  let concern: Concern | null = null;
  if (!judged) {
    // Something was said, and nobody knows what.
    if (words?.trim() || isClipKept) concern = "not_judged";
  } else if (judged.tellGrownUp) {
    concern = "grown_up";
  } else if (hasUpsetSounds(words!)) {
    concern = "sounds_upset";
  } else if (
    reading &&
    // "I don't know, I'm scared" is no wrong answer, and still a worry.
    (hasWorry(passage, spoken) ||
      (judged.verdict !== "dont_know" && isAnotherStory(passage, spoken)))
  ) {
    concern = "not_the_passage";
  }
  return {
    ...NOBODY,
    ...judged,
    words,
    concern,
    hearMs,
    reading: reading && { matched: reading.matched, total: reading.total },
    isClipKept,
    isUnheard:
      given.by === "said" &&
      judged?.verdict === "unclear" &&
      isNothingHeard(words!),
  };
}
