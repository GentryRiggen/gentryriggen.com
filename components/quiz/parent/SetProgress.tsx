import type { SetLately } from "@/lib/quiz/client/parentSets";
import { LINE, NAME } from "./look";
import { LatelyMarks } from "./Mark";

/** How the sets a grown-up made have gone for a child, under their skills. */
export default function SetProgress({ sets }: { sets: readonly SetLately[] }) {
  if (sets.length === 0) return null;
  return (
    <section className="mt-4">
      <h4 className="font-bold">Your sets</h4>
      <ul>
        {sets.map(({ id, title, results }) => (
          <li
            key={id}
            className={`flex min-h-10 items-center justify-between gap-3 border-b py-1.5 last:border-b-0 ${LINE}`}
          >
            <span className={`${NAME} leading-tight`}>{title}</span>
            <LatelyMarks results={results} />
          </li>
        ))}
      </ul>
    </section>
  );
}
