import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import GameMenuButton from "@/components/game-kit/menu/GameMenuButton";
import { BUG_SAFARI_MENU } from "../menuLook";
import { PAPER, Push } from "./kit";
import Patch from "./Patch";

interface TitleProps {
  name: string;
  /** Something came out since this device last looked. */
  hasNews: boolean;
  onPlay: () => void;
  onNews: () => void;
  onSettings: () => void;
}

export default function Title({
  name,
  hasNews,
  onPlay,
  onNews,
  onSettings,
}: TitleProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex w-full items-start justify-between">
        <span className="relative">
          <Push
            label="What's new"
            icon="star"
            tone="paper"
            onClick={onNews}
            testId="news"
          />
          {hasNews && (
            <span
              aria-hidden="true"
              className="bs-display bs-wiggle absolute -right-4 -bottom-5 rounded-full border-[3px] border-[#26331f] bg-[#cf4257] px-2.5 py-0.5 text-lg text-[#fff8e4]"
            >
              NEW!
            </span>
          )}
        </span>
        <GameMenuButton look={BUG_SAFARI_MENU} onOpen={onSettings} />
      </div>
      <h1 className="bs-pop flex min-h-0 flex-1 items-center justify-center py-2">
        <Patch className="h-full max-h-[56vmin] w-auto drop-shadow-[0_12px_22px_rgba(15,30,8,0.5)]" />
      </h1>
      <div className="flex flex-col items-center gap-3 pb-2">
        {name && (
          <p
            className={`-rotate-2 rounded-[10px_14px_9px_16px] border-[3px] border-[#26331f] px-5 py-1 text-2xl ${PAPER}`}
          >
            Hello again, {name}!
          </p>
        )}
        <Push
          label="Let's go!"
          icon="play"
          tone="sun"
          size="lg"
          onClick={onPlay}
          testId="play"
        />
      </div>
    </div>
  );
}
