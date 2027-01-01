# Floodgate 2.0: flood years

Gentry, 2026-12-31, after 1.2: "This game just isn't doing it for me." Three
reviews (mine, GPT-6.3 Astra, Fable; `floodgate-shots/review/`) agreed: one tap
gave the best moment away, no plan was bigger than a swipe, results came long
after the touch, the town never looked again. Gentry picked "flood years": "Getting
the chance to build it out and then having to watch it. Restarting and undoing is
easy until you solve it or get the score you want. That's what I want. Take that
idea and make it way better." Everything below not in those words is my call.

## One game: a town for six years

Every game is a **fresh valley** with three houses in it, made from a number, with
its own river, hills, old channel, pond and places to build. Smaller houses and a
closer eye, so a valley has about twice as much in it as the old ones.

Each year:

1. **Build.** The gate is shut and nothing moves. The top line says what to do:
   _Keep every home dry_, and the year's ask: _Fill the pond_, _Keep the picnic dry_,
   _Save the bridge_. What is coming is said and shown: a big wave, a long flood,
   two waves. A cart of earth; digging gives some back. No clock. Every swipe can
   be taken back.
2. **Let it go.** Pull the lever and watch. Faster, or back, at any time.
3. **See.** Homes with wet feet are marked, and where the water has been stays dark
   on the land.
4. **Rewind**, one tap: the land, the earth and every swipe as they were before the
   lever. Change one thing, pull again. After a town got wet the cart brings a
   little more earth, so nobody is stuck. After three, "Mop up and go on".
5. **Three drops** to get: every home dry; the ask; earth to spare (over the line on
   the bucket). Keep what you have and go on, or rewind for more.
6. **The town grows, and you say where.** Three places show on the map. By the river
   more folk come and it is harder to keep dry; up the hill few and safe. Each
   brings a help: stone for less, clay, pumps, sandbags, a cart, a bigger spade.
7. Next year's flood is bigger. What you built stays, worn as the flood left it.

After six years the town is done: folk and drops of 18, kept on a shelf. **New
valley** is one tap, and so is the same one again.

## What goes

Hold it! (this is what it wanted to be). Free play stays as **Just dig**, with its
four valleys and towns, and the dares stay. Play is the flood years.

## Fairness

Seeds are picked by a script (`scripts/floodgate-seeds.mjs`) that plays them with
plain bots: in year one doing nothing must lose, and a wall, a dam and a side
channel are tried with the earth there is; a year nobody can hold is eased.

## Kept on the device and in the account

`floodgate:years:v1` (device): the town going on, its land and its score. Finished
towns (`seed`, folk, drops) go in the save, so they follow the player.
