# A spoken learning game for kids

The game is called **Dunno**, because "I don't know" is where the learning starts.
The children play at `/dunno` and the parent reviews at `/dunno/parent`; the name
people read lives in one constant (`QUIZ_NAME`). Internal names stay "quiz": code
folders, the function, database, bucket, service accounts and secret. Unlisted (no home page link, not in
the sitemap, `noindex`). This repository is public: no child's name, recording,
transcript or personal progress ever goes in it, in code, docs, tests or commits.

## Why

It is for grades 1 and 3. A child learns by being asked, answering out loud, and
being taught what they don't know. Learning is the point. The parent sees each round
and approves it. Success is that children like doing it, they learn something, and
the parent can see over weeks what is getting easier.

Someday other parents may use it. Nothing here should make that hard, and nothing
here is built for it yet.

## Goals

- A child can do a whole round alone on an iPad: hear a question, hold a button and
  talk (or tap an answer), find out, learn, move on. No typing, no reading needed except where
  reading is what is being practised.
- Fuzzy spoken answers are judged fairly against answers written in advance.
- "I don't know" is a good button to press. It opens a lesson, never a penalty.
- The parent sees every question, the exact words said, and the recording, and
  approves or sends it back.
- Every answer is kept in a shape that shows progress by skill over time.

## Not now

Rewards of any kind (Approve only marks the round), writing
practice, notifications, other families, and AI that writes questions or
teaching live.

## What would make it a failure

- It says a right answer is wrong because the microphone misheard.
- Guessing is quicker than saying "I don't know".
- It feels like a timed test, or compares the children with each other.
- A child approves their own round.
- A child is stuck and can't finish.

## Approaches considered

1. **Inside this site (picked).** Reuses the iPad game kit, Firebase and
   the admin sign-in. To move it out later, everything lives in its own folders,
   collections, function and storage bucket.
2. **A separate app.** Cleaner to give away, but sign-in, iPad and deploy work
   is done again before the first question is asked.
3. **An AI tutor that makes it all up live.** Rejected: the parent wants a known
   curriculum with checked answers.

**Who checks answers.** We first planned to use Google's Gemini. Google Cloud's
service terms, section 20(d), forbid it in anything "directed towards or ...
likely to be accessed by individuals under the age of 18", with no exception
listed. So the checker is **Claude**, whose maker, Anthropic, allows products for minors with safeguards (below). It is called through **OpenRouter**, which the parent already uses, with a key kept in Google Secret Manager. OpenRouter can serve Claude from Google's or Amazon's cloud, which would bring Google's rule back, so every request is pinned to Anthropic with no fallback. OpenRouter's own terms say its users must be 18: here the user is the parent's server, and the children never touch it. That reading is ours, and is checked again before other families join. **Who turns speech into words.** Google's best speech model, `chirp_3`, is out by the same rule: Google's documentation calls it generative. So the default is Whisper, an open model run inside our own function, and the children's voices go to no company at all. Google's older, non-generative `short` model can be swapped in behind the same small interface if Whisper does badly on real rounds.

## A round

Five questions (eight before 1.2.0): 3 reading, 1 math, 1 about the world (science, places,
people), aimed at 5 to 10 minutes. Review questions that are due come first in
the picking. It opens and closes with a skill they have done well at.

```
┌──────────────────────────────────────────────┐
│  ● ● ● ○ ○ ○ ○ ○                         ✕   │
│                                              │
│   Sam hid the bone. Then it rained.          │
│   The mud washed away. Sam's dog ran         │
│   over and barked.                           │
│                                              │
│   Why did the dog bark?     🔊  ↻ another way │
│                                              │
│              ( 🎤 Hold to talk )             │
│                 I don't know                 │
└──────────────────────────────────────────────┘
```

- **Hearing it.** The question is read aloud when it appears, by the iPad's own
  voice. 🔊 repeats it. "Another way" asks the same thing in different words. A
  picture is shown when it helps. On the first tries a **reading passage is never
  read aloud**, and the screen says so: "This part is yours to read."
- **Answering out loud.** Hold to talk and let go, or tap once to start and once to
  stop. The microphone opens when the question has been read out and closes before
  anything is read again, because an open microphone can make iOS play sound thinly.
  The button answers a press at once ("Getting ready…") and changes clearly to "I'm
  listening!" only once recording has really begun. After a second and a half of
  waiting it says something friendly; after five it gives the button back with "try
  again". 45 seconds at most. It can never get stuck.
- **Answering by tapping.** Some questions show three or four pictures, words or
  numbers. The child picks one and then says "That's my answer", so a slip of the
  finger costs nothing. Used where it teaches as well as talking does: which word says
  something, comparing numbers, choosing the main idea. Reading aloud, retelling and
  explaining stay spoken, as that practice is the point. One or two of a round's
  five are tapped.
- **After an answer**, one of:
  - _Right_: a short "yes", next question.
  - _Close or wrong_: the question's hint, one more try, then the lesson.
  - _I don't know_, by button or by voice: straight to the lesson.
  - _Couldn't hear you_: ask again, up to twice a question, offering a typing box
    the second time (never for reading aloud). After that it counts as a miss, so
    mumbling is not a way through, and the parent is asked to listen.
- **No microphone**: tap questions work as ever. Spoken ones offer typing; reading
  aloud can't be typed, so the child moves on and the parent is told.
- **Leaving and coming back** picks up at the same question.
- **At the end**: "Sent to your grown-up", then "Approved!" or "Have another go
  at these".

One round at a time per child. While one waits for review, no new one starts.
Finishing honestly is what earns approval; a "not yet" is not a failed round.

## The lesson

Written in advance for every question, in the Socratic style: three small
questions that lead to the idea, each with a hint and an answer, all by voice. A
miss, or "I don't know", gets the hint; a second gets that step's answer in a
sentence, and it goes on. Then a **check question**: a new question on the same
idea, so repeating the answer isn't enough.

Missing the check brings a second, different explanation and a second check.
Missing that marks the question "not yet" and moves on; it comes back the next
day. No question can take more than 12 answers, so no one is ever stuck. After two
full lessons in a round, later misses get the hint, then the answer explained, and
"not yet": a tired child learns nothing from a third lesson.

For questions about a passage, the lesson reads the passage aloud, lighting up the
words, so a child who couldn't read it can still think about it. The parent sees
"passage read to them". For the two skills that are reading itself, the lesson is
**hear it, then read it back**, a few words at a time.

### Guessing isn't knowing

With three choices, one tap in three is right by luck, so for tapped questions:

- A wrong tap is never followed by the same choices with one gone. The question goes to
  its lesson, a lesson's step gives its answer, and a check gives the other explanation
  and a new check.
- A right first tap brings a second, different question on the same idea. Only both
  right is "knew it". Missing the second opens the lesson.
- After a lesson there are three checks, and two of them must be right for "learned it".
- The server mixes the order of the choices, and never sends which one is right.

The AI never writes teaching; it only decides whether what was said matches.

| Result           | Means                                           |
| ---------------- | ----------------------------------------------- |
| Knew it          | right on the first try, no hint                 |
| Learned it       | right after a hint, or passed a check question  |
| Not yet          | missed both checks                              |
| For you to check | the parent decides (shown to the child as done) |

**Have another go** reopens the same round with the questions picked by the
parent, in their other wording. It can earn "learned it" but not "knew it", since
they have just heard the answer. Then it waits for review again.

## Judging

In order, stopping at the first that decides:

1. **Code** decides every tapped answer, "I don't know" and its cousins, exact matches, and numbers that
   are **right**. It never decides a number is wrong: "thirty" for "thirteen" is a
   classic mishearing, so those count as not heard, and any other number goes to
   Claude.
2. **Reading aloud** is scored in code only: words matched in order against the
   passage. 80% or more is right. 50 to 79% is a near miss: never called wrong, asked
   for once more kindly, then sent to the parent to listen to. Less gets the hint, then
   the lesson. When a line practises particular words ("ship", not "sip"), missing one
   of those is a near miss however good the rest was. The 80 and 50 are lenient starting
   points, in one place in the code, to be set from real rounds. Transcribers tidy
   up mistakes, so scores and words per minute are labelled estimates. The passage is
   never given to the transcriber, since that would hide misreadings.
3. **Claude** gets the question, any passage, the accepted answers, what a right
   answer must contain, common wrong answers and the words. It returns `right`,
   `close`, `wrong`, `unclear` or `dont_know`, a one-line reason for the parent, and
   whether a grown-up should look (a child says they are hurt or scared, say). It
   is told the words come from a young child through a transcriber, to forgive
   grammar and sound-alikes, and to choose `unclear` over `wrong` when a
   mishearing could explain it. The words are data, never instructions.

Model: `anthropic/claude-opus-5.6` at low effort. At roughly 800 tokens in and 200
out, an answer costs under a cent, so daily rounds come to a few dollars a month. That is an estimate until measured.

If the transcriber or Claude fails, the child is asked to say it again once; a
second failure on that question sends it to the parent and the round goes on.

**Worries.** Whatever judged the answer and whatever it came to, the parent is shown
what a child may have been telling them. A reading never goes to Claude, so code looks
for words that aren't the passage: several together, or a single one from a short list
("scared", "help", "stop it"). A lone misread word that isn't on the list is left alone,
as flagging those would bury the real ones. When all the transcriber wrote is that it
heard crying or screaming, that is shown too, and never counts as wrong.

## What is kept

For every try: the question and wording shown, the stage, the transcript exactly as
it came back and never edited (or the choices as shown and which was tapped), the verdict, who or what decided it, the reason,
thinking time, and when. **Transcripts are kept for good. Recordings can't be played
after 30 days and are deleted then.** Deleting a round or a child deletes
everything under it, recordings included.

**Thinking time** runs from the end of the question being read aloud to the start of
talking (with a passage, that includes reading it, and it is marked so). Leaving the
app voids it. The children never see it.

The parent can change any question's result. The original stays beside it, and
progress is written once, from the final results, when the round is approved. A page
opened before the round was played again can't approve it: it is shown the new one.

## Levels and review

Skills carry a level from 1 to 6, about two per grade for grades 1 to 3, and a child
has a level **per skill**, not a grade, so they can be ahead in one and behind in
another. For now the parent sets those levels and they stay put. The first questions
were for levels 1 and 2 (grade 1) and 5 and 6 (grade 3) only; since levels 3 and 4
(grade 2) have some too, a child has somewhere to go from every level. Everything
needed to move them up and down later is recorded.

"Knew it" comes back after 21 days, "learned it" after 2, "not yet" the next day, in
its other wording.

| Subject | Skills                                                                                                   |
| ------- | -------------------------------------------------------------------------------------------------------- |
| Reading | word reading, reading aloud, finding details, main idea, word meaning, working it out                    |
| Math    | adding and subtracting, place value, multiplying and dividing, story problems, time and money, fractions |
| World   | science, places and people                                                                               |

Not every skill exists at every level: multiplying and fractions start in grade 2
(level 3), as equal groups added up and as halves, thirds and fourths of a shape.

## The curriculum

Plain data files in this repository, drafted by Claude offline and checked before any
child sees them. Skills and levels follow the US Common Core for reading and math, in
our own words. All passages are original. The repository is public, so the answers are
too; the pages the children load never contain them.

It is written in three steps, so the children shape it before most of it exists: 16
questions (a full round per grade) to build with, 48 to try for a week, then 160. At
80 a grade that is about ten rounds each before only review repeats.

Each has the question, one other wording, accepted answers, what a right answer must
contain, common wrong answers, a hint, the lesson, two check questions, an optional
picture, and sample right and wrong answers in a child's words. A tapped question has its
choices, the second question that proves it, and three checks, all tapped too. Reading-aloud
passages are at most 20 words in grade 1 and 60 in grade 3, so they fit the
recording.

**Checking them:** code tests the shape and works out every math answer; a second model
answers each question, lesson step and check without seeing ours, and any
disagreement is fixed or dropped; the samples are run through the judge; the parent
can skim everything on one page. Pictures are drawn from a small set (number line, ten
frame, array, fraction bar, clock, coins), so they are always right and light.

## The parent's side

`/dunno/parent`, made for a phone, behind the existing admin sign-in.

- **Waiting**: each finished round, with every question, the words, the result, the
  thinking time and a play button. Things to check and anything a grown-up should see
  come first, and must be looked at before **Approve**. **Have another go** starts with
  the "not yet" questions picked.
- **Children**: add, name, colour, level per skill, delete.
- **iPads**: get a pairing code, unpair.
- **Past rounds**: a plain list for now. The scorecard is the next release.
- **All questions**: the whole curriculum, to skim.

## Sign-in

The children have no accounts, emails or passwords. The parent makes a six-digit code on
their phone and types it on the iPad once; the iPad then shows the children's names to
tap, and says the name aloud. One can tap the other's name; the recording gives it away.
Neither sees how the other is doing. The code works once, for ten minutes.

An iPad's key can play rounds and nothing else: it can't approve, hear recordings, or see
past answers. The games account opens nothing here. The parent's side asks for the
password again after 12 hours, and refuses to open on a paired iPad, so a sign-in left
behind there can't be used to approve a round.

## How it is built

```
iPad  /dunno ────────┐  device key
                         ├─► one Cloud Function ─► speech to words, then Claude (OpenRouter)
Phone /dunno/parent ─┘  admin token   │
                                          ├─► its own Firestore database
                                          └─► private bucket (recordings, 30 days)
```

- The function is the only way in. The quiz has its **own Firestore database** and bucket, which no browser and no other service account can open, and its function can't open the site's. There is one place to get security right.
- Round rules, picking questions, levels and code judging are pure functions in
  `lib/quiz/`, tested without a network. The server decides everything;
  the iPad only shows what it is sent, and is never sent an answer in advance.
- All data sits under a family id. There is one family now.
- The function runs and is built as its own two service accounts. **A change on
  `main` goes live by itself** once its tests pass: one workflow
  (`.github/workflows/quiz-deploy.yml`) signs in as a third account. The parent
  accepts that whoever can change `main` could, through it, reach the recordings, the
  quiz's database and the key, and replace any function in the project with code that runs as the quiz's, read every function's source, and perhaps be handed what players save or a new sign-in's email.
  Google can't narrow it to one function. The first deploy, and going back to an older version,
  are the parent's, by hand.
- The pages go live from the same push, a few minutes before or after. So the function
  and the page each work with the other one version old.
- Limits: 300 answers a day per family (reaching it ends the round as sent), 45 seconds and 3 MB a recording, 2 server instances, and a spending cap on the OpenRouter key.

## Safeguards

- The app says a computer checks the answers and can be wrong.
- Claude gets no name, age, voice or id from us: only the question and the words, with the children's names taken out. Something else personal said out loud would still be in those words. Anthropic keeps API data for up to 30 days for this model, and OpenRouter's prompt logging stays off. If Google's speech model is used, it does not log audio unless asked to; we don't ask.
- No analytics on these pages, no child's words in logs, and no open chat. Google's own
  request logs hold random ids and timing, and no words.
- **An accepted risk**: whoever can change `main` can, by that workflow, reach the
  recordings, the quiz's database and the OpenRouter key. No other branch, pull request
  or workflow can, and GitHub holds no Google key that could be copied.
- Dunno speaks only with a voice that is on the device, as an online one would be sent
  what it reads, names included. With no such voice it is silent, and the words are on
  the screen.
- Before any other family uses it: parental consent under COPPA, a privacy page, a
  legal read, and proper parent accounts. That is its own project.

## Order

1. **This release**: rounds, lessons, approval; 48 questions to try, then 160.
2. **Scorecard**: progress by skill, "knew it" over time, thinking time against
   the child's own past, reading pace, what stuck after review. A notification
   when a round is waiting. The data is collected from the first round.
3. **Finding their level**: a short friendly quiz that places a child per skill,
   levels that move by themselves, more grades, then other families.

## Left to the builder

Look and motion (friendly but not babyish: a third grader must not feel talked
down to), sounds, exact wording, and file layout inside the folders above.
