// Foundry saves what migrateData produces when the system version changes. This pass covers what
// it cannot: inventory positions, and pictures and sheets that pointed into the old system.

import { DEFAULT_IMG, loadData } from "./content.mjs";
import { positionOf } from "./inventory.mjs";
import { isLegacyPath, legacySheet } from "./migrations.mjs";

const SETTING = "migrationVersion";
// Raise when a release needs stored world data rewritten.
const MIGRATION_VERSION = "0.3.0";
const ACTOR_IMG = "icons/svg/mystery-man.svg";

export function registerMigrationSetting() {
  game.settings.register(game.system.id, SETTING, {
    scope: "world",
    config: false,
    type: String,
    default: "",
  });
}

async function loadArt() {
  const art = new Map();
  for (const { name, img } of await loadData("items")) {
    if (img) for (const text of Object.values(name)) art.set(text.toLowerCase(), img);
  }
  return art;
}

function sheetChanges(doc) {
  return legacySheet(doc.flags) ? { "flags.core.sheetClass": "" } : {};
}

// The old compendiums also gave conditions and creature traits the actor placeholder picture.
function itemChanges(item, art) {
  const changes = sheetChanges(item);
  if (isLegacyPath(item.img) || item.img === ACTOR_IMG) {
    changes.img = art.get(item.name.toLowerCase()) ?? DEFAULT_IMG[item.type];
  }
  return changes;
}

function actorChanges(actor) {
  const changes = sheetChanges(actor);
  if (isLegacyPath(actor.img)) changes.img = ACTOR_IMG;
  if (isLegacyPath(actor.prototypeToken.texture.src)) {
    changes["prototypeToken.texture.src"] = ACTOR_IMG;
  }
  return changes;
}

const withId = (doc, changes) =>
  foundry.utils.isEmpty(changes) ? null : { _id: doc.id, ...changes };

async function migrateItems(actor, art, items = actor.items) {
  const { placed } = actor.arrangeInventory();
  const positions = new Map(placed.map((block) => [block.id, positionOf(block)]));
  const updates = items
    .map((item) => {
      const changes = itemChanges(item, art);
      if (positions.has(item.id)) changes["system.position"] = positions.get(item.id);
      return withId(item, changes);
    })
    .filter(Boolean);
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
}

async function migrateActors(actors, art, failures, operation) {
  for (const actor of actors) {
    await attempt(actor.uuid, failures, () => migrateItems(actor, art));
  }
  const updates = actors.map((actor) => withId(actor, actorChanges(actor))).filter(Boolean);
  if (updates.length) await Actor.implementation.updateDocuments(updates, operation);
}

async function migrateItemDocuments(items, art, operation) {
  const updates = items.map((item) => withId(item, itemChanges(item, art))).filter(Boolean);
  if (updates.length) await Item.implementation.updateDocuments(updates, operation);
}

// An unlinked token keeps only its own changes in a delta, so only the delta's items are written.
// Base actors go first, so delta items are placed around the cells the base items already hold.
async function migrateScene(scene, art, failures) {
  const textures = scene.tokens
    .filter((token) => isLegacyPath(token.texture.src))
    .map((token) => ({ _id: token.id, "texture.src": ACTOR_IMG }));
  if (textures.length) await scene.updateEmbeddedDocuments("Token", textures);
  for (const token of scene.tokens) {
    if (token.actorLink || !token.actor || !token.delta.items.size) continue;
    const own = token.actor.items.filter((item) => token.delta.items.has(item.id));
    await attempt(token.uuid, failures, () => migrateItems(token.actor, art, own));
  }
}

async function migratePack(pack, art, failures) {
  const locked = pack.locked;
  if (locked) await pack.configure({ locked: false });
  const documents = await pack.getDocuments();
  const operation = { pack: pack.collection };
  if (pack.documentName === "Actor") await migrateActors(documents, art, failures, operation);
  else await migrateItemDocuments(documents, art, operation);
  if (locked) await pack.configure({ locked: true });
}

async function attempt(label, failures, fn) {
  try {
    await fn();
  } catch (error) {
    failures.push(label);
    console.error(`Mausritter CE | Could not migrate ${label}`, error);
  }
}

export async function migrateWorld() {
  if (!game.user.isActiveGM) return;
  const done = game.settings.get(game.system.id, SETTING);
  if (done && !foundry.utils.isNewerVersion(MIGRATION_VERSION, done)) return;

  const progress = ui.notifications.info("MAUSRITTER.Migration.Start", {
    localize: true,
    permanent: true,
  });
  const art = await loadArt();
  const failures = [];

  await attempt("Items", failures, () => migrateItemDocuments(game.items.contents, art));
  await attempt("Actors", failures, () => migrateActors(game.actors.contents, art, failures));
  for (const scene of game.scenes) {
    await attempt(scene.uuid, failures, () => migrateScene(scene, art, failures));
  }
  const packs = game.packs.filter(
    (pack) =>
      pack.metadata.packageType === "world" && ["Actor", "Item"].includes(pack.documentName),
  );
  for (const pack of packs) {
    await attempt(pack.collection, failures, () => migratePack(pack, art, failures));
  }

  await game.settings.set(game.system.id, SETTING, MIGRATION_VERSION);
  ui.notifications.remove(progress);
  if (failures.length) {
    ui.notifications.error("MAUSRITTER.Migration.Failed", {
      localize: true,
      format: { count: failures.length },
      permanent: true,
    });
  } else {
    ui.notifications.success("MAUSRITTER.Migration.Done", { localize: true });
  }
}
