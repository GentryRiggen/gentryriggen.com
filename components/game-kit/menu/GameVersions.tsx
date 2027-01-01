import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { GAMES } from "@/components/designs/design1/games";
import Cover from "./Cover";
import HouseMark from "./HouseMark";
import type { GameMenuLook } from "./types";

export interface GameRelease {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: readonly string[];
}

interface GameVersionsProps {
  look: GameMenuLook;
  changelog: readonly GameRelease[];
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** What's new, in every game: its menu's look, a page wide. */
export default function GameVersions({ look, changelog }: GameVersionsProps) {
  const name = look.name ?? GAMES.find((g) => g.id === look.slug)?.name;
  return (
    <div className={look.fonts}>
      <div className={`min-h-[100dvh] ${look.page}`}>
        <header className="relative h-[calc(15rem+env(safe-area-inset-top))] overflow-hidden sm:h-80 short:h-40">
          <Cover
            slug={look.slug}
            isEager
            className="size-full object-cover object-[50%_35%]"
          />
          <span
            aria-hidden="true"
            // safe-area-ok: a wash over the picture
            className={`pointer-events-none absolute inset-0 ${look.fade}`}
          />
          {look.ornament}
          <Link
            href={`/${look.slug}`}
            aria-label={`Back to ${name}`}
            className={`absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] grid size-12 place-items-center ${look.close} ${look.focus}`}
          >
            <ArrowLeft aria-hidden="true" className="size-6" />
          </Link>
          <div className="absolute inset-x-0 bottom-3 mx-auto max-w-2xl px-5">
            <h1 className={`leading-none ${look.title}`}>What&apos;s new</h1>
          </div>
        </header>
        <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <p className={`px-1 ${look.small}`}>You&apos;re on v{look.version}</p>
          {changelog.map((release) => (
            <article
              key={release.version}
              aria-labelledby={`release-${release.version}`}
              className={`p-5 ${look.group}`}
            >
              <p
                className={`flex flex-wrap items-baseline justify-between gap-x-3 ${look.small}`}
              >
                <span>v{release.version}</span>
                <time dateTime={release.date}>
                  {dateFormat.format(new Date(`${release.date}T00:00:00Z`))}
                </time>
              </p>
              <h2
                id={`release-${release.version}`}
                className={`mt-1 ${look.release}`}
              >
                {release.title}
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 leading-relaxed">
                {release.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            </article>
          ))}
          <Link
            href="/"
            className={`flex min-h-12 items-center justify-center gap-2.5 ${look.home} ${look.focus}`}
          >
            <HouseMark className="size-6" />
            gentryriggen.com
          </Link>
        </main>
      </div>
    </div>
  );
}
