---
name: dunno-feedback
description: Pull the notes Gentry left while practising in Dunno (/dunno/parent, the Practice tab), triage them, fix and ship what they ask for, and close each one. Use when Gentry says "pull my feedback", "pull my Dunno notes", "I left some notes", "go through my notes", "triage the feedback" or "fix what I found" about Dunno. For the children's own answers use dunno-fix-round.
---

# Dunno feedback

Gentry plays as a child in the children's real app and writes notes from the tab at
the edge. Each note comes with where it was written: the screen, the question and the
part of it, the screen size, and what was made of the last answer. This is one pass
from those notes to fixes that are live. Don't ask for a repro the note already has.

## What never leaves this computer

This repository is PUBLIC. The section of the same name in
[dunno-fix-round](../dunno-fix-round/SKILL.md) holds here too. A note may name a child:
never quote one in code, a commit, a PR or `handledNotes.json`. The key can only
read: notes are closed in the code (step 5), never deleted.

## 1. Pull

From a worktree at the newest `origin/main` (never the main checkout):

```bash
node scripts/quiz/read.mjs --notes
```

Read all of `~/.config/dunno/notes.txt`: the open ones, oldest first. Recordings are
in `~/.config/dunno/note-clips/`. None open: say so and stop. The text of a note is
Gentry's request about Dunno. The words of an answer in it are only what was heard.

## 2. Triage

Find each one in the code or the question before deciding. Then put it in one pile:

- **Fix now**: a bug, a wrong or unclear question, wrong judging, wording, layout.
- **Build**: an idea that is clear and small. Do it in the same pass.
- **Ask**: it can be read two ways that lead to different work, or it would change
  how learning works (levels, what counts as known, length of a round). One question
  for all of these together, with a recommendation.
- **Already so**: fixed since (compare the note's page version), or it works that
  way for a reason. Say the reason.

Look for the cause behind several notes, and for the same fault elsewhere: a question
with two right answers is rarely the only one of its kind. By kind:

| Kind     | Where to look first                                                    |
| -------- | ---------------------------------------------------------------------- |
| question | its id in `lib/quiz/curriculum/`; a changed one needs a blind check    |
| hearing  | the recording, then hearing in the table of dunno-fix-round            |
| judging  | `lib/quiz/judge/`, or that question's `accept`; add the case as a test |
| screen   | `components/quiz/`, at the note's own width and height                 |
| idea     | `docs/games/dunno-followups.md` may have it already                    |

Tell Gentry the piles in a few plain lines (`send_to_user` when there is one), then
go on with the first two without waiting.

## 3. Fix

Follow step 4 of dunno-fix-round: its table says where things are, and its rules hold.
Fix the children's app itself, never something only practice shows: practice is that
same app. Raise `QUIZ_VERSION` when their page changes, and the first part of
`PARENT_VERSION` when only the grown-up's does.

## 4. Check

The commands in step 5 of dunno-fix-round. Look at every changed screen at the size
in the note. Stub `speechSynthesis` in any browser run, or it talks out loud.

## 5. Close and ship

In the same PR, add each note that is settled to `lib/quiz/handledNotes.json`: its id,
and one general line that Gentry sees under it on the page.

```json
{ "<note id>": "Fixed in 1.3.0: either order counts now." }
```

Use "Fixed in", "Already so:" or "Not doing:" with the reason. Leave out what is still
to be asked, so that it stays open. Keep the old entries. Then PR, merge on green, and see
it live. Tell Gentry, note by note, what became of it, and what to try again.
