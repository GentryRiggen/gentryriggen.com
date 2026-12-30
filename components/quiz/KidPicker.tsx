import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import { inkOf } from "@/lib/quiz/inks";
import Dunno from "./Dunno";
import Heading from "./Heading";
import Drawn from "./ink/Drawn";
import { Grass, Ground } from "./ink/Scenery";
import { DISPLAY, FLOOR, READING, SLAB, shown } from "./look";
import { useStray } from "./useStray";

interface KidPickerProps {
  kids: Kid[];
  onPick: (kid: Kid) => void;
}

/** Whose turn is it? Each has their own Dunno. Nothing says how anybody does. */
export default function KidPicker({ kids, onPick }: KidPickerProps) {
  const isStray = useStray();
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP} ${SAFE_SIDES}`}
    >
      <Heading
        className={`${DISPLAY} mx-auto mt-auto pt-8 text-center text-5xl font-extrabold text-dunno-line sm:text-7xl`}
      >
        Who&rsquo;s this?
      </Heading>
      <div className="mx-auto mt-10 mb-auto grid w-full max-w-xl gap-7 pb-10 sm:mt-14 dunno-wide:mt-10 dunno-wide:max-w-5xl dunno-wide:grid-cols-2 dunno-wide:gap-x-10">
        {kids.length === 0 && (
          <p
            className={`${READING} text-center text-2xl text-dunno-line dunno-wide:col-span-2`}
          >
            I don&rsquo;t know anybody yet. Ask your grown-up to add you on
            their phone.
          </p>
        )}
        {kids.map((kid) => (
          <button
            key={kid.id}
            type="button"
            data-ink={inkOf(kid.color)}
            onClick={() => {
              if (!isStray()) onPick(kid);
            }}
            className={`${SLAB} relative isolate flex min-h-36 items-center gap-6 px-6 py-4 text-left text-5xl leading-none font-extrabold text-dunno-ink sm:min-h-44 sm:gap-8 sm:px-9 sm:text-6xl`}
          >
            <Drawn fill="fill-dunno-lit" pen={5} corner={34} />
            <Dunno pose="idle" className="w-20 sm:w-28" />
            <span className="min-w-0 break-words">{shown(kid.name)}</span>
          </button>
        ))}
      </div>
      <div className="relative isolate -mx-10 h-(--band) shrink-0">
        <Ground />
        <Grass className="absolute -top-5 left-[14%]" />
        <Grass className="absolute top-6 right-[16%]" />
      </div>
    </div>
  );
}
