import { TOOLS, type ToolId } from "@/lib/planet-smasher/tools";

/**
 * A tool's picture: its emoji, or a drawing where there is no emoji for it
 * (the duck emoji is a green mallard, not a rubber duck). Sized by the text.
 */
export default function ToolIcon({ id }: { id: ToolId }) {
  if (id !== "rubberDuck") return <>{TOOLS[id].icon}</>;
  return (
    <svg
      viewBox="0 0 64 64"
      data-testid="rubber-duck-icon"
      className="inline-block size-[1.1em] align-[-0.15em]"
    >
      <defs>
        <radialGradient id="ps-duck" cx="0.4" cy="0.25" r="0.85">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset="0.35" stopColor="#ffd21f" />
          <stop offset="1" stopColor="#d98a00" />
        </radialGradient>
      </defs>
      <path fill="#f0640f" d="M52 20c6-1 10-1 11 1s-2 5-5 6c2 1 1 4-3 4h-6z" />
      <path
        fill="url(#ps-duck)"
        d="M29 34C25 29 25 23 26 19 28 10 34 6 41 6c9 0 15 7 15 15 0 5-2 8-4 11 4 4 6 8 5 13-2 9-12 13-27 13C14 58 5 50 2 32c-1-5 3-6 6-2 5 5 13 6 21 4z"
      />
      <path
        fill="none"
        stroke="#b97200"
        strokeWidth="2.4"
        strokeLinecap="round"
        d="M17 41c3 9 16 11 23 2"
      />
      <circle cx="45" cy="18" r="3.4" fill="#0b0b10" />
      <circle cx="46.2" cy="16.8" r="1.1" fill="#fff" />
      <path
        fill="none"
        stroke="#fff"
        strokeOpacity="0.85"
        strokeWidth="2.6"
        strokeLinecap="round"
        d="M32 17c1-4 3-6 6-7"
      />
    </svg>
  );
}
