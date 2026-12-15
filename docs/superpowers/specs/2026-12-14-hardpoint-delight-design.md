# Hardpoint: impact, tells, Overdrive and rivals

Date: 2026-12-14. Gentry approved all four ("Yeah do 1, 2, 3, and 4").

## Why

Asked what makes him grin, Gentry said: "when you execute a well played hand.
You did things in the right order to optimize the effectiveness of your hand.
Doing something that plays off the next round. That's the best stuff."

So **good sequencing is what this game celebrates**. Every piece below either
makes a well-ordered turn feel great or gives you a new reason to order it well.

## Rules for all four

- No new currency, menu or deck rule. No nudges: name what the player did,
  after they did it. Never suggest a move, never pulse or glow to ask for a tap.
- Nothing new in the drills or on the fresh title (`hardpoint-simple-start`).
- The AI never peeks, and nothing here tells it more than `publicView` does.
- The art is being redrawn (black gloss, neon edges, masks for faces). Build
  effects as light, motion and sound around the art, never as edits to
  `Portrait.tsx`, `MechArt.tsx` or `OrderArt.tsx`.
- Colour: bright neon, used sparingly. Serious and sleek, not cartoonish.
- Reduced motion keeps every piece of information and drops the movement.

## 1. Impact (0.26.0)

**Beats.** Today every effect of an action starts in the same instant. One
action becomes an ordered list of beats: muzzle flash and tracer, impact (a
short freeze, sparks, the number, hull dropping), return fire, then collapse.
A pure `choreograph(events)` gives each event its start time; the board shows
the state as of the beat playing, so a mech doesn't vanish before it is hit.
Input never waits: tapping on during beats finishes them at once.

**Weight.** Bigger damage means a longer freeze, more shake and a deeper sound.
The blow that ends the battle plays in slow motion.

**Sound.** Deploy, flip, fire (one voice per faction, plus drones and the
Walker gun), hit by weight, shield, wreck, power down, turn change, orders.
Tuned for a phone speaker: the body of each sound sits above 200 Hz.

**iPhone silence.** Hardpoint's audio session is "ambient", which the
ring/silent switch mutes, and Hardpoint never offered the shared "Play sound on
silent" switch that Ever Onward has. Add it to the gear, off by default,
because turning it on pauses the player's podcast.

**Drag.** Drag a card from the hand to a legal slot or target; it lands with a
slam. Tap then tap still works exactly as before.

**Chains.** `lib/hardpoint/battle/chain.ts`, pure. A link is an action of yours
whose result needed an earlier one of yours:

| Link     | You set up                                 | It pays off                             |
| -------- | ------------------------------------------ | --------------------------------------- |
| SPOTTED  | reveal a mech (Scan, Flare, Spotter, ping) | hit it the same turn                    |
| BREACH   | destroy the last mech in a lane            | hit their Walker through it that turn   |
| OPENING  | destroy a guard                            | hit the mech behind it the same turn    |
| SHUTDOWN | jam a mech                                 | hit it with no answer while it's jammed |
| CHARGED  | Overcharge or All-In                       | that shot destroys something            |
| AMBUSH   | plant a mech face-down on an earlier turn  | its first shot destroys or hits Walker  |
| SOFTENED | damage a mech                              | another of your pieces finishes it      |

Each link in a turn raises the chain: the name and ×N show at the hit, the
sound steps up a scale, and the impact grows. Looks and sound only, never
power. The result screen shows your best chain of the battle.

## 2. Tells (0.27.0)

Bluffing is the most original thing in the game, so commanders get a poker
face that leaks. When one puts down a face-down card (or an unseen one), they
may give something away:

- A **tell** is a pause and a small movement of the portrait's frame (a glance
  aside, a lean in, going still), never new art. Each commander has their own
  habits, always meaning the same thing for them: a decoy, a real threat, an
  unseen mech.
- **Sharpness:** early commanders leak most of the time. From Captain up it is
  rarer, and some leaders fake it. Every faker is still readable over time:
  their fakes have a habit too.
- The rates live in one table, with tests that a tell is never certain, that
  fakes stay under half and that the AI's own choices don't change.
- Nothing in the game explains it. The changelog says only: "Watch their faces."

## 3. Overdrive (0.30.0)

Once per battle, when your Walker is at half hull or less, it can act. You pick
the moment, on your turn, for no power. Both sides have one. Each faction's
move wants a different order:

| Faction   | Move           | What it does                                                                                              | So you…                 |
| --------- | -------------- | --------------------------------------------------------------------------------------------------------- | ----------------------- |
| Brass     | **Hammerfall** | 2 damage to every enemy mech in a lane, hidden ones too. If that leaves the lane empty, 1 to their Walker | weaken a lane first     |
| Rattlers  | **Redline**    | Each of your mechs may fire again, just-deployed ones too                                                 | fire, Redline, fire     |
| The Quiet | **Lights Out** | All your mechs go unseen until your next turn. Firing or being hit still shows one                        | fire first, vanish last |
| Overwatch | **All Eyes**   | Reveals every enemy mech, and none can hit back this turn                                                 | look first, then fire   |

Hammerfall's numbers were 3 and 3 in the first draft. The faction matrix had
Brass beating Overwatch, its counter, 62 to 67% of the time, so it is 2 and 1,
and three cards came down with it: Artillery 6 to 5 hull, Cathedral 10 to 8
hull, Wrecker 4 to 3 attack (with Redline it fires twice in a turn). Half hull
stayed. Off in drills and for a
side with no faction. The enemy's is public: the same badge shows when theirs
is ready. Becoming ready is an event both sides see, once.

It is the biggest moment in the game: the board darkens, the name slams in, the
move lands in beats. About 1.5 seconds, and a tap skips it.

## 4. Rivals (0.27.0)

Commanders remember. The save keeps, per commander: who won last, the current
streak, what landed the last blow (a card, the Walker's gun, Overdrive or an
empty deck), how many rounds it took, and your best chain against them.

- Their opening line may bring it up: "A Militia. You finished me with a Militia."
- Once a battle they react when you play the card that beat them, only when it
  is face-up and so already public.
- Streaks get their own lines both ways, in each commander's voice.
- Same limits as other lines: 4 to 12 words, at most 60 characters with the
  longest card name in, never a hint at your move.

Save schema 15, with a migration; older saves start with nothing remembered.

## Order

0.26 Impact, 0.27 Tells and Rivals, 0.30 Overdrive (0.28 went to Blacklight, 0.29 to Old Thunder), built
side by side. The new
look and the Walkers (`2026-12-14-hardpoint-walkers-design.md`) take the
numbers after these. Overdrive's big moment leaves room for the Walker art.
