import type { Pinned } from "@/lib/quiz/api";
import Dunno from "../Dunno";
import { AgainIcon, MicIcon } from "../icons";
import { DISPLAY } from "../look";
import Drawing from "./Drawing";

interface LineProps {
  total: number;
  /** The question being asked. */
  index: number;
  /** What became of each. Not there from an older function. */
  line?: Pinned[];
  /** The place of what Dunno worked out, for them to check. */
  hisOwn?: number;
}

/**
 * Where the round has got to: a circle for each question. The one being asked
 * has its number in their color. After that it has the picture of what they
 * knew; or an arrow, as it comes back another day; or a microphone, as their
 * grown-up will hear it.
 */
export default function Line({ total, index, line, hisOwn }: LineProps) {
  return (
    <div
      role="img"
      aria-label={`Question ${Math.min(index + 1, total)} of ${total}`}
      className={`${DISPLAY} flex h-full items-center gap-[1.5%] pr-20 sm:gap-0 sm:pr-24`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`relative flex min-w-0 items-center ${i === 0 ? "" : "sm:max-w-24 sm:flex-1"}`}
        >
          {i > 0 && (
            <span
              className={`mx-[8%] hidden h-[3px] min-w-1 flex-1 rounded-full sm:block ${
                i <= index ? "bg-dunno-body" : "bg-dunno-shade"
              }`}
            />
          )}
          <Place
            i={i}
            is={
              i === index
                ? i === hisOwn
                  ? "his"
                  : "now"
                : i < index
                  ? (line?.[i] ?? "gone")
                  : "blank"
            }
          />
        </span>
      ))}
    </div>
  );
}

const ICON = "size-[52%]";

function Place({
  i,
  is,
}: {
  i: number;
  /** "his": now too, but Dunno worked it out. "gone": asked, and nobody said how it went. */
  is: "now" | "his" | "blank" | "gone" | NonNullable<Pinned>;
}) {
  const what = typeof is === "string" ? is : is.is;
  const look = {
    now: "bg-dunno-body text-dunno-on",
    his: "",
    blank: "bg-dunno-shade text-dunno-ink",
    gone: "bg-dunno-shade text-dunno-ink",
    known: "border border-dunno-shade bg-dunno-page",
    later: "border-2 border-dashed border-dunno-soft/45 text-dunno-ink",
    sent: "bg-dunno-ear text-dunno-ink",
  }[what];
  return (
    <span
      data-sheet={i}
      data-is={what}
      className={`flex aspect-square shrink-0 items-center justify-center rounded-full text-base font-semibold tabular-nums sm:text-xl ${
        what === "now" || what === "his"
          ? "w-9 sm:w-14 dunno-low:sm:w-12"
          : "w-7 text-sm sm:w-11 dunno-low:sm:w-10"
      } ${look}`}
    >
      {(what === "now" || what === "blank" || what === "gone") && i + 1}
      {what === "his" && <Dunno pose="idle" className="w-full" />}
      {what === "later" && <AgainIcon className={ICON} />}
      {what === "sent" && <MicIcon className={ICON} />}
      {typeof is !== "string" && is.is === "known" && (
        <Drawing of={is.doodle} pen={6} className="w-[62%]" />
      )}
    </span>
  );
}
