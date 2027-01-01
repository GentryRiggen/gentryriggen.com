import { SKILLS } from "../constants";
import { CAREER } from "./careerData";

/** Where Gentry has worked, newest first, then what they build with. */
export default function Career() {
  return (
    <>
      <ol className="border-t border-term-border">
        {CAREER.map((stop) => (
          <li
            key={stop.company}
            className="grid gap-x-8 gap-y-1 border-b border-term-border py-5 sm:grid-cols-[17.5rem_1fr]"
          >
            <div>
              <h3 className="leading-snug font-semibold text-term-fg">
                {stop.company}
              </h3>
              <p
                className={`text-sm ${stop.current ? "text-term-fg" : "text-term-muted"}`}
              >
                {stop.role}
                {stop.current && ", now"}
              </p>
            </div>
            <p className="leading-relaxed text-pretty text-term-text">
              {stop.summary}
            </p>
          </li>
        ))}
      </ol>
      <h3 className="mt-12 text-xl font-semibold text-term-fg">
        What I build with
      </h3>
      <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {SKILLS.map((group) => (
          <div key={group.category}>
            <dt className="text-sm text-term-muted">{group.category}</dt>
            <dd className="text-term-fg">{group.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
