# Play scorecard

How each game does against the play rules in `foundation.md` ("Play rules").
First scored on 2026-12-29 at 4b7e21f9f, by reading the code, not by playing.
**It says where to look, not whether a game is fun**: what players do and say
outranks it. Rescore a game when a release changes one of its rows.

0 absent, 1 in a corner, 2 in the main loop with a clear gap, 3 strong
throughout, – does not fit this kind of game. The score is the share of the
points that apply.

| Game           | 1 Goal | 2 Danger | 3 Again | 4 Progress | 5 Brave | 6 Rest | 7 Combine | 8 Secrets | Score |
| -------------- | ------ | -------- | ------- | ---------- | ------- | ------ | --------- | --------- | ----- |
| Hardpoint      | 3      | 2        | 2       | 3          | 2       | 3      | 3         | 2         | 83%   |
| Bug Safari     | 3      | 1        | 3       | 2          | –       | 2      | 2         | 3         | 76%   |
| Shipwreck      | 2      | 2        | 2       | 2          | 1       | 3      | 3         | 2         | 71%   |
| Plane Builder  | 3      | 2        | 1       | 3          | 1       | 2      | 3         | 1         | 67%   |
| Ever Onward    | 2      | 2        | 2       | 2          | 2       | 2      | 3         | 1         | 67%   |
| Ship Builder   | 2      | 2        | 2       | 2          | 1       | 3      | 3         | 0         | 63%   |
| Planet Smasher | 2      | –        | 3       | 2          | –       | 2      | 1         | 1         | 61%   |
| Wingworks      | 2      | 1        | 3       | 1          | 1       | 2      | 3         | 1         | 58%   |
| Dunno          | 2      | –        | 2       | 1          | –       | 2      | –         | –         | 58%   |
| Flamelings     | 2      | 3        | 1       | 1          | 1       | 2      | 2         | 1         | 54%   |
| **All games**  | 77%    | 63%      | 70%     | 63%        | 43%     | 77%    | 85%       | 44%       |       |

Left out on purpose: danger in Planet Smasher (the player is the danger) and in
Dunno; brave choices in Bug Safari, Planet Smasher and Dunno; combining and
secrets in Dunno, which is a quiz.

## The next change for each game

One change each, small enough for one release, for the gap that matters most.

- **Flamelings** (3, 4): the mini-games' shared result card
  (`components/flamelings/GameResult.tsx`) has only Done. Add Play again and a
  saved best ("You stacked 7. Best 9."), banking the round first.
- **Dunno** (4): the "Sent to your grown-up" screen says nothing about the
  round. Say two true things: how many they knew and how many they learned.
  Waiting for a grown-up before the next round is by design.
- **Wingworks** (4, then 5): a crash on a delivery says only "Crashed". Show the
  way from pickup to destination with the closest point reached and the best so
  far. Then put the twists for stars 2 and 3 on the job card.
- **Planet Smasher** (7, 8): the glowing core does nothing, and dug-out ground
  takes up to 70% less damage (`lib/planet-smasher/damage.ts`). A blast on
  ground dug to the core could set off a lava geyser: the glow is the clue.
- **Ship Builder** (5): add a few gold buoys close to the rocks in Smooth
  sailing, counted apart from today's stars. A hidden cove could follow (8).
- **Ever Onward** (1): the goal meter is an icon and a count; what it means takes
  a tap. Say it in words where the player is looking. Its warnings lean on text.
- **Plane Builder** (3): after a flight it is Stop!, Continue, Launch, then the
  drag, with about 2.4 s of waiting. Add Fly again, straight to the slingshot.
- **Shipwreck** (1, 5): the aim of saving a ship sits only in the sticker book.
  When she sinks, show her unearned "Saved her!" sticker beside What if.
  Never on a war grave.
- **Bug Safari** (2): bugs dodge with no warning. Give hoppers and the dragonfly
  a half-second crouch or buzz first, so easing off keeps them.
- **Hardpoint** (3): after an ordinary ranked loss, Rematch is a screen away.
  Put it on the defeat screen, as wins already skip the path.

## Red lines to decide on

- **Flamelings, gifts:** a present belongs to a morning or evening window, and a
  missed one is gone (`lib/flamelings/progress.ts`). Letting them wait would end
  the pressure to check in.
- **Flamelings, embers:** an ember nobody relights goes out after five days.
  Bring back keeps its name, look and level but not its sparks, XP or decor, and
  the Memory Grove does not say so.
- **Plane Builder, daily challenge:** a countdown, and coins once a day. Mild, and
  there is no streak.

## Not judged

Feel, sound, real difficulty, frame rate, and whether the younger players can
read the screens. Shipwreck was scored as a whole: its dive, walks, cannons and
film were not looked at closely.
