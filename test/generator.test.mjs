import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  backgroundFor,
  extraItems,
  rollAttribute,
  rollMouse,
  swapStats,
} from "../src/module/generator.mjs";
import { itemData } from "../src/module/content.mjs";

const data = JSON.parse(readFileSync(new URL("../content/creation.json", import.meta.url)));
const items = JSON.parse(readFileSync(new URL("../content/items.json", import.meta.url)));
const dice =
  (...values) =>
  () =>
    values.shift() ?? 1;

describe("rollAttribute", () => {
  it("keeps the two highest of 3d6", () => {
    expect(rollAttribute(dice(2, 6, 5))).toBe(11);
  });
});

describe("backgrounds", () => {
  it("covers every HP and pips pair", () => {
    for (let hp = 1; hp <= 6; hp++)
      for (let pips = 1; pips <= 6; pips++) expect(backgroundFor(data, hp, pips)).toBeDefined();
  });

  it("only refers to items that exist", () => {
    const keys = new Set(items.map((item) => item.key));
    const used = [...data.starting, ...data.weapons, ...data.backgrounds.flatMap((b) => b.items)];
    expect(used.filter((key) => !keys.has(key))).toEqual([]);
  });
});

describe("extraItems", () => {
  const background = { items: ["a", "b"] };
  it("gives both items at 7 or less, a choice at 9 or less, nothing above", () => {
    expect(extraItems(7, background)).toEqual({ take: ["a", "b"], choose: [] });
    expect(extraItems(9, background)).toEqual({ take: [], choose: ["a", "b"] });
    expect(extraItems(10, background)).toEqual({ take: [], choose: [] });
  });
});

describe("rollMouse", () => {
  it("builds a complete mouse in the requested language", () => {
    const mouse = rollMouse(data, "ru", () => 1);
    expect(mouse.stats).toEqual({ str: 2, dex: 2, wil: 2 });
    expect(mouse.background).toBe("Подопытный");
    expect(mouse.items).toEqual(["torches", "rations", "spell-magic-missile", "lead-coat"]);
    expect(mouse.extra.take).toHaveLength(2);
    expect(mouse.look).toBe("Шрамы по всему телу");
    expect(mouse.name).toBe("Ольха Ольховка");
  });
});

describe("swapStats", () => {
  it("swaps two attributes", () => {
    expect(swapStats({ str: 4, dex: 9, wil: 7 }, "str-dex")).toEqual({ str: 9, dex: 4, wil: 7 });
  });
});

describe("itemData", () => {
  it("localizes names and texts, falling back to English", () => {
    const fireball = items.find((item) => item.key === "spell-fireball");
    expect(itemData(fireball, "ru").name).toBe("Огненный шар");
    expect(itemData(fireball, "ru").system.description).toContain("[сум]");
    expect(itemData(fireball, "de").name).toBe("Fireball");
    expect(itemData(fireball, "ru").system.recharge).toContain("пламени");
  });
});
