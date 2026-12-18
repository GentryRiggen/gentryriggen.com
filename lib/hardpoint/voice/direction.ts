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
  juno: {
    character:
      "Juno flies rescue. A young British woman with a quick, warm voice. Her dry humour puts people at ease. She is talking to a pilot she is falling for. When a discovery worries her, or the pilot has had a hard day, she drops the smile and speaks very simply.",
    style: "warm British woman, intimate, quick dry humour, sincere",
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
    style: "close, sincere, unforced",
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
};
