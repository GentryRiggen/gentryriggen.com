# Tattletale: playing together

Two to four iPads, one game of hide and seek. One makes a game and hangs up a
six-digit number; the others type it. No sign-in, no names, no list of games,
no chat. At `/tattletale/together`, in Gran's real living room since 0.14.2.

## Where things are

| What                                      | Where                                                        |
| ----------------------------------------- | ------------------------------------------------------------ |
| The number                                | `lib/tattletale/net/number.ts`                               |
| Leaving word for each other               | `meet.ts` (client), `ttMeet`, `ttTries` in `firestore.rules` |
| Sealing what is left there                | `seal.ts`                                                    |
| The direct wire (WebRTC)                  | `link.ts`                                                    |
| Whoever made it runs the round            | `maker.ts`                                                   |
| Everybody else                            | `guest.ts`                                                   |
| From the first screen to a round and back | `together.ts`                                                |
| The round itself, in the real room        | `inside.ts` (`toy.ts` is a small round that only tests use)  |
| Which house it is                         | `components/tattletale/net/place.ts`                         |
| The screens                               | `components/tattletale/net/`                                 |
| What the narrator says, and when          | `lib/tattletale/voice/together.ts`, `useTelling.ts`          |

**The way in**: `/tattletale/together`, or `?place=gran`; in code
`<Together place="gran" />`. A place that isn't known is Gran's. A new house is
a line in `place.ts`, once its room is one the rules know.

Each round gets one `Shared` (`components/tattletale/net/Shared.ts`), which is
the `Play` the inside screens (`components/tattletale/inside/Round.tsx`) draw
from: the same screens as against Gran. An iPad that can't do WebRTC or WebGL 2
says so in one line with Leave (`able.ts`, `Cannot.tsx`), before any number.

Two things the screens must do:

- **Call `drawn()` once the room is really on the screen**, every round. The
  clock waits for everybody to have said so (40 seconds at most, and never
  without the maker). Never called, every round starts 40 seconds late, or not
  at all if it is the maker's screen that forgets.
- **Keep `merge` right** (`Netted`, in `types.ts`): when one player's steps come
  in late and all at once, two are made into one to catch up, and it must say no
  (`null`) to any pair in which something done would be lost.

Where somebody looks from is never sent: the wire carries `seenBy(state,
player)` and nothing else, and what a seeker remembers stays in `state` on the
maker's iPad. So whatever `seenBy` gives away, the seeker's iPad knows.

**Nothing may tell a thing from a somebody**, and that is about the bytes, not
only the meaning. `seenBy` (`lib/tattletale/inside/session.ts`) tells a seeker
only of things they have had in sight, where each was when they last saw it;
`copyOf` and `plainOf` there write every thing's fields in one fixed order (a
hider's place used to be written x, y, z, on, turn and everything else's x, y,
z, turn, on, which named the hider), round every place alike, and say the same
`out` of all. `net/__tests__/detective.test.ts` swaps a hider for an ordinary
thing, for all ten of tonight's kinds, and wants the same letters on the wire.
Add a field to a `Thing` and it must go through both.

**Nobody who hides moves while they are looked for** (`Rules.canTurn` is off
together). A thing seen once, then moved while the seeker looked away, is drawn
where it was until word comes, and then swings or jumps: no ordinary thing ever
does. A place where hiders do move must make that part of its game.

What isn't hidden: the room as it comes is public code. Somebody who changed
their own copy of the game could work out which things weren't in the room to
begin with, as a player who knows the room by heart does.

## The number

Six digits, 1 to 9, never the same twice running: 294,912 of them. No nought to
call "oh", nothing to double, and a key tapped twice by mistake counts once.
Numbers are big on both screens, keys are wider than a child's finger, and it
is looked for by itself at the last digit. No digit is shown until the number
works.

A number works for nine minutes, and stops when the round starts. One that runs
out is replaced by another, and the screen and the narrator say so; after three
the game goes back to the first screen and says why. Whoever comes after Start
is told that nobody is there and to ask for a new number, which the maker can
hang up after the round (New number). A maker left alone is offered the same.

A number that is done with stays in the database, shut, and is nobody else's to
take for ten minutes: otherwise a stranger who had guessed it could put a game
of their own there, and whoever typed it late would be in that one.

If the maker's page is out of sight for 30 seconds, nobody new is let in, and a
new number is hung up when they look again.

Measured on one Mac with two separate browsers, the emulator and a real WebRTC
wire: the number is up in about 2 seconds (part of that is the test's database
warming up), and they are in about 0.8 seconds after the last digit. Live
Firestore and real Wi-Fi add to that; nobody has measured how much.

## Two releases

The first word on a wire carries the game's version. If the two differ, both
screens say that one of them has an older game and to close it and open it
again. The first screen offers an update as the other games do, and the page is
never kept in a cache (`firebase.json`).

## When somebody drops out

In a round, everything stands still and both screens say who is missing. A page
that is loaded again or a wire that breaks finds its own way back (1.3 seconds
each in the test) through a door with a 64-digit name that only that player was
told. After 45 seconds, or at Stop waiting (on the maker's screen, or on the
others' when it is the maker who is missing), the others go on, or the round is
over if there is nobody left to look or to find. If the maker goes home, the
game is over for all: everything was on that iPad.

Before the round nobody is waited for: the hat goes at once, and comes back by
itself if that iPad does.

A page being put away never ends the game, because iOS says the same thing when
another app is only looked at: the maker's says it is away, a guest's says it
is gone and keeps its way back, and if it was for good the others stop waiting
by themselves.

Nobody can hold the others up for ever: a player who is lost for the fourth time
in a round (or a lobby), or who has put theirs down a dozen times, is out at
once. The maker can also stop waiting for somebody who still hasn't got the room
after six seconds.

## What a stranger could do

| They                 | They get                                                                                                                                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Look at the database | Nothing can be listed, by anybody. A page is only given to somebody who names it exactly.                                                                                                                                                                            |
| Steal a copy of it   | Public keys, random account names, the last number each account tried, and sealed boxes that only the two iPads can open.                                                                                                                                            |
| Guess numbers        | 20 tries for each anonymous account, which is good for an hour; Firebase makes at most 100 accounts an hour for one address. So 2,000 tries an hour. One try is one number for half a minute, and one knock.                                                         |
| Guess the right one  | **The house's public internet address, with nobody having tapped anything**: the maker's iPad answers every knock by itself. They need not say hello, and then no hat ever shows. If they do say hello, they are a hat in the lobby before Start, like anybody else. |
| Get in and play      | They see and move about in a made-up house. No words, names, pictures, sound or camera pass over the wire. What they send is checked and clamped, and can't be drawn as anything but moves. There is no way to send one hat home: leave, and make a new game.        |
| Get in and shout     | A wire that says more than about 100 things a second is cut (a long word counts for more: about 200,000 letters a second at most), one that says nothing for 5 seconds is shut, and all that haven't said hello are shut at Start.                                   |
| Knock on and on      | They can spoil a game they have guessed: three seats, two minutes each, and twelve knocks use a number up. Whoever was half way in is still let in, and another number takes its place, three in all. Nothing is lost but the wait.                                  |

**The odds**, for one address at its top rate, against one particular game:

- up for half a minute, which is usual: about 33 tries can touch it, or **1 in
  8,800**;
- up for the whole nine minutes: about 317, or **1 in 930**;
- somebody who saves up an hour's accounts and spends every try in the half
  minute the number is up: 2,000 in 294,912, or **0.7%** (1 in 150). If Google
  counts by the hour on the clock and not by the last sixty minutes, two hours'
  worth can be saved up across the turn of one: **1 in 74**.

Somebody with many addresses does better in proportion, and with enough of them
it stops being unlikely. Somebody who doesn't mind whose game it is has those
odds against each game that is up. These are sums, not measurements, and two
things under them are Google's and not ours: the 100 accounts an hour, and how
live Firestore treats a connection that is held open. (In the emulator it goes
on counting the time from when it was opened, which would let each account
watch its latest number for longer than half a minute: about 1 in 2,240 and 1 in
740 in place of the first two. The security review's sum; ours made the first 1
in 2,500.)

So the number is not a lock. It is good enough only because there is little
behind it: a made-up house, and a public address, which every website a family
opens is given too. **Don't ever put anything behind it that is worth having**
(a name, a voice, a photograph, something typed). If the address is too much,
what would close it is a tap on the maker's iPad before a knock is answered, or
a relay, which hides both addresses.

**What goes where.** Google (Firestore, App Check, anonymous sign-in) sees
that two addresses met. Cloudflare's and Google's STUN servers are asked "what
is my address?". The address of each iPad goes to the other, sealed on the way.
The game counts and records nothing of its own.

**What is kept, and for how long**

| What                                                             | Normally gone                                                                                  | If a page is closed too soon                                                                       |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The number (`ttMeet`): a public key and a random account name    | Shut when the round starts or the maker leaves; then cleared                                   | No use after 9½ minutes, then cleared                                                              |
| A seat (`seats`): a public key and the sealed addresses          | When they are connected, or it has failed                                                      | No use after 100 seconds (the rules allow two minutes), then cleared                               |
| The ration (`ttTries`): the last number tried, how many and when | Never by the game, or a player could have 20 more                                              | The same: due to be cleared after a day                                                            |
| The anonymous account                                            | 5 seconds after nobody is being looked for, and nothing that is late to clear up makes another | It may be left behind, if the page is closed while somebody is being looked for. Nothing clears it |
| The way back, on the device                                      | On leaving the game, and with the tab                                                          | No use after 45 seconds                                                                            |

"Cleared" is Firestore's own clearing of what has run out (TTL). It is switched
on by `firestore.indexes.json` and not by the rules, in a step of its own after
them that can fail without stopping the site. Google says it usually takes up
to a day after the time is up, and it can be more. The rules treat what has run
out as gone from the second it does. (If it is ever cleared within ten minutes,
which Google doesn't rule out, that number is free for anybody again so much
sooner.)

**App Check** keeps out scripts only if Firestore is set to Enforce in the
Firebase console. On 2027-01-02 it was on Monitor. Until then it is sent and not needed: when it can't be had the
game goes on without it, and so can anybody else. Nothing above counts on it.

**Left as they are, knowingly**

- Way-back documents are not rationed (they can't be guessed), so anybody could
  fill the collection with empty ones, as with any collection that anybody may
  write to. They run out after ten minutes and are cleared as above.
- One try is one knock, but somebody with twelve tries and the right number can
  use it up. The rules can't tell a knock from a nuisance.

## When it can't connect

What the screen says is what happened, so that whoever is on the phone can read
it out:

| It says                          | It was                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Nobody is there                  | No game at that number: mistyped, or it is over or has started                                 |
| They didn't answer               | The game is there, and its iPad said nothing for 20 seconds, or began just then                |
| These two can't reach each other | Both heard of each other, and no way through between the two networks in 12 seconds            |
| No internet just now             | Nothing that was asked for came back                                                           |
| Our side isn't working just now  | There is internet, and Firestore or the sign-in said no (the rules aren't live, a limit is up) |
| This one can't play together     | The browser has no WebRTC, or wouldn't make a wire                                             |
| One of you has an older game     | Two releases                                                                                   |

They talk directly, with no relay. It works when both are on the same home
Wi-Fi, and usually between two homes. It can't when:

- the Wi-Fi keeps its devices apart (many hotels, schools and guest networks);
- both ends, or one end and a strict firewall at the other, are behind a
  carrier's shared address (phone hotspots, some fibre and satellite
  providers);
- a VPN or a company's network blocks it.

Then the screen says "These two can't reach each other. Try the same Wi-Fi."
after about 12 seconds. Published figures put it at roughly 15 to 25% of
connections between two different networks; they are general and some are old.
We have none of our own.

**What would fix it**: a relay (TURN). Cloudflare's costs $0.05 a GB after the
first 1,000 GB a month, which are free; two players use under 0.1 GB an hour,
so it would cost nothing. It needs an account there and one small server
function to hand out passwords that last an hour (this site is static, so it
would be a second Cloud Function beside the quiz's). Nobody has signed up.

**The one that matters most, and isn't known**: Safari hides an iPad's own
address on the Wi-Fi behind a made-up `.local` name, which the other has to
look up. Whether that works from a home-screen app on two real iPads has not
been tried. If it doesn't, they may still connect over IPv6 or by way of the
router's outside address, or not at all. Try it on two real iPads before
anybody counts on it.

## Before it goes live

1. The security review of `firestore.rules` (`ttMeet`, `ttTries`).
2. Deploy the rules, before or with the page: without them it says "Our side
   isn't working just now."
3. Deploy `firestore.indexes.json` (CI does, in a later step that may fail by
   itself: look that it passed, and in the console that the TTL on `ttMeet`,
   `seats` and `ttTries` is on). Nothing left behind is cleared without it.
4. Anonymous sign-in is on already (the leaderboards use it). Look that the
   limit on new accounts is still 100 an hour: the odds above hang on it.
5. Two real iPads: same Wi-Fi, then one on a phone's hotspot; the home-screen
   app and Safari; one locked for ten seconds in the middle of a round.

## Checking it

```bash
npx jest -w 1 lib/tattletale/net
npx firebase emulators:exec --only firestore --project demo-gentryriggen \
  "jest --config jest.rules.config.js firestore-tests/tattletaleTogether"
npx next dev -p 3475   # then, in another window (it starts its own emulator):
TOGETHER=1 PLAYWRIGHT_TEST_BASE_URL=http://localhost:3475 PLAYWRIGHT_PORT=3475 \
  npx playwright test e2e/tattletale-together --project=chromium --workers=1
```

After changing a line in `lib/tattletale/voice/together.ts`: `npm run
voices:tattletale -- --check`, and commit the clips.

Dev and tests never reach the live service: outside a real browser on the real
site there is no server at all until `window.__together.setMeetingServer` names
one.
