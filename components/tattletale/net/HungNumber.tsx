import { DIGITS } from "@/lib/tattletale/net/number";
import { DISPLAY } from "../ui/style";
import Wire from "./Wire";

interface HungNumberProps {
  /** As much of it as there is. */
  number: string;
  isLooking?: boolean;
  /** Typed here: the next place is lit, and smaller, to leave room for keys. */
  isTyped?: boolean;
}

/** How far down the wire is at each digit, and so how far down it hangs. */
const SAG = [
  "pt-[.55rem]",
  "pt-[1.15rem]",
  "pt-[1.55rem]",
  "pt-[1.55rem] col-start-5",
  "pt-[1.15rem]",
  "pt-[.55rem]",
];

/** Six numbers in gold on the wire, in two threes. */
export default function HungNumber({
  number,
  isLooking,
  isTyped = false,
}: HungNumberProps) {
  const size = isTyped
    ? "text-[min(15vw,15vh,7rem)] short:text-[19vh]"
    : "text-[min(16.5vw,23vh,12rem)] short:text-[34vh]";
  return (
    <Wire isLooking={isLooking}>
      <div
        role="img"
        data-testid="number"
        data-number={number}
        aria-label={
          number ? `Number ${number.split("").join(" ")}` : "No number yet"
        }
        className={`grid grid-cols-[1fr_1fr_1fr_.8fr_1fr_1fr_1fr] justify-items-center leading-none ${size} ${DISPLAY}`}
      >
        {SAG.map((sag, i) => (
          <span key={i} className={`flex flex-col items-center ${sag}`}>
            <span className="h-3 w-px bg-[#070c1f] shadow-[1px_0_0_rgba(255,220,152,.45)] short:h-1.5" />
            {number[i] ? (
              <span
                key={number[i]}
                // Gold, and lit from inside, like the name over the house.
                className="tattle-hang bg-[linear-gradient(180deg,#fff3cf_12%,#ffd27a_48%,#f19a3e_88%)] bg-clip-text px-[.06em] pb-[.12em] text-transparent [font-variant-numeric:lining-nums] drop-shadow-[0_3px_12px_rgba(255,170,70,.5)]"
              >
                {number[i]}
              </span>
            ) : (
              <span className="flex h-[1.12em] w-[.6em] justify-center">
                <span
                  className={`block h-7 w-5 rounded-[45%_45%_50%_50%] transition-colors duration-200 short:h-5 short:w-3.5 ${isTyped && i === number.length ? "bg-[#ffcf7a] shadow-[0_0_22px_6px_rgba(255,190,90,.65)]" : "bg-[#ffdc98]/20 ring-1 ring-[#fbf0d9]/45"}`}
                />
              </span>
            )}
          </span>
        ))}
      </div>
    </Wire>
  );
}

export const isWhole = (number: string): boolean => number.length === DIGITS;
