# End-to-end checklist

Run in a test world before each release, as Gamemaster and as a player (a second user that owns
one mouse). Each line names what to do and what must happen. Record failures in the release notes
or fix them before tagging.

## World and setup

- W1. Launch a fresh world on the system: no errors in the console, the migration notice does not
  appear (nothing to migrate).
- W2. Compendium sidebar shows only the packs of the client's language (EN or RU), in folders.
- W3. Switch the client language EN ↔ RU: sheets, dialogs, chat cards and the generator have no raw
  `MAUSRITTER.*` keys.

## Mouse (player)

- M1. "Create a mouse" in the Actors directory: roll, swap two stats, reroll, pick a weapon, create.
  The mouse has stats, HP, pips, background, birthsign, coat, look, name, starting gear laid out
  in paws, body and pack.
- M2. Click a stat name: dialog with disadvantage / normal / advantage; chat card shows d20, the
  target and success or failure.
- M3. Edit HP, stats, level, XP, pips, details on the sheet; values persist after closing.
  Level 2, 3, 5 open grit slots one by one.
- M4. Drag an item from a compendium onto the pack: it lands under the cursor; onto a taken cell it
  moves to a free one; with no room it goes to "Encumbered".
- M5. Drag a card inside the sheet, rotate it, try to rotate where it does not fit (warning).
- M6. Left click a usage dot marks it, right click clears it; a fully marked item looks depleted.
- M7. Weapon: click the title, attack dialog, chat card with damage and "Apply damage". Click the
  damage box to switch one / two paws.
- M8. Armour in body and paw raises Armour on the sheet.
- M9. Spell: cast with 1–3 dice, usage marked on 4+, miscast on 6 deals Will damage and asks for a
  save; a fully used spell cannot be cast.
- M10. Conditions: drop one into grit (allowed), into the pack (allowed, takes a slot), a gear item
  into grit (refused).
- M11. Rest: short, long, full restore what the rules say and clear the right conditions.
- M12. Drag an item to the hotbar, use the macro.
- M13. Notes tab: biography and notes save.

## Gamemaster

- G1. Hireling sheet: 2 paws, 2 body, 2 pack slots; disposition and wage save.
- G2. Creature from the compendium: attacks and traits list, attack from the sheet, armour edit.
- G3. Storage: change width and height, the grid follows; drag items between a mouse and storage
  (move), Ctrl+drag (copy).
- G4. Select tokens, press "Apply damage" on an attack card: armour, then HP, then STR; failed STR
  save adds Injured.
- G5. Combat tracker: initiative rolls a DEX save, mice that pass act before enemies.
- G6. Roll tables from the compendium draw with linked results (spell table links spells).
- G7. Item sheets for each type open, edit and save; size buttons change the card footprint.

## Player permissions

- P1. A player sees and edits only their mouse; buttons on other sheets are disabled.
- P2. "Apply damage" from a player card affects only tokens the player may update.
