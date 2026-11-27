import { contentLanguage, itemData, localized } from "../content.mjs";
import { rollMouse, swapStats } from "../generator.mjs";
import { arrange, layoutFor, WIELDABLE } from "../inventory.mjs";
import { STATS } from "../rules.mjs";
import { t } from "../dialogs.mjs";

const { DialogV2 } = foundry.applications.api;
const { FormDataExtended } = foundry.applications.ux;
const { renderTemplate } = foundry.applications.handlebars;
const TEMPLATE = "systems/mausritter-ce/templates/apps/generator.hbs";

const roll = (sides) => Math.ceil(CONFIG.Dice.randomUniform() * sides);
const SWAPS = STATS.flatMap((a, i) => STATS.slice(i + 1).map((b) => `${a}-${b}`));

let content;
function loadContent() {
  content ??= Promise.all(
    ["creation", "items"].map((name) =>
      foundry.utils.fetchJsonWithTimeout(`systems/mausritter-ce/data/${name}.json`),
    ),
  )
    .then(([creation, items]) => ({
      creation,
      items: new Map(items.map((item) => [item.key, item])),
    }))
    .catch((error) => {
      content = undefined;
      throw error;
    });
  return content;
}

function contentItem(items, key) {
  const item = items.get(key);
  if (!item) throw new Error(`Mausritter CE | Unknown content item "${key}"`);
  return item;
}

async function ask(mouse, { creation, items }, lang) {
  const name = (key) => localized(contentItem(items, key).name, lang);
  const content = await renderTemplate(TEMPLATE, {
    mouse,
    stats: STATS.map((key) => ({
      key,
      value: mouse.stats[key],
      label: t(`MAUSRITTER.Stat.${key}.abbr`),
    })),
    swaps: SWAPS.map((key) => ({
      key,
      label: key
        .split("-")
        .map((stat) => t(`MAUSRITTER.Stat.${stat}.abbr`))
        .join(" ↔ "),
    })),
    gear: [...mouse.items, ...mouse.extra.take].map(name),
    choose: mouse.extra.choose.map((key) => ({ key, name: name(key) })),
    weapons: creation.weapons.map((key) => ({ key, name: name(key) })),
  });
  return DialogV2.wait({
    window: { title: t("MAUSRITTER.Generator.Title") },
    position: { width: 460 },
    content,
    buttons: [
      { action: "reroll", label: t("MAUSRITTER.Generator.Reroll"), icon: "fa-solid fa-dice" },
      {
        action: "create",
        label: t("MAUSRITTER.Generator.Create"),
        icon: "fa-solid fa-check",
        default: true,
        callback: (event, button) => new FormDataExtended(button.form).object,
      },
    ],
    rejectClose: false,
  });
}

// Lays the starting gear out in advance, so the mouse and its items are created in one request.
function startingItems(keys, items, lang) {
  const data = keys.map((key) => itemData(contentItem(items, key), lang));
  const entries = data.map((item, i) => ({
    id: String(i),
    size: item.system.size ?? { width: 1, height: 1 },
    condition: item.type === "condition",
    wieldable: WIELDABLE.includes(item.type),
  }));
  const { placed } = arrange(layoutFor("character"), entries);
  for (const { id, area, x, y, rotated } of placed)
    data[id].system.position = { area, x, y, rotated };
  return data;
}

/**
 * Rolls up a new mouse, lets the player adjust it in a dialog, then creates the actor.
 * @returns {Promise<Actor|null>}
 */
export async function createMouse() {
  const loaded = await loadContent();
  const lang = contentLanguage(game.i18n.lang);

  let mouse = rollMouse(loaded.creation, lang, roll);
  let choice;
  while ((choice = await ask(mouse, loaded, lang)) === "reroll")
    mouse = rollMouse(loaded.creation, lang, roll);
  if (!choice) return null;

  const stats = swapStats(mouse.stats, choice.swap);
  const keys = [choice.weapon, ...mouse.items, ...mouse.extra.take, choice.extra].filter(Boolean);
  const actor = await Actor.implementation.create({
    name: choice.name || mouse.name,
    type: "character",
    system: {
      hp: { value: mouse.hp, max: mouse.hp },
      pips: mouse.pips,
      stats: Object.fromEntries(STATS.map((key) => [key, { value: stats[key], max: stats[key] }])),
      details: {
        background: mouse.background,
        birthsign: mouse.birthsign,
        coat: mouse.coat,
        look: mouse.look,
      },
    },
    items: startingItems(keys, loaded.items, lang),
  });
  actor.sheet.render({ force: true });
  return actor;
}
