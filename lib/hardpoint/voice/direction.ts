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
      "Brix is a salvage welder and a lay preacher. Big gravelly American voice, easy with his crew, wry about the repair bill. He blesses every machine he strips. When a pilot falls he speaks plainly and quietly.",
    style: "warm gravelly American welder, wry, grounded",
  },
  okoro: {
    character:
      "Okoro is a stage magician turned battlefield trickster: velvety, theatrical, amused, flirting with the audience. He rolls words around like a coin across the knuckles, then springs the punchline softly.",
    style: "velvety stage magician, sly, amused, theatrical",
  },
  rook: {
    character:
      "Major Rook is a British woman dictating to her clerk, Perkins. A low, clear, exact delivery with a dry pause before a correction. She believes in due process. Under pressure she chooses her words even more carefully.",
    style: "measured British woman, crisp diction, dry understatement",
  },
  harrow: {
    character:
      "Colonel Harrow is a British woman in her fifties, a patient tracker who reads lips and signs to her hounds. Low, dry, close to the microphone. She takes a breath to look before she speaks. No affectation.",
    style: "mature British woman, low and still, observant, dry",
  },
  varga: {
    character:
      "General Varga led a brass band before he led a parade. A rich carrying British voice with a conductor's sense of timing. He needs the crowd to love him. After a fall he lowers his voice and stops the music.",
    style: "resonant British bandleader, musical, proud, never shrill",
  },
  kessra: {
    character:
      "Warlord Kessra rules the last fortress in the snow. A regal older woman: low, slow, ice-cold and completely certain. Quiet, dignified menace, perfectly clear diction. She never shouts, never rasps, and is faintly amused.",
    style: "older woman, low, slow, regal, ice-cold certainty",
  },
  vane: {
    character:
      "Marshal Vane is ancient money: a deep, plummy, upper-class English aristocrat, bored and mildly disgusted, with long vowels and dry pauses. He delivers insults as if reading a wine list.",
    style: "deep, plummy upper-class English, bored, dry contempt",
  },
  rattle: {
    character:
      "Boss Rattle leads a convoy on the coast. A fast young American voice carrying over the engines. They laugh at risk, hate silence and check on their crew. A fall brings them right down to earth.",
    style: "quick American convoy driver, wind in their voice, wry",
  },
  wren: {
    character:
      "Wren is a soft-spoken young Englishwoman: humble, apologetic, eerily calm. Close to the microphone, hushed but clearly voiced, kind and a little unsettling, as if tucking you in.",
    style: "young British woman, hushed, gentle, apologetic, eerily calm",
  },
  pell: {
    character:
      "Director Pell is an American woman who spent the war watching screens. She dictates a precise record to her wife Denise, brisk and cool. A detail she cannot account for unsettles her more than a direct hit.",
    style: "precise American woman, brisk and composed, watchful",
  },
  ratchet: {
    character:
      "Corporal Ratchet is a street racer of twenty-two from the coast road. A quick, bright young American woman, a little breathless, cocky, always on the clock. She talks like the fight is a race. Beaten, she slows right down and goes quiet.",
    style: "young American woman, fast, cocky, breathless racer",
  },
  teller: {
    character:
      "Teller hosted a pirate radio show the whole plain listened to through the war, and still does the late show. He is in his sixties. A deep, warm, tired American late-night radio voice, close to the microphone, dry, friendly and a little sad. He talks to his opponent like a caller on the line.",
    style: "tired deep American late-night radio host, dry, intimate",
  },
  odell: {
    character:
      "Sergeant-Major Odell is a British drill instructor in his fifties who trained half the Legion. Gravelly, clipped, loud but controlled, parade-ground timing, dry as dust. He grades everything. When a pilot falls he drops to a low, plain voice.",
    style: "gravelly British sergeant-major, clipped, parade-ground, dry",
  },
  imre: {
    character:
      "Lieutenant Imre is a twenty-year-old drone pilot raised in a weather station, with a soft Central European lilt. Polite, soft, a little distracted, as if half listening to his drones. He talks to them more than to people.",
    style: "young soft-spoken man, polite, distracted, gentle accent",
  },
  gristle: {
    character:
      "Ma Gristle ran the coast quarries' blasting crew for forty years. A warm, low, husky Scottish woman in her late forties, unhurried, amused, calling everyone pet. She counts down calmly before a blast. Nothing rattles her.",
    style: "Scottish woman, warm, low and husky, unhurried, amused",
  },
  hollis: {
    character:
      "Keeper Hollis keeps the Quiet's archive of every voice they overheard. A quiet, precise British woman in her forties, soft, low and exact like a librarian, faintly amused, never raising her voice. She notes everything aloud as if filing it.",
    style: "quiet precise British woman, soft and low, librarian, amused",
  },
  narrator: {
    character:
      "Teller hosts the late show on a pirate radio station the whole plain has listened to since the war. He is in his sixties. It is past two in the morning, he is alone in a small studio with one lamp, and a few dozen people are awake to hear him. A deep, warm, tired American voice, close to the microphone. He is talking, not announcing: the way a man talks to one person across a kitchen table when both should be in bed. He has told this on air every year and stopped decorating it long ago. Dry. He never sells a line, never pauses for effect and never lifts the end of a sentence.",
    style:
      "tired late-night radio host, deep American, dry, plain, off the cuff",
  },
  farmer: {
    character:
      "The farmer whose field the storm opened, a woman in her forties who flew a Walker in the war and has never told anyone. A warm, low, dry American country voice, unhurried, close, plain words, no performance. She keeps her feelings under the words; they show only in a pause.",
    style: "warm low American country woman, dry, unhurried, intimate",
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
  | "story"
  | "found";

export const MOOD: Readonly<Record<Mood, { scene: string; style: string }>> = {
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
    scene: "The other machine is close to falling. The pilot is still in it.",
    style: "focused, alert",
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
    style: "restrained, taking in the silence",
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
    style: "quiet concession, plain, a breath between sentences",
  },
  victory: {
    scene:
      "The rival Walker is down. They keep the ground and make sure the pilot gets home.",
    style: "quiet, respectful, no gloating",
  },
  ally: {
    scene: "They are talking to a pilot on their own side, off the field.",
    style: "warm, for once",
  },
  story: {
    scene:
      "He is on air between records, talking at an ordinary conversational pace.",
    style: "conversational, matter-of-fact, low energy, no drama",
  },
  found: {
    scene:
      "Years after the war she climbs down into the salt and finds the Walker she knelt down there in the war standing again, rebuilt by the young pilot in front of her. She says it to the machine more than to the pilot, a dry four words with everything under them.",
    style: "quiet, dry, proud underneath, a held breath, almost a smile",
  },
};
