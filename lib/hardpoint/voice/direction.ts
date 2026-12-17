/**
 * How each commander is played (0.58.0), for the recording script only:
 * nothing in the game imports this. Changed one? Raise that commander's
 * `take` in ./cast.ts, and their lines are recorded again.
 */

import type { SpeakerId } from "./cast";

interface Direction {
  /** Who they are, for an engine that takes a paragraph. */
  character: string;
  /** The same in a few words, for one that drifts if told more. */
  style: string;
}

export const DIRECTION: Readonly<Record<SpeakerId, Direction>> = {
  brix: {
    character:
      "Sergeant Brix runs a scrapyard and crushes Walkers for fun. A huge, gravelly, blue-collar American bully, loud and delighted with himself, who chews every word and talks like he's leaning on a fence insulting your car. Comic, never evil.",
    style: "gravelly, loud, blue-collar American bully, gleeful",
  },
  okoro: {
    character:
      "Okoro is a stage magician turned battlefield trickster: velvety, theatrical, amused, flirting with the audience. He rolls words around like a coin across the knuckles, then springs the punchline softly.",
    style: "velvety stage magician, sly, amused, theatrical",
  },
  rook: {
    character:
      "Major Rook is a fussy, rigid British officer obsessed with procedure. Clipped, precise, every consonant ironed flat, deadpan, with barely contained outrage whenever anything is out of place.",
    style: "clipped, precise British officer, deadpan, fussy",
  },
  harrow: {
    character:
      "Harrow is a hunter who has spent years alone in the woods. A low, dry, patient British voice, close to the microphone, almost a murmur. Never hurries. Dark, very dry humour.",
    style: "low, dry, patient British murmur, quiet menace",
  },
  varga: {
    character:
      "General Varga is the most bombastic general alive: a booming, operatic British showman who bellows every line to the back row, adores himself and his guns, and is hilariously wounded by any slight.",
    style: "booming, grand, operatic British general, bellowing, self-adoring",
  },
  kessra: {
    character:
      "Warlord Kessra rules the last fortress in the snow. A regal older woman: low, slow, ice-cold and completely certain. Quiet, dignified menace, perfectly clear diction. She never shouts, never rasps, and is faintly amused.",
    style: "low, slow, regal, ice-cold certainty, quiet menace",
  },
  vane: {
    character:
      "Marshal Vane is ancient money: a deep, plummy, upper-class English aristocrat, bored and mildly disgusted, with long vowels and dry pauses. He delivers insults as if reading a wine list.",
    style: "deep, plummy upper-class English, bored, dry contempt",
  },
  rattle: {
    character:
      "Boss Rattle is a manic young American daredevil showman: fast, breathless, voice cracking with glee, shouting over engines, having the best day of their life, win or lose.",
    style: "manic, breathless, shouting with glee",
  },
  wren: {
    character:
      "Wren is a soft-spoken young Englishwoman: humble, apologetic, eerily calm. Close to the microphone, hushed but clearly voiced, kind and a little unsettling, as if tucking you in.",
    style: "hushed, gentle, apologetic, eerily calm, British",
  },
  pell: {
    character:
      "Director Pell runs surveillance and trusts nobody. A tense, clipped American woman talking fast and low as if the room is bugged, who snaps into outrage when surprised and then smooths it over.",
    style: "tense, clipped, paranoid, fast and low",
  },
  juno: {
    character:
      "Juno is a young British rescue pilot, quick, warm and teasing, a little breathless, always half laughing. She is talking face to face with the pilot she has fallen for, and trying, not very hard, to hide it. Natural and intimate, never theatrical.",
    style: "warm, teasing, young British woman, smiling, intimate",
  },
  cass: {
    character:
      "Cass is a young British scout who rides out alone at night. A soft, low, warm voice, dry and a little shy, gentle humour, unhurried. He is talking face to face with the pilot he has fallen for. Natural and intimate, never theatrical.",
    style: "soft, low, warm, shy young British man, gentle, intimate",
  },
};

/** What is happening as they say it. */
export type Mood =
  | "intro"
  | "rematch"
  | "memory"
  | "playerBigHit"
  | "playerDestroysMech"
  | "theyDestroyMech"
  | "theyHitWalkerHard"
  | "lowHull"
  | "playerLowHull"
  | "playerOverdrive"
  | "theyOverdrive"
  | "playerDoubleKill"
  | "theyDoubleKill"
  | "playerClearsBoard"
  | "theyClearBoard"
  | "playerTrap"
  | "theyTrap"
  | "longBattle"
  | "defeat"
  | "victory"
  | "ally"
  | "close";

export const MOOD: Readonly<Record<Mood, { scene: string; style: string }>> = {
  close: {
    scene:
      "Off duty, in the hangar, close enough to touch. Just the two of them.",
    style: "close, sincere, a smile in it",
  },
  intro: {
    scene: "They greet an opponent before the fight, sure they will win.",
    style: "confident, teasing",
  },
  rematch: {
    scene:
      "They are facing someone they have fought before, and pick up the argument where it was left.",
    style: "familiar, needling",
  },
  memory: {
    scene:
      "They recognise an old war machine, and something true slips out before the act comes back.",
    style: "quieter, caught off guard",
  },
  playerBigHit: {
    scene: "Their own machine was just hit hard. It hurt.",
    style: "stung, winded",
  },
  playerDestroysMech: {
    scene: "One of their own was just destroyed.",
    style: "put out, covering it",
  },
  theyDestroyMech: {
    scene: "They just destroyed an enemy machine, and enjoyed it.",
    style: "pleased",
  },
  theyHitWalkerHard: {
    scene: "They just landed a huge hit on their opponent.",
    style: "triumphant",
  },
  lowHull: {
    scene:
      "Their machine is falling apart around them, and they are pretending it isn't.",
    style: "rattled, hiding it",
  },
  playerLowHull: {
    scene: "Their opponent is nearly finished, and they can taste it.",
    style: "closing in, savouring it",
  },
  playerOverdrive: {
    scene: "Their opponent just did something enormous they never saw coming.",
    style: "astonished",
  },
  theyOverdrive: {
    scene: "They are letting loose the biggest weapon they have, once only.",
    style: "building to something huge",
  },
  playerDoubleKill: {
    scene: "Two of their own were just destroyed, one after the other.",
    style: "incredulous, losing their composure",
  },
  theyDoubleKill: {
    scene: "They just destroyed two enemy machines, one after the other.",
    style: "on a roll, delighted",
  },
  playerClearsBoard: {
    scene: "Their whole army is gone, and they are suddenly alone out there.",
    style: "taken aback, covering it",
  },
  theyClearBoard: {
    scene: "They just wiped out their opponent's last machine in the field.",
    style: "smug, enjoying the silence",
  },
  playerTrap: {
    scene: "They just walked straight into their opponent's trap.",
    style: "caught out, indignant",
  },
  theyTrap: {
    scene: "Their opponent just walked straight into the trap they laid.",
    style: "sly, delighted with themselves",
  },
  longBattle: {
    scene: "The fight has gone on far longer than they expected.",
    style: "conversational, a little weary, almost fond",
  },
  defeat: {
    scene:
      "Their machine has gone down. These are their last words over the radio, a real pause after each sentence.",
    style: "beaten, slower, letting each sentence land",
  },
  victory: {
    scene: "They have just won.",
    style: "victorious, unhurried",
  },
  ally: {
    scene: "They are talking to a pilot on their own side, off the field.",
    style: "warm, for once",
  },
};
