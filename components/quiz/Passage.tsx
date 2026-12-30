import { READING, shown } from "./look";

interface PassageProps {
  text: string;
  caption: string;
  /** The word being read, or -1. */
  word: number;
}

/** As big as it can be and still be seen whole. */
function sizeFor(length: number): string {
  if (length <= 70) return "text-[2.2rem] leading-[1.6] sm:text-[2.8rem]";
  if (length <= 200) return "text-[1.5rem] leading-[1.6] sm:text-[2.2rem]";
  if (length <= 270) return "text-[1.4rem] leading-[1.6] sm:text-[1.85rem]";
  return "text-[1.3rem] leading-[1.55] sm:text-[1.65rem]";
}

/** A page of paper sliding in from the side. Reading it is the practice. */
export default function Passage({ text, caption, word }: PassageProps) {
  const words = shown(text).split(/\s+/);
  return (
    <figure className="mr-5 rounded-r-[2rem] bg-dunno-page py-4 pr-5 pl-[max(1.5rem,env(safe-area-inset-left))] sm:mr-10 sm:py-6 sm:pr-9 sm:pl-10">
      <figcaption
        className={`${READING} mb-2 text-base font-bold sm:text-lg text-dunno-soft`}
      >
        {caption}
      </figcaption>
      <p
        data-testid="passage"
        className={`${READING} text-dunno-ink ${sizeFor(text.length)}`}
      >
        {words.map((one, i) => (
          <span key={i}>
            <span
              data-lit={i === word || undefined}
              className={`rounded-lg ${i === word ? "bg-dunno-sun shadow-[0_0_0_0.08em_var(--color-dunno-sun)]" : ""}`}
            >
              {one}
            </span>{" "}
          </span>
        ))}
      </p>
    </figure>
  );
}
