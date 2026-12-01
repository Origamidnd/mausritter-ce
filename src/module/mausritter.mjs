import * as actorData from "./data/actor.mjs";
import * as itemData from "./data/item.mjs";
import { MausritterActor } from "./documents/actor.mjs";
import { MausritterItem } from "./documents/item.mjs";
import { MausritterCombatant } from "./documents/combatant.mjs";
import { activateCardButtons, CARD_TEMPLATE } from "./chat.mjs";
import * as macros from "./macros.mjs";
import * as actorSheets from "./sheets/actor-sheet.mjs";
import { MausritterItemSheet } from "./sheets/item-sheet.mjs";
import { createMouse } from "./apps/generator.mjs";
import { contentLanguage } from "./content.mjs";
import { migrateWorld, registerMigrationSetting } from "./world-migration.mjs";
import { registerTests } from "./quench.mjs";

const TEMPLATES = [CARD_TEMPLATE, "systems/mausritter-ce/templates/actor/card.hbs"];

function registerSheets() {
  const { DocumentSheetConfig } = foundry.applications.apps;
  const { Actor, Item } = foundry.documents;
  const sheets = {
    character: actorSheets.CharacterSheet,
    hireling: actorSheets.HirelingSheet,
    creature: actorSheets.CreatureSheet,
    storage: actorSheets.StorageSheet,
  };
  for (const [type, sheet] of Object.entries(sheets)) {
    DocumentSheetConfig.registerSheet(Actor, "mausritter-ce", sheet, {
      types: [type],
      makeDefault: true,
      label: "MAUSRITTER.Sheet.Label",
    });
  }
  DocumentSheetConfig.registerSheet(Item, "mausritter-ce", MausritterItemSheet, {
    makeDefault: true,
    label: "MAUSRITTER.Sheet.Label",
  });
}

Hooks.once("init", () => {
  CONFIG.Actor.documentClass = MausritterActor;
  CONFIG.Item.documentClass = MausritterItem;
  CONFIG.Combatant.documentClass = MausritterCombatant;
  CONFIG.Combat.initiative = { formula: "0.5", decimals: 1 };

  Object.assign(CONFIG.Actor.dataModels, {
    character: actorData.CharacterData,
    hireling: actorData.HirelingData,
    creature: actorData.CreatureData,
    storage: actorData.StorageData,
  });

  Object.assign(CONFIG.Item.dataModels, {
    item: itemData.ThingData,
    weapon: itemData.WeaponData,
    armor: itemData.ArmorData,
    storage: itemData.ContainerData,
    condition: itemData.ConditionData,
    spell: itemData.SpellData,
  });

  registerSheets();
  registerMigrationSetting();
  foundry.applications.handlebars.loadTemplates(TEMPLATES);
  game.mausritter = { rollSave: macros.rollSave, useItem: macros.useItem, createMouse };
});

Hooks.once("ready", migrateWorld);
Hooks.once("quenchReady", registerTests);
Hooks.on("renderChatMessageHTML", activateCardButtons);
Hooks.on("hotbarDrop", (bar, data, slot) => {
  if (data.type !== "Item") return;
  macros.createItemMacro(data, slot);
  return false;
});

Hooks.on("renderActorDirectory", (app, html) => {
  if (!game.user.can("ACTOR_CREATE") || html.querySelector(".mr-create-mouse")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mr-create-mouse";
  button.innerHTML = `<i class="fa-solid fa-dice"></i> ${game.i18n.localize("MAUSRITTER.Generator.Title")}`;
  button.addEventListener("click", () => createMouse());
  html.querySelector(".header-actions")?.append(button);
});

// Compendiums come in one set per language; keep only the reader's, so search and link pickers
// do not offer the other one.
Hooks.once("setup", () => {
  const lang = contentLanguage(game.i18n.lang);
  for (const pack of [...game.packs]) {
    const packLang = pack.metadata.flags?.[game.system.id]?.lang;
    if (packLang && packLang !== lang) game.packs.delete(pack.collection);
  }
});

Hooks.on("renderCompendiumDirectory", (app, html) => {
  const ours = new Set(game.system.packFolders?.map((folder) => folder.name));
  for (const folder of html.querySelectorAll(".folder")) {
    const name = folder
      .querySelector(":scope > header, :scope > .folder-header")
      ?.textContent.trim();
    if (ours.has(name) && !folder.querySelector("[data-pack]")) folder.remove();
  }
});
