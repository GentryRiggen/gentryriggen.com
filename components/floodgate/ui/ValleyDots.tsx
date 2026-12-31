import { VALLEY_IDS, type ValleyId } from "@/lib/floodgate/types";

/** Which of the four this is. Not to press: they are far too small. */
export default function ValleyDots({ valley }: { valley: ValleyId }) {
  return (
    <span aria-hidden="true" className="flex gap-1.5">
      {VALLEY_IDS.map((id) => (
        <span
          key={id}
          className={`h-0.5 rounded-full transition-[width,opacity] duration-200 ${id === valley ? "w-7 bg-[#f4eee0]" : "w-3.5 bg-[#f4eee0] opacity-40"}`}
        />
      ))}
    </span>
  );
}
