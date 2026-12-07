import { SKILLS } from "../constants";

/** The same groups as the terminal's `skills` command, as visible chips. */
export default function Toolbox() {
  return (
    <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {SKILLS.map((group) => (
        <div
          key={group.category}
          className="rounded-2xl border border-term-border bg-term-bg p-5"
        >
          <dt className="font-mono text-xs uppercase tracking-widest text-term-key">
            {group.category}
          </dt>
          <dd className="mt-3 flex flex-wrap gap-2">
            {group.items.map((item) => (
              <span
                key={item}
                className="rounded-md border border-term-border bg-term-bar/60 px-2.5 py-1 text-sm text-term-fg"
              >
                {item}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
