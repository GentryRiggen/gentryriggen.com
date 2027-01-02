/**
 * The armoury (lib/tattletale/inside/places/armoury). Sir Clank never says a
 * word, as there is nobody in there, so the house says what he is about. It
 * tells his rule, that rows are straight, and never where a good place is.
 */
export const CLANK_WORDS = {
  "clank-hide": [
    "Sir Clank lives here. He likes a nice straight row.",
    "Rows and rows! Sir Clank checks every one.",
    "Here, everything stands in line. So can you.",
  ],
  "clank-seek": [
    "Somebody is in one of these rows. Is anything a bit crooked?",
    "Walk along the rows. Who doesn't quite fit?",
  ],
  "clank-come": [
    "Here he comes. Stand up straight!",
    "Sir Clank checks his rows.",
    "Clank, clank, clank. Here he comes.",
  ],
  "clank-wrong": [
    "Only a thing. He coughs, and he says sorry.",
    "That one was just a bit crooked.",
    "Nobody in that one. He's very embarrassed.",
  ],
  "clank-heard": ["He heard a squeak. It wasn't his knee."],
  "clank-salute": [
    "He salutes! What a perfect row.",
    "Not one thing out of line. He's so proud.",
    "A salute, for you! And he doesn't even know.",
  ],
  "clank-found": [
    "Tap, tap. There you are!",
    "He found you, and he's very pleased with himself.",
  ],
  "clank-lost": [
    "All his rows look perfect. Off he goes to bed.",
    "He never found you. Clank, clank, off he goes.",
  ],
  "clank-fine": [
    "Nobody could tell. Not even Sir Clank.",
    "As straight as a soldier!",
  ],
} as const;
