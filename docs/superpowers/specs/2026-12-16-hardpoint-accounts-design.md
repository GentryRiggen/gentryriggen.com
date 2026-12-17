# Hardpoint: your game on every device

16 December 2026. Gentry: play in the browser on the computer, pick up the
phone, and have the same game, cards and choices. Very simple email sign-in,
no passwords, Firebase only (no Resend or other vendor). Never required, but
hinted at and encouraged. It must not touch the site's admin.

## What a player gets

- **Sign in by emailed link.** Type an email, tap the link. No password.
- **The whole game follows**: the save (decks, ladders, Scrap, Walker, the
  battle in progress) and Duels. Sound settings stay on the device.
- **Optional.** Signed out or offline, the game plays exactly as before.
- **Invitations**: "Played before? Sign in" on a fresh title (a second device
  needs it there); a quiet "Save your game online" line on the title once
  training is over; and a card, at most once each, after training, at Corporal
  and at Sergeant, with "Not now" as big as "Sign in". Nothing pulses.
- Settings has an Account row: who is signed in, when it last saved, sign
  out, and delete the account.

## Approaches

1. **Firebase magic links in their own pool of accounts** (picked).
2. A 6-digit code from a function and an email vendor: rejected by Gentry, no
   extra vendors.
3. Magic links in the pool the admin is in: rejected. Firebase labels a link
   sign-in `sign_in_provider: "password"`, which is what `isAdmin()` checks,
   and the same email would be the same account. Anyone who could read the
   admin's mail would be the admin.

## Accounts

- Identity Platform tenant `players-fwbc1`: email links only, password and
  anonymous sign-up off. Its uids are its own, so the admin's email there is
  an ordinary player. Links stay off in the default pool.
- **Email enumeration protection must stay on in the tenant**
  (`emailPrivacyConfig.enableImprovedEmailPrivacy`; a new tenant starts with it
  off). Without it anyone signed in can change their account's email to
  somebody else's unproved, and that person's first sign-in then lands in the
  attacker's account. The rules can't see this. Checked live on 2026-12-16:
  `accounts:update` with a new email answers `OPERATION_NOT_ALLOWED`.
- `isAdmin()` also refuses any token with a `tenant`.
- Firebase stores the email address in that pool. It is in no Firestore
  document, no analytics event, and never shown to another player.

## The link, and the iPhone home-screen app

A link opens in Safari, which shares nothing with the home-screen app, and an
email may be opened on another device altogether. So:

- Asking for a link makes a random 256-bit id `r`, kept on the device with the
  email and put in the link's address (`/hardpoint/link?r=`).
- `/hardpoint/link` in the same browser (it has `r`): signs in there.
- Anywhere else: "Type the number in Hardpoint". The game shows a two-digit
  number worked out from `r`. The right number puts the one-time code in
  `hpLinks/{r}`; the waiting game reads it, signs in with the email it kept,
  and deletes it. Three wrong tries close the page (opening the email again
  gives three more: the code is good until it is used).
- Or sign in on this screen instead, by typing the email (Firebase needs it).

The number is what stops someone asking for a link to your address and having
you tap them in: their screen has the number, yours doesn't.

## Storage

- `hpSaves/{uid}`: `{ save, duels, rev, build, wrote, updatedAt }`. `save` and `duels` are the
  texts localStorage holds. Only its owner may read, write or delete it.
  A write must carry `rev + 1`, so a device that is behind is refused rather
  than writing over a newer game. `build` is the writer's minor version
  (0.54.x is 54): content ships without a new save schema and an older build
  drops cards it doesn't know, so an older build neither takes nor writes over
  a newer one's game (the rules refuse it too). `wrote` lists the last writes'
  ids, so a device whose answer was lost finds its own write later.
- `hpLinks/{r}`: `{ code, expireAt }`, an hour (the rules take two: clocks
  differ). Too old is unreadable. Anyone who knows `r` may
  read or delete it; nobody can list. Firestore's TTL sweeps leftovers.

Deck names and the Walker's name never left the device before. Now they are in
the private save. They still never reach `hpDecks` or analytics.

## Sync

The device remembers what it last had in common with the account (`base`, `rev`).

| this device  | account       | then                                      |
| ------------ | ------------- | ----------------------------------------- |
| anything     | nothing there | put this game up                          |
| unchanged    | newer         | take the account's                        |
| changed      | same          | put this game up                          |
| changed      | newer         | ask which to keep; the other is backed up |
| never played | has a game    | take the account's                        |
| gone missing | has a game    | take the account's, unless started over   |
| was damaged  | different     | ask                                       |

It runs when the game opens or comes back to the screen, a few seconds after a
change, and as the game is hidden. "Changed" ignores settings and what loading
does by itself (a season turning over). A save from a newer Hardpoint is never
taken or written over: the device says to update first. "Changed" also ignores
which cards and scenes have been shown. A look that failed on opening is owed:
the next tick looks before it writes. A choice about sharing a deck stands even
when the account's game is taken.

The question shows at once, in a battle too. It can be put off until the game is
next opened (or asked again from the account's sheet), and a pick that can't be
carried out changes nothing and says so.

## Duels

A signed-in device shares its deck as the player account, so every device owns
the same one. Signing in takes down the deck its anonymous account had up.

## Not now

Other games, live battles, changing email, a restore screen for backups.
