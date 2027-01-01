# What we learned

Why the rules in `foundation.md` ("Play rules", "Feel rules") say what they say:
what two retired games taught, what the scores showed, and how the outside advice
held up. Add to it when a game teaches something new.

## Two games we took down

Flamelings (a flame pet) and Ever Onward (an incremental game, first called Little
Machines) left the site on 2026-12-29. Their code is in git: 11d6c137e is the last
commit with both, for example `git show 11d6c137e:lib/ever-onward/engine/sim.ts`.
Their scores are in `play-scorecard.md` ("Retired").

### Ever Onward

- **A good score is not fun.** Bots played it, a scorecard rated it over 80, every
  gate passed, and the first real playtest of all four worlds said "I have no idea
  what's going on. I don't know what I'm working towards." Somebody plays a change
  before it ships; the simulator only guards against breaking what works.
- **The goal comes first.** The top bar showed the next upgrade, never what ended
  the part or how close it was. This is why it is play rule 1.
- **Growth has to be felt.** Income grew 2 to 5 times in six minutes, and upgrades
  read "0.9 → 1.4". An upgrade changes something you can see, or it isn't offered.
- **Few choices, each one a decision.** A flood of cheap upgrades became "clicking
  orange boxes". Trade-offs that were only more buy buttons were not trade-offs:
  a real one is a dial you come back to.
- **Taking away the tapping isn't enough.** With less clicking and nothing in its
  place, people just waited. Measure the gap between decisions, not between events.
- **The number that matters is always on screen**, in one place that never moves.
- **Story sits beside the play, not in its way.** The text box between the counters
  and the upgrades was liked, and still had to move.
- **Effects belong in the scene**, not in the panels around it.

More: `docs/ever-onward/lab-notebook.md` (every tuning round) and
`docs/superpowers/specs/2026-11-01-ever-onward-engagement-research.md` (sources).
The commands and code they name went with the game.

### Flamelings

- **Again and best so far.** Its mini-games ended on a card with only Done: no Play
  again, no best score. It scored lowest of the ten games.
- **Presents that expire are pressure.** A morning present was gone by the evening.
  That is a reward for checking in, which our own list of nevers rules out.
- **Say what is lost before it is lost.** A neglected flame went out after five days
  and came back without its sparks, experience or decorations, and nothing said so.
- **What it did well:** it scored highest of the ten at showing trouble early. A
  flame that needed something looked it, long before anything happened.

### Floodgate (1.0 to 1.2)

- **A lovely thing to watch isn't a game yet.** The river was liked, and the game
  still "just isn't doing it for me": one tap gave the best moment away, and no
  plan was bigger than a swipe.
- **Plan, commit, watch, go back.** Gentry picked it out of five: build with no
  clock, then be unable to touch it, then rewind in one tap to the same flood. The
  same flood matters: only then does a change show what it did.
- **Adding things to do didn't help.** A growing town, wishes and milestones (1.2)
  were liked as ideas and changed nothing about the play.

## What the scores showed

Ten games, 2026-12-29, by reading the code:

- **Strongest:** things that combine (85%), a clear goal and quiet after loud (77%).
- **Weakest:** a brave way that pays more (43%) and secrets with a fair clue (44%).
  Danger shown early came next (63%).
- Several games need the same small thing: a useful end screen, with one tap to go
  again and one true sentence about how far you got.

With the two gone the order hardly changes (the eight left are in
`play-scorecard.md`).

## The advice we borrowed

### 20 mechanic cards, @gognaa

[The post](https://x.com/gognaa/status/2137959034422776174). Real mechanics, sold
as "addictive", which nothing in it supports. Six of our play rules come from it.

- Its numbers (100 ms windows, 5% jackpots, 3x rewards) have no sources. Children
  need wider windows: [some timing perception matures around 9 to
  11](https://www.psy.ox.ac.uk/publication/854107).
- "So close" is fair only when the progress is real. The slot-machine near miss is
  contested: [one review and its experiments did not find
  it](https://pubmed.ncbi.nlm.nih.gov/31522339/).
- It leaves out having a clear goal, and that [feeling capable, free to choose and
  connected](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf)
  is what predicts enjoyment.
- Not for the children's games: losing everything, jackpot chests, locked tools.

### 20 combat cards, @Jessica74087045

[The post](https://x.com/Jessica74087045/status/2138085409858994182), which also
advertises a course. Standard, sound craft for sword fights in real time. Our feel
rules are the part that fits.

- **Kept:** effects at the point of contact, size by force, wind-up and settle,
  forgiving hits, keeping an early tap, layered sound, slow motion only for the
  decisive blow.
- **Left out:** active frames, cancel windows, hitstun and the perfect parry. None
  of our games is a timed fight; Hardpoint takes turns.
- **Worth trying:** a 50 ms freeze as a big hit lands. No game here does it yet.
- **More is not better.** A [study of 3,018
  players](https://www.x-mol.com/paper/1307980428882448384) of one action game found
  that both no effects and extreme effects made it worse.
- **Missing:** it offers "reduced effects" but no limit on flashing, which matters
  most where a child can tap as fast as they like.
- Its timings are in frames at 60 a second. Ours are in milliseconds.
