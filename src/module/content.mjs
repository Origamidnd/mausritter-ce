// Turns entries from content/*.json into Foundry document data, in the reader's language.

const DEFAULT_IMG = {
  weapon: "icons/svg/sword.svg",
  armor: "icons/svg/shield.svg",
  spell: "icons/svg/book.svg",
  storage: "icons/svg/coins.svg",
  condition: "icons/svg/aura.svg",
  item: "icons/svg/item-bag.svg",
};

export const localized = (text, lang) => (text ? (text[lang] ?? text.en) : "");

export const contentLanguage = (locale) => (locale.startsWith("ru") ? "ru" : "en");

export function itemData(entry, lang) {
  const system = structuredClone(entry.system);
  if (entry.description) system.description = localized(entry.description, lang);
  if (entry.recharge) system.recharge = localized(entry.recharge, lang);
  if (entry.tag) system.tag = localized(entry.tag, lang);
  return {
    name: localized(entry.name, lang),
    type: entry.type,
    img: entry.img ?? DEFAULT_IMG[entry.type],
    system,
    flags: { "mausritter-ce": { key: entry.key } },
  };
}
