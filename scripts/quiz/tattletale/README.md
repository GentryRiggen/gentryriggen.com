# Whose voices Tattletale has

Nobody's. Both are made up by a computer, on this Mac, for nothing, with no
network. No real person's voice was copied, and no recording was given to
copy from.

Both are described in words, in `record.ts`, and spoken by Maya1. Gentry chose
each by ear on 2027-01-01: **Gran** is "Gran A" out of four, British and in her
70s; **the house**, which tells the story, is "narrator B" out of two, an American
woman in her 40s.

## Maya1

`maya-research/maya1` on Hugging Face, revision
`b1b9b38ca9decbfcfd6c98ea93dd502bfd0f9572`. Read on its own page on 2027-01-01:

- Made by Maya Research. They say their data was chosen "India-first".
- Apache 2.0, by the model's own metadata.
- A "Llama-style" transformer that writes SNAC's codes. The page names no model
  it was built on. Its shape is that of Meta's Llama 3.2 3B (28 layers, 3072
  wide, 24 heads and 8, the same rope scaling, Llama 3's token numbers), so it is
  **very likely** built on that. That is our reading, not something they say. If
  it is so, Meta's own licence may have a say too.
- Nothing made in China is named on the page.
- The sound is decoded by SNAC (`hubertsiuzdak/snac_24khz`, MIT).

`prints.json` is what each sounds like as a list of numbers, by
`anton-l/wav2vec2-base-superb-sv` (Apache 2.0), which only checks that every
line is the same person. Nothing of these models is in the game: only the clips.

Looked at and not used: Chatterbox (its page credits Alibaba's CosyVoice and
S3Tokenizer), Orpheus, Sesame CSM and Kyutai's Pocket TTS (behind a sign-in),
Dia (somebody else every time), Kyutai TTS (its voices are real people's).

## Another line, or a changed one

1. Once: `npm ci` in `functions/quiz`, then
   `PYTHON=~/.local/signed-bin/python3 bash scripts/quiz/tattletale/setup.sh`
   (about 8 GB into `~/.cache/tattletale-voice`).
2. Change `lib/tattletale/voice/script.ts`. If she says it sternly, fondly or
   gladly, say so in `MANNER` in `record.ts`.
   These are American children: words a six-year-old there knows, and no sound
   that isn't a word everybody does.
3. `npm run voices:tattletale -- --check`. It makes eight takes of each new line,
   about half a minute's work, and keeps the one that is most like her, near her
   usual pitch, and says the words (the quiz's Whisper listens). What it kept is
   in `takes.json`. The same line with the same seed gives the same takes on the
   same Mac. If it is stopped, run it again: every line made is kept.
4. If one came out wrong, give it another number in `SEEDS` and run it again.
5. Commit the clips, `clips.json` and `takes.json`.

The last five of the count are one reading, cut at the pauses, so that it is one
person counting.
