// Turns entries from content/*.json into Foundry document data, in the reader's language.

export const DEFAULT_IMG = {
  weapon: "icons/svg/sword.svg",
  armor: "icons/svg/shield.svg",
  spell: "icons/svg/book.svg",
  storage: "icons/svg/coins.svg",
  condition: "icons/svg/aura.svg",
  item: "icons/svg/item-bag.svg",
};

const loaded = new Map();

// Fetches a file from the system's data folder once; a failed fetch is tried again next call.
export function loadData(name) {
  if (!loaded.has(name)) {
    const request = foundry.utils.fetchJsonWithTimeout(`systems/mausritter-ce/data/${name}.json`);
    request.catch(() => loaded.delete(name));
    loaded.set(name, request);
  }
  return loaded.get(name);
}

export const localized = (text, lang) => (text ? (text[lang] ?? text.en) : "");

export const contentLanguage = (locale) => (locale.startsWith("ru") ? "ru" : "en");

const isTranslation = (value) =>
  value && typeof value === "object" && !Array.isArray(value) && typeof value.en === "string";

// Replaces every {en, ru, ...} value, however deep, with the text in `lang`.
export function localizeDeep(value, lang) {
  if (isTranslation(value)) return localized(value, lang);
  if (Array.isArray(value)) return value.map((v) => localizeDeep(v, lang));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localizeDeep(v, lang)]));
  }
  return value;
}

export function itemData(entry, lang) {
  return {
    name: localized(entry.name, lang),
    type: entry.type,
    img: entry.img ?? DEFAULT_IMG[entry.type],
    system: localizeDeep(entry.system ?? {}, lang),
    flags: { "mausritter-ce": { key: entry.key } },
  };
}
