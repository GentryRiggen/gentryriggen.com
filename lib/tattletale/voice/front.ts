/**
 * What the title says, for whoever can't read it yet: the three ways to play
 * (`front-`), and the places as they are chosen (`to-`). The rules of
 * script.ts hold here too.
 */
export const FRONT = {
  "front-hide": ["Hide. Somebody will come looking for you."],
  "front-seek": ["Seek. Somebody is hiding, and you find them."],
  "front-friend": ["Play with a friend, each on your own iPad."],
  "front-thing": ["Be one of her things."],
  "front-hiding": ["Or just hide, as yourself."],
  "to-house": ["Gran's house. Six nights, and each one is harder."],
  "to-gran": ["The living room. You can walk all around in it."],
  "to-boat": ["Gran's boat. Hold on when it rolls."],
  "to-museum": ["The museum, at night. The dinosaur is awake."],
  "to-armoury": ["The armory. One of the suits of armor can walk."],
} as const satisfies Record<
  `front-${string}` | `to-${string}`,
  readonly string[]
>;
