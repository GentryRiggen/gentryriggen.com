"use client";

import { useState, type FormEvent } from "react";
import { KID_COLORS } from "@/lib/quiz/api";
import { SAFE_BOTTOM } from "@/lib/game-kit/safeArea";
import type { KidFields } from "@/lib/quiz/client/parentApi";
import type { SkillHistory } from "@/lib/quiz/client/parentReview";
import {
  gradeOf,
  LEVELS,
  levelWords,
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
  subjectWords,
} from "@/lib/quiz/client/parentWords";
import { INK_NAMES } from "@/lib/quiz/inks";
import type {
  Level,
  Levels,
  Question,
  SkillId,
  Subject,
} from "@/lib/quiz/types";
import { TickIcon } from "../icons";
import {
  FIELD,
  LINE,
  MAIN_BUTTON,
  NEEDS,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { LatelyMarks, MarkKey } from "./Mark";
import { ErrorLine, Fold } from "./ui";

interface KidFormProps {
  start: KidFields;
  isNew: boolean;
  /** The function moves levels by itself. An older one doesn't. */
  isMoving?: boolean;
  /** null until they are here: then nothing is said about them. */
  questions: Question[] | null;
  /** How each skill has gone, to choose its level by. */
  history: SkillHistory;
  isBusy: boolean;
  trouble: string | null;
  /** `opened`: as it was when they began, to tell what they changed. */
  onSave: (fields: KidFields, opened: KidFields) => void;
  onCancel: () => void;
}

export const allAt = (level: Level): Levels =>
  Object.fromEntries(SKILL_IDS.map((skill) => [skill, level])) as Levels;

/** A round takes a skill's questions from the whole grade. */
const countFor = (
  questions: Question[],
  skill: SkillId,
  level: Level | null
): number =>
  level === null
    ? 0
    : questions.filter(
        (one) => one.skill === skill && gradeOf(one.level) === gradeOf(level)
      ).length;

/** Fewer than this can't fill a round, and the grown-up is told. */
const ENOUGH = 5;

export default function KidForm({
  start,
  isNew,
  isMoving = false,
  questions,
  history,
  isBusy,
  trouble,
  onSave,
  onCancel,
}: KidFormProps) {
  // It may be loaded again under their hands, and none of that is theirs.
  const [opened] = useState(start);
  const [name, setName] = useState(start.name);
  const [color, setColor] = useState(start.color);
  const [levels, setLevels] = useState(start.levels);

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) {
      onSave({ name: name.trim(), color, levels }, opened);
    }
  };
  const total =
    questions &&
    SKILL_IDS.reduce(
      (n, skill) => n + countFor(questions, skill, levels[skill]),
      0
    );

  return (
    <form onSubmit={save} className="space-y-5">
      <label className="block space-y-1">
        <span className="font-semibold">Name</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={30}
          required
          autoComplete="off"
          className={FIELD}
        />
        <span className={`block text-sm ${SOFT}`}>
          The iPad says it out loud. It is never sent to Claude.
        </span>
      </label>

      <fieldset>
        <legend className="font-semibold">Color</legend>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {KID_COLORS.map((one) => (
            <label
              key={one}
              className="rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="color"
                className="peer sr-only"
                checked={color === one}
                onChange={() => setColor(one)}
                aria-label={INK_NAMES[one]}
              />
              <span
                data-ink={one}
                className="flex size-11 items-center justify-center rounded-full bg-dunno-body text-transparent peer-checked:text-dunno-on"
              >
                <TickIcon className="size-6" />
              </span>
            </label>
          ))}
        </div>
        <span className={`mt-2 block text-sm ${SOFT}`}>
          The ink Dunno lives in for them. They can pick another themselves.
        </span>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-semibold">What to ask them</legend>
        <p className={`text-[0.95rem] ${SOFT}`}>
          Each skill has its own level, so they can be ahead in one and behind
          in another.
          {isMoving &&
            " Levels move a step at a time as you approve rounds. What you set here always wins, and won’t go down for two weeks."}
        </p>
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <span className="w-full text-[0.95rem] sm:w-auto">
            Set them all to
          </span>
          {([1, 3, 5] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setLevels(allAt(level))}
              className={`${SIDE_BUTTON} px-4!`}
            >
              Grade {gradeOf(level)}
            </button>
          ))}
        </div>
        {total !== null && total < ENOUGH && (
          <p role="status" className={`rounded-xl px-3.5 py-2.5 ${NEEDS}`}>
            {total === 0
              ? "Dunno has no questions for this yet, so no round can start."
              : `Dunno only has ${total === 1 ? "1 question" : `${total} questions`} for this so far, so rounds will be short.`}
          </p>
        )}
        {Object.keys(history).length > 0 && (
          <MarkKey>Their latest answers are under each skill:</MarkKey>
        )}
        {(Object.keys(SUBJECTS) as Subject[]).map((subject) => (
          <div key={subject} className={`border-t pt-3 ${LINE}`}>
            <Fold
              head={
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{SUBJECTS[subject]}</span>
                  <span className={`text-[0.95rem] ${SOFT}`}>
                    {subjectWords(levels, subject)}
                  </span>
                </span>
              }
            >
              <div className="grid gap-3 pt-2 pb-1">
                {SKILL_IDS.filter(
                  (skill) => SKILL_NAMES[skill].subject === subject
                ).map((skill) => (
                  <label
                    key={skill}
                    className="flex items-center justify-between gap-3 text-[0.95rem]"
                  >
                    <span>
                      {SKILL_NAMES[skill].name}
                      {questions &&
                        total !== 0 &&
                        levels[skill] !== null &&
                        countFor(questions, skill, levels[skill]) === 0 && (
                          <span className={`block text-sm ${SOFT}`}>
                            No questions yet
                          </span>
                        )}
                      {history[skill] && (
                        <span className="mt-1 block">
                          <LatelyMarks
                            results={history[skill]}
                            className="size-4"
                          />
                        </span>
                      )}
                    </span>
                    <select
                      value={levels[skill] ?? ""}
                      onChange={({ target }) =>
                        setLevels({
                          ...levels,
                          [skill]: target.value
                            ? (Number(target.value) as Level)
                            : null,
                        })
                      }
                      className={`${FIELD} w-44! shrink-0`}
                    >
                      {LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {levelWords(level)}
                        </option>
                      ))}
                      <option value="">Leave it out</option>
                    </select>
                  </label>
                ))}
              </div>
            </Fold>
          </div>
        ))}
      </fieldset>

      {/* Always in reach, however many skills are open above it. */}
      <div
        className={`sticky bottom-0 -mx-4 space-y-2 border-t bg-dunno-page px-4 pt-3 sm:-mx-5 sm:px-5 dark:bg-[#162a32] ${LINE} ${SAFE_BOTTOM}`}
      >
        {trouble && <ErrorLine>{trouble}</ErrorLine>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={isBusy} className={MAIN_BUTTON}>
            {isBusy ? "Saving…" : isNew ? "Add them" : "Save"}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className={TEXT_BUTTON}
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}
