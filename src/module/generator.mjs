import { localized } from "./content.mjs";

export const rollAttribute = (roll) =>
  [roll(6), roll(6), roll(6)]
    .sort((a, b) => b - a)
    .slice(0, 2)
    .reduce((sum, die) => sum + die, 0);

export const backgroundFor = (data, hp, pips) =>
  data.backgrounds.find((b) => b.hp === hp && b.pips === pips);

const pick = (list, roll) => list[roll(list.length) - 1];

// Weak mice get extra gear from a second background: both items at 7 or less, one of them at 9 or less.
export function extraItems(highest, background) {
  if (highest <= 7) return { take: background.items, choose: [] };
  if (highest <= 9) return { take: [], choose: background.items };
  return { take: [], choose: [] };
}

export function rollMouse(data, lang, roll) {
  const stats = { str: rollAttribute(roll), dex: rollAttribute(roll), wil: rollAttribute(roll) };
  const hp = roll(6);
  const pips = roll(6);
  const background = backgroundFor(data, hp, pips);
  const highest = Math.max(...Object.values(stats));
  const second = backgroundFor(data, roll(6), roll(6));
  const color = pick(data.coat.colors, roll);
  const pattern = pick(data.coat.patterns, roll);
  return {
    stats,
    hp,
    pips,
    background: localized(background.name, lang),
    items: [...data.starting, ...background.items],
    extra: extraItems(highest, second),
    birthsign: localized(pick(data.birthsigns, roll), lang),
    coat: `${localized(color, lang)}, ${localized(pattern, lang)}`,
    look: localized(data.details[(roll(6) - 1) * 6 + roll(6) - 1], lang),
    name: `${pick(localized(data.names.first, lang), roll)} ${pick(localized(data.names.family, lang), roll)}`,
  };
}

export function swapStats(stats, swap) {
  if (!swap) return { ...stats };
  const [a, b] = swap.split("-");
  return { ...stats, [a]: stats[b], [b]: stats[a] };
}
