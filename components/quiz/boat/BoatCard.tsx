import type { ReactNode } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import Heading from "../Heading";
import { CloseIcon, SpeakerIcon } from "../icons";
import { QuietButton } from "../ink/Buttons";
import Drawn from "../ink/Drawn";
import { DISPLAY, READING } from "../look";
import { useStray } from "../useStray";

interface BoatCardProps {
  title: string;
  /** Under it. */
  about?: string;
  /** Beside it. */
  drawing?: ReactNode;
  /** There is a lot on it. */
  isBig?: boolean;
  onHear: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** A sheet laid over the boat, with a way back to it at the top. */
export default function BoatCard({
  title,
  about,
  drawing,
  isBig = false,
  onHear,
  onClose,
  children,
}: BoatCardProps) {
  const isStray = useStray();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      className={`absolute inset-0 isolate z-30 flex overflow-y-auto overscroll-contain ${SAFE_INSETS}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 bg-dunno-ink opacity-50"
      />
      <section
        className={`dunno-grow relative isolate m-auto w-full max-w-3xl p-5 ${isBig ? "dunno-wide:max-w-6xl" : "dunno-wide:max-w-4xl"} text-dunno-line sm:p-9 dunno-low:sm:p-6`}
      >
        <Drawn fill="fill-dunno-paper" pen={5} />
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:flex-nowrap sm:gap-x-6">
          {drawing}
          <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
            <Heading
              as="h2"
              className={`${DISPLAY} text-[1.7rem] leading-[1.1] font-extrabold sm:text-[2.3rem]`}
            >
              {title}
            </Heading>
            {about && (
              <p
                className={`${READING} mt-1 text-lg leading-snug sm:text-[1.4rem]`}
              >
                {about}
              </p>
            )}
          </div>
          <div className="ml-auto flex shrink-0 gap-3">
            <QuietButton
              onClick={onHear}
              aria-label="Hear it again"
              className="size-16 px-0!"
            >
              <SpeakerIcon className="size-8" />
            </QuietButton>
            <QuietButton
              onClick={() => {
                if (!isStray()) onClose();
              }}
              aria-label="Back to my boat"
              className="size-16 px-0!"
            >
              <CloseIcon className="size-8" />
            </QuietButton>
          </div>
        </header>
        {children}
      </section>
    </div>
  );
}
