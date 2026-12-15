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
    <span className="hp-pop pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 rounded-[4px] bg-[#000000]/70">
      <span
        className={`${DISPLAY} text-center leading-none font-bold ${
          preview.main === "DESTROYED"
            ? "text-sm text-[#ffd400] sm:text-base"
            : preview.tone === "heal"
              ? "text-xl text-[#1dffb0]"
              : preview.tone === "info"
                ? "text-xl text-[#dfe6f2]"
                : "text-xl text-[#ff5c86]"
        }`}
      >
        {preview.main}
      </span>
      {preview.back && (
        <span
          className={`text-[11px] leading-tight font-bold ${
            preview.isRisky ? "text-[#ff5c86]" : "text-[#eef2f7]"
          }`}
        >
          {preview.back}
        </span>
      )}
    </span>
  );
}
