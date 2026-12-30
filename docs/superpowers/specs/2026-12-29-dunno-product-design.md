# Dunno: the whole product

Builds on the [first design](2026-12-28-quiz-design.md), which still holds for
judging, privacy and how it is built. Where they differ, this one counts. Public
file: nothing about any child.

## What it is for

A tool for parents to help their children get better at particular things. The
grown-up says what a child is working on. The child explains it out loud to Dunno,
who gets muddled and keeps a notebook of what children teach him. Both can see what
really stuck. Because answers are spoken in a child's own words, it tells knowing
something from following the steps.

One day it holds other people's questions, for other families. So the unit from now
on is a **set**: a title, a drawing, who made it, and questions.

## The loop

Grown-up aims -> child explains -> Dunno gets it -> grown-up sees what stuck, asks
about it at dinner and says something kind -> it comes back another day, asked
another way.

## Rules

- **Playing never waits for a grown-up.** Every round is still gone through and
  approved, but approval brings something (a note) and unlocks nothing. Three may wait.
- **A question takes at most 6 answers**, and a round under 10 minutes. "I don't
  know" gets the whole lesson; a miss gets the last step; then one check.
- **A mishearing never counts against a child.** Asked again once, with typing
  offered; then it is kept for the grown-up to hear.
- **Read, listen, talk** are three steps that look different. No microphone while
  they read.
- **Never show a child what the machine heard.** The transcripts can hold nonsense.
- Never, anywhere: streaks, comparing children, open chat, or anything that makes
  "I don't know" feel bad. Never in a round: a countdown or a score. A game may have
  both (see "Games"), as long as the only score to beat is the child's own.
- Few ideas for the grown-up to hold: **Today** and **Children**. The rest is set up.

## Three things a grown-up can know about a skill

- **Got it**: answered it.
- **Still had it**: answered it again on a later day, asked another way.
- **Explained it**: put Dunno right in their own words.

Only ever shown from what really happened. An empty one says "not asked yet".

## Releases

Small, each live when ready.

1. **Shorter, and no dead end** (1.3.0). The rules above.
2. **The new look.** Ink and paper. His question mark turns into what the child
   explained; its drawing is pinned to the line across the top (a dotted one for what
   comes back). A right answer gives its reason in one sentence and goes on by itself.
   The end is a page: "Today you taught me", with what comes back beside it.
   `lib/quiz/curriculum/pages.ts` holds the words and the drawing for every question.
3. **Today.** One card a child: how it went, "Hear them explain it", "Ask them
   tonight", what needs a decision, and "Seen it" with a note that Dunno reads out.
   On a child's page: every skill, and "Working on this" for up to three, which rounds
   lean towards without dropping reading.
4. **Check Dunno, and more questions.** In the last place of a round, when there is one
   for something the child got right: Dunno says how he worked something out. "Am I
   right?" Yes or No, then "What is it, then?" (grade 1) or "Where did I go wrong?"
   (grade 3). He is right about one time in four. It never opens a lesson and never ends
   as "not yet", and the right sentence is always the last thing said. Only where
   children really hold the wrong idea. Then enough questions to choose what kind of
   round to do.
5. **Make a set.** The grown-up types a topic and what they want known; Claude drafts
   up to ten questions with an answer and a hint; the grown-up edits, drops and approves
   them on one screen. A miss shows the hint, then the answer, then asks once more.
   Claude is told to refuse private facts (an address, a phone number), and the page
   says not to put them in. Not for spelling: letters said aloud are misheard.

Later, in order: comebacks that say so ("You showed me this on Tuesday"); his whole
notebook to look through; a first round that finds a child's level; a Dunno voice
that isn't the iPad's; then other families (accounts, consent under COPPA, a privacy
page, a legal read), and only then sharing sets, each looked at before others see it.

## After these: more than quizzes

It began as quizzes that earn screen time. That stays one use of it, decided by the
grown-up when they approve, and is never what the children's screens are about. What
should pull a child back is getting better than they were.

**6. The ledge game** (below). Needs no new questions: code makes the sums.

**7. My map** (the child's own page). Every skill as a place on one sheet of paper,
inked in as it is learned: _new_, _working on it_, _got it_, _explained it_. It says
what is next and shows what they couldn't do before and now can ("In December this one
stumped you"). No grade level, no percent, no red, and nothing about a brother or
sister. The grown-up's Children page shows the same map with the level of each skill,
where help is needed and where the child is flying.

**8. Keeping it even.** Levels move by themselves, up after several right answers on
different days, down quietly. A skill two levels ahead of the child's lowest in that
subject rests: it isn't dealt until the lowest has moved up. The child sees "Resting.
Main idea is next", never a lock or a scolding. Rounds always open and close on
something they do well. The grown-up can wake a resting skill. This needs the grade 2
questions first: only levels 1, 2, 5 and 6 have any, so nobody can move honestly yet.

**9. More games**, one at a time, each for a skill the map shows needs it.

## Games

Rules for all of them:

- The mechanic is the maths. Doing it well is the way to play well, not a toll
  between bits of a game.
- Speed is only for facts the child already gets right. New ones come untimed first.
- The pace follows the child, aiming at about 85% right, so a run is a stretch at any
  level and two children of different ages both have a good game.
- One score: your own best. Never a board, never someone else's.
- A miss shows the answer at once and the fact comes back later in the run.
- Answers are tapped. Speech takes seconds to work out, too slow for a game.
- What was missed goes to the map and into later rounds. A game alone never makes a
  skill "got it": that still takes an answer in the child's own words.

| Game                | What you do                                                                                                                                                                                          | Skill                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **Ledges** (first)  | Dunno stands on a ledge whose ink is running dry. Three ledges above carry answers; jump to the right one. A wrong one crumbles and drops him a ledge. Your best height is a line drawn on the wall. | Adding, subtracting, multiplying, dividing |
| **Bridge**          | A gap is 14 wide. Lay planks that add up to it. Many answers work; fewer planks go further. No clock.                                                                                                | Adding, making tens                        |
| **Leap**            | A number line with only its ends marked. Jump to where 37, or three quarters, should be. Closer is better.                                                                                           | Place value, fractions                     |
| **Ink the wall**    | Drag out a 6 by 7 patch; fit patches to fill a wall.                                                                                                                                                 | Multiplying as area                        |
| **Dunno's shop**    | Hand over the right coins and give change as the queue grows.                                                                                                                                        | Money                                      |
| **Stepping stones** | A sentence with a gap over a river: step on the word that fits.                                                                                                                                      | Word meaning                               |

## Approaches considered

- **A reward layer on the quiz** (points, unlocks). Rejected: it pays for finishing
  and not for understanding.
- **A live AI tutor.** Rejected as before: a grown-up can't check it in advance.
- **Dunno as the one being taught** (picked). It makes explaining the natural thing to
  do, makes a miss his problem too, and gives progress a home: his notebook.
- **A child picks the kind of round first.** Put off: 24 questions a grade make pools
  of eight, and it lets a child avoid numbers for good.
