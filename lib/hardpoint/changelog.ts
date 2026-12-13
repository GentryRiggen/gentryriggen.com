/**
 * What changed in each Hardpoint release, newest first. Shown on the
 * Versions page.
 *
 * Every bump of HARDPOINT_VERSION needs a new entry at the top (a test
 * enforces it).
 */
export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  highlights: string[];
}

export const CHANGELOG: readonly Release[] = [
  {
    version: "0.5.0",
    date: "2026-12-13",
    title: "How to play",
    highlights: [
      "A new How to play guide: six short pages on the goal, your turn, who can hit what, guards, hitting the Walker and cloaked cards. Swipe or tap Next",
      "It opens by itself before your first battle. Open it again any time from How to play on the title screen or the ? button in a battle (the enemy waits while you read)",
      "Artillery cards now say ANY LANE: they can hit the front of any lane, not just their own",
      "Both Walker bars show their gun: 1 DMG while it can still fire this turn, USED once it has. Tap your Walker to aim yours",
      "Shots are easier to follow: the enemy mech that fires lights up red, enemy shots stay on screen a little longer, Walker guns fire a thin blue tracer, and a shot across lanes is labelled ANY LANE",
      "Tap any card, or a Walker, to read what it is. A face-down enemy card tells you what it could be, like a Brawler or a Lancer",
      "END TURN no longer pulses, and ready mechs glow without blinking: the game shows you what's ready, never what to do",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-12-13",
    title: "Runs",
    highlights: [
      "Start a run: beat six computer commanders in a row, from Sergeant Brix up to the boss, Warlord Kessra, and her huge Walker",
      "Your Command Walker keeps its damage from battle to battle, so look after it",
      "After every win, pick a reward: upgrade a card's Guns or Plating, recruit a new mech, or repair your Walker",
      "Upgraded cards show little badges and their new numbers. Tap View deck on the map to see your whole deck",
      "Your run saves as you play, even in the middle of a battle. Close the game and carry on later",
      "A run summary shows how far you got and your best run. Quick enemy turns is a new setting on the title screen",
      "Fixes: Holo Decoys fit on small screens, a mech that just landed shows a clock instead of looking used up, every mech can only hit the Walker when its own lane is clear, and the side going second starts with 4 cards",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-12-13",
    title: "First battle",
    highlights: [
      "Tap Deploy to fight a computer commander across three lanes",
      "Your mechs land cloaked: the enemy sees only what they cost until they fire or get hit",
      "Scouts, Brawlers, Lancers, Artillery and Holo Decoys, each hitting different slots (the little grid on every card shows where)",
      "Front mechs guard the back row, hit mechs shoot back if they can reach, and an open lane lets you hit their Command Walker",
      "Your Command Walker's gun can plink any revealed mech once a turn",
      "Tap a target to see the damage before you fire. Topple their Walker to win",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-12-13",
    title: "Mechs, not ships",
    highlights: [
      "The game is now Hardpoint: walking war machines instead of warships, with a new icon",
      "Coming next: your first battle. Three lanes, cloaked mechs and a Command Walker to topple",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-12-12",
    title: "Raise the flag",
    highlights: [
      "A title screen, a home-screen icon and this page (back when it was called Broadside)",
      "Coming next: your first battle",
    ],
  },
];
