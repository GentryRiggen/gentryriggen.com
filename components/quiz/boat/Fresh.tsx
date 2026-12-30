import { TickIcon } from "../icons";
import Drawn from "../ink/Drawn";
import { DISPLAY, shown } from "../look";

/** What they can do since their last round, when a grown-up has been through it. */
export default function Fresh({ fresh }: { fresh: readonly string[] }) {
  return (
    <div className="mt-1">
      <h2 className={`${DISPLAY} text-xl font-extrabold sm:text-[1.7rem]`}>
        Look what you can do now
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {fresh.map((can) => (
          <li key={can} className="flex items-center gap-3">
            <span className="relative isolate flex size-9 shrink-0 items-center justify-center text-dunno-ink">
              <Drawn fill="fill-dunno-sun" pen={3.5} corner={18} wobble={1.2} />
              <TickIcon className="size-6" />
            </span>
            <span className="leading-tight">{shown(can)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
