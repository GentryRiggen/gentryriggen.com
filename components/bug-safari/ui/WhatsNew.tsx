import Link from "next/link";
import { CHANGELOG } from "@/lib/bug-safari/changelog";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { PAPER, Push } from "./kit";

interface WhatsNewProps {
  onClose: () => void;
}

/** The newest pages of the ranger's logbook, without leaving the game. */
export default function WhatsNew({ onClose }: WhatsNewProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="What's new"
      data-testid="whats-new"
      className={`absolute inset-0 flex bg-[#14200f]/70 ${SAFE_INSETS}`}
    >
      <div
        className={`bs-pop relative m-auto flex max-h-[calc(100%-1.5rem)] w-[min(100%,40rem)] flex-col rounded-[14px_22px_12px_24px] border-[3px] border-[#26331f] p-5 shadow-[6px_9px_0_rgba(20,32,15,0.6)] sm:p-7 short:p-4 ${PAPER}`}
      >
        {/* safe-area-ok: a strip of tape on the page. */}
        <span className="bs-tape absolute -top-3 left-1/2 h-7 w-32 -translate-x-1/2 -rotate-2" />
        <h2 className="bs-display text-4xl sm:text-5xl">What&apos;s new</h2>
        <div className="my-3 min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
          {CHANGELOG.slice(0, 5).map((release, i) => (
            <section key={release.version} className="mb-5">
              <h3 className="bs-display flex items-center gap-3 text-[1.7rem] leading-tight text-[#c24a18]">
                {release.title}
                {i === 0 && (
                  <span className="rounded-full bg-[#cf4257] px-2.5 text-lg text-[#fff8e4]">
                    NEW!
                  </span>
                )}
              </h3>
              <ul className="mt-1 flex flex-col gap-2">
                {release.highlights.map((line) => (
                  <li
                    key={line}
                    className="flex gap-3 text-[1.35rem] leading-tight"
                  >
                    <Icon id="star" className="mt-0.5 size-5 text-[#e8962a]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <Link
            href="/bug-safari/versions"
            className="inline-flex min-h-11 items-center text-xl underline focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            Everything since the start
          </Link>
        </div>
        <Push
          label="Cool!"
          tone="sun"
          size="lg"
          onClick={onClose}
          testId="news-done"
        />
      </div>
    </div>
  );
}
