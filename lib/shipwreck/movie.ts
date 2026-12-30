/**
 * The movie's chapter cards ("Watch the movie"): a few big plain words at
 * the night's turning points ("11:40 PM — Iceberg!"), picked from the
 * run's events and its story's moments.
 *
 * Truthful by construction: an event gets a card only when its story's own
 * caption says something about it (`captionText` is not null), so a card
 * never names what the story leaves out (the Lusitania's rockets, the
 * Fitzgerald's lifeboats). Every word is about the ship, the sea, the ice
 * or the rescue: never about anyone hurt.
 */
import { carFireMomentChapter } from "./felicity/moments";
import { leakyMomentChapter } from "./leaky/words";
import { LEX_EXPLOSION } from "./ships/lexington";
import type { Opening, ShipSpec } from "./ships/types";
import type { SimTrack } from "./sim/track";
import { rollOver, slowMoSpeed } from "./playback";
import {
  captionContext,
  captionEventsBetween,
  captionText,
  firstHitS,
  isDoriaStory,
  isHarbourFire,
  isRiverCrash,
  storyClockText,
  type CaptionContext,
  type CaptionEvent,
} from "./story";

export interface MovieChapter {
  /** Shown seconds after the first event, when the card comes. */
  t: number;
  /** The story's clock at it ("11:40 PM", "Day 2 · 7:12 AM"). */
  clock: string;
  /** A few big plain words ("Iceberg!", "Lifeboats away"). */
  words: string;
}

export interface MovieChapterOptions {
  /** The run's holes (`PlaybackState.openings`). */
  openings?: readonly Opening[];
  /** How many torpedoes or mines hit (`PlaybackState.hits.length`). */
  hits?: number;
  /** A wave ship's run (`PlaybackState.waveRun`). */
  wave?: CaptionContext["wave"];
  /** A fire ship's run (`PlaybackState.fireRun`). */
  fire?: CaptionContext["fire"];
}

/** No two cards closer than this (shown s): the more important stays. */
export const CHAPTER_GAP_S = 30;
/**
 * In the camera's slow-mo windows (the break, the plunge, a capsize, a
 * funnel: played at ×1 or slower), cards may sit this close (shown s).
 */
export const CHAPTER_SLOWMO_GAP_S = 10;
/** At most this many cards in a run. */
export const MAX_CHAPTERS = 8;
/** Her roll onto her side's card (`rollOver`), in its slow motion. */
export const ROLL_WORDS = "She rolls over!";
/** Kinds whose first one alone gets a card ("Lifeboats away"). */
const FIRST_ONLY: readonly string[] = [
  "rocket",
  "boat-lowered",
  "funnel-falls",
];

type Ship = ShipSpec;

/** Where she comes to rest, in her story's words. */
function bottomWords(ship: Ship): string {
  if (ship.cause === "storm") return "On the lake bottom";
  if (ship.cause === "bomb" || isHarbourFire(ship))
    return "On the harbour bottom";
  if (ship.cause === "fire") return "Down in the mud";
  if (isRiverCrash(ship)) return "On the river bed";
  // The Empress's night: the St Lawrence river.
  if (ship.cause === "collision" && (ship.story ?? ship.id) === "empress")
    return "On the river bed";
  if (ship.cause === "crushed") return "On the sea floor";
  // The Vasa's afternoon: Stockholm harbour.
  if (ship.cause === "gust") return "On the harbour floor";
  // The sandbar's evening: the shallows beside it.
  if (ship.cause === "sandbar" && !ship.kraken) return "Down in the shallows";
  // The Arabia's river.
  if (ship.cause === "snag") return "On the river bed";
  if (ship.cause === "melt") return "Ice cream soup!";
  // The $1 Yacht's lake.
  if (ship.cause === "leaky") return "On the lake bottom";
  return "On the sea floor";
}

/** The first event's words: what struck her. */
function hitWords(
  ship: Ship,
  caption: string,
  opts: MovieChapterOptions
): string {
  switch (ship.cause) {
    case "iceberg":
      return "Iceberg!";
    case "torpedo":
      // The Carpathia's What if whose torpedo comes later: a calm morning.
      if (firstHitS(opts.openings ?? ship.realNight) > 0)
        return "A calm morning";
      // Her hits each have their own card (`torpedo-hit`).
      if ((ship.story ?? ship.id) === "carpathia") return "Torpedo!";
      return (opts.hits ?? 1) > 1 ? "Torpedoes!" : "Torpedo!";
    case "mine":
      return (opts.hits ?? 1) > 1 ? "The mines!" : "The mine!";
    case "storm":
      return "The big storm";
    case "rocks":
      return "She hits rocks!";
    case "wave":
      return opts.wave?.variant === "smaller"
        ? "A wave hits!"
        : "The big wave!";
    case "fire":
      return "Fire!";
    case "adrift":
      return ship.fireNeverStarts ? "Sailing home" : "Engine fire!";
    // The Felicity Ace's car fire, or (a What if) her trip on to port.
    case "carfire":
      return ship.fireNeverStarts ? "Sailing on" : "Car fire!";
    case "crushed":
      return "Stuck in the ice";
    case "gust":
      return "Setting sail";
    case "sandbar":
      if (ship.kraken) return "The kraken!";
      return opts.openings?.length === 0
        ? "A sandbar ahead!"
        : "Crunch! A sandbar!";
    case "melt":
      return opts.openings?.length === 0 ? "A very hot day" : "She's melting!";
    case "snag":
      return opts.openings?.length === 0
        ? "A hidden tree ahead!"
        : "Crash! A hidden tree!";
    case "leaky":
      if (ship.leaksPlugged) return "Every leak plugged!";
      return opts.openings?.length === 0 ? "No leaks!" : "Drip. Drip. Drip.";
    case "bomb":
      return "Planes!";
    // The Lexington's day: the torpedo planes, or (a What if) their misses.
    case "airstrike":
      return /miss/.test(caption) ? "The torpedoes miss!" : "Torpedo!";
    case "collision":
      // The rammer steaming safely past (a What if).
      if (/safely/.test(caption)) return "Safely past!";
      if (isDoriaStory(ship) || (ship.story ?? ship.id) === "empress")
        return "Crash in the fog!";
      return "Crash!";
    default:
      return "Here we go!";
  }
}

/** The Lexington's explosions' cards (`LEX_EXPLOSION`): her blasts, the
 *  Phelps's torpedoes, the end. */
function strikeBlast(i: number): Card | null {
  if (i === LEX_EXPLOSION.firstBlast)
    return { words: "BOOM! Fuel fumes!", rank: 9 };
  if (i === 2) return { words: "Another big blast", rank: 6 };
  if (i < LEX_EXPLOSION.firstPhelps) return null;
  if (i === LEX_EXPLOSION.firstPhelps)
    return { words: "The Phelps's torpedoes", rank: 8 };
  return null;
}

/** A card's words and how much it matters (higher wins a close call). */
interface Card {
  words: string;
  rank: number;
}

/** The words for an event or moment (null: no card for it). */
function chapterFor(
  e: CaptionEvent,
  ship: Ship,
  caption: string,
  opts: MovieChapterOptions,
  ctx: CaptionContext
): Card | null {
  const p = (words: string, rank: number): Card => ({ words, rank });
  const cause = ship.cause;
  switch (e.kind) {
    case "collision":
      return p(hitWords(ship, caption, opts), 10);
    case "torpedo-hit":
      if (cause === "bomb") return p("A big bomb hits!", 8);
      return /comes back/.test(caption)
        ? p("The U-boat comes back", 7)
        : p("Another torpedo!", 7);
    case "explosion":
      if (cause === "airstrike") return strikeBlast(e.index ?? 0);
      return cause === "bomb" ? p("BOOM!", 9) : p("A big boom!", 6);
    case "rocket":
      return p("Rockets in the sky", 6);
    case "boat-lowered":
      if (cause === "airstrike") return p("Abandon ship!", 8);
      return cause === "crushed"
        ? p("Boats onto the ice", 6)
        : p("Lifeboats away", 6);
    case "last-boat":
      if (cause === "airstrike") return p("Everyone is off", 5);
      return cause === "crushed"
        ? p("Boats safe on the ice", 4)
        : p("The last lifeboat", 4);
    case "lights-out":
      return p(cause === "crushed" ? "Her light goes out" : "Lights out", 6);
    case "funnel-falls":
      return p(cause === "mine" ? "The funnels fall" : "A funnel falls", 6);
    case "breakup":
      return p("She breaks in two", 8);
    case "toys-burst":
      return p("It's full of toys!", 9);
    case "toys-count":
      return p("Millions of toys", 7);
    case "bow-under":
      if (cause === "storm") return p("She dives!", 9);
      if (cause === "wave") return p("She's sinking", 6);
      if (
        cause === "crushed" ||
        cause === "adrift" ||
        cause === "gust" ||
        cause === "carfire" ||
        cause === "leaky"
      )
        return p("She's going!", 6);
      return p("The bow goes under", 5);
    case "stern-under":
      if (cause === "bomb") return p("She sinks", 7);
      if (cause === "crushed") return p("The ice closes over", 9);
      if (cause === "airstrike") return p("She sinks, still burning", 9);
      if (cause === "wave") return p("Under the waves", 9);
      if (cause === "leaky" || cause === "melt") return p("Glug! She sinks", 9);
      return p("Down she goes", 9);
    case "bow-lands":
    case "stern-lands":
      // On the bar: the crunch has said it; she settles later.
      if ((cause === "sandbar" || cause === "snag") && !ship.kraken)
        return null;
      return p(bottomWords(ship), 7);
    case "capsized":
      return cause === "wave" ? p("Upside down!", 9) : p(ROLL_WORDS, 8);
    case "aground":
      return cause === "rocks" ? p("On the rocks!", 8) : p(ROLL_WORDS, 9);
    case "floating-steady":
      if (cause === "rocks" && ctx.aground) return p("Resting on the rocks", 6);
      // Her roll onto her side has its own card.
      if (cause === "fire") return null;
      if (ctx.onFloor)
        return isRiverCrash(ship)
          ? p("Resting at the wharf", 6)
          : p("Resting on the bottom", 6);
      if (cause === "crushed") return p("Afloat in the ice", 6);
      return p("She stays afloat!", 8);
    case "sheltered":
      if (cause === "adrift") return p("Home at last", 9);
      if (cause === "crushed") return p("Free at last!", 9);
      // The Queen Mary rides out her blow (1.52): her end card's words.
      if (cause === "wave" && ship.wave?.blow) return p("She made it!", 9);
      if (cause === "wave") return p("She stands up!", 9);
      if (cause === "gust") return p("Sailing on!", 9);
      if (ship.kraken) return p("She got away!", 9);
      if (cause === "sandbar" || cause === "snag")
        return p("Still floating!", 9);
      if (cause === "leaky" || cause === "melt") return p("Still floating!", 9);
      if (cause === "airstrike") return p("Back with the fleet!", 9);
      if (cause === "carfire")
        return p(
          ship.fireNeverStarts ? "Every car got there!" : "Still afloat!",
          9
        );
      return p("Safe at last", 9);
    case "hatch-fails":
      return p("Waves over the deck", 6);
    case "forecastle-under":
      return null;
    // The wind's afternoon (the Vasa's): each gust, her coming back up,
    // the sea through her gunports, going over, her mast tops.
    case "gust":
      return (e.index ?? 0) === 0 ? p("A gust!", 7) : p("Another gust!", 7);
    // The snag's evening (the Arabia's).
    // The hot day (the Ice Cream Ship's).
    case "melt-soggy":
      return p("Soggy waffle!", 7);
    case "melt-cherry":
      return p("Boing!", 6);
    case "melt-boats":
      return p("Spoons ready!", 6);
    case "melt-slide":
      return p("SPLAT!", 9);
    case "melt-puddle":
      return p("The best soup ever", 8);
    case "melt-shade":
    case "melt-choc":
      return p("Still crunchy!", 8);
    case "snag-through":
      return p("Right through her!", 8);
    case "snag-fills":
      return p("The river pours in", 5);
    case "snag-leans":
      return p("She leans over", 7);
    case "snag-ashore":
      return p("Everybody's safe", 7);
    case "snag-settles":
      return p(bottomWords(ship), 9);
    case "snag-walls":
      return p("The wall holds!", 8);
    case "snag-past":
      return p("Phew! Missed it", 8);
    case "snag-bump":
      return p("Just a bump!", 8);
    case "snag-backs":
      return p("Paddles backwards!", 6);
    // The sandbar's evening (the Queen Anne's Revenge's).
    case "bar-mast":
      return p("Timber! Her mast falls", 8);
    case "bar-planks":
      return p("Water pours in", 5);
    case "bar-leans":
      return p("She leans over", 7);
    case "bar-treasure":
      return p("Off goes the treasure", 5);
    case "bar-slides":
      return p("Off the sandbar", 5);
    case "bar-settles":
      return p(bottomWords(ship), 9);
    case "bar-past":
      return p("Phew! Missed it", 8);
    case "bar-bump":
      return p("Just a bump!", 8);
    case "bar-hauls":
      return p("Heave!", 6);
    case "gust-back":
      return p("Back up!", 5);
    case "sea-in":
      return p("The sea pours in!", 8);
    case "goes-over":
      return p("Over she goes!", 8);
    case "mast-tops":
      return p("Her mast tops show", 5);
    // The Lexington's day (the airstrike's moments).
    case "strike-torpedo":
      return p("Another torpedo!", 6);
    case "strike-near-miss":
      return p("Splash! A near miss", 3);
    case "strike-bomb":
      return (e.index ?? 0) === 0 ? p("A bomb hits!", 6) : null;
    case "strike-leans":
      return p("She leans over", 6);
    case "strike-planes-gone":
      return p("The planes fly away", 5);
    case "strike-level":
      return p("Level again!", 8);
    case "strike-fire":
      return p("The fire spreads", 6);
    case "radio":
      if (cause === "storm")
        return e.index === 1
          ? p("Holding our own", 4)
          : p("The radars stop", 4);
      return p("Two long whistles", 4);
    // A wave ship's roll.
    case "rolling":
      return p("She's rolling over", 7);
    // A fire's afternoon.
    case "fire-spreads":
      return p("The fire spreads", 6);
    case "hoses-on":
      return p("Fireboats spray water", 7);
    case "fire-out":
      return p("The fire is out", 6);
    case "leaning":
      return p("She leans over", cause === "fire" ? 7 : 6);
    case "on-her-side":
      return cause === "wave" ? null : p("Over on her side", 7);
    // The giant wave's moments (the Queen Mary's, 1.52). Past her side she
    // is rolling over: "rolling" and "capsized" have those cards.
    case "leans-most":
      if (/past her side/.test(caption)) return null;
      return /steep as a slide/.test(caption)
        ? p("She leans way over!", 8)
        : p("She rocks", 4);
    case "rolls-back":
      return p("She rolls back up!", 8);
    case "steams-on":
      return p("The worst is over", 6);
    // An air raid.
    case "planes-pass":
      return p("More planes", 5);
    case "near-miss":
      return p("Splash! A near miss", 4);
    case "fires-burn":
      return p("Fires burn", 4);
    case "memorial":
      return p("Her memorial today", 6);
    // Her days adrift.
    case "flames-out":
      return p("The fire is out", 6);
    case "toilets":
      return p("No toilets! Pee-yew!", 6);
    case "tents":
      return p("Tent City", 5);
    case "tugs-arrive":
      return p("Tugboats arrive!", 7);
    case "tow-starts":
      return p("Going home", 5);
    case "line-snaps":
      return p("Twang! The line snaps", 6);
    case "docked":
      return p("Safe in Mobile!", 9);
    case "calm-sunrise":
      return p("Good morning!", 5);
    case "calm-pools":
      return p("Pool time!", 5);
    case "calm-docked":
      return p("Home on time!", 9);
    // Her month in the ice.
    case "ice-heel":
      return p("The ice tips her!", 8);
    case "ice-squeeze":
      return p("The ice squeezes", 6);
    case "ice-planks":
      return p("Crack! Her planks split", 7);
    case "ice-penguins":
      return p("Penguins!", 6);
    case "ice-rudder":
      return p("The ice breaks her!", 8);
    case "ice-everyone-off":
      return p("Everyone onto the ice", 8);
    case "ice-tents":
      return p("Tents on the ice", 5);
    case "ice-masts":
      return p("Her masts fall", 6);
    case "ice-ocean-camp":
      return p("Ocean Camp", 5);
    case "ice-floe-opens":
      return p("The ice lets go", 7);
    case "lead-opens":
      return p("The ice opens!", 8);
    case "lead-sails":
      return p("Full steam ahead!", 7);
    // The Felicity Ace's two weeks.
    case "cars-alarms":
    case "cars-rescued":
    case "cars-day-2":
    case "cars-day-3":
    case "cars-day-4":
    case "cars-day-5":
    case "cars-day-6":
    case "cars-tugs":
    case "cars-flames-out":
    case "cars-boarded":
    case "cars-tow":
    case "cars-day-12":
    case "cars-day-14":
    case "cars-leans":
    case "cars-calm-morning":
    case "cars-calm-night":
    case "cars-calm-coast":
      return carFireMomentChapter(e.kind, ship);
    // The $1 Yacht's morning.
    case "leaky-floor-wet":
    case "leaky-socks":
    case "leaky-glug":
    case "leaky-bucket":
    case "leaky-cannonball":
    case "leaky-gather":
    case "leaky-splash":
    case "leaky-last-jump":
    case "leaky-all-safe":
    case "leaky-bow-up":
    case "leaky-standing":
    case "leaky-on-bottom":
    case "leaky-dry":
    case "leaky-drives-off":
      return leakyMomentChapter(e.kind, ship);
    // The Andrea Doria's night.
    case "doria-sos":
      return p("SOS!", 7);
    case "doria-help":
      return p("Help is coming", 5);
    case "doria-ile":
      return p("The Île de France", 7);
    case "doria-all-off":
      return p("Everyone in the boats", 7);
    default:
      return null;
  }
}

/**
 * The run's chapter cards, in time order: at most `MAX_CHAPTERS`, none
 * closer than `CHAPTER_GAP_S` to another (the more important one stays;
 * the first event always does; `CHAPTER_SLOWMO_GAP_S` inside the
 * camera's slow-mo), and no words twice.
 */
export function movieChapters(
  track: SimTrack | null,
  spec: ShipSpec,
  opts: MovieChapterOptions = {}
): MovieChapter[] {
  if (!track) return [];
  const end = Math.max(
    track.endT,
    track.frames[track.frames.length - 1]?.t ?? 0,
    track.events[track.events.length - 1]?.t ?? 0
  );
  // The first event is at 0: from just before it.
  const evs = captionEventsBetween(
    track,
    spec,
    -Infinity,
    end,
    opts.openings ?? []
  );
  const candidates: (MovieChapter & { rank: number })[] = [];
  const seenKinds = new Set<string>();
  // A roll onto her side (no keel up): one card as she goes over, in its
  // slow motion, instead of the lean's earlier "on her side" or "rolls
  // over" (1.53). From her frames, never her name.
  const roll = rollOver(track);
  for (const ev of evs) {
    // Only the first rocket, boat or funnel, said as the first one.
    const firstOnly = FIRST_ONLY.includes(ev.kind);
    if (firstOnly && seenKinds.has(ev.kind)) continue;
    seenKinds.add(ev.kind);
    const e: CaptionEvent = firstOnly ? { ...ev, index: 0 } : ev;
    const ctx: CaptionContext = {
      ...captionContext(track, ev.t, ev),
      ...(firstOnly ? { first: true } : {}),
      ...(opts.hits !== undefined ? { hits: opts.hits } : {}),
      ...(opts.openings ? { openings: opts.openings } : {}),
      ...(opts.wave ? { wave: opts.wave } : {}),
      ...(opts.fire ? { fire: opts.fire } : {}),
    };
    const caption = captionText(e, spec, ctx);
    if (!caption) continue;
    const c = chapterFor(e, spec, caption, opts, ctx);
    if (!c) continue;
    if (roll && (e.kind === "on-her-side" || c.words === ROLL_WORDS)) continue;
    candidates.push({
      t: e.t,
      clock: storyClockText(spec, e.realT),
      words: c.words,
      rank: c.rank,
    });
  }
  if (roll)
    candidates.push({
      t: roll.t,
      clock: storyClockText(spec, roll.realT),
      words: ROLL_WORDS,
      rank: 9,
    });
  // The most important first (the earlier on a tie), each kept if it is
  // far enough from every card already kept and says something new.
  const byRank = [...candidates].sort((a, b) => b.rank - a.rank || a.t - b.t);
  // Played at ×1 or slower from one to the other: closer is fine.
  const slow = (t: number) => (slowMoSpeed(track, t) ?? Infinity) <= 1;
  const tooClose = (a: number, b: number) => {
    const d = Math.abs(a - b);
    if (d >= CHAPTER_GAP_S) return false;
    if (d < CHAPTER_SLOWMO_GAP_S) return true;
    return !(slow(a) && slow(b) && slow((a + b) / 2));
  };
  const kept: typeof candidates = [];
  for (const c of byRank) {
    if (kept.length >= MAX_CHAPTERS) break;
    if (kept.some((k) => k.words === c.words)) continue;
    if (kept.some((k) => tooClose(k.t, c.t))) continue;
    kept.push(c);
  }
  return kept
    .sort((a, b) => a.t - b.t)
    .map(({ t, clock, words }) => ({ t, clock, words }));
}

/** "11:40 PM — Iceberg!": a card as one line (its aria-live text). */
export function chapterText(c: MovieChapter): string {
  return `${c.clock} — ${c.words}`;
}
