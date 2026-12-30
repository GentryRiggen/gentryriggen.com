"use client";

import { useId, useState, type ReactNode } from "react";
import type { KidColor } from "@/lib/quiz/api";
import type { ParentFailure } from "@/lib/quiz/client/parentApi";
import { failureWords } from "@/lib/quiz/client/parentWords";
import { inkOf } from "@/lib/quiz/inks";
import { DISPLAY } from "../look";
import { CARD, DANGER, NAME, NEEDS, SIDE_BUTTON, SOFT } from "./look";

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className={`${DISPLAY} text-xl font-bold`}>{children}</h2>;
}

function Arrow({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`size-5 shrink-0 fill-none stroke-current stroke-[2.4] ${isOpen ? "rotate-180" : ""}`}
    >
      <path d="M6 9.5l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface FoldProps {
  head: ReactNode;
  children: ReactNode;
  isOpenAtFirst?: boolean;
  /** Makes the button a heading, so a screen reader can go from one to one. */
  isHeading?: boolean;
}

/** Shut until it is wanted. What is inside isn't drawn before then. */
export function Fold({
  head,
  children,
  isOpenAtFirst = false,
  isHeading = false,
}: FoldProps) {
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  const inside = useId();
  const button = (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={isOpen ? inside : undefined}
      onClick={() => setIsOpen(!isOpen)}
      className="flex min-h-11 w-full touch-manipulation items-center justify-between gap-3 text-left focus-visible:outline-3 focus-visible:outline-current"
    >
      <span className="min-w-0 flex-1">{head}</span>
      <Arrow isOpen={isOpen} />
    </button>
  );
  return (
    <>
      {isHeading ? <h3>{button}</h3> : button}
      {isOpen && <div id={inside}>{children}</div>}
    </>
  );
}

export function KidDot({
  name,
  color,
  className = "size-10 text-lg",
}: {
  name: string;
  color: KidColor;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-ink={inkOf(color)}
      className={`${DISPLAY} flex shrink-0 items-center justify-center rounded-full bg-dunno-body font-bold text-dunno-on ${className}`}
    >
      {Array.from(name)[0]?.toUpperCase()}
    </span>
  );
}

/** Said aloud by a screen reader too. */
export function Told({ children }: { children: ReactNode }) {
  return (
    <p role="status" className={`${CARD} ${NAME} px-4 py-3 font-medium`}>
      {children}
    </p>
  );
}

export function Trouble({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={`rounded-2xl px-4 py-3 font-medium ${NEEDS}`}>
      {children}
    </p>
  );
}

export function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={`font-medium ${DANGER}`}>
      {children}
    </p>
  );
}

/** While something loads, and when it won't. */
export function Pending({
  failure,
  onAgain,
}: {
  failure: ParentFailure | null;
  onAgain: () => void;
}) {
  return failure ? (
    <div className="space-y-3">
      <Trouble>{failureWords(failure)}</Trouble>
      <button type="button" onClick={onAgain} className={SIDE_BUTTON}>
        Try again
      </button>
    </div>
  ) : (
    <p role="status" className={`py-6 ${SOFT}`}>
      Loading…
    </p>
  );
}
