# Hardpoint opening, retold: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the first Play's salt film with the new three-part opening (war, 02:14, the salt), with you in it, a narrator, its own score, and a replay from the gear.

**Architecture:** The script and shots are pure data in `lib/hardpoint/walker/origin.ts`. A new `components/hardpoint/walker/OpeningFilm.tsx` replaces `SaltStory.tsx` and plays them through `useBeats`. Pictures come from the existing paint pipeline; the narrator is one new speaker in the existing voice pipeline; the film's music is four Lyria cues in `public/hardpoint/film/`, played through a small film-audio sink set by `useHardpointSound`, while the synth score is off.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, Web Audio, Vertex AI (images, Gemini TTS, Lyria) in scripts only.

**Spec:** `docs/superpowers/specs/2026-12-20-hardpoint-opening-design.md`

## Global Constraints

- Hardpoint release 0.87.0: bump `HARDPOINT_VERSION`, add the top `CHANGELOG` entry (adult voice).
- Never name or gender the player in words. The art follows `save.pilot` (`"her" | "him"`); a save with no pilot shows `her`.
- No nudges or pulsing. Tap ends the playing beat, Skip goes to `climb`, Escape skips, Space/Enter/right arrow advance (existing `useBeats`). Reduced motion: stills, no shake, no flashes.
- Tailwind only, safe-area padding (`SAFE_INSETS`) on the controls; paintings run to the edges (`safe-area-ok` comment as in `SaltStory`).
- Safari 15 compat (ESLint enforces it).
- Keep the test ids `hp-field`, `hp-field-skip`, `hp-field-go`, `hp-field-line`, and `data-beat-at`.
- Narrator text: the exact lines in the spec's script tables.

## Review Focus

1. A clip or picture that fails to load (offline, slow): the beat still times out on its reading pace; nothing waits on audio.
2. Sound effects off: no narrator and no film music; words still timed by length. Music off: no film music, narrator still speaks if effects are on.
3. The narrator muted mid-line: the voice stops at once, the beat keeps going.
4. Replay from the gear or Hangar while a save already has a Walker: Climb in ends it and returns to where the player was; the save changes only `origin`.
5. A phone in landscape and an iPhone SE in portrait: subtitles and Climb in stay on screen inside the letterbox.

---

### Task 1: The script as data (controller)

**Files:** Modify `lib/hardpoint/walker/origin.ts`; Test `lib/hardpoint/walker/__tests__/origin.test.ts` (extend or create).

**Interfaces — Produces:**

```ts
export type OpeningPart = "war" | "stall" | "salt";
export type OpeningBeatId =
  | "step"
  | "fog"
  | "foot"
  | "town"
  | "road"
  | "knelt"
  | "nobody"
  | "march"
  | "dark"
  | "after"
  | "climber"
  | "hardpoint"
  | "surveys"
  | "storm"
  | "hole"
  | "rope"
  | "salt"
  | "shape"
  | "walker"
  | "frames"
  | "climb"
  | "lit";
export type OpeningPlace =
  | "cup"
  | "fog"
  | "foot"
  | "town"
  | "road"
  | "knelt"
  | "march"
  | "march-dark"
  | "after"
  | "wreck"
  | "pumps"
  | "surveys"
  | "plain"
  | "morning"
  | "lip"
  | "salt"
  | "cavern"
  | "frames";
export type YouPose =
  "kid-ditch" | "kid-road" | "kid-hill" | "climber" | "lamp" | "back";
export interface OpeningBeat {
  id: OpeningBeatId;
  part: OpeningPart;
  line: string | null; // spoken and shown
  card?: string; // a title card before the shot: "YEAR ONE", "YEAR NINETEEN", "02:14", "TWENTY YEARS LATER"
  place: OpeningPlace | null; // null: black (step's first moment) or her close-up
  you?: YouPose;
  ms?: number; // only beats with no line: step 3200, dark hold handled by line, lit 3700
}
export const OPENING: readonly OpeningBeat[];
export const ORIGIN_REV = 2;
export function readingMs(line: string): number; // 1600 + 55 * line.length
export const NARRATOR_LINES: readonly string[]; // every non-null line, in order
```

`shouldRetellOrigin` unchanged. Remove `SALT_STORY`/`SaltBeatId` once nothing imports them (Task 5).

- [ ] Tests: ids unique and in the spec's order; `climb` is the second-to-last and `lit` last with `line: null`; every line equals the spec's text; no line contains " he " / " she " / " his " / " her " about the player (her is allowed only in `walker`, `frames`, `climb`, which refer to the Walker — assert the set of beats containing "her" is exactly those); `ORIGIN_REV === 2`; `readingMs("abc") === 1765`.
- [ ] Implement; run `npx jest lib/hardpoint/walker`; commit.

### Task 2: Pictures (controller; needs gcloud)

**Files:** `scripts/hardpoint-paint/cast.mjs` (an `OPENING` places map and `YOU_POSES` per body), `scripts/hardpoint-paint/paint.mjs` (masters + cuts, as the salt section), `components/hardpoint/art/art.ts`.

**Interfaces — Produces (art.ts):**

```ts
export function openingArt(place: OpeningPlace, isWide: boolean): string; // salt places map to the existing salt-* files; new ones `opening-<place>-<wide|tall>.webp`
export function openingYouArt(pose: YouPose, body: PilotBody): string; // `opening-you-<pose>-<body>.webp`, keyed off green, 1040x1040
```

- Places painted wide 16:9 then tall 9:16 from the wide (as `SALT`). `march-dark` is an edit of `march-wide` / `march-tall` (REPAINTER): every light off, nothing else changed.
- You: grown poses from `ref-pilot-<body>`, outfits per spec; kid poses painted from a short description (child, from behind or prone, hair matching the body: long blonde for her, short dark for him), green screen, `cut(..., { isKeyed: true })`.
- Look at every picture before it ships; repaint what reads wrong. `components/hardpoint/art/__tests__/art.test.ts` must list the new files (extend it to walk `OPENING` places and every pose × body).

### Task 3: Narrator and film music (controller; needs gcloud)

**Files:** `lib/hardpoint/voice/cast.ts` (`SpeakerId = CommanderId | "narrator"`, `CAST.narrator`), `direction.ts` (`DIRECTION.narrator`, a `MOOD` "story" if moods are keyed), `script.ts` (narrator lines from `NARRATOR_LINES`), `scripts/hardpoint-voices.mjs` (narrator mixed dry: no radio or room, its own `COCKPIT`-free chain), `scripts/hardpoint-opening-music.mjs` (new: Lyria `lyria-002`, writes `public/hardpoint/film/{war,after,salt,wake}.mp3`, 128k stereo, levelled to -18 LUFS, short fade in/out), `lib/hardpoint/offline/files.ts` and `lib/game-kit/serviceWorker/generate.ts` (add `/hardpoint/film`), regenerate `public/hardpoint-sw.js` with `npx tsx scripts/generate-game-sw.ts`.

- Run `npm run voices:hardpoint` (records only the narrator's 20 lines) and the music script; commit clips, `clips.json` and the four cues. `clips.test.ts` must pass.

### Task 4: Film audio plumbing (implementer)

**Files:** Create `components/hardpoint/audio/filmAudio.ts`; modify `components/hardpoint/audio/useHardpointSound.ts`; Test `components/hardpoint/audio/__tests__/filmAudio.test.ts`.

**Interfaces — Produces:**

```ts
export type FilmCue = "war" | "after" | "salt" | "wake";
export const FILM_MUSIC: Readonly<Record<FilmCue, string>>; // "/hardpoint/film/<cue>.mp3"
export interface FilmAudio {
  music(cue: FilmCue | null, fadeS?: number): void; // crossfade to a cue (looped for "salt"), null fades out; 0 fade cuts dead
  narrate(text: string): { seconds: number } | null; // the narrator's clip via clipFor("narrator", text), null if none or muted/off
  hush(): void; // stops narration now
  preload(cues: readonly FilmCue[], lines: readonly string[]): void;
}
export function filmAudio(): FilmAudio; // always safe: a no-op when no engine
export function setFilmEngine(
  next: (() => VoiceEngine | null) | null,
  opts: { hasMusic: boolean; hasVoice: boolean }
): void;
export const narratorSetting: {
  get(): boolean;
  set(on: boolean): void;
  useValue(): boolean;
}; // localStorage "hardpoint:ui:narrator", default on
```

- `useHardpointSound` calls `setFilmEngine(() => audio.engine(), { hasMusic: isMusicOn, hasVoice: isOn })` (voice follows Sound effects only, not commander chatter) and clears it on cleanup. Music goes through the engine's music bus if one exists, else the voice bus at a lower gain; narration at `VOICE_GAIN`, `TALK_PACE` stretched like the commanders (`stretchClip`).
- Tests (pure parts with a fake engine/fetch): `narrate` returns null when `narratorSetting` is off, when there is no engine, and when the line has no clip; `music(null, 0)` stops the playing cue at once; turning `narratorSetting` off while narrating calls hush.

### Task 5: The film (implementer)

**Files:** Create `components/hardpoint/walker/OpeningFilm.tsx` (and small siblings if it passes ~350 lines: `opening/Shot.tsx`, `opening/Subtitle.tsx`); delete `SaltStory.tsx`; modify `components/hardpoint/Hardpoint.tsx` (render `OpeningFilm` in both places `SaltStory` was, passing `body={save.pilot ?? "her"}`; pass `score` null to `useHardpointSound` while the film is up); `app/globals.css` (keyframes: `hp-op-shake`, `hp-op-flash`, `hp-op-lightsout` rolling mask wipe, `hp-op-card`, reuse `hp-salt-*`); Test `components/hardpoint/walker/__tests__/OpeningFilm.test.tsx`.

**Interfaces — Consumes:** Task 1 data, Task 2 art helpers, Task 4 `filmAudio`, `narratorSetting`. `useBeats(beats, { onEnd, root })` as `SaltStory` uses it.

Behaviour:

- Beats from `OPENING`: a line beat's `ms` is the narrator clip's `seconds * 1000 / TALK_PACE + 700` when it will be spoken, else `paced(readingMs(line))`; `climb` held; `lit` 3700 then `onDone`. A `card` shows for 1400 ms over black at the start of its beat (inside the beat's time).
- Shots: part `war` hard-cuts (no crossfade) with a 120 ms white flash on `foot`, `town`, `knelt` and a short shake on `step`, `foot`; embers over `town` and `knelt`, rain over `knelt`/`nobody`/`storm`, lightning over `storm`. `nobody` reuses `knelt`, pushed in further. `dark`: `march` lit underneath, `march-dark` over it revealed by the rolling wipe over ~2.4 s. Part `salt` keeps 1200 ms dissolves, the lamp/glints/dust air of `SaltStory`. `shape`, `walker`, `climb`, `lit`: the cavern with her cut-outs (as now); `shape` shows her at 25% brightness under the wandering lamp; `you: "back"` stands small in front of her for `walker`, `climb`, `lit`, and is lit amber on `lit`.
- You: `openingYouArt(pose, body)` laid over the place with its own slower drift; positions per pose (ditch: bottom-left foreground, large; road: right third; hill: bottom-centre small, from behind; climber: on the dead Walker's shoulder; lamp: left of the lip; back: centre-bottom, a third of her height).
- Letterbox: black bars top and bottom (about 9% each in landscape, 6% in portrait), the subtitle in the bottom bar's edge, `hp-field-line`, centred, text-shadow, no glass box. Title cards in `DISPLAY`, letter-spaced.
- Sounds (`playSound`): `stomp` on `step` (twice) and `fog`, `walkerHit` on `foot`, `shell` on `town` and `knelt` (a few, spaced), `dropout` at `dark`'s start, `powerUp` on `lit` as now. Music: `war` from `step` to `knelt`, `nobody` keeps it at half, cut dead (`music(null, 0)`) as `march`'s card goes up, nothing through `dark`, `after` from `after` to `surveys`, `salt` from `storm` (crossfade 3 s) to `climb`, `wake` on `lit`. Leaving the film fades the music out over 1.5 s.
- Controls: Skip (top right, as now), a speaker button top left (`hp-film-voice`, aria-pressed, "Narrator on/off") flipping `narratorSetting`; Climb in as now.
- Tests: renders `hp-field` with `data-beat-at="step"`; Skip goes to `climb` and shows `hp-field-go`; Climb in goes to `lit` and calls `onDone` after the timer (fake timers); the speaker button flips `narratorSetting`; with `body="him"` the `fog` beat's figure src ends `kid-ditch-him.webp`; reduced motion renders no element with class `hp-op-shake`.
- Update `e2e/hardpoint.spec.ts` only if the ids moved (they must not).

### Task 6: Watch it again from the gear (implementer, same run as Task 5)

**Files:** `components/hardpoint/menu/SettingsSheet.tsx` (a "Watch the opening" row, `data-testid="hp-settings-opening"`, always shown), `components/hardpoint/Hardpoint.tsx` (wire it to `setIsOriginReplay(true)` and close the sheet). Test in the sheet's existing test file: the row is there with a fresh save and calls its handler.

### Task 7: Release (controller)

- `lib/hardpoint/version.ts` 0.87.0; top `CHANGELOG` entry; CLAUDE.md's Hardpoint section: one sentence that the opening is `OpeningFilm` with the narrator and film score (`scripts/hardpoint-opening-music.mjs`), replayable from the gear.
- Run `npx tsc --noEmit`, `npx eslint components/hardpoint lib/hardpoint`, `npx jest lib/hardpoint components/hardpoint`, then `npx playwright test e2e/hardpoint.spec.ts --project=chromium -g "field|first"`; screenshots of six beats at 390×844 and 1280×720 for Gentry. Push, PR, merge on green.
