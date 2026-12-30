// What a transcriber writes for sounds that aren't speech: [BLANK_AUDIO],
// (silence), *music*, (baby crying). A bracket is only a tag when every word in
// it belongs in one. "(he hits me and I am crying)" is what somebody said.

/** Words a transcriber puts in brackets or stars. */
const BRACKETED =
  /\[([a-z_ ,.'’!-]*)\]|\(([a-z_ ,.'’!-]*)\)|\*([a-z_ ,.'’!-]*)\*/gi;

/** Something was said there, but not what. */
const LOST = /^(inaudible|unintelligible|indistinct|unclear)$/;
/** Somebody may be upset. */
const UPSET =
  /^(cry|cries|cried|crying|sob|sobs|sobbing|weep|weeps|weeping|wail|wails|wailing|whimper(s|ing)?|scream(s|ing)?|shriek(s|ing)?|yell(s|ing)?|shout(s|ing)?|howl(s|ing)?)$/;
const SOUND =
  /^(blank|silen(ce|t)|audio|musi(c|cal)|laugh(s|ing|ter)?|giggl(e|es|ing)|chuckl(e|es|ing)|applause|clap(s|ping)?|nois(e|es|y)|cough(s|ing)?|sneez(e|es|ing)|sniff(s|ing|le|les|ling)?|sigh(s|ing)?|gasp(s|ing)?|breath(s|e|es|ing)?|groan(s|ing)?|moan(s|ing)?|hum(s|ming)?|whistl(e|es|ing)|bark(s|ing)?|meow(s|ing)?|chirp(s|ing)?|beep(s|ing)?|click(s|ing)?|static|background|sounds?|speaking|foreign|rustl(e|es|ing)|thud|bang(s|ing)?|knock(s|ing)?|crosstalk|chatter(ing)?)$/;
/** What may stand beside one of those in a tag, and is no tag by itself. */
const BESIDE = new Set(
  (
    "a an and the in of on with no only is upbeat soft softly loud loudly " +
    "quiet quietly gentle sad happy dramatic heavy heavily deep playing " +
    "plays language baby babies child children kid kids dog dogs cat cats " +
    "bird birds crowd audience people person man woman speaker phone door " +
    "keyboard bell bells"
  ).split(" ")
);

const wordsIn = (inside: string) =>
  inside
    .toLowerCase()
    .split(/[^a-z'’]+/)
    .filter(Boolean);

/** The words of a sound tag, or null when somebody's own words are in it. */
function tagWords(inside: string): string[] | null {
  const words = wordsIn(inside);
  const isSound = (word: string) =>
    LOST.test(word) || UPSET.test(word) || SOUND.test(word);
  const isTag =
    words.length === 0 ||
    (words.some(isSound) &&
      words.every((word) => isSound(word) || BESIDE.has(word)));
  return isTag ? words : null;
}

const insideOf = (groups: (string | undefined)[]) =>
  groups.slice(0, 3).find((one) => one !== undefined) ?? "";

/** The words alone. Those in brackets that aren't a tag stay. */
export const withoutSoundTags = (said: string): string =>
  said
    .replace(BRACKETED, (_, ...groups: (string | undefined)[]) => {
      const inside = insideOf(groups);
      return tagWords(inside) ? " " : ` ${inside} `;
    })
    .replace(/[♪♫]/g, " ");

function hasTag(said: string, isOne: (word: string) => boolean): boolean {
  return Array.from(said.matchAll(BRACKETED)).some(
    ([, ...groups]) => tagWords(insideOf(groups))?.some(isOne) ?? false
  );
}

/** "three [inaudible]" may have been "three hundred". */
export const hasLostWords = (said: string): boolean =>
  hasTag(said, (word) => LOST.test(word)) ||
  /[[(*][^\])*]*\b(inaudible|unintelligible|indistinct)\b/i.test(said);

/** (crying), *screaming*: there are no words in it, and somebody should look. */
export const hasUpsetSounds = (said: string): boolean =>
  hasTag(said, (word) => UPSET.test(word));
