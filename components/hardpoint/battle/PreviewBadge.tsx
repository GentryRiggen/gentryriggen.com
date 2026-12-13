import { DISPLAY } from "../styles";
import type { Preview } from "./targeting";

interface PreviewBadgeProps {
  preview: Preview;
}

/**
 * The preview over a target: "-3", "DESTROYED", "takes 2 back", or what an
 * order does there ("+4", "JAM").
 */
export default function PreviewBadge({ preview }: PreviewBadgeProps) {
  return (
    <span className="hp-pop pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-[#0b0f14]/70">
      <span
        className={`${DISPLAY} text-center leading-none font-bold drop-shadow-[0_2px_0_#000] ${
          preview.main === "DESTROYED"
            ? "text-sm text-[#ffc145] sm:text-base"
            : preview.tone === "heal"
              ? "text-xl text-[#86efac]"
              : preview.tone === "info"
                ? "text-xl text-[#7dd3fc]"
                : "text-xl text-[#fca5a5]"
        }`}
      >
        {preview.main}
      </span>
      {preview.back && (
        <span
          className={`text-[11px] leading-tight font-bold ${
            preview.isRisky ? "text-[#f87171]" : "text-[#e6edf0]"
          }`}
        >
          {preview.back}
        </span>
      )}
    </span>
  );
}
