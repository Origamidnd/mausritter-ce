# Functional specification of the legacy `mausritter` Foundry VTT system

Source analysed: `Futil/foundry-mausritter`, branch `v12` (system version 0.3.3, compat 12/12), plus `v10` for packs.
This is a clean-room description. It covers **behaviour and data** only. Field paths are given relative to the document's `system` unless prefixed.
Legend: **[S]** stored field, **[D]** derived at render time (recomputed every sheet render, any stored value is ignored), **[U]** unused/dead, **[B]** buggy.

---

## 1. Document types and data fields

### 1.1 Actor types: `character`, `hireling`, `creature`, `storage`

Shared "base" template (all four actor types):

| Field | Type | Default | Meaning |
|---|---|---|---|
| `health.value` / `health.min` / `health.max` | number | 0 / 0 / 0 | Hit Protection (HP). `min` is never used [U]. Declared as the system's `primaryTokenAttribute`. |
| `hits.value` / `hits.max` | number | 2 / 2 | [U] Not shown or used anywhere. |
| `armor` | number | 0 | [U] No UI (creature sheet has it commented out). Armour items are never summed into it. |
| `biography` | HTML | "" | Rich text. Editable only on the character sheet (header centre column). |
| `notes` | HTML | "" | Rich text. Shown in the Notes tab on every actor sheet. |

`character`:

| Field | Type | Default | Meaning |
|---|---|---|---|
| `description.background` | string | **"Description"** (odd default) | Background name. |
| `description.birthsign`, `.coat`, `.look` | string | "" | Birthsign, coat (pattern + colour), physical detail. |
| `level.value` | number | 1 | Level. |
| `level.xp` | number | 0 | Experience. |
| `pips.value` | number | 0 | The mouse's money ("pips"). Unrelated to item usage pips. |
| `grit.value` | number | 0 | Grit. |
| `grit.ignored` | string | "" | [U] |
| `other.grit.value` | number | 0 | [U] Duplicate of grit. |
| `stats.{strength,dexterity,will}.value` | number | 0 | Current attribute (used as the save target). |
| `stats.*.max` | number | 0 | Maximum attribute. Display only. |
| `stats.*.label` | string | "Strength"/"Dexterity"/"Will" | English label. Used to build the localisation key `Maus.<Label>` for the chat card title. |

`hireling` and `creature`: same `stats.*` block and `description.disposition` (string, "") as the character. The hireling sheet also edits `level.value`, `level.xp` and `grit.value`. These fields are **not declared** in the template for hirelings, so they have no defaults and only exist once someone types into them [B].

`storage`: `description.disposition` (string; labelled "Type" on the sheet), `size.width` (3), `size.height` (2), `storeDiv` (string) [D/U]: it is regenerated on every render and the stored value is never used. `size.divWidth` and `size.divHeight` [D] are computed at render time only.

### 1.2 Item types: `item`, `weapon`, `armor`, `storage`, `condition`, `spell`

Shared base template (all item types):

| Field | Type | Default | Meaning |
|---|---|---|---|
| `description` | HTML | "" | Rich text (item sheet "Description" tab). Spells embed `[SUM]` / `[DICE]` keywords. |
| `sheet.currentX`, `sheet.currentY` | number (px) | 0 | **[S] The only real position data.** Offset of the card's centre from the centre of the owner's inventory area. |
| `sheet.rotation` | number | 0 | [S] 0 or -90 (rotated). |
| `sheet.initialX/Y`, `sheet.xOffset/yOffset` | number | 0 | Written on every drop (same values as current), never read [U]. |
| `sheet.active` | bool | false | [U] |
| `sheet.curWidth`, `sheet.curHeight`, `sheet.zIndex` | number | 1 | [D] Footprint after rotation, and stacking order. |
| `pips.value` | number | 0 | Usage dots that are **marked** (filled). |
| `pips.max` | number | 0 | Number of usage dots (usually 3; 6 for some gear; 0 hides the dots). |
| `pips.html` | string | "" | [D] Some compendium entries contain a stale pre-rendered value. |
| `size.width`, `size.height` | number (cells) | 1 / 1 | [S] Card footprint in inventory cells, before rotation. |
| `size.x`, `size.y` | CSS length | "9em" | [D] Rendered card width/height. |
| `size.aspect` | number | 1 | [D] Image scale factor used when the card is rotated. |

Per type:

- `item`: `weight` (0) [U, no UI]; `cost` (0, labelled "Worth"); `tag` (string, shown at the bottom of the card); `placement` ("hand") [U]; `color` ("white").
- `weapon`: as `item`, plus `weapon.dmg1` ("d6", the active damage die), `weapon.dmg2` ("", the alternate die, e.g. two-handed), `weapon.selected` (0) and `weapon.canSwap` (false). `selected` is read by the roll but no UI ever changes it [U/B]. `canSwap` [D] is true when `dmg2` is not empty.
- `armor`: `weight` [U], `cost`, `tag`, `armor.value` (1, the armour points shown on the card), `color`. It has no `placement` field.
- `storage` (a container item, e.g. Pip Purse): `weight` [U], `cost`, `tag`, `color`, `store.value` (default is the **string "0"** [B]) and `store.max` (25). It has no width/height inputs on its sheet (GitHub issue #37), so it is always 1×1 unless the data is edited by other means.
- `condition`: `clear` (string, how the condition is removed), `desc` (string, short effect text shown on the card), `color`. Its sheet has no image, size or pip fields.
- `spell`: `tag`, `isSpell` (true; a constant flag used to draw a ★ on the card), `color`. The spell sheet also edits `cost`, which is not declared for spells [B].

`color` is a free CSS colour string. It is drawn as a full-card overlay in *multiply* blend mode, which tints the card.

---

## 2. Rolls and rules

All chat output uses one chat-card template with several modes. Every roll message:

- sets the speaker to the actor id, token and actor name as alias;
- is whispered to the GMs when the core roll mode is `gmroll` or `blindroll`. `blind` is never set, and `selfroll` is treated like a public roll [B];
- is **not** a real Roll message: no Roll object is attached, so the core dice tooltip and roll-type features are missing;
- when Dice So Nice (`game.dice3d`) is active, shows the roll in 3D and creates the message once the animation finishes; otherwise creates the message right away with the core dice sound.

A dice-image list is built for every roll but the template never uses it [U].

### 2.1 Attribute save
Triggers: clicking a STR/DEX/WIL label on the character, hireling or creature sheet; the "Roll Stat" macro, which first asks which stat in a dialog.

1. A dialog offers a select with **None** or **Advantage/Disadvantage**. This is a single combined option.
2. The system always rolls `1d20` (r), then rolls a second `1d20` (a).
3. Target = `stats.<s>.value` (current value), plus `mod` when `mod > 0`. `mod` never exists, so this is effectively just the value. Legacy item-bonus and roll-over parameters are dead code [U].
4. Success when **r ≤ target**. The chat shows "Success" or "Failure".
5. With Advantage/Disadvantage selected, the card shows the header "A/D" and **both** results "r / a", with **no verdict**. The player decides which die to keep.
6. The card shows the stat name in upper case (localised), the big result, "Target: N" and "STAT (N)".
7. Dice So Nice animates only `r`, never the second die [B].

Intended rule (Mausritter): with advantage you keep the better die, with disadvantage the worse. The old system makes no distinction and gives no verdict. There are no special results for 1 or 20.

### 2.2 Weapon attack (damage)
Trigger: clicking a weapon card's title (or an item hotbar macro).

1. A dialog asks for **Normal / Enhanced / Impaired**.
2. Die = `weapon.dmg1` when `weapon.selected == 0`, otherwise `dmg2`. In practice this is always `dmg1`.
3. **Enhanced replaces the die with `d12`, Impaired with `d4`.** This matches the Mausritter rule.
4. The system rolls the die. The card shows the item name and image, the item's usage dots (filled = marked), "Damage", the total, and "<State> (<die>)", plus the item description when it is not empty.
5. Usage is **not** marked automatically. The rule says to mark usage on weapons/armour after a fight on 4–6; the old system does nothing.

One/two-handed swap: when `dmg2` is not empty, the card shows `dmg1` large and `dmg2` small and grey underneath. A mouse-down on that block **swaps the values** of `dmg1` and `dmg2` and stores them. `selected` is never touched. Example: a compendium "Medium" weapon is d6 / d8 (one paw / both paws).

### 2.3 Spells
Trigger: clicking a spell card's title.

1. A dialog (hard-coded title "Select Stat") asks for "Power" in a free text field, default `1`. No validation, no 1–3 limit, and no check against remaining usage [B]. An empty or non-numeric value breaks the roll.
2. The system rolls `<power>d6`. SUM = total, DICE = power.
3. For each die: a result **≥ 4 counts 1 usage**, and a result **== 6 also counts 1 miscast**.
4. In a *copy* of the description (the stored item is untouched), every `[SUM]` becomes the total and every `[DICE]` becomes the power, both in bold, underlined and red. The keywords come from localisation keys, and only `en.json` defines them, so in de/es/fr/pl/pt-BR the replacement silently does nothing [B].
5. The system appends the line "Usage: N".
6. When the miscast count M > 0, it appends "Miscast: M" and the localised text, which contains an inline roll: take `Md6` Will damage, then make a Will save and gain *Drained* on a failure.
7. The card shows "Sum|Dice" as the title, "total|power" as the value, the individual die results, the usage dots, and the description.
8. Usage dots are **not** marked automatically, and Will damage is not applied.

The results match the Mausritter rule: usage on 4–6, miscast on 6, Md6 WIL damage, then a WIL save against Drained. The automation is missing, and the power limit is not enforced.

### 2.4 Other items (item, armor, storage, condition)
Clicking the title posts a description card: name, image, usage dots and description. Conditions get `desc` added after a line break, then "**Clear:** <clear>". Unlike the roll cards, this one plays no dice sound.

### 2.5 Usage dots (pips) on cards
- Dots are drawn in a 3-column grid: `pips.max` circles, with the first `pips.value` filled.
- **Left mouse-down** on the dot area: value +1 (capped at max).
- **Right mouse-down**: value −1 (floored at 0).
- Each change is saved right away. No "depleted" state or other effect exists when value equals max.

### 2.6 Initiative
`CONFIG.Combat.initiative` is set twice in init. The last value wins: formula **`-1d20 + @stats.dexterity.value`**, 2 decimals. The result is ≥ 0 exactly when a DEX save succeeds, so higher means "acts before the enemies". This approximates the Mausritter rule (a DEX save to act first; there is no initiative order). Storage actors have no stats, so this formula fails for them.

### 2.7 Token defaults (preCreateActor hook)
Intended behaviour: bar 1 shows `health`; name and bars display on owner hover; creatures are hostile, other actors neutral; the token name equals the actor name; characters get vision and a linked actor. The hook writes legacy `token.*` keys into the creation data, which has no effect on v12 (the v12 field is `prototypeToken` and requires `updateSource`) [B]. Bar 2 is set to an invalid `{stat: strength}`.

---

## 3. Sheets

### 3.1 Common inventory model (character, hireling, creature, storage actor sheets)

**Coordinate system.** Each sheet has one inventory area (`drag-area`). Cards are absolutely positioned and centred in the area by default, so `(0,0)` means "card centre at area centre". Each card is moved by `translate(currentX px, currentY px)`. There is **no snapping, no slot logic, no collision check and no capacity rule**. Slots are only dashed outlines drawn at fixed offsets, and cards can overlap or leave the visible area, which clips them.

**Card geometry.**
- Cell pitch: 130 px between slot centres. A dashed slot is 9.1em square, a 1×1 card is 9em. With the default 14 px font these line up; with any other UI font size they drift apart (issue #22). Cards are sized in em, slot offsets in px.
- Card width = `curWidth × 9em` and height = `curHeight × 9em`, computed as `n·8 + n` em.
- Rotation toggles `sheet.rotation` between 0 and −90. When it is −90: `curWidth = size.height`, `curHeight = size.width`, and the card image is rotated −90° and scaled by `aspect = max(w,h)/min(w,h)`. The card keeps its centre.
- Render-time rounding: the displayed `currentX/Y` is rounded to the nearest 5 px. This is not saved.
- Stacking: `z-index = roundedX + roundedY + 1000`, so cards further right or down draw on top.

**Card content, top to bottom.**
- Colour overlay.
- Header: a ★ for spells, then the title (click to roll or use). Conditions get a borderless header.
- The usage-dot grid.
- The tag, bottom left on a white strip.
- For weapons: the damage block, swappable as described in 2.2.
- For armour with `armor.value` truthy: "N Armor".
- For storage items: an inline number input `store.value` followed by "/max".
- For conditions: `desc` text, and "Clear:" with the `clear` text.
- The item image, filling about 79% of the card behind the content.
- Bottom-right controls: **rotate**, **edit** (opens the item sheet) and **delete** (immediate, no confirmation).
- An "Add Item" control at the top of the area opens a dialog to pick a type (item, weapon, spell, armor, condition, storage). It creates "New <Type>" at (0,0).

**Inline store input.** Changing it updates the item's `store.value`. The input sits inside the actor form, so the actor form also submits and writes a junk `system.store.value` onto the **actor** [B].

**Drag and drop.**
- Drag start (owner only): the payload carries `type: "Item"`, the source actor id, the item id, a token flag, the full item data, and `offset`, which is the cursor position relative to the card centre.
- Drop: `pos = (cursor − area centre) − offset`. When the drop target is outside the drag area, `(cursor − area centre)` is taken as (0,0).
- **Same actor, no Ctrl**: only the position is updated (rotation is kept).
- **Same actor with Ctrl**: a duplicate is created at the drop position.
- **Other actor or compendium, no Ctrl**: the item is created on the target. If the source was an actor, the source copy is **deleted** first (fire-and-forget, without permission checks), *unless* the source or the target is a token (unlinked) actor, in which case it becomes a copy.
- **Ctrl held**: always a copy.
- Items from a compendium or the sidebar have no offset, so the card centre lands under the cursor.
- A newly created item gets a fresh `sheet` object without `rotation`. Rotation therefore resets to 0 when an item moves between actors.
- `stored`, `sheetTab` and `root` in the payload are junk/unused.

**Form saving.** The whole actor form submits on change and saves without diffing (full update).

**Default tab.** Every actor sheet is configured with the initial tab "character", which no sheet has [B].

### 3.2 Character sheet (742×800)
**Header.**
- Name (big).
- Background.
- Birthsign, Coat, Look.
- Portrait (click to change the image).
- Grit.
- LV and XP.
- Biography rich text.
- STR, DEX and WIL, each with current/max inputs. The label is clickable and rolls a save.
- "Current / Max" captions.
- HP current/max.
- Pips (money).

**Tabs.** *Inventory* and *Notes*. A legacy list-view "items" tab still exists, has no tab link and is unreachable [U].

**Inventory area.** 720×470 px. Slot centres in px relative to the area centre:

| Slot | Centre | Notes |
|---|---|---|
| Main Paw | (−270, −150) | header "Main Paw" |
| Off Paw | (−270, −20) | header "Off Paw", footer "Carried" |
| Body | (−140, −150) | header "Body" |
| Body | (−140, −20) | footer "Worn" |
| Pack 1, 2, 3 | (10 / 140 / 270, −150) | numbered |
| Pack 4, 5, 6 | (10 / 140 / 270, −20) | numbered |
| Pack frame | (140, −85) | solid 27.7×18.4em border around slots 1–6, footer "Pack" |
| Grit | (−205, 150) | 18.5em wide (2 cells), for conditions taken with grit |
| Bank | (140, 150) | 27.5em wide (3 cells) |

### 3.3 Hireling sheet (680×620)
**Header.**
- Small portrait.
- Name.
- Disposition (`description.disposition`).

**Inventory area.** 420×310 px:
- Main Paw at (−130, −60) and Off Paw at (−130, 70).
- Pack slots 1–4 at (0, −60), (130, −60), (0, 70) and (130, 70).
- Pack frame at (65, 5), 18.4em wide.

**Right column.**
- STR, DEX and WIL, each with current/max and a roll on click.
- HP current/max.
- LV and Grit.
- XP. GitHub issue #36 points out that grit has no slot here and that hirelings do not use grit in the rules.

**Tabs.** *Notes* only.

The roll passes an `isCreature` flag for hirelings, but nothing reads it [U].

### 3.4 Creature sheet (680×620)
Same as the hireling sheet with these differences:
- The header field is labelled "Wants" (still stored in `description.disposition`).
- The inventory area is 420×290 px.
- The two left slots are labelled **Attack 1** and **Attack 2**.
- It has no LV, Grit or XP.
- Creature attacks are weapon items (rolled like weapons), and creature traits are condition or armour items.

### 3.5 Storage actor sheet
**Header.**
- Small portrait.
- Name.
- "Type" (`description.disposition`).

**Tabs.**
- *Storage*: the grid.
- *Notes*.
- *Options*: inputs for Width and Height, in cells.

**Grid.** W×H dashed cells, numbered 1…W·H row-major. Cell (x,y), zero-based, sits at centre `(x·130 − (W−1)·65, y·130 − (H−1)·65)`.

**Sizing.**
- Inventory area: `(W·130 + 35) × (H·130 + 35)` px.
- The window size is forced to `(W·130 + 80) × (H·130 + 230)` px on every render, and the window is **not resizable**.
- Default is 3×2.

### 3.6 Item sheets (520×480)
Each item type has its own sheet. The sheet body height is the window height − 192.

**Header** (an image picker, except on conditions, plus a name), with these inputs per type:

| Type | Inputs |
|---|---|
| item | Worth, Current Usage, Max Usage, Tag, Width, Height, Color |
| weapon | Worth, Current/Max Usage, Tag, Damage 1, Damage 2, Width, Height, Color |
| armor | Worth, Max/Current Usage, Tag, Armor, Width, Height, Color |
| spell | Worth (not a declared field), Current/Max Usage, Tag, Width, Height, Color |
| storage | Worth, Current Store, Max Store, Color. No size fields. |
| condition | Clear, Description (`desc`), Color. No image. |

**Body.** A single "Description" tab with a rich text editor.

---

## 4. Creature settings dialog, storage sizing, hireling specifics
- `module/settings/creature-settings.js` is a **dead leftover from the Mothership system**. It is never imported. It points to a template that does not exist, uses Mothership stats (combat, instinct, loyalty, speed, armor, sanity) through pre-v10 data paths, and references an undefined variable. It has **no functional behaviour to reproduce**. `registerSettings()` is empty, so the system registers no game settings at all.
- Storage sizing is covered in 3.5. Storage actors cannot roll and have no stats.
- Hireling specifics are covered in 3.3: a 2+4 slot inventory, ad-hoc level/grit/xp fields, and Notes only. The "NPC Generator" macro (section 6) creates hirelings.

---

## 5. Character generator (`game.mausritter.autoCreateCharacter`)
1. **Options dialog**, with four checkboxes, all checked by default:
   - *Basic stats*;
   - *HP + Pips + Background*;
   - *Sign + Coat + Look*;
   - *Starting items*.
2. When *Starting items* is checked, a **weapon dialog** appears with: Axe, Bow, Cleaver, Dagger, Hammer, Hookarm, Mace, Needle, Pick, Sling, Spear, Sword, Warhammer. Bow adds Arrows and Sling adds Stones (both from gear).
3. **Stats**: each attribute is rolled `3d6kh2` (in the order DEX, STR, WIL) and stored as value and max. Without the option they are 0.
4. **Background**: one of 36 hard-coded backgrounds is chosen **uniformly with `Math.random`**, not with dice. Each background carries fixed HP (1–6) and starting pips (1–6), which are stored as `health.value/max` and `pips.value`, plus two compendium item UUIDs. This is distributionally equal to the rule (d6 HP × d6 pips gives the background), but no roll is shown.
   - Backgrounds, in HP/pips order 1/1…6/6: Test subject, Kitchen forager, Cage dweller, Hedge witch, Leatherworker, Street tough, Mendicant priest, Beetleherd, Ale brewer, Fishermouse, Blacksmith, Wireworker, Woodcutter, Bat cultist, Tin miner, Trash collector, Wall rover, Merchant, Raft crew, Worm wrangler, Sparrow rider, Sewer guide, Prison guard, Fungus farmer, Dam builder, Cartographer, Trap thief, Vagabond, Grain farmer, Message runner, Troubadour, Gambler, Sap tapper, Bee keeper, Librarian, Pauper noblemouse.
5. **Details**: Birthsign is drawn from the "Birthsign" table and Look from "Physical detail". Coat = "Mousy Coat Pattern" + " " + "Mousy Coat Color".
6. **Name**: always drawn, whatever the options: "Mousy Names - Birthname" + " " + "Mousy Names - Matriname". If the tables are missing the name becomes "undefined undefined" [B]. Tables are looked up in the first RollTable compendium whose **label** is "Tables" (configurable as `CONFIG.MAUSRITTER.tables`). The result text is `results[0].text` of a `table.roll()`; the roll is not posted to chat.
   - The hard-coded `FIRST_NAMES` and `LAST_NAMES` arrays in data.js are unused [U].
7. **Actor created** (type character). Items are then added with explicit positions. Each item keeps only `currentX/Y`, so the other sheet fields reset to defaults:
   - background items go to Pack 1 and Pack 4 (only with background and items checked);
   - Torches go to Pack 3 and Rations to Pack 6 (with items checked);
   - the chosen weapon goes to Main Paw, and its ammunition to the upper Body slot (−140, −150).
8. The sheet opens.
9. **Extra items**, only with background and items checked. The highest attribute uses the max values:
   - **≤ 7**: both items of a random *different* background go to Pack 2 and Pack 5, and an info dialog lists them;
   - **≤ 9** (but > 7): a choice dialog lists the two items, and the chosen one goes to Pack 2.
   - These thresholds match the rule.
   - When *Basic stats* is unchecked, all stats are 0, so the "both items" branch always fires [B].
   - Items are added to occupied or overlapping positions without any check.

---

## 6. Macros, hotbar and public API
**Public API** (`game.mausritter`):
- `MausritterActor` and `MausritterItem` (document classes);
- `rollItemMacro(itemName)`;
- `rollStatMacro()`;
- `autoCreateCharacter()`.

**Other globals.** `CONFIG.MAUSRITTER.tables` holds the table names listed in 5.6. Two Handlebars helpers exist: `concat` and `toLowerCase`.

**Hotbar drop.**
- Dropping an owned item from a sheet should create, or reuse, a script macro named after the item, using the item image, with the command "roll item by name" and a `mausritter.itemMacro` flag, and assign it to the slot.
- It relies on `game.macros.entities`, which was removed in Foundry v9+, so it throws on v12 [B].
- Items without embedded data trigger a warning ("only owned Items").

**`rollItemMacro(name)`.** Takes the actor from the chat speaker (controlled token, otherwise the assigned character), finds the first item with that name, and runs the same flow as clicking its card. When no item matches it warns "Your controlled Actor does not have an item named …".

**`rollStatMacro()`.** Takes the speaker actor and shows a dialog that lists every stat (localised `Maus.<label>`), then runs the save flow from 2.1. With no actor it throws [B].

**Compendium "Mausritter Macros"** (5 entries):

| Macro | Behaviour |
|---|---|
| Roll Weather | Asks for the season, draws "Weather <Season>", and whispers the result to the GMs. |
| Generate Hex | Asks for a type (Random/Countryside/Forest/River/Human Town), draws "Hex - <type>" plus "Hex - Landmark Details", and whispers the result to the GMs. |
| NPC Generator | Draws the "Non-player mice - *" tables and names, then creates a hireling: stats 2d6, HP 1d6, `description.disposition` = birthsign/disposition, and `notes` listing social position, appearance, quirk, wants and relationship. It then opens the sheet. |
| Create New Character | Calls the generator. |
| Roll Stat | Calls `rollStatMacro()`. |

The first three are broken on v12 (issue #59): they use synchronous rolls, `results[0].data.text`, and actor creation through `data:`.

---

## 7. Compendium inventory
Packs are declared as NeDB `packs/*.db`. Foundry v12 migrated them into LevelDB folders, and the `.db` files are identical in v10 and v12. In the data, `Hammer` exists both as a weapon and as gear. Damage notation is mixed ("1d6" vs "d10").

**Weapons** (14, type `weapon`). Fields: `weapon.dmg1/dmg2`, `tag`, `cost`, `pips.max` = 3, `size`.
- Axe (1d6/1d8, Medium, 20)
- Bow (1d8, Heavy Ranged, 1×2, 40)
- Improvised (1d6, 1)
- Cleaver (1d6, Light, 20)
- Hookarm (d10, Heavy, 1×2, 40)
- Pick (1d6/1d8, Medium, 10)
- Hammer (1d6/1d8, Medium, 20)
- Sling (1d6, Light Ranged, 10)
- Sword (1d6/1d8, Medium, 20)
- Spear (1d10, Heavy, 1×2, 40)
- Needle (1d6, Light, 0)
- Mace (1d6/1d8, Medium, 20)
- Warhammer (1d10, Heavy, 1×2, 40)
- Dagger (1d6, Light, 10)

**Armor** (2, type `armor`). Fields: `armor.value` = 1, `pips.max` = 3, `cost`, `tag`, `size`.
- Light Armor (2×1, 150)
- Heavy Armor (1×2, 500)

**Gear** (73: 72 `item` and 1 `storage`). Fields: `pips.max` (0, 3 or 6), `cost`, `tag` (a few: Human, Ammunition, Large, 6 Inches), `size` (mostly 1×1; 1×2: Shovel, Matchbox, Poison, Wooden Pole; 2×1: Barrel of ale, Incense Stick, Tent, Soap; 2×2: Cheesewheel; 3×2: Moustrap), `color` on 22 entries, and `store` on Pip Purse (max 250). All descriptions are empty.

Entries: Glue, Net, Book, Whistle, Compass, Bottle of milk, Electric Lantern, Bottle, Quill & ink, Bedroll, Mirror, Lantern, Metal File, Cheese, Rations, Disguise kit, Torches, Goggles, Chalk, Grease, Wooden Spikes, Shovel, Lens, Cookpots, Sealed documents, Barrel of ale, Shears, Necklace Chain, Bucket, Matchbox, Mushrooms, "Wire, spool", Treasure map, Bag of bat teeth, Loaded dice, Moustrap, Hireling: Loyal beetle, Chisel, Bellows, Spore Mask, Waterskin, Stones, Thread, Battery, Arrows, Pip Purse (storage), Lockpicks, Incense Stick, Hourglass, Cheesewheel, Holy Symbol, Key, Scrap of obscure book, 20p IOU from a noblemouse, Instrument, Dice, Perfume, Hammer, Poison, Hireling, Drill, Hireling: Drunken torchbearer, Felt hat, Wooden Pole, Jar of honey, Tent, Soap, Caltrops, Flask of coffee, Padlock and Key, Twine, Crowbar, Fishing Hook.

**Conditions** (6). Fields: `clear`, `desc`, `pips.max` = 0.
- Exhausted
- Drained
- Frightened
- Hungry
- Injured
- Custom

**Spells** (15). Fields: `isSpell`, `pips.max` = 3, and HTML `description` with `[SUM]`/`[DICE]`, an "Effect" paragraph and a "Recharge" paragraph.
- Restore
- Invisibility
- Catnip
- Heal
- Grow
- Darkness
- Fireball
- Ghost Beetle
- Knock
- Invisible Ring
- Magic Missile
- Light
- Be Understood
- Fear
- Grease

**Creatures** (11 actors of type `creature`). Fields: `health`, `stats.*`, `description.disposition` (wants), and embedded items (weapons = attacks, armour = natural armour, conditions = special traits).

| Creature | HP | STR/DEX/WIL | Embedded items |
|---|---|---|---|
| Ghost | 9 | 5/10/10 | Spectral, Chilling Touch d8, Ghostly Power |
| Rat | 3 | 12/8/8 | Cleaver d6 |
| Spider | 6 | 8/15/10 | Poison Bite d6, Natural Armor 1 |
| Snake | 12 | 12/10/10 | Natural Armor 2, Snake Bite d8 |
| Cat | 15 | 15/15/10 | Bite d8, Natural Armor, Swipe d6, Warband Scale |
| Mouse | 3 | 9/9/9 | none |
| Faerie | 6 | 10/15/15 | Silver Rapier d8, Knows One Spell |
| Owl | 15 | 15/15/15 | Natural Armor, Bite d10 |
| Frog | 6 | 12/15/8 | Frog Spear d10, Heavy Armor, Frog Tongue d6, Critical Damage |
| Crow | 12 | 12/15/15 | Natural Armor, Peck d8, Crow Song |
| Centipede | 8 | 10/12/8 | Natural Armor, Venomous Bite d6 |

**Tables** (22 RollTables; formula and number of results in brackets):
- Mousy Coat Pattern (d6, 6)
- Hex - Forest (1d20, 20)
- Hex - Landmark Details (d100, 41)
- Non-player mice - Relationship (1d20, 20)
- Hex - Countryside (1d20, 20)
- Weather Summer (2d6, 5)
- Hex - Human Town (1d20, 20)
- Hex - Type (1d6, 4)
- Non-player mice - Appearance (1d20, 20)
- Physical detail (1d36, 36)
- Weather Winter (2d6, 5)
- Mousy Names - Birthname (1d100, 100)
- Non-player mice - Quirk (1d20, 20)
- Birthsign (d6, 6)
- Weather Spring (2d6, 5)
- Non-player mice - Birthsign and Disposition (1d6, 6)
- Non-player mice - Wants (1d20, 20)
- Mousy Names - Matriname (1d20, 20)
- Non-player mice - Social position and Payment for service (1d6, 6)
- Mousy Coat Color (d6, 6)
- Hex - River (1d20, 20)
- Weather Autumn (2d6, 5)

**Mausritter Macros** (5): Roll Weather, Generate Hex, NPC Generator, Create New Character, Roll Stat.

**Undeclared file** `packs/hex-generation.db`, which system.json does not register: 5 RollTables (Countryside, Forest, Human Town, River, Hex Type). They are legacy duplicates of the "Hex - *" tables.

---

## 8. Localisation
- Languages: en (89 keys), de, es, fr and pl (75 keys each), and pt-BR (74).
- Structure:
  - `TYPES.Actor.*` (4) and `TYPES.Item.*` (6), present only in en;
  - a flat set of `Maus.*` keys (79 in en), in these groups:
    - Actor fields (Name, Background, Wants, Disposition, Type, Sign, Coat, Look, Lvl, Grit, XP, Str/Dex/Wil, HP, Armor);
    - stat names (Strength/Dexterity/Will) and Current/Max/Pips;
    - tabs (Inventory, Notes, Storage, Options);
    - inventory labels (Carried, Worn, Pack, Grit, Bank, AddItem, MainPaw, OffPaw, Body, Attack1/2);
    - card and options labels (CardClear, OptionsWidth/Height);
    - item sheet labels (Worth, Current/MaxUsage, Tag, Armor, Width, Height, Clear, Color, Description, Damage, Current/MaxStore, Item);
    - dialog and roll texts (Cancel, Roll, RollDescription, RollSelectStat/Type, Advantage/Disadvantage/None, Success/Failure, Normal/Enhanced/Impaired, PowerDesc, Sum/Dice, the **keywords** `[SUM]`/`[DICE]`, Usage, Damage, Target, AD, Miscast, MiscastDesc with the `!miscast!` placeholder).
- Non-English files lack ItemColor, RollSelectType, RollSumKeyword, RollDiceKeyword and all TYPES.
- Many UI strings are hard-coded English: the create-item dialog, generator dialogs, "Clear:" in chat, control tooltips and the creature-settings labels.

---

## 9. Known bugs, rough edges and open issues
**Bugs and rough edges in the code:**
1. Advantage and disadvantage are one option, give no verdict, and only the first d20 is shown in Dice So Nice.
2. `weapon.selected` is never set. The swap instead exchanges `dmg1` and `dmg2`.
3. Spell power has no validation or 1–3 cap. Usage, Will damage and the Drained condition are not applied automatically. The `[SUM]`/`[DICE]` keywords work only in English.
4. Inventory positions are in px but card sizes are in em, so the layout breaks with any non-default font size (#22). There is no snapping, no slot occupancy and no encumbrance logic.
5. Rotation is lost when an item moves to another actor or is created by the generator.
6. Moving an item deletes the source copy before the target creates it, without awaiting or checking permissions. Token actors silently copy instead of moving.
7. The inline store input also writes `system.store.value` onto the actor.
8. Item hotbar macros are broken (`game.macros.entities`). `rollStatMacro` crashes when no actor is selected.
9. The preCreateActor token defaults have no effect on v12.
10. Every actor sheet sets the initial tab to "character", which does not exist.
11. Dead code: the creature-settings dialog, `MausritterItem.chatListeners`/`rollSkill`, the `.item-equip` handler, `_onRoll`, `_onSkillCreate`, the legacy list tab, `formatDice` output, `hits`, `armor`, `placement`, `weight`, `other.grit` and the unused name arrays.
12. Defaults: `description.background` is "Description" and `store.value` is the string "0". Hireling level, grit and xp are undeclared.
13. Chat messages carry no Roll objects, and `selfroll` and `blindroll` are not respected beyond a GM whisper.
14. The storage window size is overwritten on every render and the window cannot be resized.
15. The macro-pack scripts (weather, hex, NPC) are broken on v12.

**Open GitHub issues** (Futil/foundry-mausritter):
- #66 Update to v14
- #65 Foundry V13 issues (vanishing tokens, no "show image to players")
- #64 and #60 V13 fixes
- #59 Hex/NPC/weather macros broken on v12
- #56 Forge compatibility
- #55 How to build
- #52 V12 compatibility
- #50 Full French translation
- #46 Contributing/state
- #43 and #42 Feature requests for "Generate city" and "Create dungeon room" macros
- #37 Width/height for storage item cards
- #36 Hirelings & Grit (no grit slot; the rules do not give hirelings grit)
- #35 Tag field white background
- #34 Inline links and rolls do not render in actor sheet editors
- #22 Misaligned inventory with a non-default font size

Recently closed and relevant: #63 chat rolls look wrong on v13 (CSS), #38 and #19 items cannot be dragged to the hotbar.
