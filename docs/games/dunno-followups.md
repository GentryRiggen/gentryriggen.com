# Dunno: what is left

Release 1 is built and reviewed: rounds, lessons, 48 questions (24 a grade) and the
parent's page. This is what it doesn't do yet. The design is
[the spec](../superpowers/specs/2026-12-28-quiz-design.md). This file is public:
nothing about any child goes in it.

## Before or right after the first real rounds

- **Try the judge live**, before anyone plays: `node scripts/quiz/run.mjs judge-eval`. It says the price and asks first (about $1.50, never more than $13.37), then says GOOD ENOUGH or lists the misses. Claude has never been called for real.
- **Make up a worry** and say it, once on a question and once on a reading. Both must show under "Please look at this first".
- **Whisper on children's voices.** It has only heard made-up adult ones. If it does badly, Google's `short` is behind the same switch (`TRANSCRIBER`, `functions/quiz/src/transcribe.ts`).
- **How strict a reading is.** The marks were set without real readers (`lib/quiz/judge/readAloud.ts`).
- **What counts as silence** (-70 dB). The log line `clip-silent` gives the level of each silent clip.
- **A real iPad**: the microphone, the voice's loudness after recording, the typing box above the keyboard, playing a recording on a phone.
- **Speed and memory at Google**: the first answer after a quiet spell, and staying under 4 GB (`functions/quiz/src/budget.ts`).
- **A second look at the answer keys** by another model: `node scripts/quiz/run.mjs blind-check` (about $2.60, never more than $27.96).

## Later features

- A scorecard by skill, over weeks. Everything it needs is already kept.
- From 48 questions to 160 (spec, "Order").
- More kinds of tapping, such as putting things in order or matching.
- A first round that finds a child's level, instead of the parent choosing it.
- Children moving up and down by themselves (spec, "Levels and review").
- Words per minute in readings. The spec speaks of it and it isn't built.
- Other families. Read OpenRouter's terms again first (users must be 18, spec "Approaches considered"), and Anthropic's for children.

## Known limits and small things from the reviews

Worries (`lib/quiz/judge/soundTags.ts`, `anotherStory.ts`)

- "(whining)" or "(screaming in distance)", as Whisper may write a sound, isn't taken for an upset child.
- "(speaking Spanish)" is judged as if the child had said those words.
- While reading aloud, a worry word very like the word due there passes for a stumble ("hit" for "hat").
- A name Whisper misspells, or a nickname, isn't taken out before the words go to Claude (`lib/quiz/judge/prompt.ts`).

The child's side

- Two silent recordings and then an unclear one end the question as "not yet", marked for the parent to listen to.
- "Waiting for the internet" in the middle of a round is shown but not spoken.
- With no voice on the device, a listening question shows only "Listen for this one".
- If the voices load late, the first line may need "Hear it again" (`lib/quiz/client/speech.ts`).
- A hold on the talk button in the first third of a second is ignored.
- The day's limit of 300 counts answers, and one answer can be sent to Claude three times.
- The 301st answer isn't listened to. The parent sees that the round ended early.

The parent's side

- The page refuses to open where an iPad key is kept, but a home-screen app and Safari keep things apart. So never sign in on the children's iPad.
- A sign-in lasts up to 12 hours here, even one taken away sooner.
- Approving is final.
- The "may be out of date" line moves the cards without the pause that ignores stray taps (`WaitingRounds.tsx`).
- Looking at a worry in a round that has since changed says nothing was sent, though it was kept (`RoundReview.tsx`).
- A round sent back from another phone can be reported as yours (`useSend.ts`).
- Leaving the app while an approval is on its way can say "changed" instead of "approved".

Privacy and safety

- Deleting a round or child here can't reach what Anthropic may keep, up to 30 days (spec, "Safeguards"). The parent's page doesn't say so.
- Deleting a round keeps each question's result.
- Google's request logs hold random ids and timing, never words.
- Wrong pairing codes from a stranger can hold up pairing for a while.
- A stranger can't get in or reach Claude, but could run up a computing bill. There is no billing alert yet.

Papers

- The spec and plan lag behind the code in small ways: file lists, `/warm`, `/parent/rounds/:id/seen`, tapped lessons, the limits on silent and unclear answers.

## Running it

- **Reading the results from a script**: `node scripts/quiz/read.mjs` saves every round and answer to `~/.config/dunno/results.json`, never in the repository. `--clip <answerId>` saves one recording there. Its key is `~/.config/dunno/reader-key` and can only read (`READER_KEY_SHA`, `functions/quiz/src/auth.ts`).
- **It goes live by hand**, from Cloud Shell: `scripts/quiz/cloud-setup.sh --check`, then `scripts/quiz/deploy.sh <commit>`. Again after every change to `functions/quiz` or `lib/quiz`, and before pages that need it. GitHub only tests it.
- **The OpenRouter key** is its own, with a monthly limit. At the limit, answers are kept and wait for the parent to judge. Prompt logging and every plugin stay off there.
- **Recordings** go after 30 days, by Google's rule on the bucket. The words stay until the round or the child is deleted.
- **What it costs**: about a cent an answer that Claude judges, and nothing for a voice. No machine is kept waiting, so the first answer is slow. Keeping one ready is about $50 a month.
- **Lost or stolen iPad**: "Unpair" on the parent's page ends its key at once.
