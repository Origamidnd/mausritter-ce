export const STATS = ["str", "dex", "wil"];

const GRIT_BY_LEVEL = [0, 0, 1, 2, 2, 3];

export function gritForLevel(level) {
  return GRIT_BY_LEVEL[Math.min(Math.max(level, 0), GRIT_BY_LEVEL.length - 1)];
}

export const MAX_GRIT = Math.max(...GRIT_BY_LEVEL);

// The level at which each grit slot opens: [2, 3, 5].
export const GRIT_UNLOCK_LEVELS = Array.from({ length: MAX_GRIT }, (_, i) =>
  GRIT_BY_LEVEL.findIndex((grit) => grit > i),
);

export const WEAPON_CATEGORIES = {
  improvised: { one: "d6", two: "d6" },
  light: { one: "d6", two: "" },
  medium: { one: "d6", two: "d8" },
  heavy: { one: "", two: "d10" },
  lightRanged: { one: "d6", two: "" },
  heavyRanged: { one: "", two: "d8" },
};

export const ARMOR_CATEGORIES = ["light", "heavy"];

export const SAVE_FORMULAS = {
  normal: "1d20",
  advantage: "2d20kl",
  disadvantage: "2d20kh",
};

export const ATTACK_DICE = { impaired: "d4", enhanced: "d12" };

export const marksUsage = (result) => result >= 4;

export function spellOutcome(results) {
  return {
    dice: results.length,
    sum: results.reduce((total, result) => total + result, 0),
    usage: results.filter(marksUsage).length,
    miscasts: results.filter((result) => result === 6).length,
  };
}

// Damage goes through armour first, then Hit Protection, and whatever is left hits STR.
export function splitDamage(amount, { hp, str, armor = 0 }) {
  const dealt = Math.max(amount - armor, 0);
  const toHp = Math.min(dealt, hp);
  const toStr = Math.min(dealt - toHp, str);
  return { dealt, hp: hp - toHp, str: str - toStr, strDamage: toStr };
}

const SPELL_TOKENS = { DICE: "dice", SUM: "sum", мощь: "dice", сум: "sum" };

export const fillSpellTokens = (text, outcome) =>
  text.replace(/\[(DICE|SUM|мощь|сум)\]/g, (_, token) => outcome[SPELL_TOKENS[token]]);

const XP_FOR_LEVEL = [0, 0, 1000, 3000, 6000];

// Total XP needed to reach `level`: the table, then 5000 more for every level after 4.
export const xpForLevel = (level) =>
  level < XP_FOR_LEVEL.length ? XP_FOR_LEVEL[Math.max(level, 0)] : 6000 + (level - 4) * 5000;
