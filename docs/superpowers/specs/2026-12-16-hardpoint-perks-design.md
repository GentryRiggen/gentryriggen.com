# Hardpoint: signature cards and true colours

Draft, 2026-12-16. Waiting for Gentry's reaction.

## Why

Gentry wants players to "really curate their cards", each card with perks and an aura of its faction. Decks are 20 cards now and hands are full, so there is room for a deck to have a character. Two people playing Brass should not be playing the same deck.

## The idea

### 1. Signature cards

You may mark up to **three cards** in a deck as your signatures. Each signature card carries **one perk**, picked from two for that card. Both copies in the deck get it.

- A perk changes how a card is used. It never just adds 1 attack. Each perk also costs something, so the plain card stays a fair choice.
- Perks are earned by using the card: play it in ten battles and its first perk opens; the second opens after winning with the first. No Scrap, no luck.
- Three is the cap so the other side can keep track. A signature card wears its faction's brush mark. Once it is face-up, tapping it reads the perk.

Examples (numbers to be set by the sims):

| Card                | Perk one                                                                           | Perk two                                                                         |
| ------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Bulwark (Brass)     | **Plough**: 1 attack, 2 less hull                                                  | **Shelter**: the mech behind it also takes 1 less, but it costs 3                |
| Mortar (Brass)      | **Short fuse**: fires the turn it lands, for 1 less                                | **Long barrel**: hits the Walker too, but waits a turn longer                    |
| Scout (Rattlers)    | **Getaway car**: comes back to your hand when it survives its first shot           | **Loudmouth**: enemies in its lane must shoot it first                           |
| Strider (Rattlers)  | **Drift**: steps after it fires instead of before                                  | **Tow rope**: its step drags the mech behind it along                            |
| Stalker (Quiet)     | **Patient**: 1 more damage for each turn unseen, starts at 1                       | **Pickpocket**: hitting the Walker shows you a card in their hand                |
| Holo Decoy (Quiet)  | **Boo**: whoever hits it loses its next shot                                       | **Hall of mirrors**: lands as two, but each is gone at the end of your next turn |
| Spotter (Overwatch) | **Laser pen**: the mech it reveals takes 1 more this turn, but it reveals only one | **Neighbourhood watch**: reveals whatever lands in its lane, never anywhere else |
| Picket (Overwatch)  | **Tag**: what it hits can't go face-down again                                     | **Relay**: your gun may fire twice on what it hit, for 1 each                    |

Neutral cards get no perks. That is one more reason to lean on your faction.

### 2. True colours

A deck with **four Neutral cards or fewer** flies true colours. Its faction's trait gets a second half:

| Faction               | Trait today                                     | With true colours                                          |
| --------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| Brass, Dug In         | Front-row mechs take 1 less from each hit       | The first hit on your Walker each turn also does 1 less    |
| Rattlers, Hot Start   | Your first cheap mech each turn attacks at once | It draws you a card when it destroys something             |
| Quiet, Fade           | Mechs not hit go face-down again                | The first mech to fade each turn may swap lanes as it does |
| Overwatch, Watchtower | The gun hits for 2                              | It may also aim at a face-down mech                        |

It is a choice: the Neutral cards are the easy, sturdy ones. The Walker shows it, with stronger faction colour on the machine itself and not on the board.

## What we don't do

- No random drops, levels or numbers that only go up. A newer player with the same cards has a fair fight.
- No perks in training or on the first ranks. They arrive after the Workshop, when you can edit a deck.
- No more than one new idea on screen at a time: true colours first, then signatures.

## Approaches considered

1. **Signature cards, capped at three (picked).** Strong identity, and readable for the other player.
2. **A perk on every card.** More to collect, but up to 20 rules to read on the other side. Too much clutter, and nearly impossible to balance.
3. **Walker perks only.** Simple, but it leaves the cards themselves as they are, which is what Gentry asked about.

## Building it

- A perk is a closed id per card, stored on the deck slot (`signatures: {card, perk}[]`) and copied into the battle, so battles stay deterministic and the server can check them later.
- Two releases. First true colours: one rule a faction, checked by the matrix. Then signatures, starting with two cards a faction (16 perks), then more.
- Every perk must pass two sims: within 3 points of the plain card in the faction's starter, and picked by the deck search at least sometimes.
- Commanders from Sergeant up carry one signature each, as part of their character; leaders carry three.
