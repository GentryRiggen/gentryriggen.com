"use client";

import { MAX_CHEER } from "@/lib/quiz/api";
import { CHEERS } from "@/lib/quiz/client/parentToday";
import { FIELD, NAME, SOFT } from "./look";
import { isStray } from "./stray";

interface CheerFieldsProps {
  /** Whose note it is. */
  name: string;
  /** "" for none. */
  value: string;
  isBusy: boolean;
  onChange: (value: string) => void;
}

const isReady = (value: string) =>
  (CHEERS as readonly string[]).includes(value);
/** As many as the smallest phone needs for it, so all of it is in sight. */
const rowsFor = (own: string) => Math.ceil((own.length + 8) / 36);
/** When there is so little room left that it is worth saying. */
const NEARLY_FULL = 30;

/** A line for the child: a ready one or their own words, or nothing. */
export default function CheerFields({
  name,
  value,
  isBusy,
  onChange,
}: CheerFieldsProps) {
  const own = isReady(value) ? "" : value;
  const left = MAX_CHEER - own.length;
  return (
    <fieldset disabled={isBusy} className="max-w-2xl min-w-0 space-y-2.5">
      <legend className={`${NAME} font-semibold`}>
        A note for {name}?{" "}
        <span className={`block text-[0.95rem] font-normal ${SOFT}`}>
          Dunno reads it out to them the next time they play.
        </span>
      </legend>
      <div className="flex flex-wrap gap-2 pt-0.5">
        {CHEERS.map((words) => (
          <button
            key={words}
            type="button"
            aria-pressed={value === words}
            onClick={() => {
              // It may have come up under the second half of a double tap.
              if (!isStray()) onChange(value === words ? "" : words);
            }}
            className={`min-h-11 touch-manipulation rounded-full px-4 text-left text-[0.95rem] leading-tight font-medium focus-visible:outline-3 focus-visible:outline-offset-2 ${
              value === words
                ? "bg-dunno-ink text-white dark:bg-[#e9eef6] dark:text-dunno-ink"
                : "bg-dunno-ink/8 dark:bg-white/12"
            }`}
          >
            {words}
          </button>
        ))}
      </div>
      <textarea
        aria-label="Or your own words"
        placeholder="Or your own words"
        rows={rowsFor(own)}
        maxLength={MAX_CHEER}
        value={own}
        autoComplete="off"
        // It is read out in one go, so it is one line.
        onChange={({ target }) => onChange(target.value.replace(/\n/g, " "))}
        className={`${FIELD} block resize-none py-2.5 leading-snug`}
      />
      {left <= NEARLY_FULL && (
        <p role="status" className={`text-sm ${SOFT}`}>
          {left === 0
            ? "That is as long as it can be."
            : `Room for ${left} more`}
        </p>
      )}
    </fieldset>
  );
}
