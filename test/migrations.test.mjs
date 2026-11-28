import { describe, expect, it } from "vitest";
import * as m from "../src/module/migrations.mjs";
import { gritForLevel } from "../src/module/rules.mjs";

const migrateCharacter = (source) => {
  m.migrateActor(source);
  m.migrateCharacter(source);
  return source;
};

const migrateWeapon = (source) => {
  m.migrateItem(source);
  m.migrateWeapon(source);
  return source;
};

const run = (fn, source) => (fn(source), source);

describe("actor migrations", () => {
  it("maps a legacy character", () => {
    const source = migrateCharacter({
      health: { value: 4, min: 0, max: 6 },
      stats: {
        strength: { value: 9, max: 10, label: "Strength" },
        dexterity: { value: 7, max: 7, label: "Dexterity" },
        will: { value: 11, max: 11, label: "Will" },
      },
      level: { value: 2, xp: 1200 },
      pips: { value: 35 },
      description: {
        background: "Description",
        birthsign: "Moon",
        coat: "Grey, striped",
        look: "",
      },
      biography: "<p>Bio</p>",
    });

    expect(source.hp).toEqual({ value: 4, max: 6 });
    expect(source.stats).toEqual({
      str: { value: 9, max: 10 },
      dex: { value: 7, max: 7 },
      wil: { value: 11, max: 11 },
    });
    expect(source.level).toBe(2);
    expect(source.xp).toBe(1200);
    expect(source.pips).toBe(35);
    expect(source.details).toEqual({
      background: "",
      birthsign: "Moon",
      coat: "Grey, striped",
      look: "",
    });
    expect(source).not.toHaveProperty("health");
    expect(source).not.toHaveProperty("description");
  });

  it("moves disposition to the field each actor type uses", () => {
    const disposition = (value) => ({ description: { disposition: value } });
    expect(run(m.migrateCreature, disposition("To eat")).wants).toBe("To eat");
    expect(run(m.migrateHireling, disposition("Loyal")).disposition).toBe("Loyal");
    expect(run(m.migrateStorage, disposition("Cart")).kind).toBe("Cart");
  });

  it("leaves current data untouched", () => {
    const current = {
      hp: { value: 3, max: 3 },
      stats: { str: { value: 8, max: 8 } },
      level: 1,
      pips: 2,
    };
    expect(migrateCharacter(structuredClone(current))).toEqual(current);
  });
});

describe("item migrations", () => {
  it("maps usage dots", () => {
    expect(run(m.migrateItem, { pips: { value: 1, max: 3, html: "" } }).usage).toEqual({
      value: 1,
      max: 3,
    });
  });

  it("maps a medium weapon held in one paw", () => {
    const source = migrateWeapon({
      tag: "Medium",
      weapon: { dmg1: "1d6", dmg2: "1d8", selected: 0 },
    });
    expect(source.damage).toEqual({ one: "1d6", two: "1d8" });
    expect(source.category).toBe("medium");
    expect(source.twoPaws).toBeUndefined();
  });

  it("restores the grip of a swapped medium weapon", () => {
    const source = migrateWeapon({ tag: "Medium", weapon: { dmg1: "1d8", dmg2: "1d6" } });
    expect(source.damage).toEqual({ one: "1d6", two: "1d8" });
    expect(source.twoPaws).toBe(true);
  });

  it("recognises ranged weapon tags", () => {
    expect(migrateWeapon({ tag: "Heavy Ranged", weapon: { dmg1: "1d8" } }).category).toBe(
      "heavyRanged",
    );
  });

  it("maps armour, containers and conditions", () => {
    expect(run(m.migrateArmor, { armor: { value: 1 } }).armor).toBe(1);
    expect(run(m.migrateContainer, { store: { value: "0", max: 250 } }).contents).toEqual({
      value: 0,
      max: 250,
    });
    const condition = run(m.migrateCondition, {
      description: "",
      desc: "Disadvantage on STR saves",
    });
    expect(condition.description).toBe("Disadvantage on STR saves");
    expect(condition).not.toHaveProperty("desc");
  });
});

describe("gritForLevel", () => {
  it("follows the advancement table", () => {
    expect([1, 2, 3, 4, 5, 9].map(gritForLevel)).toEqual([0, 1, 2, 2, 3, 3]);
  });
});

describe("legacy references", () => {
  it("recognises paths into the old system folder only", () => {
    expect(m.isLegacyPath("systems/mausritter/images/icons/Sword.png")).toBe(true);
    expect(m.isLegacyPath("systems/mausritter-ce/assets/items/sword.webp")).toBe(false);
    expect(m.isLegacyPath(null)).toBe(false);
  });

  it("detects sheets registered by the old system", () => {
    expect(m.legacySheet({ core: { sheetClass: "mausritter.MausritterActorSheet" } })).toBe(true);
    expect(m.legacySheet({ core: { sheetClass: "mausritter-ce.CharacterSheet" } })).toBe(false);
    expect(m.legacySheet({})).toBe(false);
  });
});

describe("token deltas", () => {
  it("lays the legacy delta values over the current ones", () => {
    const source = {
      hp: { value: 9, max: 9 },
      stats: { str: { value: 5, max: 10 }, strength: { value: 3 } },
      health: { value: 2 },
    };
    m.migrateActor(source);
    expect(source).toEqual({ hp: { value: 2, max: 9 }, stats: { str: { value: 3, max: 10 } } });
  });

  it("keeps only the halves a partial legacy delta stores", () => {
    const source = { health: { value: 2 }, stats: { will: { value: 4 } }, level: { xp: 50 } };
    m.migrateActor(source);
    expect(source).toEqual({ hp: { value: 2 }, stats: { wil: { value: 4 } }, xp: 50 });
  });
});
