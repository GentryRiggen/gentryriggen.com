"""Gran and the house, speaking: speak.py JOBS.json (run by record.ts, with no network).

A job is one line: {id, text, as, seed, takes, temp, to}. Its takes are made
together and with nothing else, so the same job always gives the same takes.
Writes <id>-<take>.wav, and what can be measured of each in <id>.json.
"""

import json
import os
import sys

import numpy as np
import soundfile as sf
import torch
import torch.nn.functional as F

torch.set_num_threads(2)
# snac asks for it, and this torch no longer has it. It was only for speed.
torch.jit.script = lambda each, *_, **__: each

from snac import SNAC  # noqa: E402
from transformers import (  # noqa: E402
    AutoFeatureExtractor,
    AutoModelForAudioXVector,
    AutoModelForCausalLM,
    AutoTokenizer,
)

HOME = os.path.expanduser("~/.cache/tattletale-voice")
RATE = 24000
FIRST, LAST, END, PAD = 128266, 156937, 128258, 128263
HOP = 0.01

jobs = json.load(open(sys.argv[1]))
local = {"local_files_only": True}
words = AutoTokenizer.from_pretrained(f"{HOME}/maya1", **local)
model = AutoModelForCausalLM.from_pretrained(
    f"{HOME}/maya1", dtype=torch.bfloat16, **local
)
model = model.to("mps").eval()
codec = SNAC.from_config(f"{HOME}/snac/config.json")
codec.load_state_dict(
    torch.load(
        f"{HOME}/snac/pytorch_model.bin", map_location="cpu", weights_only=True
    )
)
codec.to("mps").eval()
ears = AutoFeatureExtractor.from_pretrained(f"{HOME}/alike", **local)
who = AutoModelForAudioXVector.from_pretrained(f"{HOME}/alike", **local).eval()


def asked(job):
    """What the model is given: who is speaking, how, and the words."""
    text = f'<description="{job["as"]}"> {job["text"]}'
    ids = words(text, add_special_tokens=False)["input_ids"]
    return [128259, 128000, *ids, 128009, 128260, 128261, 128257]


def sound(codes):
    """Seven codes are one moment, in three layers."""
    frames = np.array(codes[: len(codes) // 7 * 7]).reshape(-1, 7) - FIRST
    layers = [[0], [1, 4], [2, 3, 5, 6]]
    with torch.inference_mode():
        out = codec.decode(
            [
                torch.tensor(frames[:, each].reshape(-1) % 4096)[None].to("mps")
                for each in layers
            ]
        )
    return out[0, 0].float().cpu().numpy()


def pitches(x):
    """The pitch every hundredth of a second; 0 where there is none."""
    wide, hop = int(0.04 * RATE), int(HOP * RATE)
    window = np.hanning(wide)
    own = np.correlate(window, window, "full")[wide - 1 :]
    starts = range(0, len(x) - wide, hop)
    loud = np.array([np.sqrt(np.mean(x[i : i + wide] ** 2)) for i in starts])
    low, high = int(RATE / 420), int(RATE / 75)
    out = []
    for level, i in zip(loud, starts):
        if level < loud.max() * 0.08:
            out.append(0)
            continue
        spectrum = np.abs(np.fft.rfft(x[i : i + wide] * window, 4 * wide)) ** 2
        same = np.fft.irfft(spectrum)[:wide]
        part = same[low:high] / same[0]
        part = part / np.maximum(own[low:high] / own[0], 0.1)
        best = int(np.argmax(part))
        # The first peak nearly as good, or it drops an octave.
        for q in range(1, len(part) - 1):
            if part[q] > 0.9 * part[best] and part[q - 1] <= part[q] >= part[q + 1]:
                best = q
                break
        out.append(RATE / (low + best) if part[best] > 0.55 else 0)
    return np.array(out), loud


def print_of(x):
    """The speaker, as a list of numbers: alike for the same person."""
    n = int(len(x) * 16000 / RATE)
    x = np.interp(np.arange(n) * RATE / 16000, np.arange(len(x)), x)
    given = ears(x, sampling_rate=16000, return_tensors="pt")
    with torch.inference_mode():
        return F.normalize(who(**given).embeddings[0], dim=0).numpy()


def measured(x, done):
    pitch, loud = pitches(x)
    voiced = pitch[pitch > 0]
    if len(voiced) == 0:
        return None
    on = np.flatnonzero(loud > loud.max() * 0.03)
    semitones = lambda a, b: float(12 * np.log2(a / b))  # noqa: E731
    return {
        "done": done,
        "pitch": round(float(np.median(voiced)), 1),
        "range": round(
            semitones(np.percentile(voiced, 90), np.percentile(voiced, 10)), 1
        ),
        "seconds": round(float((on[-1] - on[0]) * HOP), 2),
        "pause": round(float(np.diff(on).max(initial=1) * HOP), 2),
        # Cut off in the middle of a word, if this is loud.
        "last": round(float(loud[-3:].mean() / loud.max()), 3),
        # A click is a jump between two samples far over what speech has.
        "jump": round(float(np.abs(np.diff(x)).max() / np.abs(x).max()), 3),
        "print": [round(float(v), 3) for v in print_of(x)],
    }


for job in jobs:
    given = asked(job)
    ids = torch.tensor([given] * job["takes"]).to("mps")
    torch.manual_seed(job["seed"])
    with torch.inference_mode():
        out = model.generate(
            ids,
            attention_mask=torch.ones_like(ids),
            max_new_tokens=len(job["text"]) * 9 + 300,
            do_sample=True,
            temperature=job["temp"],
            top_p=0.9,
            repetition_penalty=1.1,
            eos_token_id=END,
            pad_token_id=PAD,
        )
    takes = []
    for nth, row in enumerate(out[:, len(given) :].tolist()):
        done = END in row
        row = row[: row.index(END)] if done else row
        codes = [each for each in row if FIRST <= each <= LAST]
        if len(codes) < 21:
            takes.append(None)
            continue
        x = sound(codes)
        sf.write(f"{job['to']}/{job['id']}-{nth}.wav", x, RATE, subtype="FLOAT")
        takes.append(measured(x, done))
    with open(f"{job['to']}/{job['id']}.json", "w") as file:
        json.dump(takes, file)
    print(job["id"], flush=True)
