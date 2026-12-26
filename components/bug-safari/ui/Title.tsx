import Link from "next/link";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { BUG_SAFARI_VERSION } from "@/lib/bug-safari/version";
import { Push } from "./kit";

interface TitleProps {
  name: string;
  onPlay: () => void;
  onSettings: () => void;
}

export default function Title({ name, onPlay, onSettings }: TitleProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex w-full justify-end">
        <Push
          label="Sound and settings"
          icon="gear"
          isIconOnly
          onClick={onSettings}
        />
      </div>
      <h1 className="bs-pop -mt-10 text-center text-[clamp(4rem,17vmin,10rem)] leading-[0.82] font-bold tracking-tight text-white [text-shadow:0_4px_0_#3f6b1c,0_10px_34px_rgba(20,50,5,0.55)]">
        Bug
        <br />
        <span className="text-[#ffd34a]">Safari</span>
      </h1>
      <div className="flex flex-col items-center gap-4">
        {name && (
          <p className="rounded-full bg-[#fffaec] px-5 py-2 text-xl font-semibold text-[#3c5a1e]">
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
        <Link
          href="/bug-safari/versions"
          className="pointer-events-auto flex min-h-11 items-center rounded-full px-4 text-base font-medium text-white [text-shadow:0_1px_6px_rgba(20,40,5,0.9)] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          What&apos;s new · v{BUG_SAFARI_VERSION}
        </Link>
      </div>
    </div>
  );
}
