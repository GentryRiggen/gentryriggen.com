# Floodgate: design

Gentry picked this on 2026-12-31 from a round of pitches and asked for it fast.
Every call not marked otherwise is the builder's.

**In one line:** a real river in a valley you dig with your finger. Lead it, hold
it back, let it go.

## Why

The children who play love water, dams, things breaking and hunting for hidden
things, and run through new content in a day. So the fun is a system, not a list
of levels: the same valley goes differently every time. It should make a grown-up
say "that runs in a browser?". Nothing babyish; hardly any reading.

## What you do

The world is a **slice of the earth**, cut out like cake and standing in dim studio
light, like a model in a museum. You see the layers in its cut sides, and water
runs off its edge as a waterfall. One finger uses the tool; two fingers turn, tilt
and zoom.

- **The gate**: a big lever, always on screen: shut, river, FLOOD. The game's
  signature. FLOOD is the brave way.
- **Tools**: Dig, Pile (earth; the river wears it away), Stone (it hardly wears),
  Boom (a blast that throws earth and bursts dams), Toy (drop in a duck, a bathtub,
  a piano...). Everything is open from the start.
- **Goals**: each valley has a few thirsty places. Water that gets there wakes
  them: the mill turns, the fountain plays, green spreads over the whole valley as
  it gets wet. When all are awake the valley celebrates.
- **Finds**: three things buried in each valley, really there under the ground, each
  with a fair clue on top (a rib sticking out, a rail that goes into the hill). Dig,
  blast or flood them out.
- **Nothing is ever lost.** "Put it back" starts the valley again. The land you made
  is there when you come back.
- **Hold it!** (its own mode, in every valley): with a set amount of earth, build a
  dam or a channel to keep the little town dry. "Let it come!" Each flood is bigger.
  It ends when the town gets wet: floods held, and the best so far. Try again is one
  tap. Two brothers take turns on one iPad. Between floods you may mend with a
  little new earth. Nobody is in the town: they watch from the hill with a picnic
  (words only).

## The valleys

1. **Creek** (Dry Creek): green hills, a dry stream bed to a mill, a fountain and a
   pond. Finds: trex, minecart, mammoth.
2. **Canyon** (Red Canyon): stepped red rock, soft sand that wears fast, three oases.
   Finds: pharaoh, pot, rocket.
3. **Volcano** (Hot Rock Island): lava too. Lava that meets water hardens into new
   land with steam: build steps to the lighthouse on its rock, and light the lamp.
   Finds: submarine, stonehead, treasure.
4. **Beach** (Castle Beach): the tide comes in waves; a sandcastle with a moat to
   fill, rock pools. Finds: anchor, whale, bottle.

## How it is built

- **The water is worked out on the CPU** (virtual pipes on a 256 x 256 grid of
  Float32Arrays, `lib/floodgate/sim/`), not on the GPU: the rules can read it, tests
  can check it, and it runs on Safari 15. Approaches weighed: GPU height grid
  (faster, but reading it back stalls, and float targets vary on old iPads);
  particles on WebGPU (prettier splashes, no older iPads). Budget: under 4 ms a step
  on this Mac's single core at most, aim for 2.
- The engine draws it with plain three.js (as in Tide's Out): heights go up as one
  RGBA32F texture a frame, read with `texelFetch` in the vertex shader (no float
  filtering: not every iPad has it).
- 1 step is 1/60 s. If the device can't keep up it slows down, it never skips.

## Who owns what

Everyone works in the same worktree, only in the files named here, and **nobody
commits or runs git commands that write**: the lead commits. `lib/floodgate/types.ts`
and `grid.ts` are shared: ask in your report rather than change them (adding an
optional field is fine if you say so).

| Part     | Files                                                                     |
| -------- | ------------------------------------------------------------------------- |
| Water    | `lib/floodgate/sim/**`                                                    |
| Play     | `lib/floodgate/{session,hold,goals,finds,things,toys}.ts`                 |
| Valleys  | `lib/floodgate/valleys/**`                                                |
| Picture  | `components/floodgate/engine/*.ts` (not `models/`)                        |
| Models   | `components/floodgate/engine/models/**`                                   |
| Sound    | `components/floodgate/audio/**`, `lib/floodgate/voice/**`, clips          |
| Screens  | `components/floodgate/ui/**`, `Floodgate.tsx`, `fonts.ts`, `menuLook.tsx` |
| Plumbing | routes, manifest, worker, save, cloud, analytics, home page, docs         |

### The calls between them

```ts
// lib/floodgate/sim/index.ts
createField(shape: Valley["shape"], sea: Sea | null): Field   // sea edges start full
class Water { constructor(field, sources, sea);               // keeps its flows inside
  step(gate: number, t: number): void;                        // one 1/60 s; gate may be fractional (0 to 3)
  readonly rush: number;                                      // 0..1, how hard it runs, not eased
  readonly events: { kind: "steam" | "wave" | "burst"; x; z; size }[]; // of the last step
  /** Ground was changed from outside: wake sleeping cells. */
  touched(x, z, r): void }
brush(field, tool: "dig" | "pile" | "stone", x, z, r, dt): number // cubic units moved; soft round edge
blast(field, x, z, r): void                                   // crater with a rim, throws water out
putBack(field): void                                          // as it was when opened, dry
heightAt(field, x, z): number  // ground, smooth between cells
levelAt(field, x, z): number   // ground + water + lava
waterAt(field, x, z): number   // depth

// lib/floodgate/session.ts
newSession(valley: ValleyId, mode: Mode, had: { goals: readonly string[]; finds: readonly FindId[] }): Session
stepSession(s: Session): SessionEvent[]                       // one 1/60 s
useTool(s, tool: Tool, x, z, dt, isStart: boolean): SessionEvent[] // boom and toy act on isStart only
setGate(s, gate: Gate): void
putItBack(s): void
letItCome(s): void                                            // hold mode: build -> flood
goAgain(s): void                                              // hold mode: from the start

// lib/floodgate/valleys/index.ts
VALLEYS: Record<ValleyId, Valley>
// lib/floodgate/things.ts
KINDS: Record<ThingId, ThingKind>

// components/floodgate/engine/Engine.ts
interface Host { onEvents(events: readonly SessionEvent[], s: Session): void; onBeat(s: Session): void } // beat: ten a second
class Engine {
  constructor(canvas: HTMLCanvasElement, host: Host);
  readonly session: Session;
  open(valley: ValleyId, mode: Mode, had, land?: (f: Field) => void): void;
  tool: Tool; toy: ToyId; isPaused: boolean; isCalm: boolean;  // calm: reduced motion
  setGate(g: Gate): void; putItBack(): void; letItCome(): void; goAgain(): void;
  /** Slow turn round the block, for the title. */ isShow: boolean;
  lookAt(x: number, z: number, near?: number): void; lookAll(): void;
  resize(): void; dispose(): void;
}
// The engine owns pointer input on the canvas: one finger or the left button is the tool,
// two fingers or right-drag turn and tilt, pinch or wheel zooms, one finger off the block turns.

// components/floodgate/engine/models/index.ts
thing(kind: ThingId): BufferGeometry        // vertex colours, merged, base at y=0, ground size from KINDS
find(id: FindId): BufferGeometry            // vertex colours, centred, half width about 1
goal(drawn: Goal["drawn"]): { still: BufferGeometry; moving: BufferGeometry | null; at: [x, y, z]; axis: "x" | "y" | "z" }
gate(): { still: BufferGeometry; door: BufferGeometry; lift: number }

// components/floodgate/audio/useFloodSound.ts
useFloodSound(): { play(id: SoundId, n?: number): void; world(w: { rush: number; gate: Gate; mood: Mood; valley: ValleyId; lava: number }): void; say(id: LineId): void; hush(): void }
type Mood = "title" | "calm" | "river" | "flood" | "build" | "off"
type SoundId = "dig" | "pile" | "stone" | "boom" | "plop" | "burst" | "steam" | "goal" | "awake" | "find" | "gate-up" | "gate-down" | "wave" | "held" | "over" | "splash" | "tap" | "best" | "gone" | "no-earth" | "quack"
export const floodChannels // as tideChannels in Tide's Out

// lib/floodgate/save.ts, components/floodgate/progressStore.ts (Plumbing)
SAVE_KEY "floodgate:v1"; useProgress(), readProgress(), writeProgress(p), startOver()
// lib/floodgate/land.ts: the land as left, on this device only ("floodgate:land:v1:<valley>")
saveLand(valley, field), loadLand(valley): ((f: Field) => void) | null, forgetLand(valley)
```

## Later

An ice valley, more toys, a picture of your best flood, two iPads.
