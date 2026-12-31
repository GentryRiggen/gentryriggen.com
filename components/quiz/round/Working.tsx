import type { ReactNode } from "react";
import Panel from "../ink/Panel";
import { DISPLAY, FOLLOWED } from "../look";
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
  /** It is put right, underneath. */
  isPutRight?: boolean;
  className?: string;
}

/** How Dunno worked it out, a step at a time. */
export default function Working({
  claim,
  word,
  isPutRight = false,
  className = "",
}: WorkingProps) {
  return (
    <div
      data-testid="working"
      className={`flex flex-col gap-2 sm:gap-2.5 ${DISPLAY} font-medium text-dunno-ink ${
        isPutRight
          ? "text-[1.1rem] leading-snug text-dunno-soft line-through decoration-2 sm:text-[1.4rem]"
          : "text-[1.35rem] leading-snug sm:text-[2.1rem] dunno-wide:text-[1.8rem] dunno-low:dunno-wide:text-[1.5rem]"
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

/** What it is on. */
export function Sheet({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative isolate px-6 py-5 dunno-low:py-4 sm:px-9 sm:py-7 dunno-low:sm:py-5 ${FOLLOWED} ${className}`}
    >
      <Panel />
      {children}
    </div>
  );
}
