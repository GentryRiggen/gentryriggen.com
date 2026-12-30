"use client";

import type { ReactNode } from "react";
import { MAX_FOCUS, type ParentKid } from "@/lib/quiz/api";
import type { GrownBoat, Mark } from "@/lib/quiz/boat/view";
import {
  AT_HOME,
  chipsOf,
  hasPast,
  latelyWords,
  markWords,
} from "@/lib/quiz/client/parentBoat";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  LEVELS,
  levelWords,
  SKILL_IDS,
  SKILL_NAMES,
  SUBJECTS,
} from "@/lib/quiz/client/parentWords";
import { inkOf } from "@/lib/quiz/inks";
import type { Level, SkillId, Subject } from "@/lib/quiz/types";
import Boat from "../boat/Boat";
import { TickIcon } from "../icons";
import { DISPLAY } from "../look";
import { toggled, WorkingOn, WorkOn } from "./KidSkills";
import { LINE, NAME, NEEDS, SETTLED, SOFT } from "./look";
import { ErrorLine, Fold } from "./ui";
import Naps, { nappingIn } from "./Naps";
import { useFocus } from "./useFocus";

interface KidBoatProps {
  api: ParentApi;
  kid: ParentKid;
  boat: GrownBoat;
  onChanged: () => Promise<void>;
}

/** What a child sees of what they know, and what it says to a grown-up. */
export default function KidBoat({ api, kid, boat, onChanged }: KidBoatProps) {
  const { focus, trouble, save } = useFocus(api, kid, onChanged);
  const { sees, skills, help, flying } = boat;
  const naps = nappingIn(boat);
  const work = (skill: SkillId) => {
    if (kid.levels[skill] === null) return null;
    const isOn = focus.includes(skill);
    const none = skills[skill].isEmpty && (
      <span
        className={`block max-w-36 text-right text-sm leading-tight ${SOFT}`}
      >
        No questions yet at this level
      </span>
    );
    // Pressed before, it can still be let go of.
    if (none && !isOn) return none;
    return (
      <span className="flex flex-col items-end gap-1">
        <WorkOn
          skill={skill}
          isOn={isOn}
          isFull={focus.length >= MAX_FOCUS}
          onToggle={() => void save(toggled(focus, skill))}
        />
        {none}
      </span>
    );
  };
  return (
    <div className="space-y-5">
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section>
          <h4 className={`${NAME} mb-3 font-bold`}>
            What {kid.name} sees, with levels
          </h4>
          <div data-ink={inkOf(kid.color)} className="mx-auto max-w-md">
            <Boat
              boat={sees}
              isWide={false}
              chips={chipsOf(kid.levels)}
              label={`The boat of ${kid.name}`}
              className="w-full"
            />
          </div>
          <p className={`mt-3 text-sm ${SOFT}`}>
            <b>1</b> is grade 1, and <b>1+</b> the harder half of it. Colored
            in: right on two different days. Pink: told Dunno where he went
            wrong. How high they climb on the ledges is only on their iPad.
          </p>
        </section>
        <div className="space-y-6">
          {trouble && <ErrorLine>{trouble}</ErrorLine>}
          <WorkingOn focus={focus} />
          <Named title="Where help is needed" look={NEEDS}>
            {help.map((id) => (
              <Skill key={id} id={id} end={work(id)}>
                <p>{latelyWords(skills[id])}</p>
                {skills[id].stumps.length > 0 && (
                  <p className={SOFT}>
                    Stumped by: {skills[id].stumps.join("; ")}.
                  </p>
                )}
                <p>
                  <span className="font-semibold">At home: </span>
                  {AT_HOME[id]}
                </p>
              </Skill>
            ))}
            {help.length === 0 && (
              <p className={SOFT}>
                {hasPast(boat)
                  ? "Nothing stands out right now."
                  : "This fills in after the first few rounds you approve."}
              </p>
            )}
          </Named>
          {flying.length > 0 && (
            <Named title="Flying" look={SETTLED}>
              {flying.map((id) => (
                <Skill key={id} id={id}>
                  <p>
                    {latelyWords(skills[id])}
                    {skills[id].told.is === "yes" &&
                      " Told Dunno where he went wrong, too."}
                  </p>
                </Skill>
              ))}
            </Named>
          )}
          {naps.length > 0 && (
            <Named title="Resting" look={SETTLED}>
              <Naps
                api={api}
                kidId={kid.id}
                naps={naps}
                onChanged={onChanged}
              />
            </Named>
          )}
        </div>
      </div>
      <div className={`border-t pt-2 ${LINE}`}>
        <Fold head={<span className="font-bold">Every skill</span>}>
          <EverySkill boat={boat} work={work} />
        </Fold>
      </div>
    </div>
  );
}

function Named({
  title,
  look,
  children,
}: {
  title: string;
  look: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h4
        className={`${DISPLAY} inline-block rounded-full px-3.5 py-1 font-bold ${look}`}
      >
        {title}
      </h4>
      {children}
    </section>
  );
}

function Skill({
  id,
  end,
  children,
}: {
  id: SkillId;
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={`space-y-1 border-b pb-4 last:border-b-0 last:pb-0 ${LINE}`}
    >
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h5 className="font-bold">{SKILL_NAMES[id].name}</h5>
        {end}
      </div>
      {children}
    </div>
  );
}

const COLUMNS =
  "lg:grid lg:grid-cols-[1.5fr_1.35fr_1fr_1.2fr_1.1fr_9.5rem] lg:items-center lg:gap-4";
const MARKS = [
  ["got", "Right once"],
  ["still", "Right again"],
  ["told", "Explained it"],
] as const;

function EverySkill({
  boat: { skills },
  work,
}: {
  boat: GrownBoat;
  work: (skill: SkillId) => ReactNode;
}) {
  return (
    <div className="space-y-4">
      <p className={`text-sm ${SOFT}`}>
        The first day of each, in rounds you have approved. &ldquo;Right
        again&rdquo; is on another day. &ldquo;Explained it&rdquo; is telling
        Dunno where he went wrong. &ldquo;Yes&rdquo; is from a round too old to
        know the day of.
      </p>
      <div
        aria-hidden="true"
        className={`hidden text-sm font-semibold ${SOFT} ${COLUMNS}`}
      >
        <span>Skill</span>
        <span>Level</span>
        {MARKS.map(([key, name]) => (
          <span key={key}>{name}</span>
        ))}
      </div>
      {(Object.keys(SUBJECTS) as Subject[]).map((subject) => (
        <section key={subject}>
          <h5 className="font-bold">{SUBJECTS[subject]}</h5>
          <ul>
            {SKILL_IDS.filter((id) => SKILL_NAMES[id].subject === subject).map(
              (id) => (
                <li
                  key={id}
                  className={`flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 border-b py-2.5 last:border-b-0 lg:py-1 ${LINE} ${COLUMNS}`}
                >
                  <span className="min-w-0 flex-1 leading-tight font-medium">
                    {SKILL_NAMES[id].name}
                  </span>
                  <span className="lg:order-last lg:justify-self-end">
                    {work(id)}
                  </span>
                  <span className="w-full lg:w-auto">
                    <LevelSteps level={skills[id].level} />
                  </span>
                  {MARKS.map(([key, name]) => (
                    <Marked key={key} name={name} mark={skills[id][key]} />
                  ))}
                </li>
              )
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

const HEIGHTS = ["h-1.5", "h-2", "h-2.5", "h-3.5", "h-4.5", "h-5.5"];

/** Six steps, and how far up they are. */
function LevelSteps({ level }: { level: Level | null }) {
  if (level === null) return <span className={SOFT}>Left out</span>;
  return (
    <span className="flex items-center gap-2.5 text-[0.95rem]">
      <span aria-hidden="true" className="flex items-end gap-0.5">
        {LEVELS.map((step, i) => (
          <span
            key={step}
            className={`w-1.5 rounded-xs ${HEIGHTS[i]} ${
              step <= level
                ? "bg-[#0c7a6e] dark:bg-[#7fd6c6]"
                : "bg-dunno-ink/15 dark:bg-white/20"
            }`}
          />
        ))}
      </span>
      {levelWords(level)}
    </span>
  );
}

function Marked({ name, mark }: { name: string; mark: Mark }) {
  const isDone = mark.is === "yes";
  return (
    <span className="min-w-0 flex-1 basis-[28%] self-start text-[0.95rem] lg:self-center">
      <span className={`block text-sm leading-tight ${SOFT} lg:sr-only`}>
        {name}
        <span className="sr-only">: </span>
      </span>
      <span
        className={`inline-flex items-center gap-1.5 ${isDone ? "" : SOFT}`}
      >
        {isDone && (
          <TickIcon className="size-4 shrink-0 text-[#0c7a6e] dark:text-[#7fd6c6]" />
        )}
        {markWords(mark)}
      </span>
    </span>
  );
}
