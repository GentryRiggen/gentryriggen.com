# Tattletale: playing together

Two to four iPads, one game of hide and seek. One makes a game and hangs up a
six-digit number; the others type it. No sign-in, no names, no list of games,
no chat. Unlisted at `/tattletale/together` until the real rooms are in it.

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
| The practice round, and the real rooms    | `toy.ts`, `inside.ts`                                        |
| The screens                               | `components/tattletale/net/`                                 |

**Putting the real rooms in**: `new Together(insideGame())` in place of
`new Together(TOY)`, a `Shared` (`components/tattletale/net/Shared.ts`) for each
round, its `take` given to `table.frame`, and the inside screens drawn from it.
Where somebody looks from is never sent: the wire carries `seenBy(state,
player)` and nothing else, and what a seeker remembers stays in `state` on the
maker's iPad.

## The number

Six digits, 1 to 9, never the same twice running: 294,912 of them. No nought to
call "oh", nothing to double, and a key tapped twice by mistake counts once.
Numbers are big on both screens, keys are wider than a child's finger, and it
is looked for by itself at the last digit. It works for nine
minutes, and stops when the round starts.

Measured on one Mac with two separate browsers, the real rules and a real
WebRTC wire: the number is up in 2 to 3 seconds (part of that is the test's
database warming up), and they are in about 0.8 seconds after the last digit. Live Firestore and real Wi-Fi add to that;
nobody has measured how much.

## When somebody drops out

The round stands still, and both screens say who is missing. A page that is
loaded again or a wire that breaks finds its own way back (1.4 and 1.3 seconds
in the test) through a door with a 64-digit name that only that player was
told. After 45 seconds, or at Stop waiting, the others go on, or the round is
over if there is nobody left to look or to find. If the maker goes, the game is
over for all: everything was on that iPad.

## What a stranger could do

| They                      | They get                                                                                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Look at the database      | Nothing: nothing can be listed, by anybody.                                                                                                                                          |
| Steal a copy of all of it | Public keys, random account names, and sealed boxes that only the two iPads can open.                                                                                                |
| Guess numbers             | 20 looks for each anonymous account, and Firebase makes at most 100 accounts an hour for one address: 2,000 an hour.                                                                 |
| Guess one of ours         | A hat in the lobby before Start, and the house's public internet address (as any website gets). A hat that nobody knows is the sign: go back and make a new one.                     |
| Get in and misbehave      | They can move about in a toy house. No words, names, pictures, sound or camera pass over the wire. What they send is checked and clamped, and cannot be drawn as anything but moves. |
| Knock on and on           | Three seats a game, two minutes each: they can keep a game full. Make another.                                                                                                       |

**The odds.** At the top rate, one address tries about 17 numbers in the
30 seconds that a number is usually up: 1 in 17,000 for a given game. Somebody
who saves up a whole hour's accounts and spends them at once: 2,000 in
294,912, or 0.7%. Somebody with many addresses does better in proportion. So
the number is not a lock: it is good enough because there is nothing behind it
worth having. Don't ever put anything behind it that is (a name, a voice, a
photograph, something typed).

**What goes where.** Google (Firestore, App Check, anonymous sign-in) sees
that two addresses met. Cloudflare's and Google's STUN servers are asked "what
is my address?". The address of each iPad goes to the other, sealed on the way.
Nothing is recorded or counted. The account is made for the visit, kept in
memory, and deleted afterwards (when the page is just closed it may be left
behind, empty).

**Left as they are, knowingly**: way-back documents are not rationed (they
can't be guessed), so somebody could fill the collection with empty ones, as
with any collection that anybody may write to; the TTL below clears them.

## When it can't connect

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
2. Deploy the rules, before or with the page: without them it says "No
   internet just now."
3. Deploy `firestore.indexes.json` with them (CI does): it has the TTL that
   clears what is left behind in `ttMeet`, `seats` and `ttTries`. The rules
   already treat what has run out as gone.
4. Anonymous sign-in is on already (the leaderboards use it).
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

Dev and tests never reach the live service: outside a real browser on the real
site there is no server at all until `window.__together.setMeetingServer` names
one.
