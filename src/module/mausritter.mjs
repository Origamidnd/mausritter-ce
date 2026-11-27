import * as actor from "./data/actor.mjs";
import * as item from "./data/item.mjs";

Hooks.once("init", () => {
  Object.assign(CONFIG.Actor.dataModels, {
    character: actor.CharacterData,
    hireling: actor.HirelingData,
    creature: actor.CreatureData,
    storage: actor.StorageData,
  });

  Object.assign(CONFIG.Item.dataModels, {
    item: item.ThingData,
    weapon: item.WeaponData,
    armor: item.ArmorData,
    storage: item.ContainerData,
    condition: item.ConditionData,
    spell: item.SpellData,
  });
});
