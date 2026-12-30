import type { ReactNode } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Recap } from "@/lib/quiz/api";
import { COMEBACKS, TRICKY_GOT } from "@/lib/quiz/comeback";
import type { Doodle } from "@/lib/quiz/doodles";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { GoIcon, SpeakerIcon } from "./icons";
import { GoButton, QuietButton } from "./ink/Buttons";
import Drawing from "./ink/Drawing";
import Drawn from "./ink/Drawn";
import { Floor } from "./ink/Scenery";
import { DISPLAY, EDGES, FLOOR, HAND, READING, shown, SLAB } from "./look";
import { useStray } from "./useStray";

const NONE_YET = {
  title: "You dug into some tricky ones",
  detail:
    "That’s where the good stuff starts. Nothing is dry yet, so we’ll have another look.",
};
const GROWN_UP = "Your grown-up can hear all of it.";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** As many of those are said. The others only have it written under them. */
const MOST_BACK = 2;

/** The harder one first, then what went better than the last time. */
const backFirst = (known: Recap["known"]) => [
  ...known.filter(({ isTricky }) => isTricky),
  ...known.filter(({ back, isTricky }) => back && !isTricky),
  ...known.filter(({ back, isTricky }) => !back && !isTricky),
];

/** All that is on the screen, for those who can't read it. */
export function recapAloud({ known, later }: Recap): string {
  const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);
  return [
    ...(known.length > 0
      ? [
          "Today you taught me.",
          ...backFirst(known).flatMap(({ page, back }, i) => [
            sentence(page),
            ...(back && i < MOST_BACK ? [COMEBACKS[back]] : []),
          ]),
        ]
      : [`${NONE_YET.title}.`, NONE_YET.detail]),
    ...(later.length > 0
      ? [
          "We’ll come back to these.",
          ...later.map(({ about }) => sentence(capital(about))),
        ]
      : []),
    GROWN_UP,
  ].join(" ");
}

export const restWords = (title: string) => `More of ${title}`;

interface EndScreenProps {
  recap: Recap;
  isBusy: boolean;
  onAnother: () => void;
  /** A grown-up's set that this was the first part of, and the rest of it. */
  rest?: { title: string; onPick: () => void };
  onHear: () => void;
  /** Enough for now. */
  onLeave: () => void;
  /** What went wrong, if something did. */
  children?: ReactNode;
}

/** What a round comes to: a page of what they taught him, and what is drying. */
export default function EndScreen({
  recap: { known, later },
  isBusy,
  onAnother,
  rest,
  onHear,
  onLeave,
  children,
}: EndScreenProps) {
  // The rest of a set turns up a little later, and moves what is there.
  const isStray = useStray(rest?.title);
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
    >
      <div
        className={`mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 pt-3 sm:pt-6 dunno-wide:flex-row dunno-wide:gap-12 dunno-wide:pt-2 ${EDGES}`}
      >
        <section className="dunno-rise relative isolate shrink-0 py-6 pr-5 pl-12 text-dunno-ink sm:py-8 sm:pr-9 sm:pl-20 dunno-wide:mb-5 dunno-wide:flex-[1.25] dunno-wide:shrink dunno-wide:py-6 dunno-low:dunno-wide:py-4">
          <Drawn fill="fill-dunno-page" corner={18} />
          <Rings />
          <div className="flex items-center justify-between gap-3">
            <Heading
              className={`${DISPLAY} text-3xl leading-tight font-extrabold sm:text-[2.8rem] dunno-wide:text-[2.3rem]`}
            >
              {known.length > 0 ? "Today you taught me" : NONE_YET.title}
            </Heading>
            <QuietButton
              onClick={onHear}
              aria-label="Hear it again"
              className="size-16 shrink-0 px-0!"
            >
              <SpeakerIcon className="size-8" />
            </QuietButton>
          </div>
          {known.length === 0 && (
            <p className={`${HAND} mt-4 text-2xl leading-snug sm:text-4xl`}>
              {NONE_YET.detail}
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-3 sm:mt-5 sm:gap-4 dunno-wide:gap-2.5">
            {backFirst(known).map(({ page, doodle, back, isTricky }, i) => (
              <li key={i} className="flex items-center gap-4 sm:gap-7">
                {back && back !== "still" && (
                  <span className="-mr-3 hidden shrink-0 items-center gap-1 sm:flex">
                    <Drawing
                      of={doodle}
                      as="drying"
                      pen={6.5}
                      className="w-9 sm:w-11"
                    />
                    <GoIcon className="size-5 sm:size-6" />
                  </span>
                )}
                <Drawing
                  of={doodle}
                  pen={5.5}
                  className="w-12 shrink-0 sm:w-17 dunno-wide:w-15 dunno-low:dunno-wide:w-11"
                />
                <span
                  className={`${HAND} text-[1.45rem] leading-tight sm:text-[2rem] dunno-wide:text-[1.75rem] dunno-low:dunno-wide:text-[1.5rem]`}
                >
                  {shown(page)}
                  {(back || isTricky) && (
                    <span
                      className={`${READING} mt-1 block text-base leading-snug text-dunno-soft sm:text-lg`}
                    >
                      {shown(back ? COMEBACKS[back] : TRICKY_GOT)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-1 flex-col gap-4 text-dunno-line dunno-wide:gap-3 dunno-wide:pt-3">
          {later.length > 0 && (
            <>
              <h2
                className={`${DISPLAY} text-2xl font-extrabold sm:text-[2rem]`}
              >
                We&rsquo;ll come back to
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 dunno-wide:grid-cols-1 dunno-wide:gap-2">
                {later.map(({ about, doodle }, i) => (
                  <Drying key={i} doodle={doodle}>
                    {capital(shown(about))}
                  </Drying>
                ))}
              </ul>
            </>
          )}
          <div
            className={`mt-auto flex items-end gap-5 sm:gap-7 dunno-wide:pt-12 dunno-low:dunno-wide:pt-3 ${
              later.length > 3 ? "pt-3" : "pt-12"
            }`}
          >
            <Dunno
              pose="up"
              className={`w-24 sm:w-40 dunno-low:sm:w-24 ${
                later.length > 3
                  ? "hidden dunno-wide:block dunno-wide:w-24 dunno-low:hidden!"
                  : "dunno-wide:w-36 dunno-short:w-24!"
              }`}
            />
            <p
              className={`${READING} mb-3 text-lg leading-snug sm:mb-6 sm:text-xl`}
            >
              {GROWN_UP}
            </p>
          </div>
          {children}
        </section>
      </div>
      <Floor className={`pt-4 ${EDGES}`}>
        {rest && (
          <button
            type="button"
            disabled={isBusy}
            onClick={unlessStray(rest.onPick)}
            className={`${SLAB} relative isolate mx-auto mb-3 flex min-h-15 w-full max-w-4xl items-center justify-between gap-3 px-5 py-1.5 text-left text-xl leading-tight font-bold text-dunno-ink disabled:opacity-60 sm:mb-4 sm:min-h-18 sm:w-auto sm:min-w-96 sm:gap-6 sm:px-7 sm:text-[1.6rem] dunno-low:sm:mb-3 dunno-low:sm:min-h-15`}
          >
            <Drawn fill="fill-dunno-sun" pen={3.5} corner={18} />
            <span className="min-w-0 break-words">
              {restWords(shown(rest.title))}
            </span>
            <GoIcon className="size-7 shrink-0 sm:size-9" />
          </button>
        )}
        <div className="mx-auto flex max-w-4xl items-stretch justify-center gap-3 pb-1 sm:gap-5">
          <GoButton
            disabled={isBusy}
            onClick={unlessStray(onAnother)}
            className="order-last flex-[1.5] px-3! text-[1.4rem]! sm:order-none sm:min-w-96 sm:flex-initial sm:text-4xl!"
          >
            {isBusy ? "One moment…" : "Another round"}
            {!isBusy && <GoIcon className="hidden size-12 shrink-0 sm:block" />}
          </GoButton>
          <QuietButton
            onClick={unlessStray(onLeave)}
            className="flex-1 px-3! text-base! sm:flex-initial sm:px-8! sm:text-[1.35rem]!"
          >
            That&rsquo;s enough
          </QuietButton>
        </div>
      </Floor>
    </div>
  );
}

/** What isn't known yet is only dotted, like a sheet that is still wet. */
function Drying({ doodle, children }: { doodle: Doodle; children: ReactNode }) {
  return (
    <li className="relative isolate flex min-h-15 items-center gap-4 px-4 py-1.5">
      <Drawn line="dashed" pen={3.5} corner={12} />
      <Drawing
        of={doodle}
        as="drying"
        pen={6.5}
        className="w-11 shrink-0 sm:w-12"
      />
      <span className={`${HAND} text-xl leading-tight sm:text-2xl`}>
        {children}
      </span>
    </li>
  );
}

/** The wire down the side of a notebook. */
function Rings() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-7 -left-3 flex w-9 flex-col justify-between overflow-hidden sm:-left-4 sm:w-12"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <span
          key={i}
          className="block h-5 rounded-t-full border-4 border-b-0 border-dunno-line sm:h-6"
        />
      ))}
    </span>
  );
}
