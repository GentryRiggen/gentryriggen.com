import { useRef } from "react";
import type { RoundStore, Reading } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { EyeIcon, GoIcon, SpeakerIcon } from "../icons";
import { GoButton, QuietButton } from "../ink/Buttons";
import Says from "../ink/Says";
import StepTag from "../ink/StepTag";
import { DISPLAY } from "../look";
import Passage from "../Passage";
import { useStray } from "../useStray";
import Page from "./Page";
import { useFollow } from "./useFollow";
import { wordOf } from "./wordOf";

interface ReadFirstProps {
  passage: string;
  reading: Reading | null;
  round: RoundStore;
}

/** The first step: only something to read. The question comes after it. */
export default function ReadFirst({ passage, reading, round }: ReadFirstProps) {
  const isStray = useStray();
  const box = useRef<HTMLDivElement>(null);
  useFollow(box, reading);
  return (
    <Page
      buttons={
        <>
          <QuietButton
            onClick={round.readToMe}
            className="min-w-0 flex-1 flex-col gap-0.5! px-3! sm:flex-initial sm:flex-row sm:gap-2.5! sm:px-6!"
          >
            <SpeakerIcon className="size-7 shrink-0" />
            Read it to me
          </QuietButton>
          <GoButton
            onClick={() => {
              if (!isStray()) round.haveRead();
            }}
            className="flex-1 px-4! text-2xl! sm:flex-initial sm:px-9! sm:text-4xl!"
          >
            <span className="whitespace-nowrap">I&rsquo;ve read it</span>
            <GoIcon className="hidden size-10 shrink-0 sm:block" />
          </GoButton>
        </>
      }
    >
      <div
        ref={box}
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col dunno-wide:max-w-6xl dunno-wide:flex-row-reverse dunno-wide:gap-8"
      >
        <Passage
          text={passage}
          word={wordOf(reading, "passage")}
          isAlone
          tag={
            <StepTag
              step={1}
              is="now"
              icon={<EyeIcon className="size-6 sm:size-8" />}
            >
              <Heading className="">Read in your head</Heading>
            </StepTag>
          }
          className="w-full shrink-0 self-start dunno-wide:min-w-0 dunno-wide:flex-1 dunno-wide:shrink"
        />
        <div className="mt-auto flex items-end gap-5 pt-8 sm:gap-8 dunno-wide:w-44 dunno-wide:shrink-0 dunno-wide:flex-col-reverse dunno-wide:items-center dunno-wide:gap-9 dunno-wide:pt-0">
          <Dunno
            pose={reading ? "talk" : "read"}
            className="w-24 sm:w-40 dunno-wide:w-40 dunno-low:dunno-wide:w-28"
          />
          <Says
            dunnoIs="left"
            wide="below"
            className="mb-6 px-5 py-4 sm:px-7 sm:py-5 dunno-wide:mb-0 dunno-wide:px-5 dunno-wide:py-4"
          >
            <p
              className={`${DISPLAY} text-xl leading-tight font-bold sm:text-3xl dunno-wide:text-xl`}
            >
              Tell me when you&rsquo;ve read it.
            </p>
          </Says>
        </div>
      </div>
    </Page>
  );
}
