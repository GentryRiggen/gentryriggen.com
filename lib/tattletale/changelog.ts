import type { GameRelease } from "@/components/game-kit/menu/GameVersions";

/**
 * What changed in each Tattletale release, newest first. Shown on the
 * Versions page. Every bump of TATTLETALE_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young player or their parent would
 * follow.
 */
export const CHANGELOG: readonly GameRelease[] = [
  {
    version: "0.4.0",
    date: "2027-01-01",
    title: "Keep your marks anywhere",
    highlights: [
      "Sign in from the menu, with a grown-up's email and no password, and your marks, your nights and Gran's notebook are on every iPad you play on. You never have to",
      "Played on two iPads already? Every mark from both is kept",
      "Tattletale is on the games page now, with all the others",
      "When there is a new version, the card that says so stays off the nights and the Play button, and waits until your round is over",
    ],
  },
  {
    version: "0.3.0",
    date: "2027-01-01",
    title: "The band moves in",
    highlights: [
      "Real music, with a tune of its own: a sneaky band with a plucked bass, finger snaps, brushes, a clarinet and a trumpet",
      "The band plays what Gran is up to. Far away it tiptoes, next door it starts to hurry, and when she leans over you it can hardly stand it",
      "When she pokes you, everybody stops. If she is wrong the trumpet laughs at her; if she is right, run",
      "The tall clock ticks in time, and her slippers are easier to hear over the music",
      "On an iPhone or iPad the game now plays even when the device is on silent. You can turn that off in the menu",
    ],
  },
  {
    version: "0.2.0",
    date: "2027-01-01",
    title: "Look first, then hide",
    highlights: [
      "Look round the house for as long as you like before anybody counts. Press Ready when you have a plan",
      "A drag always looks round and never moves you. Two fingers go closer. Find me brings you back",
      "Tap any floor and you find your own way there, stairs and all. The stairs are much easier to tap, and quicker to climb",
      "No more pushing. Pick a thing up and carry it, upstairs too, and put it down where you tap. So the real chair really can go in the pantry",
      "When you are a thing, what you can do is at your feet, and Shh is always in the same place by your thumb",
      "You can see what Gran is about to touch, and where she is when she is out of sight",
    ],
  },
  {
    version: "0.1.0",
    date: "2027-01-01",
    title: "Ready or not",
    highlights: [
      "The first try of a hide and seek game. Gran counts, and you turn into something in her house: a lamp, a chair, a teapot. There are 24 things to be",
      "Gran never cheats. She knows her own house, and she reads what it tells her: an open door, a muddy footprint, one chair too many",
      "So make the house lie for you. Push the real chair somewhere silly, and be the chair",
      "She uses her things. She may sit on you, water you or hang her hat on you. Press and hold to keep the giggle in",
      "Afterwards the house tells you what gave you away, and how you fooled her",
      "Six nights, all open from the start, and a new trick of Gran's on each",
    ],
  },
];
