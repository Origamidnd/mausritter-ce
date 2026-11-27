import { ARMOR_CATEGORIES, WEAPON_CATEGORIES } from "../rules.mjs";
import * as migrations from "../migrations.mjs";
import { integer, resource, text } from "./fields.mjs";

const WORN_AREAS = ["paw", "body"];

const { BooleanField, HTMLField, SchemaField, StringField } = foundry.data.fields;

class ItemData extends foundry.abstract.TypeDataModel {
  static LOCALIZATION_PREFIXES = ["MAUSRITTER.Item.Base"];

  static migrateData(source) {
    migrations.migrateItem(source);
    return super.migrateData(source);
  }

  static defineSchema() {
    return {
      description: new HTMLField(),
      size: new SchemaField({
        width: integer(1, { min: 1, max: 3 }),
        height: integer(1, { min: 1, max: 3 }),
      }),
      position: new SchemaField({
        area: text(),
        x: integer(),
        y: integer(),
        rotated: new BooleanField(),
      }),
      color: text(),
    };
  }
}

class GearData extends ItemData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Gear"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      usage: resource(0, 3),
      cost: integer(),
      tag: text(),
    };
  }

  get worn() {
    return WORN_AREAS.includes(this.position.area);
  }

  get depleted() {
    return this.usage.max > 0 && this.usage.value >= this.usage.max;
  }
}

export class ThingData extends GearData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Thing"];
}

export class WeaponData extends GearData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Weapon"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      category: new StringField({
        required: true,
        initial: "light",
        choices: Object.keys(WEAPON_CATEGORIES),
      }),
      damage: new SchemaField({
        one: new StringField({ required: true, blank: true, initial: "d6" }),
        two: text(),
      }),
      twoPaws: new BooleanField(),
    };
  }

  get die() {
    const { one, two } = this.damage;
    return (this.twoPaws && two) || one || two;
  }

  static migrateData(source) {
    migrations.migrateWeapon(source);
    return super.migrateData(source);
  }
}

export class ArmorData extends GearData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Armor"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      category: new StringField({ required: true, initial: "light", choices: ARMOR_CATEGORIES }),
      armor: integer(1),
    };
  }

  static migrateData(source) {
    migrations.migrateArmor(source);
    return super.migrateData(source);
  }
}

export class ContainerData extends GearData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Container"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      contents: resource(0, 250),
    };
  }

  static migrateData(source) {
    migrations.migrateContainer(source);
    return super.migrateData(source);
  }
}

export class ConditionData extends ItemData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Condition"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      clear: text(),
    };
  }

  static migrateData(source) {
    migrations.migrateCondition(source);
    return super.migrateData(source);
  }
}

export class SpellData extends GearData {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Item.Spell"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      recharge: new HTMLField(),
    };
  }
}
