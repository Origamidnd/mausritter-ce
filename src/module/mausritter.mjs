import * as actorData from "./data/actor.mjs";
import * as itemData from "./data/item.mjs";
import { MausritterActor } from "./documents/actor.mjs";
import { MausritterItem } from "./documents/item.mjs";
import { MausritterCombatant } from "./documents/combatant.mjs";
import { activateCardButtons, CARD_TEMPLATE } from "./chat.mjs";
import * as macros from "./macros.mjs";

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

  foundry.applications.handlebars.loadTemplates([CARD_TEMPLATE]);
  game.mausritter = { rollSave: macros.rollSave, useItem: macros.useItem };
});

Hooks.on("renderChatMessageHTML", activateCardButtons);
Hooks.on("hotbarDrop", (bar, data, slot) => {
  if (data.type !== "Item") return;
  macros.createItemMacro(data, slot);
  return false;
});
