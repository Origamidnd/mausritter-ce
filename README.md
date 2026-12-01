# Mausritter CE

A [Foundry VTT](https://foundryvtt.com) system for [Mausritter](https://mausritter.com), the
rules-light adventure game about brave mice. Interface and compendiums in English and Russian.

[Русская версия](README.ru.md)

![A mouse character sheet](docs/screenshots/sheet-en.png)

## What it does

- **Mouse sheet with a real inventory.** Item cards sit in paws, body and pack slots as in the
  book. Cards come in 1×1 to 3×3, rotate, move between sheets, and copy with Ctrl. What does not
  fit makes the mouse encumbered. Conditions go in grit slots, which open at levels 2, 3 and 5.
- **Hirelings, creatures and storage.** Hirelings get two paws, two body and two pack slots.
  Creatures list their attacks and traits. Storage (a cart, a chest, a bank) has a grid of any
  size.
- **Rolls by the rules.** Saves with advantage and disadvantage. Attacks with the die for the
  current grip. Spells with power, usage and miscasts. Short, long and full rests.
  Damage goes through armour, then Hit Protection, then STR, with a save against Injured.
  Initiative is a DEX save: mice who pass act before their foes.
- **Mouse generator.** Rolls stats, background, starting gear, birthsign, coat, look and name,
  lets you swap two stats and pick a weapon.
- **Compendiums from the SRD.** 66 items, 15 spells, 5 conditions, 11 creatures and 28 roll
  tables, with the official item card art.
- Chat cards use Foundry's own dice, so Dice So Nice works. Items can be dragged to the hotbar.

<p>
  <img src="docs/screenshots/generator-en.png" alt="Mouse generator" width="420" />
  <img src="docs/screenshots/chat-en.png" alt="Attack, spell and save cards in the chat" width="260" />
</p>

## Install

Needs Foundry VTT v14.

In Foundry's setup screen open **Game Systems → Install System** and paste this manifest URL:

```
https://github.com/Origamidnd/mausritter-ce/releases/latest/download/system.json
```

The interface follows the Foundry language setting. Each client sees the compendiums in its own
language.

## Moving from the old Mausritter system

Worlds made with the old `mausritter` system can be moved over. See
[docs/MIGRATION.md](docs/MIGRATION.md).

## Development

```sh
npm install
npm run build    # dist/mausritter-ce
npm test         # unit tests
npm run lint
```

`src/` holds the system code, templates, styles and translations. `content/` is the single
English and Russian source for all compendiums. In-world tests run with the
[Quench](https://github.com/Ethaks/FVTT-Quench) module. Pushing a `v<version>` tag that matches
`src/system.json` builds the release.

## Licence

The code is under the [MIT licence](LICENSE). Rules text, item card art and fonts keep their own
licences, listed in [CREDITS.md](CREDITS.md).

This work is based on Mausritter (https://mausritter.com), a product of Losing Games and Isaac
Williams, and is licensed for use under the Creative Commons Attribution 4.0 International
(CC BY 4.0) licence.

Mausritter CE is an independent production by Origamidnd and is not affiliated with Losing Games.
It is published under the Mausritter Third Party Licence.

Mausritter is copyright Losing Games.
