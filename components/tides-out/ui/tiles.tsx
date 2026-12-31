import type { ReactNode } from "react";
import { FOCUS } from "./kit";

/** A thing to choose in the garage: its picture, and its name under it. */
export function Tile({
  isOn,
  name,
  src,
  children,
  onClick,
  testId,
  label,
  isDim = false,
}: {
  isOn: boolean;
  name: string;
  /** Read out instead of the name. */
  label?: string;
  /** Not hers yet: she can see what it will be. */
  isDim?: boolean;
  src?: string;
  children?: ReactNode;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className={`flex w-full touch-manipulation flex-col items-stretch overflow-hidden rounded-2xl border-4 text-center transition-transform duration-75 active:scale-95 ${isOn ? "border-[#f2571a] bg-[#f2571a] text-white" : "border-[#12343b] bg-[#fffaf0]"} ${FOCUS}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={200}
          height={200}
          draggable={false}
          className={`aspect-square w-full bg-[#f3dfb6] object-cover ${isDim ? "opacity-70 brightness-[0.35] saturate-50" : ""}`}
        />
      ) : (
        children && (
          <span className="grid aspect-square w-full place-items-center bg-[#f3dfb6] text-[#12343b]">
            {children}
          </span>
        )
      )}
      <span
        className={`grid min-h-9 place-items-center px-1 py-1 leading-[1.05] font-bold ${name.split(" ").some((w) => w.length > 10) ? "text-[0.85rem]" : "text-base"}`}
      >
        {name}
      </span>
    </button>
  );
}

export function Tiles({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5 min-[420px]:grid-cols-4 sm:grid-cols-6 landscape:grid-cols-3 lg:landscape:grid-cols-4">
      {children}
    </ul>
  );
}

export function Head({ children }: { children: ReactNode }) {
  return (
    <h3 className="mt-5 mb-2 text-xl font-extrabold first:mt-0">{children}</h3>
  );
}

/** One of a few, side by side. */
export function Steps({
  name,
  names,
  at,
  onPick,
  testId,
}: {
  name: string;
  names: readonly string[];
  at: number;
  onPick: (i: number) => void;
  testId: string;
}) {
  return (
    <div role="group" aria-label={name} className="flex gap-1.5">
      {names.map((n, i) => (
        <button
          key={n}
          type="button"
          aria-pressed={i === at}
          data-testid={`${testId}-${i}`}
          onClick={() => onPick(i)}
          className={`min-h-14 min-w-0 flex-1 touch-manipulation rounded-2xl border-4 px-0.5 font-bold active:scale-95 sm:text-lg ${names.length > 4 || names.some((o) => o.length > 7) ? "text-[0.8rem]" : "text-[0.95rem]"} ${i === at ? "border-[#f2571a] bg-[#f2571a] text-white" : "border-[#12343b] bg-[#fffaf0]"} ${FOCUS}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
