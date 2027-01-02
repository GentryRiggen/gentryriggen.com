/**
 * What is said in the museum: Bones can't talk, so the narrator does, and not
 * much. His one rule has to be heard by whoever can't read it. The rules of
 * script.ts hold here too.
 */
export const BONES = {
  "bones-lost": ["Bones lost his bone. Bring it back to him!"],
  "bones-still": ["He only sees things that move."],
  "bones-night": ["Good night, Bones."],
  "bones-keeps": ["Bones is keeping you!"],
  "bones-day": ["Look, it's morning!"],
  "bones-you": ["You are Bones. Somebody wants your bone!"],
  "bones-gone": ["Your bone is gone!"],
  "bones-back": ["Your bone is back! Who was it?"],
} as const satisfies Record<`bones-${string}`, readonly string[]>;
