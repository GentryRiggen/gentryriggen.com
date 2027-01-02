import { HOUSES } from "@/lib/tattletale/house";
import { roomAt } from "@/lib/tattletale/house/space";
import { coverAt } from "@/lib/tattletale/seat";
import { CLUE_KINDS } from "@/lib/tattletale/memory";
import type {
  ClueKind,
  House,
  HouseId,
  KindId,
  Memory,
} from "@/lib/tattletale/types";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import { NOTES, ROOM_NAMES, SPOT_NAMES } from "@/lib/tattletale/voice/script";

/** What Gran has in her notebook about you: read off what she remembers. */
export interface Note {
  id: string;
  words: string;
  kind: KindId | null;
  /** How sure she is, 1 to 3: how often she has underlined it. */
  times: number;
}

const NAMES: Record<KindId, string> = {
  chair: "A chair",
  lamp: "A lamp",
  teapot: "A teapot",
  umbrellas: "The umbrella stand",
  plant: "A plant",
  teddy: "The bear",
  stool: "A stool",
  bin: "The trash can",
  clock: "The little clock",
  books: "Some books",
  duck: "The duck",
  cushion: "A cushion",
  vase: "The vase",
  boots: "My boots",
  pumpkin: "The pumpkin",
  cello: "The cello",
  hatstand: "The hat rack",
  globe: "The globe",
  can: "The watering can",
  dummy: "The dress dummy",
  horse: "The rocking horse",
  gramophone: "The record player",
  wool: "A basket of yarn",
  broom: "The broom",
  lifebelt: "The life ring",
  lantern: "A lantern",
  rope: "Some rope",
  deckchair: "A deck chair",
  hat: "The captain's hat",
  pelican: "The pelican",
  spyglass: "The telescope",
  accordion: "The accordion",
};

const DOUBTS = 0.82;
/** "1:5" is about there: behind the curtain, or in the bathroom. */
function placeName(house: House, nook: string): string {
  const [f, x] = nook.split(":").map(Number);
  const spot = coverAt(house, f, x);
  return spot ? SPOT_NAMES[spot.kind] : ROOM_NAMES[roomAt(house, { f, x }).id];
}

const beenNote = (kind: KindId, n: number): Note => ({
  id: kind,
  words: `${NAMES[kind]}. ${n > 1.4 ? "Again!" : "That was you."}`,
  kind,
  times: Math.min(3, Math.ceil(n)),
});

export function notesOf(m: Memory, id: HouseId): Note[] {
  const house = HOUSES[id];
  const out: Note[] = [];
  if (m.knowsSecret)
    out.push({
      id: "secret",
      words: HOUSE_WORDS[id].secretNote,
      kind: "books",
      times: 3,
    });
  for (const k of CLUE_KINDS)
    if (m.trust[k] < DOUBTS)
      out.push({
        id: `trust-${k}`,
        words: NOTES[k],
        kind: null,
        times: m.trust[k] < 0.55 ? 2 : 1,
      });
  const been = Object.entries(m.been) as [KindId, number][];
  for (const [kind, n] of been.sort((a, b) => b[1] - a[1]).slice(0, 4))
    if (n > 0.3) out.push(beenNote(kind, n));
  for (const [nook, n] of Object.entries(m.hid)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)) {
    if (n > 0.3)
      out.push({
        id: nook,
        words: `${placeName(house, nook)}. Look there.`,
        kind: null,
        times: Math.min(3, Math.ceil(n)),
      });
  }
  return out;
}

/** The one thing she has just learned. */
export function newNote(was: Memory, now: Memory, house: HouseId): Note | null {
  const notes = notesOf(now, house);
  const find = (id: string) => notes.find((n) => n.id === id) ?? null;
  if (now.knowsSecret && !was.knowsSecret) return find("secret");
  const fooled = CLUE_KINDS.filter(
    (k: ClueKind) => now.trust[k] < was.trust[k] - 0.05
  );
  for (const k of fooled) if (find(`trust-${k}`)) return find(`trust-${k}`);
  for (const [kind, n] of Object.entries(now.been) as [KindId, number][])
    if (n >= 1 && n > (was.been[kind] ?? 0)) return find(kind);
  for (const [id, n] of Object.entries(now.hid))
    if (n >= 1 && n > (was.hid[id] ?? 0)) return find(id);
  return null;
}
