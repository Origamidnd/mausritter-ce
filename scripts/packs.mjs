import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { itemData, localized } from "../src/module/content.mjs";
import { STATS } from "../src/module/rules.mjs";

export const LANGUAGES = ["en", "ru"];
const SYSTEM = "mausritter-ce";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export const PACKS = [
  { kind: "items", type: "Item", label: { en: "Items", ru: "Предметы" } },
  { kind: "spells", type: "Item", label: { en: "Spells", ru: "Заклинания" } },
  { kind: "conditions", type: "Item", label: { en: "Conditions", ru: "Состояния" } },
  { kind: "creatures", type: "Actor", label: { en: "Creatures", ru: "Существа" } },
  { kind: "tables", type: "RollTable", label: { en: "Tables", ru: "Таблицы" } },
];

const FOLDER_NAMES = { en: "Mausritter CE (English)", ru: "Mausritter CE (Русский)" };

// Stable 16-character ids, so rebuilding a pack keeps links and world references intact.
export function stableId(...parts) {
  const hash = createHash("sha256").update(parts.join("/")).digest();
  return Array.from(hash.subarray(0, 16), (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

const packName = (kind, lang) => `${kind}-${lang}`;

/** The `packs` and `packFolders` entries for system.json. */
export function manifestPacks() {
  return {
    packs: LANGUAGES.flatMap((lang) =>
      PACKS.map(({ kind, type, label }) => ({
        name: packName(kind, lang),
        label: label[lang],
        path: `packs/${packName(kind, lang)}`,
        type,
        system: SYSTEM,
        ownership: { PLAYER: "OBSERVER", ASSISTANT: "OWNER" },
        flags: { [SYSTEM]: { lang } },
      })),
    ),
    packFolders: LANGUAGES.map((lang) => ({
      name: FOLDER_NAMES[lang],
      sorting: "m",
      color: "#56613a",
      packs: PACKS.map(({ kind }) => packName(kind, lang)),
    })),
  };
}

function item(entry, lang, kind, extra = {}) {
  const _id = stableId(kind, lang, entry.key);
  return { _id, _key: `!items!${_id}`, ...itemData(entry, lang), ...extra };
}

const ITEM_FOLDERS = {
  weapon: { en: "Weapons", ru: "Оружие" },
  armor: { en: "Armour", ru: "Броня" },
  gear: { en: "Gear", ru: "Снаряжение" },
};

function itemsPack(items, lang) {
  const folderIds = {};
  const folders = Object.entries(ITEM_FOLDERS).map(([key, name], sort) => {
    const _id = (folderIds[key] = stableId("items", lang, "folder", key));
    return {
      _id,
      _key: `!folders!${_id}`,
      name: localized(name, lang),
      type: "Item",
      sorting: "a",
      sort,
      folder: null,
      color: null,
    };
  });
  return [
    ...folders,
    ...items
      .filter((entry) => entry.type !== "spell")
      .map((entry) =>
        item(entry, lang, "items", { folder: folderIds[entry.type] ?? folderIds.gear }),
      ),
  ];
}

function creature(entry, lang) {
  const _id = stableId("creatures", lang, entry.key);
  const embedded = (key, content) => {
    const itemId = stableId("creatures", lang, entry.key, key);
    return {
      _id: itemId,
      _key: `!actors.items!${_id}.${itemId}`,
      ...itemData({ key: `${entry.key}-${key}`, ...content }, lang),
    };
  };
  const attacks = entry.attacks.map((attack, i) =>
    embedded(`attack-${i}`, {
      type: "weapon",
      name: attack.name,
      system: {
        description: attack.note ?? "",
        damage: { one: attack.damage, two: "" },
        usage: { value: 0, max: 0 },
      },
    }),
  );
  const traits = entry.traits.map((trait, i) =>
    embedded(`trait-${i}`, { type: "item", name: trait, system: { usage: { value: 0, max: 0 } } }),
  );
  const variants = entry.variants.list.map((v) => `<li>${localized(v, lang)}</li>`).join("");
  return {
    _id,
    _key: `!actors!${_id}`,
    name: localized(entry.name, lang),
    type: "creature",
    img: "icons/svg/mystery-man.svg",
    system: {
      hp: { value: entry.hp, max: entry.hp },
      stats: Object.fromEntries(STATS.map((k) => [k, { value: entry[k], max: entry[k] }])),
      armor: entry.armor,
      wants: localized(entry.wants, lang),
      notes: `<h3>${localized(entry.variants.title, lang)}</h3><ol>${variants}</ol>`,
    },
    items: [...attacks, ...traits],
    prototypeToken: { name: localized(entry.name, lang), disposition: -1, actorLink: false },
    flags: { [SYSTEM]: { key: entry.key } },
  };
}

function rollTable({ key, name, formula, results }, lang, linkItem) {
  const _id = stableId("tables", lang, key);
  return {
    _id,
    _key: `!tables!${_id}`,
    name: localized(name, lang),
    img: "icons/svg/d20-grey.svg",
    formula,
    replacement: true,
    displayRoll: true,
    results: results.map((result, i) => {
      const resultId = stableId("tables", lang, key, i);
      const documentUuid = result.item && linkItem(result.item);
      return {
        _id: resultId,
        _key: `!tables.results!${_id}.${resultId}`,
        type: documentUuid ? "document" : "text",
        name: localized(result.text, lang),
        description: "",
        ...(documentUuid ? { documentUuid } : {}),
        range: result.range,
        weight: result.range[1] - result.range[0] + 1,
        drawn: false,
      };
    }),
    flags: { [SYSTEM]: { key } },
  };
}

// Tables that live in creation.json: one result per entry, rolled with a die of the same size.
function creationTables(creation, lang) {
  const list = (key, name, entries) => ({
    key,
    name,
    formula: `1d${entries.length}`,
    results: entries.map((text, i) => ({ range: [i + 1, i + 1], text })),
  });
  const names = (which) => localized(creation.names[which], lang).map((n) => ({ en: n }));
  return [
    list(
      "backgrounds",
      { en: "Backgrounds", ru: "Происхождение" },
      creation.backgrounds.map((b) => b.name),
    ),
    list("birthsigns", { en: "Birthsigns", ru: "Знаки рождения" }, creation.birthsigns),
    list("coat-colors", { en: "Coat colour", ru: "Окрас: цвет" }, creation.coat.colors),
    list("coat-patterns", { en: "Coat pattern", ru: "Окрас: узор" }, creation.coat.patterns),
    list("details", { en: "Physical details", ru: "Физические особенности" }, creation.details),
    list("names-first", { en: "Mouse names", ru: "Имена мышей" }, names("first")),
    list("names-family", { en: "Mouse family names", ru: "Фамилии мышей" }, names("family")),
  ];
}

export async function buildPackSources(contentDir) {
  const read = async (name) =>
    JSON.parse(await readFile(path.join(contentDir, `${name}.json`), "utf8"));
  const [items, conditions, creatures, tables, creation] = await Promise.all(
    ["items", "conditions", "creatures", "tables", "creation"].map(read),
  );
  const sources = {};
  for (const lang of LANGUAGES) {
    const spellUuid = (key) =>
      `Compendium.${SYSTEM}.${packName("spells", lang)}.Item.${stableId("spells", lang, key)}`;
    sources[packName("items", lang)] = itemsPack(items, lang);
    sources[packName("spells", lang)] = items
      .filter((e) => e.type === "spell")
      .map((e) => item(e, lang, "spells"));
    sources[packName("conditions", lang)] = conditions.map((e) => item(e, lang, "conditions"));
    sources[packName("creatures", lang)] = creatures.map((entry) => creature(entry, lang));
    sources[packName("tables", lang)] = [...tables, ...creationTables(creation, lang)].map(
      (table) => rollTable(table, lang, spellUuid),
    );
  }
  return sources;
}
