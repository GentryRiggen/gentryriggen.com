# Dunno: what is left

Live up to 2.12.0: rounds, sets, Check Dunno, two recorded voices, the ledges, My
boat with the steps in each room, levels that move, a tricky one for who wants
it, a path of words from "shop" to "island", and 8 math questions a skill and
grade. This is what it
doesn't do yet. The design is
[the spec](../superpowers/specs/2026-12-28-quiz-design.md). This file is public:
nothing about any child goes in it.

## Before or right after the first real rounds

- **Try the judge live**, before anyone plays: `node scripts/quiz/run.mjs judge-eval`. It says the price and asks first (about $1.50, never more than $13.37), then says GOOD ENOUGH or lists the misses. Claude has never been called for real.
- **Make up a worry** and say it, once on a question and once on a reading. Both must show under "Please look at this first".
- **Whisper on children's voices.** The small model misheard short answers and got stuck on long, slow readings, so since 1.2.0 it is large v3 turbo. Check with `scripts/quiz/report.mjs --hear` after more rounds.
- **The microphone without the echo canceller** (1.2.0), and the iPad's own microphone when headphones are on: not yet heard from a real iPad.
- **How strict a reading is.** The marks were set without real readers (`lib/quiz/judge/readAloud.ts`).
- **What counts as silence** (-70 dB). The log line `clip-silent` gives the level of each silent clip.
- **A real iPad**: the microphone, the voice's loudness after recording, the typing box above the keyboard, playing a recording on a phone.
- **Speed and memory at Google**: the first answer after a quiet spell, and staying under 8 GB (`functions/quiz/src/budget.ts`). Each spoken answer keeps how long it took (`hearMs`).
- **A second look at the answer keys** by another model: `node scripts/quiz/run.mjs blind-check` (about $2.60, never more than $27.96).

## What there is to learn (2.12.0)

- **More reading for grade 2.** A child who has a new reading question in every round gets through grade 1's and grade 3's in about seven weeks, and grade 2's stories in three. It is the thinnest, and where a grade 1 reader goes next.
- **Reading the same text again.** Three goes at one short text, days apart, is the best-proven way to read smoothly. Never with a time or a count shown.
- **Building a word** from letter tiles: spelling teaches reading, and nothing here has them make a word.
- **Listen to the words Dunno says in word questions** ("of", "were", "though"): one said oddly teaches the wrong thing.
- **Does he offer the tricky one often enough?** It wants three answers in a skill, the newest of them known.

## Sets a grown-up makes (release 5)

Not tried yet, as there is no key where it was built:

- **Claude has never drafted a set for real.** Look at how good the questions are, whether most of them ask for understanding, and whether 10 are written within the 95 seconds there are (`DRAFT_MS`, `functions/quiz/src/budget.ts`). Try a topic it should turn down, too.
- **The second look** (`draftSet.ts`): whether it marks what is wrong, and not half of what is right.
- **A long wait on a real iPhone.** Safari may cut a request off after a minute, and a locked phone does. The page then looks for the draft instead (`useSetWork.ts`). That is only tested with a made-up function.

When it fails, the page says what kind of thing it was and what helps (`NO_DRAFT`, `lib/quiz/client/parentWords.ts`), and the function's log says exactly which way, never with a word of the topic:

- `draft-failed` or `check-failed`, with a `code`: `ClaudeError:late` (too slow), `network`, `no_key`, `http_401` or `http_403` (the key), `http_402` or `key_limit` (the money), `http_404` (no such model, or the account's privacy settings leave nobody to ask), `cut_short` (more words than `DRAFT_TOKENS`), `refused`, `bad_answer`, `none_usable`. Any other `code` than a `ClaudeError` is ours. All of them, and what the page makes of them: `functions/quiz/src/failure.ts`.
- `draft-read`, when something came: how many were `asked` for, `wrote` and `kept`, how long it took, and as `dropped` the field each of the others was dropped for (or `name`, `long`, `twice`, `tap`).
- `check-read`: how many were `asked` and how many `kept` without a mark. `draft-declined`: Claude said no, kindly. `draft-private`: it had a phone number or an email address in it, and wasn't sent.

Known limits:

- A set is one round at a time, five questions of it. A set of ten takes two: the end screen offers the rest of it, beside an ordinary round.
- The home shows three sets at most, and two beside a note or the first time. One goes off the line when nothing in it is new or due. It comes back when something is due again, was changed, or was given again on the set's page. That button is only there once a child has done all of it.
- A set's questions have no recorded voice. The device reads them, and the set's page says so.
- A day has 20 drafts, and "Another one instead" is one of them.
- What Claude refuses is up to Claude. By code only a phone number or an email address is stopped.
- A set in a child's round stays as it was until the round is over, also when it is deleted.
- When a child is deleted, their name becomes "someone" in the sets that stay and in the rounds with them that aren't approved yet, and such a question isn't asked until a grown-up has read it. Only a name with a capital counts, so that "the sky is blue" isn't about Sky. Approved rounds of the others keep the words that were asked. A child who is only given another name keeps the old one in the sets, for the grown-up to change. It is remembered (`formerNames`) and taken out of what goes to Claude like the new one. Names changed before that was built aren't.
- Changes that aren't saved are lost when the page is closed. A draft from Claude isn't: it waits under Sets.
- Families can't share sets yet.

## Later features

- **Levels, on real rounds.** The rules were tuned on made-up children (`lib/quiz/levels/simulate.ts`). Look at the first real moves, and at what was undone.
- Math climbs slowly: six skills share one question a round. A sixth question, a second math one, about halves the wait in the simulation, and makes rounds longer.
- Reading and the world have 2 to 5 questions a skill and grade. Math has 8.
- The recordings are 179 MB in the repository. Near 300 MB they should move to a bucket.
- In a reading, mark the words of the passage that weren't heard.
- More kinds of tapping, such as putting things in order or matching.
- A first round that finds a child's level, instead of the parent choosing it.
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
- Looking at a worry in a round that has since changed says nothing was sent, though it was kept (`RoundReview.tsx`).
- A round sent back from another phone can be reported as yours (`useSend.ts`).
- Leaving the app while an approval is on its way can say "changed" instead of "approved".

- Practice isn't in the day's limit of 300, since it must not use up the children's. Only OpenRouter's monthly limit holds it.
- Practice can't be played on the children's iPad, as no grown-up signs in there. An iPad of the grown-up's shows just what theirs does.

Privacy and safety

- **Accepted: whoever can change main can reach everything here.** A change to main goes live by itself after its tests, and those tests are in the same change. So someone with the owner's GitHub account, or a bad change merged, could read the recordings and the quiz's database and take the OpenRouter key. Google can't narrow the deploy account to one function, so they could also replace any function in the project with code that runs as the quiz's, read every function's source, and perhaps be handed what players save or a new sign-in's email. What holds is who can change main: keep two-step sign-in on, and read what is merged. Package updates for the function wait two weeks and for a person (`renovate.json`): read those too. Nothing else on GitHub, no other branch and no pull request can do it (`scripts/quiz/cloud-setup.sh` lists all that the account can reach).
- Deleting a round or child here can't reach what Anthropic may keep, up to 30 days (spec, "Safeguards"). The parent's page doesn't say so.
- Deleting a round keeps each question's result.
- Google's request logs hold random ids and timing, never words.
- Wrong pairing codes from a stranger can hold up pairing for a while.
- A stranger can't get in or reach Claude, but could run up a computing bill. There is no billing alert yet.

Papers

- The spec and plan lag behind the code in small ways: file lists, `/warm`, `/parent/rounds/:id/seen`, tapped lessons, the limits on silent and unclear answers.

## Running it

- **A change goes live by itself.** A push to main that touches `functions/quiz` or `lib/quiz` runs Actions > Dunno goes live: the tests, then the deploy, then a check that the new version answers and turns strangers away. Red means look: if the tests failed, the old version is still live; if the deploy or its check did, read the log to see what is. "Nothing deployed" in a green run means a newer push has its own run. The log is public.
- **The page and the function start from the same push**, and either can be live a few minutes before the other. An open page is older still. So the function must keep working with the page one version old, and the page with the function one version old: add first, take away a release later.
- **Strangers' pull requests** can't sign in, but one could perhaps cancel a running deploy (run it again). Settings > Actions > General > "Require approval for all external contributors" stops that.
- **To go back** to an older version, deploy it by hand from Cloud Shell: `scripts/quiz/deploy.sh <commit>`. The next change on main puts main live again, so undo the change there too.
- **Is GitHub's way in still exactly right?** `scripts/quiz/cloud-setup.sh --check`, from Cloud Shell, ends with "All OK.".
- **Reading the results from a script**: `node scripts/quiz/read.mjs` saves every round and answer to `~/.config/dunno/results.json`, never in the repository. `--clip <answerId>` saves one recording there, `--clips` all of them. `node scripts/quiz/report.mjs` makes it readable, in `~/.config/dunno/report.txt`. The skill `dunno-fix-round` uses both. Its key is `~/.config/dunno/reader-key` and can only read (`READER_KEY_SHA`, `functions/quiz/src/auth.ts`).
- **The OpenRouter key** is its own, with a monthly limit. At the limit, answers are kept and wait for the parent to judge. Prompt logging and every plugin stay off there.
- **Recordings** go after 30 days, by Google's rule on the bucket. The words stay until the round or the child is deleted.
- **What it costs**: about a cent an answer that Claude judges, and nothing for a voice. No machine is kept waiting, so the first answer is slow. Keeping one ready is about $50 a month.
- **Lost or stolen iPad**: "Unpair" on the parent's page ends its key at once.
