import type { Day } from "@/lib/quiz/boat/view";

/** "2026-12-04" there. */
export function dayIn(zone: string): (at: number) => Day {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return (at) => {
    const all = parts.formatToParts(at);
    const of = (type: string) => all.find((one) => one.type === type)!.value;
    return `${of("year")}-${of("month")}-${of("day")}`;
  };
}
