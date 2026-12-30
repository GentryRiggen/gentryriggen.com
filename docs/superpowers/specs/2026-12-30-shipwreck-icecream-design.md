# Shipwreck: the Ice Cream Ship (1.104)

From the ideas list ("The ice cream ship": the US Navy really had a floating
ice cream factory. It wasn't made of waffle cone, but this one is). Made up,
every bit of her; the facts told with her are real and sourced below.

## Her day

- Nothing hits her. It is the hottest afternoon ever, and she melts: the
  `"melt"` cause (`lib/shipwreck/ships/melt.ts`). Her soggy places are timed
  openings; the sim sinks her with the physics every ship has (under in about
  eight minutes, 46 seconds at x10).
- What you see is worked out from the shown time, so it scrubs: the scoops
  sag, the cherry pops off (84 s), the banana boats go (120, 138 s), the
  penguins jump in (150 s), the mint scoop slides over the side (190 s), and
  the puddles spread round her (`components/shipwreck/scene/icecream/`).
- What if: a cloudy day (slower, but she still melts), a giant umbrella (she
  never melts), dipped in chocolate (her top melts, her hull stays crunchy,
  which is what the chocolate in a real cone is for).
- Any ship can take her place, and she can go to any other wreck.
- "Fire the sprinkles!" is in the cannon button's place. Only for fun.
- Nobody is hurt: everybody gets a boat and a spoon.

## Left out

- Decks to walk and rooms inside her. No kraken.
- No analytics but her id in the ship enum.

## Sources

- https://en.wikipedia.org/wiki/Ice_cream_barge
- https://en.wikipedia.org/wiki/Ice_cream_cone
- https://en.wikipedia.org/wiki/Sprinkles
- https://en.wikipedia.org/wiki/Milkshake
