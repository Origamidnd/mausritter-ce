export const STATS = ["str", "dex", "wil"];

const GRIT_BY_LEVEL = [0, 0, 1, 2, 2, 3];

export function gritForLevel(level) {
  return GRIT_BY_LEVEL[Math.min(Math.max(level, 0), GRIT_BY_LEVEL.length - 1)];
}

export const WEAPON_CATEGORIES = {
  improvised: { one: "d6", two: "d6" },
  light: { one: "d6", two: "" },
  medium: { one: "d6", two: "d8" },
  heavy: { one: "", two: "d10" },
  lightRanged: { one: "d6", two: "" },
  heavyRanged: { one: "", two: "d8" },
};

export const ARMOR_CATEGORIES = ["light", "heavy"];
