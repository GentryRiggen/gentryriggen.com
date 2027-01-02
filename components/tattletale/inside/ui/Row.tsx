"use client";

import type { KindId } from "@/lib/tattletale/inside/types";
import { placeOf } from "@/lib/tattletale/inside/places";
import { SCRIPT, type Cue } from "@/lib/tattletale/voice/script";
import { FOCUS, GLOW, THREAD } from "../../ui/style";

interface RowProps {
  where: string;
  own: readonly { kind: KindId; picture: string }[];
  as: KindId;
  onBe: (kind: KindId) => void;
  isOpen: boolean;
  onOpen: (isOpen: boolean) => void;
}

/** As the place calls it; Gran's things are called what she calls them. */
export const nameOf = (where: string, kind: KindId): string =>
  placeOf(where).kinds[kind]?.name ??
  SCRIPT[`what-${kind}` as Cue]?.[0].split(".")[0] ??
  kind;

/** The ten things of tonight. Once you are one, only that is left of them. */
export default function Row({
  where,
  own,
  as,
  onBe,
  isOpen,
  onOpen,
}: RowProps) {
  const picture = (src: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- drawn just now, in the game
    <img
      src={src}
      alt=""
      draggable={false}
      className={`pointer-events-none size-full object-contain object-bottom ${GLOW}`}
    />
  );
  if (!isOpen)
    return (
      <button
        type="button"
        data-testid="row-open"
        aria-label={`You are this: ${nameOf(where, as)}. Show the others.`}
        onClick={() => onOpen(true)}
        className={`pointer-events-auto relative size-16 cursor-pointer touch-manipulation pb-1.5 transition-[scale] duration-100 active:scale-90 motion-reduce:transition-none ${FOCUS}`}
      >
        {picture(own.find((o) => o.kind === as)?.picture ?? "")}
        <span className={THREAD} />
      </button>
    );
  return (
    <div
      role="group"
      aria-label="What you can be"
      data-testid="row"
      className="relative grid grid-cols-10 before:absolute before:-inset-x-5 before:bottom-1.5 before:h-px before:bg-[linear-gradient(90deg,transparent,rgba(255,220,152,.55)_12%,rgba(255,220,152,.55)_88%,transparent)] max-md:grid-cols-5 max-md:before:inset-x-0"
    >
      {own.map(({ kind, picture: src }) => (
        <button
          key={kind}
          type="button"
          data-testid={`be-${kind}`}
          aria-label={nameOf(where, kind)}
          aria-pressed={kind === as}
          onClick={() => {
            onBe(kind);
            onOpen(false);
          }}
          className={`group pointer-events-auto relative h-15 w-14 cursor-pointer touch-manipulation pb-1.5 max-lg:w-12 max-md:w-[min(3.75rem,17vw)] short:h-13 short:w-11 ${FOCUS}`}
        >
          <span className="block size-full origin-bottom px-0.5 transition-[scale] duration-150 group-active:scale-115 motion-reduce:transition-none">
            {picture(src)}
          </span>
          {kind === as && <span className={THREAD} />}
        </button>
      ))}
    </div>
  );
}
