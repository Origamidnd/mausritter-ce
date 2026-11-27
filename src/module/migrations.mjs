// Maps document data from the legacy "mausritter" system onto this system's schema.
// Each function receives the raw source object and changes it in place.

const LEGACY_STATS = { strength: "str", dexterity: "dex", will: "wil" };

const LEGACY_WEAPON_TAGS = {
  "light ranged": "lightRanged",
  "heavy ranged": "heavyRanged",
  improvised: "improvised",
  light: "light",
  medium: "medium",
  heavy: "heavy",
};

const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const pair = (old) => ({ value: toNumber(old?.value), max: toNumber(old?.max) });

const dieSize = (die) => Number(/d(\d+)/i.exec(die)?.[1] ?? 0);

const isObject = (value) => typeof value === "object" && value !== null;

function takeDescription(source) {
  const description = source.description;
  if (!isObject(description)) return undefined;
  delete source.description;
  return description;
}

export function migrateActor(source) {
  if (source.health) {
    source.hp ??= pair(source.health);
    delete source.health;
  }
  const stats = source.stats;
  if (stats) {
    for (const [legacy, key] of Object.entries(LEGACY_STATS)) {
      if (legacy in stats) stats[key] = pair(stats[legacy]);
      delete stats[legacy];
    }
  }
  if (isObject(source.level)) {
    source.xp ??= toNumber(source.level.xp);
    source.level = toNumber(source.level.value, 1);
  }
}

export function migrateCharacter(source) {
  if (isObject(source.pips)) source.pips = toNumber(source.pips.value);
  const description = takeDescription(source);
  if (description) {
    source.details ??= {
      background: description.background === "Description" ? "" : description.background,
      birthsign: description.birthsign,
      coat: description.coat,
      look: description.look,
    };
  }
}

export function migrateHireling(source) {
  const description = takeDescription(source);
  if (description) source.disposition ??= description.disposition;
}

export function migrateCreature(source) {
  const description = takeDescription(source);
  if (description) source.wants ??= description.disposition;
}

export function migrateStorage(source) {
  const description = takeDescription(source);
  if (description) source.kind ??= description.disposition;
}

export function migrateItem(source) {
  if (isObject(source.pips)) {
    source.usage ??= pair(source.pips);
    delete source.pips;
  }
}

export function migrateWeapon(source) {
  if (!source.weapon) return;
  let one = source.weapon.dmg1 ?? "";
  let two = source.weapon.dmg2 ?? "";
  // The legacy sheet switched grips by swapping the two dice, so a bigger first die means two paws.
  if (one && two && dieSize(one) > dieSize(two)) {
    [one, two] = [two, one];
    source.twoPaws ??= true;
  }
  source.damage ??= { one, two };
  source.category ??= LEGACY_WEAPON_TAGS[source.tag?.trim().toLowerCase()];
  delete source.weapon;
}

export function migrateArmor(source) {
  if (isObject(source.armor)) source.armor = toNumber(source.armor.value, 1);
}

export function migrateContainer(source) {
  if (!source.store) return;
  source.contents ??= pair(source.store);
  delete source.store;
}

export function migrateCondition(source) {
  if (typeof source.desc !== "string") return;
  if (!source.description) source.description = source.desc;
  delete source.desc;
}
