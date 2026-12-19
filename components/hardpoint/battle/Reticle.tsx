import { DISPLAY } from "../styles";

interface CornersProps {
  /** Where they sit, their colour and anything else (an entrance). */
  className: string;
  /** The corners' size: a mark's, or a lock-on's (a touch bigger). */
  size?: "mark" | "lock";
}

/** Each corner's size and edges, written out so Tailwind keeps every class. */
const CORNER = {
  mark: {
    box: "size-3.5 sm:size-5",
    t: "border-t-2",
    b: "border-b-2",
    l: "border-l-2",
    r: "border-r-2",
  },
  lock: {
    box: "size-4 sm:size-6",
    t: "border-t-[2.5px]",
    b: "border-b-[2.5px]",
    l: "border-l-[2.5px]",
    r: "border-r-[2.5px]",
  },
} as const;

/**
 * Four steady corners: the targeting language a mark and a lock-on share.
 * Their colour is the border colour set on `className`.
 */
export function Corners({ className, size = "mark" }: CornersProps) {
  const { box, t, b, l, r } = CORNER[size];
  const corner = `absolute border-inherit ${box}`;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <span className={`${corner} top-0 left-0 ${t} ${l}`} />
      <span className={`${corner} top-0 right-0 ${t} ${r}`} />
      <span className={`${corner} bottom-0 left-0 ${b} ${l}`} />
      <span className={`${corner} right-0 bottom-0 ${r} ${b}`} />
    </span>
  );
}

interface ReticleProps {
  /** How much more the next hit does. */
  amount: number;
  testId?: string;
}

/**
 * Four steady corners round a mech that will be hit harder (a Ranging
 * Shot's mark, Fire Control's light; 0.39.0), and by how much. It sits on
 * a face-down card too. State, never a pulse.
 */
export default function Reticle({ amount, testId }: ReticleProps) {
  return (
    <span
      data-testid={testId}
      className="pointer-events-none absolute inset-1 z-10"
    >
      <Corners className="inset-0 border-white" />
      <span
        className={`${DISPLAY} absolute top-[26%] left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[4px] bg-white px-1.5 py-[3px] text-[13px] leading-none font-bold text-black sm:text-base`}
      >
        +{amount}
      </span>
    </span>
  );
}
