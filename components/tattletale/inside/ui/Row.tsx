"use client";

import { useState } from "react";
import type { KindId } from "@/lib/tattletale/types";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { FOCUS, GLOW, THREAD } from "../../ui/style";

interface RowProps {
  own: readonly { kind: KindId; picture: string }[];
  as: KindId;
  onBe: (kind: KindId) => void;
}

export const nameOf = (kind: KindId): string =>
  SCRIPT[`what-${kind}`][0].split(".")[0];

/** The ten things of tonight. Once you are one, only that is left of them. */
export default function Row({ own, as, onBe }: RowProps) {
  const [isOpen, setIsOpen] = useState(true);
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
        aria-label={`You are this: ${nameOf(as)}. Show the others.`}
        onClick={() => setIsOpen(true)}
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
          aria-label={nameOf(kind)}
          aria-pressed={kind === as}
          onClick={() => {
            onBe(kind);
            setIsOpen(false);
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
