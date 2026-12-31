import type { Sum } from "@/lib/quiz/games/ledges/facts";
import Panel from "../../ink/Panel";
import { DISPLAY } from "../../look";

interface SumCardProps {
  sum: Sum;
  /** With the answer in it. */
  isWhole: boolean;
}

/** The sum: big, in their color, and a gap for what the ledges say. */
export default function SumCard({ sum, isWhole }: SumCardProps) {
  const { a, op, b, total, isGap, answer } = sum;
  const gap = (
    <span
      className={`inline-flex min-w-[1.35em] items-center justify-center rounded-[0.22em] border-[0.055em] px-[0.12em] ${
        isWhole
          ? "border-transparent bg-dunno-sun text-dunno-ink"
          : "border-dashed border-dunno-on"
      }`}
    >
      {isWhole ? answer : <span className="opacity-0">0</span>}
    </span>
  );
  return (
    <h1
      aria-live="polite"
      aria-label={
        isWhole
          ? `${a} ${op} ${b} = ${total}`
          : `${a} ${op} ${isGap ? "what" : b} = ${isGap ? total : "what"}?`
      }
      data-sum={`${a} ${op} ${isGap ? "?" : b} = ${isGap ? total : "?"}`}
      className={`${DISPLAY} relative isolate flex origin-top items-center gap-[0.24em] px-[0.5em] py-[0.16em] text-[3.1rem] leading-[1.2] font-semibold whitespace-nowrap text-dunno-on tabular-nums sm:text-[5.4rem] dunno-wide:text-[4.4rem] dunno-low:sm:text-[3rem] ${isWhole ? "scale-[1.06]" : ""} motion-safe:transition-transform`}
    >
      <Panel fill="bg-dunno-body" line="none" />
      <span>{a}</span>
      <span>{op}</span>
      {isGap ? gap : <span>{b}</span>}
      <span>=</span>
      {isGap ? <span>{total}</span> : gap}
    </h1>
  );
}
