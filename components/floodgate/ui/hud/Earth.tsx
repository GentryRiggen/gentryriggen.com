import { SPARE } from "@/lib/floodgate/years/rules";

/** So much of a box, from below. */
export function Fill({ part }: { part: number }) {
  const much = Math.max(0, Math.min(1, part)) * 100;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 size-full"
    >
      <rect
        y={100 - much}
        width="100"
        height={much}
        fill={part < 0.2 ? "#e07f62" : "#d8a86f"}
      />
      {/* Left over this line: a drop. */}
      <rect
        y={100 - SPARE * 100}
        width="100"
        height="2.5"
        fill="#15181a"
        opacity=".55"
      />
    </svg>
  );
}

/** The disc under the tool in the hand; in the flood years it holds the earth. */
export function Disc({ earth }: { earth: number | null }) {
  return (
    <span className="relative block size-full overflow-hidden rounded-full bg-[#f4eee0]">
      {earth !== null && <Fill part={earth} />}
    </span>
  );
}
