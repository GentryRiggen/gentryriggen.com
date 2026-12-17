# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["faster-whisper", "librosa"]
# ///
"""When each word of a Hardpoint voice clip starts, for the words on screen.

Run by scripts/hardpoint-voices.mjs with a JSON list of {key, text, path}.
Listens to each clip on this machine, lines up what it heard with the words
that were meant to be said, letter by letter (so "nine" and "9", or a misheard
name, still land), and prints {key: [start of each word, in 1/100 s]}. Says on
stderr when a clip doesn't seem to say its line.
"""

import json
import re
import sys
from difflib import SequenceMatcher

import librosa
from faster_whisper import WhisperModel


def letters(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def starts_of(text, heard, length):
    """`heard`: (word, start, end) as the listener has them."""
    spoken, times = "", []
    for word, start, end in heard:
        plain = letters(word)
        for i in range(len(plain)):
            times.append(start + (end - start) * i / len(plain))
        spoken += plain
    meant, firsts = "", []
    for word in text.split():
        firsts.append(len(meant))
        meant += letters(word)
    at = {}
    blocks = SequenceMatcher(None, meant, spoken, autojunk=False)
    for a, b, size in blocks.get_matching_blocks():
        for i in range(size):
            at[a + i] = times[b + i]
    same = blocks.ratio()
    out = []
    ends = firsts[1:] + [len(meant)]
    for first, end in zip(firsts, ends):
        found = next((at[i] for i in range(first, end) if i in at), None)
        out.append(found)
    # A word it didn't hear sits between its neighbours.
    known = [(i, t) for i, t in enumerate(out) if t is not None]
    for i, t in enumerate(out):
        if t is not None:
            continue
        before = max((k for k in known if k[0] < i), default=(-1, 0.0))
        after = min((k for k in known if k[0] > i), default=(len(out), length))
        share = (i - before[0]) / (after[0] - before[0])
        out[i] = before[1] + (after[1] - before[1]) * share
    for i in range(1, len(out)):
        out[i] = max(out[i], out[i - 1])
    return out, same


def main():
    model = WhisperModel("small.en", compute_type="int8")
    result = {}
    for line in json.load(open(sys.argv[1])):
        audio, rate = librosa.load(line["path"], sr=16000)
        parts, _ = model.transcribe(
            audio,
            language="en",
            word_timestamps=True,
            condition_on_previous_text=False,
        )
        heard = [
            (w.word, float(w.start), float(w.end))
            for part in parts
            for w in part.words
        ]
        starts, same = starts_of(line["text"], heard, len(audio) / rate)
        if same < 0.85:
            said = "".join(w[0] for w in heard)
            print(
                f"CHECK {line['id']} {same:.2f} {line['key']}: "
                f"{line['text']!r} heard as {said!r}",
                file=sys.stderr,
            )
        result[line["key"]] = [round(s * 100) for s in starts]
    print(json.dumps(result))


main()
