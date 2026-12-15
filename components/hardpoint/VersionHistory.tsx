import Link from "next/link";
import { CHANGELOG } from "@/lib/hardpoint/changelog";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import {
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  HANGAR_BG,
} from "./styles";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export default function VersionHistory() {
  return (
    <div
      className={`min-h-[100dvh] ${HANGAR_BG} ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center gap-3 py-2">
          <Link
            href="/hardpoint"
            aria-label="Back to Hardpoint"
            className="grid size-14 shrink-0 place-items-center rounded-[4px] border border-[#ffd400] bg-[#08090c] text-2xl text-[#ffd400] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2]"
          >
            <span aria-hidden="true">←</span>
          </Link>
          <div className="min-w-0">
            <h1 className={`${DISPLAY} text-3xl font-black text-[#ffd400]`}>
              What&apos;s new
            </h1>
            <p className="text-sm font-semibold text-[#dfe6f2]">
              You&apos;re on v{HARDPOINT_VERSION}
            </p>
          </div>
        </header>
        <main className="space-y-4 py-5">
          {CHANGELOG.map((release) => (
            <article
              key={release.version}
              aria-labelledby={`release-${release.version}`}
              className="rounded-[4px] border border-[#ffd400] bg-[#eef2f7] p-5 text-[#08090c] shadow-[0_10px_30px_rgba(0,0,0,.4)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h2
                  id={`release-${release.version}`}
                  className={`${DISPLAY} text-xl font-bold`}
                >
                  v{release.version} · {release.title}
                </h2>
                <time
                  dateTime={release.date}
                  className="text-sm font-semibold text-[#5c4d00]"
                >
                  {dateFormat.format(new Date(`${release.date}T00:00:00Z`))}
                </time>
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-base marker:text-[#ffd400]">
                {release.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </main>
      </div>
    </div>
  );
}
