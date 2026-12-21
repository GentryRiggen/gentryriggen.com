# Hardpoint: the opening, retold (0.87.0)

Approved by Gentry on 2026-12-20 ("Love it, write it up and build it and get it shipped. Make sure I can watch it again without restarting").

## Why

The first Play's story (`components/hardpoint/walker/SaltStory.tsx`, `lib/hardpoint/walker/origin.ts`, 0.69.0) has the right story but: lame writing (two lines of rules, then "You're the kind who climbs down holes"), a weird pace (eight lines at one fixed speed; the world in two lines, the cave in five), and no war at all: the only war picture is the dead Walkers afterwards. Gentry wants the early war, the explanation and the devastation shown, and the writing made compelling.

## Goals

- Show the war before telling the rules: Walkers terrifying at first, seen from a child's height.
- Put **you** in it: the pilot the player picked (`save.pilot`, her or him) as a child in the war, grown up stripping dead Walkers, then in the salt. Three looks before the flight suit. Drawn to the hot-pilot look (`hardpoint-hot-pilots`): grown you athletic and striking; her face may show lit by a lamp or her eye; mostly faces turned away or shadowed.
- A pace with three speeds: hard cuts and impacts (the war), dead silence (02:14), slow dissolves (the salt).
- Spoken and written: a narrator voice over every line, words always on screen, a speaker button that mutes the voice and remembers.
- Watch it again any time without restarting: the Hangar's existing "where it came from" plus a new row in the gear (settings sheet), open from the very first title.

## Non-goals and anti-goals

- No new systems, no change to training, the faction pick or the pilot pick order (pilot pick still comes before the story).
- Never name or gender the player in words; the art follows `save.pilot`.
- Never say who flew the kneeling Walker, or that the farmer is the narrator. Never explain the Stall.
- No nudges, no pulsing. A tap ends the beat playing; Skip goes to the last; reduced motion gets stills (the `useBeats` rules, 0.64).
- No slapstick, no exclamation piles (world bible tone rules).

## The narrator (Claude's call, Gentry agreed in the conversation)

The farmer: the Walker's old pilot, never named. A warm, dry, low woman's voice, mid-forties, rural, unhurried, someone who has told this to herself many times. She says "Nobody ever found out who was flying it" (a lie). The payoff is later: at Warlord the farmer climbs down ("You got up, then", `REBUILT_COPY.warlord`), and a later release can voice that line in the same voice. Not in this release.

## The script

`id` is the beat; _italics_ are the shot; quotes are the line (spoken and shown). Times are the auto pace before `paced()`; a tap always moves on.

**Part one: The Long Walk** (hard cuts, impacts, the score's war drums)

| id       | shot                                                                                                                                                               | line                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `step`   | Black. A footfall shakes the screen. A tin cup on a windowsill, rings spreading in the water. A second footfall.                                                   | none (title card: YEAR ONE)                                                                           |
| `fog`    | From a ditch in the fog: a Walker steps out of the smoke, enormous, its searchlight eye sweeping the wheat. You, a small child, flat in the mud in the foreground. | "For nineteen years, the war walked."                                                                 |
| `foot`   | Low angle: a Walker's foot coming down through a farmyard fence, splinters, a cart going over.                                                                     | "Three storeys of armour and gun, a pilot in the head. Nothing on the ground could stop one."         |
| `town`   | Night: two lines of Walkers firing across a burning town, roofs alight between them.                                                                               | "Only another Walker could. They met where the ground was worth having. The towns were in the way."   |
| `road`   | Grey morning (title card: YEAR NINETEEN): a road of carts and people walking away; you among them with a bundle, looking back at a dead Walker smoking in a field. | "By the last winter, the plain had more craters than houses, and nobody remembered who'd started it." |
| `knelt`  | Rain, a hilltop at night. You, small, watching: far off, one Walker on its knees over a cluster of roofs, shells bursting on its back.                             | "One night, in the middle of a barrage, one of them knelt down and wouldn't get up."                  |
| `nobody` | The same, closer, slower.                                                                                                                                          | "Nobody ever found out who was flying it."                                                            |

**Part two: 02:14** (the score stops dead)

| id          | shot                                                                                                                                     | line                                                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `march`     | Title card 02:14 on black, then: night, a plain full of Walkers mid-stride, eyes and searchlights burning.                               | "Two nights later, at fourteen minutes past two, every Walker on the continent stopped."                                                                |
| `dark`      | The same picture, lit to dark: the lights go out one after another across the plain. Music cut. Wind. Held.                              | "Mid-stride. Mid-shot. All of them. The war stopped with them."                                                                                         |
| `after`     | Title card TWENTY YEARS LATER. Summer: wheat to the dead Walkers' waists, a village built in one's shadow, washing strung from its knee. | "They're still out there. Towns grow up round their feet. Some nights, people swear they hum."                                                          |
| `climber`   | You, grown, in scavenger gear, high on a dead Walker in the wheat, prying a plate off.                                                   | "You grew up climbing them. Stripping whatever was left."                                                                                               |
| `hardpoint` | A working Walker, lights on, guarding a pumping station on a ridge.                                                                      | "A few were underground that night. They still walk. Whoever has one holds what's worth holding: a well, a bridge, a pass. They call that a hardpoint." |
| `surveys`   | A map table under a lamp, every circle on the map crossed out.                                                                           | "Every faction dug for twenty years. The surveys say there are none left to find."                                                                      |

**Part three: The salt** (slow dissolves, a low drone)

| id       | shot                                                                          | line                                                                                                          |
| -------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `storm`  | The farm under a storm at night, lightning (existing `plain`).                | "Then a storm took the bottom out of a farmer's field."                                                       |
| `hole`   | The hole the next morning (existing `morning`).                               | "Underneath was a salt mine nobody had worked in a hundred years. It wasn't on any map."                      |
| `rope`   | You at the lip of the hole at night, helmet lamp on, rope over your shoulder. | "The farmer told everyone to stay back from it. That night, you went down."                                   |
| `salt`   | Your lamp on white salt (existing `salt`).                                    | "Two hundred feet of rope. Then salt, white as bone, and quiet as a church."                                  |
| `shape`  | Dark cavern; the lamp finds a knee, a hand.                                   | "Something kneeling in the dark."                                                                             |
| `walker` | Her in full in the cavern, you small in front with your back to us.           | "A Walker. Not crashed. Parked. Knelt down carefully, the way you leave something you mean to come back for." |
| `frames` | The rows of frames (existing `frames`).                                       | "Behind her, rows of them, stripped bare. No numbers, no colours. One word on every keel: MERIDIAN."          |
| `climb`  | Close on her, you in front, waiting. Held: **Climb in**.                      | "Nobody else knows they're down here. Yet."                                                                   |
| `lit`    | Her eye comes on amber and lights you. Then the HARDPOINT title.              | none                                                                                                          |

## How it looks and sounds

- **Paintings** (scripts/hardpoint-paint, the 0.72 salt pipeline): new places, wide and tall: `fog`, `cup` (the `step` insert), `foot`, `town`, `road`, `knelt`, `march`, `march-dark` (an edit of `march` with every light off, so the two line up for the lights-out wipe), `after`, `climber-place` (a dead Walker in wheat), `pumps`, `surveys`, `rope-lip` (night, the hole's lip). Kept: `plain` (storm), `morning` (hole), `salt`, `cavern`, `frames`, and her cut-outs.
- **You** as cut-outs off green screen, per body (`her`, `him`): `kid` (ditch, prone, from behind; also standing small on the hilltop, from behind; also walking with a bundle, looking back), `climber` (on a Walker's shoulder prying a plate), `lamp` (at the hole's lip, rope over a shoulder), `back` (standing, back to us, looking up). Laid over the places like `salt-her` over the cavern, with their own slow drift for parallax. Painted from `ref-pilot-<body>` for the grown looks so it is the same person; outfits: a too-big wool coat, scarf and boots (child); a worn canvas jacket, climbing harness, tool belt, gloves, a climbing helmet with a lamp (grown).
- **Film language**: letterbox bars; subtitles low with a soft shadow, no glass box; title cards (YEAR ONE, YEAR NINETEEN, 02:14, TWENTY YEARS LATER) centred in the display face. Part one cuts hard with a white flash and a short shake on impacts, embers and smoke over the town and the barrage; part two's lights die in a rolling wipe from lit to dark; part three keeps the existing lamp, glints and dust with long dissolves.
- **Pace**: a line stays up for as long as the voice takes, or, with the voice off or missing, about 1.6 s plus 55 ms a character (paced); beats without a line have their own times. A tap ends a beat (voice cut, words whole), the next tap moves on; Skip goes to `climb`; Escape skips; Space/Enter/right arrow advance.
- **Sound**: the existing synth sounds on cues (footfalls, impacts, shells, the power-up); the score: war drums under part one, cut dead at `march`'s card, a low drone in the salt, her theme as her eye lights. If the score can't take a new cue cheaply, the existing cues and silence will do; the cut to silence is the must-have.
- **Voice**: the narrator's lines recorded with the existing Gemini TTS pipeline as one new speaker (`narrator`), mixed dry (no cockpit radio), played through the existing speaker one line at a time. It follows the game's Sound effects switch; the scene's speaker button (top left, beside Skip on the right) turns the narrator off and on and is remembered on the device. Words are always on screen.

## Watch it again

- The Hangar's existing replay stays.
- New: a "Watch the opening" row in the gear (`components/hardpoint/menu/SettingsSheet.tsx`), always there, opening the same film over the title. It never changes the save beyond `origin`.
- `ORIGIN_REV` goes to 2, so every save that has played sees the new opening once on the title (the existing retell path).

## Release

Hardpoint 0.87.0 (minor: a new opening). Changelog in an adult voice. Art in a new `ART_VERSION` folder only if a shipped picture changes; new files can go into the current folder (new names are fine for the year-long cache). Voice clips committed with `clips.json`.

## Left to the builder

Exact timings, the score cue's notes, the shake and flash amounts, the cut-out placements per shot, and the component split (one `OpeningFilm` replacing `SaltStory`, with the shot table as data in `lib/hardpoint/walker/origin.ts`).

## 0.88.0: the late show

Gentry, the same day: "The woman's voice in the story is lame. The story just comes off lame. It's a little long." Two writers (Claude Fable and GPT-6.3 Astra) each rewrote it from one brief, the lead merged them and both signed off on the merge.

- **Narrator: Teller**, the pirate radio host, on his late show tonight a little after two, talking to whoever is still up. "You" is his listener. Voiced by Iapetus (picked by a listening model over eight voices, then six as Teller; the farmer's Despina came near last: "folksy porch storyteller"), through a small valve set (`SET` in `scripts/hardpoint-voices.mjs`). Teller's ladder lines were re-recorded in the same voice. The old direction asked for "slow, grave" and then "a natural, lively pace" in one request; the narrator's prompt no longer says "lively".
- **The farmer** is only mentioned ("The farmer says keep off"), and keeps her voice for Warlord.
- **His signal dies in the salt.** The Stall came over the air; rock is what saved her. Nothing is said from `salt` on: the lamp finds her, MERIDIAN is laid over the frames (`stamp`), then Climb in.
- **Something slow.** A caller with no name asks for something slow the night one knelt (his ladder line "Its pilot rang the show once" pays it off later). The record (`film/slow.mp3`, Lyria, through a set) plays then and at the hole's lip, and breaks up as you go down.
- **Tune in.** The film waits on black (THE LATE SHOW) for a tap: iOS plays no sound before one.
- **Shorter**: 13 lines, about 150 words, about 85 s at the talking pace (was 20 lines, 280 words, about 2.5 min). Cut: `foot`, the year cards, the old `walker` and cavern lines.
- `ORIGIN_REV` stays 2: 0.87.0 had been out a few hours; it can be watched again from Settings or the Hangar.
