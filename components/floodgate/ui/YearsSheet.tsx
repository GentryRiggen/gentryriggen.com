"use client";

import { useState } from "react";
import type { Progress } from "@/lib/floodgate/progress";
import { nameOf } from "@/lib/floodgate/years/land";
import { DropIcon, PersonIcon, Press } from "./hud/kit";
import Sheet from "./Sheet";
import type { YearsView } from "./views";

interface YearsSheetProps {
  name: string;
  years: YearsView;
  /** Finished towns. */
  towns: Progress["towns"];
  onYearOver: () => void;
  onSame: () => void;
  onNew: () => void;
  onClose: () => void;
}

const SIX = [1, 2, 3, 4, 5, 6] as const;

/** How the years have gone, other towns, and the ways to begin again. */
export default function YearsSheet({
  name,
  years,
  towns,
  onYearOver,
  onSame,
  onNew,
  onClose,
}: YearsSheetProps) {
  const [asking, setAsking] = useState<"same" | "new" | null>(null);
  const done = Object.entries(towns);
  const canClear = ["build", "flood", "seen"].includes(years.stage);
  return (
    <Sheet
      title={name}
      testId="years-page"
      onClose={onClose}
      foot={
        asking ? (
          <div className="fg-fade flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <p className="px-3 text-lg leading-tight font-semibold">
              {name} goes back to an empty valley.
            </p>
            <Press
              tone="loud"
              testId="begin-again-yes"
              isFirst
              onClick={asking === "same" ? onSame : onNew}
            >
              {asking === "same" ? "Begin again" : "New valley"}
            </Press>
            <Press testId="begin-again-no" onClick={() => setAsking(null)}>
              Keep it
            </Press>
          </div>
        ) : (
          <>
            {canClear && (
              <Press testId="year-over" onClick={onYearOver}>
                Start the year over
              </Press>
            )}
            <Press testId="same-valley" onClick={() => setAsking("same")}>
              Begin again
            </Press>
            <Press testId="new-valley" onClick={() => setAsking("new")}>
              New valley
            </Press>
          </>
        )
      }
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-8 short:gap-4">
        <ol className="grid grid-cols-6 gap-x-4 sm:gap-x-8">
          {SIX.map((year) => {
            const drops = years.past[year - 1];
            const isNow = year === years.year;
            return (
              <li
                key={year}
                data-testid={`year-${year}`}
                className={`flex flex-col items-center gap-2 ${drops === undefined && !isNow ? "opacity-50" : ""}`}
              >
                <span className="text-2xl font-bold">{year}</span>
                <span
                  role="img"
                  aria-label={
                    drops === undefined ? "Still to come" : `${drops} drops`
                  }
                  className="flex flex-col gap-1"
                >
                  {[1, 2, 3].map((n) => (
                    <DropIcon
                      key={n}
                      isFull={n <= (drops ?? 0)}
                      className="size-5 sm:size-6"
                    />
                  ))}
                </span>
              </li>
            );
          })}
        </ol>
        {done.length > 0 && (
          <section aria-label="Your towns" className="w-full">
            <ul className="mx-auto grid max-w-lg grid-cols-1 gap-x-10 min-[560px]:grid-cols-2">
              {done.map(([seed, { folk, drops }]) => (
                <li
                  key={seed}
                  className="flex items-center justify-between gap-4 border-t border-[#f4eee0]/15 py-2 text-lg leading-tight font-semibold"
                >
                  {nameOf(Number(seed))}
                  <span className="flex items-center gap-3 text-base">
                    <span className="flex items-center gap-1">
                      <PersonIcon className="size-3.5" />
                      {folk}
                    </span>
                    <span className="flex items-center gap-1">
                      <DropIcon isFull className="size-4" />
                      {drops}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Sheet>
  );
}
