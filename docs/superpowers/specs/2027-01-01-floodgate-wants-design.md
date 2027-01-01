# Floodgate 2.1: who wants the river?

Gentry, 1/1/2027, after playing 2.0: "The bridge is always impossible. You
can't dig that precise and you can't move it. It's dumb. Also each new house and
everything doesn't add anything really. You can't just run the same route most
times. It just needs work. Make it better, please!!!"

## What was wrong

- The bridge was in every valley from the start, and some years it was the ask.
  Tried in the rules: left alone it was lost in the bigger floods, and digging
  the river deeper under it, the obvious fix, knocked it down at once.
- A newcomer was one more house to keep dry. Last year's walls often kept it dry
  already, so the year had nothing in it.

"You can't just run the same route" can be read two ways. Either way the answer
is the same: what you built stays, and it isn't enough.

## What it is now

- **A want or a home.** Of the three offers at least one wants the river (a
  mill, a fountain, a field, a moat, an oasis, a bridge) and at least one is a
  home that only wants dry feet. Wants are put where the last flood did not run,
  but where one plain ditch from the river gets to. Homes are put where it ran
  deepest, out of the way of anybody's water.
- **Near enough is right.** A want digs its own hollow, needs little water, and a
  ditch that ends near it joins up.
- **They add up.** Wants stay. Each one met brings 3 folk a year; all of them
  are the second drop. Half the cart left is the third.
- **The bridge is yours to put.** Only if you choose it. Drag it anywhere while
  you build; it turns across the nearest ditch and steps to the middle. Digging
  never brings it down. It needs water under it, and only deep water over its
  back takes it.

## How it is checked

`years.play.test.ts` (sims lane) plays all ten valleys twice with a pretend
finger that only draws rings round wet homes and one plain ditch to whoever is
thirsty. It must reach the end, and last year's build may be enough in at most 2
of the 6 years.

## Not changed

The four valleys under Just dig, their towns and the dares. The floods, Rewind
and the ten valleys' land.
