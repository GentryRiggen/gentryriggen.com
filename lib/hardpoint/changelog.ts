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
    version: "0.13.3",
    date: "2026-12-13",
    title: "Fairer ready-made decks",
    highlights: [
      "The ready-made decks are fairer to each other, and each has its own style. No card changed",
      "Ghost Ops is the sneaky one now: it swaps its Scouts for a Holo Decoy, a second Scan and a Field Repair. Siege decks that can see hidden mechs are its weak spot",
      "Long Guns keeps its big guns and Barrages behind Assault mechs and Brawlers. It has no Shadow cards now and only one Spotter, so hidden mechs can sneak up on it",
      "Blitz trades a Spotter for a second Barrage",
      "Decks you already have stay exactly as they are. To try a new list, build it in the deck builder",
    ],
  },
  {
    version: "0.13.2",
    date: "2026-12-13",
    title: "More polish",
    highlights: [
      "When someone plays an order, it shows as a slim strip on the line between the two sides. It no longer covers END TURN, your hand or their cards, and the line under your Walker reads out what it does",
      "The commander's lines hang just below their picture, so you can always read their Walker's hull and their deck and hand counts. Every line fits in two lines on a phone",
      "Cards in your deck list, Clear and Edit decks are easier to tap",
      "Fixed a hidden mix-up that could happen when a commander spoke just as a banner showed",
    ],
  },
  {
    version: "0.13.1",
    date: "2026-12-13",
    title: "Polish",
    highlights: [
      "Fixed: a bonus star from a win streak could promote you on its own. Now it fills your stars up to 3, and you still need one more win to be promoted",
      "A Strider that steps turns face up. A cloaked card that moves could only be a Strider anyway, so now that's the rule",
      "On a phone, your deck shows above the cards while you build it, so you can see what's in it without scrolling",
      "The commander's lines sit beside their picture, so they don't cover your opponent's cards",
      "Barrage and Scan outline the whole lane you aim at",
      "A card someone plays shows smaller, at their side of the board, so it doesn't hide the battle",
      "Tidier cards on the board, and the help line under your Walker never gets cut off halfway",
      "The ranked screen and the deck builder fit an iPad better",
      "If your save gets damaged, your own decks are kept when they can be. If they can't, the title says your decks were reset",
      "Starting a battle twice by accident no longer throws away the one you're in",
    ],
  },
  {
    version: "0.13.0",
    date: "2026-12-13",
    title: "Ranked",
    highlights: [
      "New: Ranked, the big button on the title. Climb 10 ranks, from Recruit to Warlord, by winning battles with your own deck",
      "Each rank has 3 stars. Win and you get a star. Fill all 3 and win once more to be promoted. Lose and a star goes. Lose with no stars and you drop a rank",
      "Recruit, Sergeant, Captain and General are floor ranks: once you get there, you can never drop below",
      "Win 3 in a row and every win after that gives a bonus star, until you reach Colonel",
      "Your rank picks who you fight: Sergeant Brix for new recruits, all the way up to Warlord Kessra for Generals and Warlords. At the top, every win counts as a Warlord victory",
      "After a ranked battle you see the star you won or lost. Promotions get a big moment",
      "Each rank has its own badge. Tap All ranks to see them all",
      "New players start with Assault and Shadow cards and a new deck, Vanguard. Siege cards unlock at Sergeant. Locked cards show in the deck builder, greyed out",
      "If you played before, every card is open and you start higher up, depending on how far you got",
      "The old battle picker is now Practice: fight anyone, any time, and your rank stays the same",
      "Card changes: Scan now costs 0, EMP costs 1, and Artillery costs 6. Shadow decks are stronger, and two Artillery no longer beat everything",
    ],
  },
  {
    version: "0.12.0",
    date: "2026-12-13",
    title: "Build your own deck",
    highlights: [
      "Big change: runs are gone. No more map, rewards, depots, events, elites or modules. Now you build your own deck and pick who to fight",
      "Tap Decks on the title to build. You have three decks. Each one needs exactly 15 cards, with at most 2 of any card",
      "Cards come in doctrines: Assault (fast and cheap), Shadow (hidden and tricky), Siege (sees and hits from the back) and Neutral. A deck can use 2 doctrines, and Neutral cards are free",
      'The builder tells you in plain words what\'s wrong (like "Needs 15 cards (has 13)"), and Save waits until the deck is ready',
      "Three decks are ready to play: Blitz, Ghost Ops and Long Guns. Change them however you like",
      "New card: the Strider, an Assault mech with Legs built in. Once a turn it can step to an empty slot next to it",
      "Tap Battle, pick your deck, then pick any of the six commanders. Each one has their own deck, and every Walker has 20 hull. Sergeant Brix is the easiest, Warlord Kessra the hardest",
      "After a battle you're back at the picker, with Play again. Your wins and losses are counted for each commander and each deck",
      "Your settings and your win counts are kept. A run you were in the middle of is over, and the title says so once",
    ],
  },
  {
    version: "0.11.0",
    date: "2026-12-13",
    title: "The map",
    highlights: [
      "New: the map. The ladder is gone. A run now climbs a map of 6 rows, and you pick where to go next. Every road ends at Warlord Kessra",
      "Tap a stop to see what's there, then tap the big button to go. The road you took stays lit, the stops you can reach have an outline, and the rest are dimmed",
      "Battles and elite fights sit on the map with the commander's face on them. Every road has 3 or 4 fights before the Warlord. Some roads have elites and some go round them. Major Rook and General Varga can be elites now too",
      "Depots: the crew has time for one job. Repair your Walker by 8, upgrade any card one step, or leave a card behind. Your deck can't go below 8 cards",
      "Caches: a free crate. Pick 1 of 2 things, a little smaller than a battle reward",
      "Events: eight things that can happen on the road, like a wreck in the dunes, a deserter selling a module, or a burning ammo dump. Each has two choices, and the cost is written on the button before you pick",
      "One event is a swarm of scrap drones: fight through them for a reward, or take the long way round and lose 2 hull",
      "A run you started before this update carries on along its old ladder, so nothing is lost",
      "Warlord Kessra and General Varga are tuned for the new map",
    ],
  },
  {
    version: "0.10.0",
    date: "2026-12-13",
    title: "Modules and elite fights",
    highlights: [
      "New: modules. A module is a bonus your Walker keeps for the whole run, like a lucky charm. Twelve to find, each with its own little icon",
      "Every run starts with a choice of two modules. Pick one before the first fight",
      "Battles 2 and 4 are now elite fights, marked with a skull on the ladder. Captain Okoro and Colonel Harrow bring tougher decks and bigger Walkers. Beat one and, after your reward, you pick one of three new modules",
      "Some of the modules: Reinforced Frame (big mechs get 2 extra hull), Hot Barrels (your first shot each turn hits 1 harder), Deep Hand (hold 7 cards and start with one more), Scrap Shield (the first hit on your Walker does nothing), Intel Feed (one enemy lane is watched, and anything that walks into it shows)",
      "Your modules sit in a small row on the ladder and in battle. Tap one to read what it does. The end of a run lists the ones you had",
      "Commanders have a module too, shown when they walk in and when you tap their face. Warlord Kessra has a Scrap Shield, so her first hit is free",
      "Warlord Kessra's deck is a little tougher, to make up for your modules",
      "Fairer hidden cards: a hidden Stalker that fires is no longer named, whether it gets shot back never gives away a hidden Stalker, and card numbers say nothing about the order you'll draw them",
      "Bumping into a hidden Stalker now uses up that mech's shot for the turn. It still shows the Stalker",
    ],
  },
  {
    version: "0.9.0",
    date: "2026-12-13",
    title: "Orders",
    highlights: [
      "New kind of card: orders. They have no mech. Play one for power and it happens at once, then it's used up. Orders are dark cards with an ORDER tag",
      "Scan (1 power): shows every enemy mech in one lane, hidden Stalkers too, and you draw a card",
      "EMP (2): pick an enemy mech you can see. It can't fire, step or hit back until its next turn is over. It wears a JAMMED badge until then",
      "Field Repair (2): up to 4 hull back on one of your mechs, or 3 on your Walker",
      "Overcharge (1): one of your ready mechs hits 2 harder on its next shot this turn",
      "Barrage (3): 2 damage to every enemy mech in one lane, even hidden ones, and they show",
      "Tap an order and the places it can go light up, with what it would do there. When anyone plays an order, it shows face-up for a moment, so you always see what they played",
      "Your starting deck swaps a Holo Decoy for a Scan. Recruits after a win sometimes offer an order. Orders can't be upgraded",
      "Captain Okoro scans and jams, General Varga brings a Barrage, and Warlord Kessra has a few tricks too. Commanders have something to say when you play a big order, and when they play theirs",
      "How to play has a new Orders page",
    ],
  },
  {
    version: "0.8.0",
    date: "2026-12-13",
    title: "Commanders",
    highlights: [
      "Every commander has a face now: six new portraits, from Sergeant Brix's dented scrapyard helmet to Warlord Kessra's horned crown",
      "Before each battle the commander walks in to introduce themselves, with their Walker's hull and a few words. Tap anywhere to skip straight to the fight. The Warlord arrives with warning stripes",
      "In battle their face sits by their Walker and changes: smug, angry when you hit them hard, worried when their Walker is low, grinning when they hurt you",
      "They talk back now and then: a short line when you break one of their mechs, when they break one of yours, or when a Walker takes a big hit. They brag and bluff, but they never tell you what to do",
      "Tap their face to read who they are",
      "Win and their Walker blows apart, they say their last words, and a big DEFEATED stamp lands. Lose and they gloat",
      "New on the title screen: Commander chatter (turn their lines off) and Sound (a few new sounds for the commanders)",
    ],
  },
  {
    version: "0.7.0",
    date: "2026-12-13",
    title: "Legs",
    highlights: [
      "A new upgrade after a win: Legs. A mech with Legs can step one slot a turn to an empty slot next to it: left, right, forward or back",
      "Stepping costs no power and doesn't give the mech away: a cloaked card stays cloaked, and a hidden Stalker stays hidden. It can step before or after it fires, but not on the turn it's deployed",
      "Tap the mech: the slots it can step to show MOVE. Tap one and the mech stays picked, so you can still fire. Cards with Legs show a LEGS badge",
      "A Drone Bay with Legs slides along the back row only. Decoys can't take Legs",
      "Smarter enemies: they step into an open lane to hit your Walker, out of reach of a shot that would destroy them, and in front of a mech to guard it. They also value finding your hidden cards, send Spotters where your face-down cards are, and only build a Drone Bay when it has something to shoot",
      "From Colonel Harrow on, commanders bring a mech with Legs, the boss too",
      "Spotters now hit for 2 (was 1) and a Drone Bay has 4 hull (was 3): decks with them were losing too often",
    ],
  },
  {
    version: "0.6.0",
    date: "2026-12-13",
    title: "New mechs: Stalker, Drone Bay, Spotter",
    highlights: [
      "New mechs: Stalker, Drone Bay, Spotter. Find them in Recruit rewards after a win (your starting deck stays the same)",
      "Stalker: the enemy sees an empty slot, with no cost, even after it fires. It hits either slot of its lane, past a guard. A Scout deployed in its lane, a Spotter, or a hit shows it",
      "Aim past a hidden Stalker, or at the Walker through its lane, and you bump into it: it shows itself and your mech can still pick another shot",
      "Drone Bay: back row only. Its drones hit any revealed enemy mech, in any lane, and nothing can hit back. It can't hit the Walker",
      "Spotter: when it's deployed, every enemy mech in its lane turns face-up, hidden Stalkers too",
      "Captain Okoro now hides Stalkers among his Decoys, Colonel Harrow brings Spotters and Lancers, and General Varga a Drone Bay",
      "Fixed: the enemy's Walker gun said USED through your whole turn. Now it says FIRED (it shot last turn) and is ready again on their turn",
      "More fixes: two open tabs no longer save over each other (the second says Hardpoint is open in another tab, with Play here). An upgrade reward that couldn't be taken is offered again instead of doing nothing. A damaged save keeps your best run and says so on the title screen, as does a save that can't be written. Targets and the repair preview now stay still instead of pulsing, and the update button waits while How to play is open",
    ],
  },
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
