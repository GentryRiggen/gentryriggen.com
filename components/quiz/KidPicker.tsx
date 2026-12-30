import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { DISPLAY, KID_FILL, READING, SLAB, shown } from "./look";
import { useStray } from "./useStray";

interface KidPickerProps {
  kids: Kid[];
  onPick: (kid: Kid) => void;
}

/** Whose turn is it? Nothing here says how anybody is doing. */
export default function KidPicker({ kids, onPick }: KidPickerProps) {
  const isStray = useStray();
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto lg:flex-row lg:items-center lg:justify-center lg:gap-16 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto mt-auto flex flex-col items-center text-center lg:m-0">
        <Dunno pose="idle" className="w-40 sm:w-52" />
        <Heading
          className={`${DISPLAY} mt-6 text-5xl font-extrabold text-dunno-ink sm:text-6xl`}
        >
          Who&rsquo;s this?
        </Heading>
      </div>
      <div className="mx-auto mt-10 mb-auto flex w-full max-w-xl flex-col gap-5 lg:m-0">
        {kids.length === 0 && (
          <p className={`${READING} text-center text-2xl text-dunno-ink`}>
            I don&rsquo;t know anybody yet. Ask your grown-up to add you on
            their phone.
          </p>
        )}
        {kids.map((kid) => (
          <button
            key={kid.id}
            type="button"
            onClick={() => {
              if (!isStray()) onPick(kid);
            }}
            className={`${SLAB} min-h-36 rounded-[2.4rem] px-9 py-6 text-left text-6xl leading-none font-extrabold break-words text-dunno-ink ${KID_FILL[kid.color]}`}
          >
            {shown(kid.name)}
          </button>
        ))}
      </div>
    </div>
  );
}
