import type { ReactNode } from "react";
import Drawn from "../ink/Drawn";
import { FOLLOWED, HAND } from "../look";
import ReadWords from "../ReadWords";

/** "I counted back. So 6 are left." is two steps, and each has its own line. */
export function stepsIn(text: string): { step: string; from: number }[] {
  const steps = text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/g) ?? [text];
  let from = 0;
  return steps.map((step) => {
    const at = from;
    from += step.trim().split(/\s+/).length;
    return { step, from: at };
  });
}

interface WorkingProps {
  claim: string;
  /** The word of it being read, or -1. */
  word: number;
  /** He has put it right himself, underneath. */
  isPutRight?: boolean;
  className?: string;
}

/** How he worked it out, in his own hand. */
export default function Working({
  claim,
  word,
  isPutRight = false,
  className = "",
}: WorkingProps) {
  return (
    <div
      data-testid="working"
      className={`flex flex-col gap-2 sm:gap-2.5 ${HAND} text-dunno-ink ${
        isPutRight
          ? "text-[1.25rem] leading-tight text-dunno-soft line-through decoration-2 sm:text-[1.6rem]"
          : "text-[1.55rem] leading-[1.15] dunno-low:text-[1.3rem] sm:text-[2.7rem] dunno-wide:text-[2.05rem] dunno-low:dunno-wide:text-[1.75rem]"
      } ${className}`}
    >
      {stepsIn(claim).map(({ step, from }) => (
        <p key={from}>
          <ReadWords text={step} word={word < from ? -1 : word - from} />
        </p>
      ))}
    </div>
  );
}

/** The sheet of paper he holds it up on. */
export function Sheet({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative isolate -rotate-1 px-6 py-5 dunno-low:py-4 sm:px-9 sm:py-7 dunno-low:sm:py-5 ${FOLLOWED} ${className}`}
    >
      <Drawn fill="fill-dunno-page" pen={5} corner={12} wobble={4} />
      {children}
    </div>
  );
}
