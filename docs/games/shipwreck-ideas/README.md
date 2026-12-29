# Shipwreck: ships to build next

The running list of ships and ideas for Shipwreck. Open `gallery.html` for the pictures. `ships.json` is the list itself, and everything else follows from it.

## Keep it up to date

Look at this list at these moments:

- **A ship or idea here ships.** Mark it off in the same pull request.
- **Someone has a new idea, or research turns up a new wreck.** Add it the same day, even without a picture.
- **Before suggesting what to build next.** Start from here, not from scratch, and check nothing on it has been built since.
- **Now and then**, when nobody has touched it for a month or so: look for new real wrecks and add a few fresh ideas.

### Mark one off

In `ships.json`, give the entry `"built": "<version>"` and `"gameId": "<id in SHIP_IDS>"`. Keep the entry: it moves to "Already built" and shows the game's own picture of her.

### Add one

Add an entry to `ships.json`, with the ones most worth building first:

| Field                         | What it is                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `id`, `title`, `when`, `text` | Plain words a child can follow                                                                                     |
| `kind`                        | `True story`, `Almost real` or `Made up`                                                                           |
| `needs`                       | Optional: a part of the game that doesn't exist yet. Remove it once it does                                        |
| `drawing`                     | Optional: a file in `drawings/` (8:5). It puts the ship under "Ideas we drew"                                      |
| `photos`                      | Optional: files in `photos/` (WebP, 480 px high), each with its `title` and its Wikimedia Commons page as `source` |

Check the facts of a true story, and say so plainly if people died. Use only freely licensed photos, always with their source.

### Then rebuild

```bash
node docs/games/shipwreck-ideas/build.mjs
```

Add `--pack <file.html>` for a single file with every picture inside, to host somewhere. Never edit `gallery.html` by hand.

## What we know so far

- True stories come first. Made-up ones (dinosaurs, a sea serpent) belong apart from the realistic ships, the way the kraken is.
- Hunting for things afterwards and firing things are what players have loved most.
- The Golden Ray is the current front-runner: a true story, everybody was rescued, and the Felicity Ace already gives us a car carrier.
