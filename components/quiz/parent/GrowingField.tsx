"use client";

import { useId } from "react";
import { FIELD, SOFT } from "./look";
import { ErrorLine } from "./ui";

/** As many lines as the smallest phone needs, so all of it is in sight. */
const rowsFor = (text: string, perLine: number) =>
  text
    .split("\n")
    .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / perLine)), 0);

/** A label, and room for as much as is written. */
export default function GrowingField({
  label,
  note,
  value,
  onChange,
  trouble,
  maxLength,
  rows = 1,
  isLines = false,
  isFocused = false,
  className = "",
}: {
  label: string;
  note?: string;
  value: string;
  onChange: (value: string) => void;
  trouble?: string | null;
  maxLength: number;
  /** At least so many. */
  rows?: number;
  /** One thing a line. Otherwise it is all one line, whatever is pasted. */
  isLines?: boolean;
  isFocused?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {note && (
        <p id={`${id}-note`} className={`text-sm ${SOFT}`}>
          {note}
        </p>
      )}
      <textarea
        id={id}
        value={value}
        rows={Math.max(rows, rowsFor(value, className ? 26 : 34))}
        maxLength={maxLength}
        autoComplete="off"
        // Only when they asked for it, by pressing "Change" or "Add my own".
        autoFocus={isFocused}
        aria-invalid={trouble ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        onChange={({ target }) =>
          onChange(isLines ? target.value : target.value.replace(/\n/g, " "))
        }
        className={`${FIELD} block resize-none py-2.5 leading-snug ${className}`}
      />
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
    </div>
  );
}
