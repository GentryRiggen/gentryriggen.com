---
name: dunno-fix-round
description: Pull the children's real Dunno questions and answers, work out where they struggle and whether the game or the learning is to blame, then fix and ship the causes the same day. Use when Gentry says "analyze their answers", "pull the Dunno results", "how are they doing", "do a fix round", "they played again", or gives feedback after the children have played Dunno (/dunno).
---

# Dunno fix round

One pass from what the children really said to a fix that is live. Gentry runs this
often, usually the same evening they played. Don't ask them to test, sign in or open
a console: everything below works from this computer.

## What never leaves this computer

This repository is PUBLIC, with its logs and pull requests. A child's name, words,
recording, result or struggle goes in chat to Gentry and in `~/.config/dunno` only:
never in code, a test, a fixture, a commit, a PR, a workflow or this skill. Say "short
answers were misheard", never whose or which. Recordings go to
no outside service. Reading is all this may do: never approve, change or delete a
round.

## 1. Pull

From a worktree at the newest `origin/main` (never the main checkout, which holds
other work), with `npm ci --ignore-scripts --prefix functions/quiz` done once:

```bash
git fetch origin && git log --oneline -5 origin/main -- lib/quiz components/quiz functions/quiz
node scripts/quiz/read.mjs --clips     # rounds, answers and recordings
node scripts/quiz/report.mjs --hear    # only what is new since the last pass
```

`--hear` runs the function's own speech model on this Mac (1 GB the first time).
`--all` goes back over everything. "0 answers" means nothing new: say so, and
offer `--all`. If the key is refused, say that; don't look for another way in.

Notes the grown-up left while practising are separate: `dunno-feedback` pulls and
fixes those. If `node scripts/quiz/read.mjs --notes` shows open ones, say so.

## 2. Read every answer

Read `~/.config/dunno/report.txt` from start to end, not a sample. For each miss,
blame in this order, and only reach the child when the rest are ruled out:

1. **Sound.** The `sound:` line. Telephone sound, faint, distorted, begins mid-word,
   nobody spoke.
2. **Hearing.** `now heard as` differs from what it took down then, or the words are
   nonsense next to the question. A right answer called unclear is the worst thing
   the game does: count these first. Also look for wrong ones called right.
3. **Knowing what to do.** Reading the passage aloud instead of answering, answering
   the question before, very short recordings, the same words again and again.
4. **Judging.** The words are fine and the verdict isn't.
5. **The question.** Both children, or two goes, miss it the same way; two choices
   could be right.
6. **Patience.** Minutes in a round, answers a few seconds apart (guessing), more "I
   don't know" towards the end, `took … to hear` over 10 seconds.
7. **Learning.** What is left. A skill is a real gap after two clean misses, not one.

Compare with the last pass: did the last fix do what it was for? Say so either way.

## 3. Tell Gentry

Before fixing, in a message they see right away (`send_to_user` when there is one).
Short and plain, for a parent, not an engineer:

- one line: how much of it was the game and how much was the learning
- what went wrong in the game, each with one real example and how many times
- each child: what is strong, the one real gap, and what isn't known yet
- what gets fixed now, and at most one question, only if the answer changes the work

## 4. Fix

Take the causes that hit the most answers, three to five at most, and leave the rest
in `docs/games/dunno-followups.md` (general words only). Where things are:

| Cause                        | Where                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Microphone, loudness         | `lib/quiz/client/recorder.ts`, `wav.ts`, `level.ts`                                                              |
| Hearing                      | `functions/quiz/src/whisperWorker.ts`, `model-files.mjs`, `budget.ts` (same numbers in `scripts/quiz/deploy.sh`) |
| What is said and when        | `lib/quiz/client/roundStore.ts`, `notes.ts`                                                                      |
| What is on the screen        | `components/quiz/RoundScreen.tsx`, `TalkButton.tsx`                                                              |
| Judging                      | `lib/quiz/judge/`, one question's `accept` in `lib/quiz/curriculum/`                                             |
| Length and mix of a round    | `lib/quiz/round/plan.ts`                                                                                         |
| More practice for a real gap | new questions in `lib/quiz/curriculum/` (each needs a blind check)                                               |

Try a change to hearing on the saved recordings before believing in it. Read the
Dunno section of `CLAUDE.md` first: what is typed, heard and shown has rules there.
The page and the function deploy separately, so each must work with the other one
version old. Never make the game easier to pass, so that it only looks better.

Raise `QUIZ_VERSION` whenever the children's page changes. If anything Dunno says
changed, `node scripts/quiz/run.mjs voices --check` records it in both voices on this
Mac (only what is new) and has it listened to; commit what it makes.

## 5. Check and ship

```bash
npx jest lib/quiz components/quiz scripts/quiz
npm run test:quiz                                          # when functions/quiz or lib/quiz changed
npx playwright test e2e/dunno.spec.ts --project=chromium
npm run lint && npm run type-check
```

Look at the changed screen at iPad size. Then PR, merge on green, and see it live:
"Dunno goes live" is green in Actions when the function changed, and the site
serves the new `QUIZ_VERSION`. Search the diff for the children's names first.

## 6. Close the pass

- `node scripts/quiz/report.mjs --done`, so the next pass starts where this ended.
- Tell Gentry what changed, in words about the children playing, and what to watch
  for next time. An iPad that is open offers the new version by itself.
- Note in private memory (never here) the gaps still open for each child and what
  this pass was meant to improve, so that the next one can check it.
- If this pass taught something about how to do passes, add it to this file.
