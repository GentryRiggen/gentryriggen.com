import { DISPLAY } from "../styles";
import type { Preview } from "./targeting";

interface PreviewBadgeProps {
  preview: Preview;
}

/**
 * The preview over a target: "-3", "Destroyed", "takes 2 back", or what an
 * order does there ("+4", "Jam").
 */
export default function PreviewBadge({ preview }: PreviewBadgeProps) {
  const isWord = /^[A-Z]/.test(preview.main);
  return (
    <span className="hp-pop pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 rounded-[6px] bg-[#0a1017]/75 backdrop-blur-sm">
      <span
        className={`${DISPLAY} text-center leading-[0.85] font-bold ${
          isWord ? "text-[21px] sm:text-[28px]" : "text-[34px] sm:text-[44px]"
        } ${preview.tone === "heal" ? "text-[#9b7bff]" : "text-white"}`}
      >
        {preview.main}
      </span>
      {preview.back && (
        <span
          className={`text-[11px] leading-tight font-semibold sm:text-sm ${
            preview.isRisky ? "text-[#ff8a80]" : "text-[#a9b4c2]"
          }`}
        >
          {preview.back}
        </span>
      )}
    </span>
  );
}
