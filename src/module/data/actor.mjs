import { gritForLevel } from "../rules.mjs";
import * as migrations from "../migrations.mjs";
import { integer, resource, stats, text } from "./fields.mjs";

const { HTMLField, SchemaField } = foundry.data.fields;

class CreatureLike extends foundry.abstract.TypeDataModel {
  static LOCALIZATION_PREFIXES = ["MAUSRITTER.Actor.Base"];

  static defineSchema() {
    return {
      hp: resource(),
      stats: stats(),
      notes: new HTMLField(),
    };
  }

  static migrateData(source) {
    migrations.migrateActor(source);
    return super.migrateData(source);
  }
}

class Leveled extends CreatureLike {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      level: integer(1, { min: 1 }),
      xp: integer(),
    };
  }

  prepareDerivedData() {
    this.grit = gritForLevel(this.level);
  }

  get armor() {
    return this.parent.items
      .filter((item) => item.type === "armor" && item.system.worn)
      .reduce((total, item) => total + item.system.armor, 0);
  }
}

export class CharacterData extends Leveled {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Actor.Character"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      pips: integer(),
      details: new SchemaField({
        background: text(),
        birthsign: text(),
        coat: text(),
        look: text(),
      }),
      biography: new HTMLField(),
    };
  }

  static migrateData(source) {
    migrations.migrateCharacter(source);
    return super.migrateData(source);
  }
}

export class HirelingData extends Leveled {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Actor.Hireling"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      wage: integer(),
      disposition: text(),
    };
  }

  static migrateData(source) {
    migrations.migrateHireling(source);
    return super.migrateData(source);
  }
}

export class CreatureData extends CreatureLike {
  static LOCALIZATION_PREFIXES = [...super.LOCALIZATION_PREFIXES, "MAUSRITTER.Actor.Creature"];

  static defineSchema() {
    return {
      ...super.defineSchema(),
      armor: integer(),
      wants: text(),
    };
  }

  static migrateData(source) {
    migrations.migrateCreature(source);
    return super.migrateData(source);
  }
}

export class StorageData extends foundry.abstract.TypeDataModel {
  static LOCALIZATION_PREFIXES = ["MAUSRITTER.Actor.Base", "MAUSRITTER.Actor.Storage"];

  static defineSchema() {
    return {
      kind: text(),
      size: new SchemaField({
        width: integer(3, { min: 1 }),
        height: integer(2, { min: 1 }),
      }),
      notes: new HTMLField(),
    };
  }

  static migrateData(source) {
    migrations.migrateStorage(source);
    return super.migrateData(source);
  }
}
