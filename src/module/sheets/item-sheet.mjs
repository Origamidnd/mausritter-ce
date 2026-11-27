import { ARMOR_CATEGORIES, WEAPON_CATEGORIES } from "../rules.mjs";
import { t } from "../dialogs.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;
const { TextEditor } = foundry.applications.ux;

const choices = (keys, prefix) =>
  Object.fromEntries(keys.map((key) => [key, t(`${prefix}.${key}`)]));

export class MausritterItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["mausritter", "sheet", "item"],
    position: { width: 520, height: "auto" },
    window: { resizable: true },
    form: { submitOnChange: true },
  };

  static PARTS = {
    sheet: { template: "systems/mausritter-ce/templates/item/item.hbs", root: true },
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.item;
    const enrich = (html) =>
      TextEditor.implementation.enrichHTML(html, { relativeTo: item, secrets: item.isOwner });
    return Object.assign(context, {
      item,
      system: item.system,
      systemFields: item.system.schema.fields,
      isGear: "usage" in item.system,
      isWeapon: item.type === "weapon",
      isArmor: item.type === "armor",
      isContainer: item.type === "storage",
      isCondition: item.type === "condition",
      isSpell: item.type === "spell",
      weaponCategories: choices(Object.keys(WEAPON_CATEGORIES), "MAUSRITTER.WeaponCategory"),
      armorCategories: choices(ARMOR_CATEGORIES, "MAUSRITTER.ArmorCategory"),
      descriptionHTML: await enrich(item.system.description),
      rechargeHTML: item.type === "spell" ? await enrich(item.system.recharge) : "",
    });
  }
}
