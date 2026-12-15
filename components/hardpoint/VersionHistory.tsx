import Link from "next/link";
import { CHANGELOG } from "@/lib/hardpoint/changelog";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP, HANGAR_BG } from "./styles";
import Chevron from "./menu/Chevron";
import { HEADING, MUTED, TEXT_BUTTON } from "./menu/look";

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
        <header className="flex items-center gap-1 py-2">
          <Link
            href="/hardpoint"
            aria-label="Back to Hardpoint"
            className={`${TEXT_BUTTON} -ml-3 flex size-11 shrink-0 items-center justify-center`}
          >
            <Chevron direction="left" className="size-5" />
          </Link>
          <h1 className={`${HEADING} min-w-0 flex-1 py-1 text-4xl md:text-5xl`}>
            What&apos;s new
          </h1>
          <p className={`text-sm ${MUTED}`}>
            You&apos;re on v{HARDPOINT_VERSION}
          </p>
        </header>
        <main className="pb-8">
          {CHANGELOG.map((release) => (
            <article
              key={release.version}
              aria-labelledby={`release-${release.version}`}
              className="border-t border-[#262b33] py-6"
            >
              <p
                className={`flex items-baseline justify-between gap-3 text-sm ${MUTED}`}
              >
                <span>v{release.version}</span>
                <time dateTime={release.date}>
                  {dateFormat.format(new Date(`${release.date}T00:00:00Z`))}
                </time>
              </p>
              <h2
                id={`release-${release.version}`}
                className={`${HEADING} mt-1 text-3xl`}
              >
                {release.title}
              </h2>
              <ul className="mt-3 list-[square] space-y-2 pl-4 text-base leading-relaxed text-[#c3cad4] marker:text-[#ffd400]">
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
