import { describe, expect, it } from "vitest";
import {
  fillSpellTokens,
  GRIT_UNLOCK_LEVELS,
  spellOutcome,
  splitDamage,
  xpForLevel,
} from "../src/module/rules.mjs";

describe("spellOutcome", () => {
  it("marks usage on 4-6 and miscasts on 6", () => {
    expect(spellOutcome([1, 4, 6])).toEqual({ dice: 3, sum: 11, usage: 2, miscasts: 1 });
    expect(spellOutcome([2, 3])).toEqual({ dice: 2, sum: 5, usage: 0, miscasts: 0 });
  });
});

describe("splitDamage", () => {
  it("takes damage from HP first", () => {
    expect(splitDamage(3, { hp: 5, str: 10 })).toEqual({ dealt: 3, hp: 2, str: 10, strDamage: 0 });
  });

  it("spills the rest into STR", () => {
    expect(splitDamage(7, { hp: 5, str: 10 })).toEqual({ dealt: 7, hp: 0, str: 8, strDamage: 2 });
  });

  it("subtracts armour and never goes below zero", () => {
    expect(splitDamage(1, { hp: 2, str: 5, armor: 1 })).toEqual({
      dealt: 0,
      hp: 2,
      str: 5,
      strDamage: 0,
    });
    expect(splitDamage(20, { hp: 2, str: 5, armor: 1 })).toEqual({
      dealt: 19,
      hp: 0,
      str: 0,
      strDamage: 5,
    });
  });
});

describe("fillSpellTokens", () => {
  it("fills English and Russian tokens", () => {
    const outcome = { dice: 2, sum: 9 };
    expect(fillSpellTokens("Deal [SUM] + [DICE] damage", outcome)).toBe("Deal 9 + 2 damage");
    expect(fillSpellTokens("[сум] урона, [мощь] существ", outcome)).toBe("9 урона, 2 существ");
  });
});

describe("GRIT_UNLOCK_LEVELS", () => {
  it("lists the levels where each grit slot opens", () => {
    expect(GRIT_UNLOCK_LEVELS).toEqual([2, 3, 5]);
  });
});

describe("xpForLevel", () => {
  it("follows the advancement table, then 5000 per level", () => {
    expect([1, 2, 3, 4, 5, 6].map(xpForLevel)).toEqual([0, 1000, 3000, 6000, 11000, 16000]);
  });
});
