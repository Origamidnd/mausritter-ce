import { fits, footprint } from "../inventory.mjs";
import { GRIT_UNLOCK_LEVELS, STATS, xpForLevel } from "../rules.mjs";
import { choose, t } from "../dialogs.mjs";
import { replaceBrokenImages } from "./images.mjs";

const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const { TextEditor } = foundry.applications.ux;

const TEMPLATES = "systems/mausritter-ce/templates/actor";
const ITEM_TYPES = ["item", "weapon", "armor", "storage", "spell", "condition"];
const DETAILS = ["background", "birthsign", "coat", "look"];
const EMPTY_POSITION = { area: "", x: 0, y: 0, rotated: false };

function cardContext(item, block) {
  const { system } = item;
  const usage = system.usage ?? { value: 0, max: 0 };
  return {
    id: item.id,
    name: item.name,
    img: item.img,
    type: item.type,
    rotated: !!block?.rotated,
    style: block
      ? `grid-column: ${block.x + 1} / span ${block.w}; grid-row: ${block.y + 1} / span ${block.h};`
      : "",
    dots: Array.from({ length: usage.max }, (_, i) => i < usage.value),
    depleted: !!system.depleted,
    tag: system.tag,
    armor: item.type === "armor" ? system.armor : null,
    damage: item.type === "weapon" ? { ...system.damage, twoPaws: system.twoPaws } : null,
    clear: item.type === "condition" ? system.clear : null,
    contents: item.type === "storage" ? `${system.contents.value} / ${system.contents.max}` : null,
    effect: item.type === "condition" ? system.description.replace(/<[^>]*>/g, " ").trim() : null,
  };
}

const field = (system, path) => game.i18n.localize(system.schema.getField(path).label);

function ledger(actor) {
  const { system } = actor;
  const text = (path) => ({
    label: field(system, path),
    name: `system.${path}`,
    value: foundry.utils.getProperty(system, path),
    type: "text",
  });
  const number = (path, min = 0) => ({ ...text(path), type: "number", min });
  switch (actor.type) {
    case "character":
      return DETAILS.map((key) => text(`details.${key}`));
    case "hireling":
      return [text("disposition"), number("wage")];
    case "creature":
      return [{ ...text("wants"), multiline: true }];
    case "storage":
      return [text("kind"), number("size.width", 1), number("size.height", 1)];
    default:
      return [];
  }
}

function boxes(actor) {
  const { system } = actor;
  if (!system.stats) return [];
  const list = STATS.map((key) => ({
    stat: key,
    label: t(`MAUSRITTER.Stat.${key}.long`),
    name: `system.stats.${key}.value`,
    value: system.stats[key].value,
    maxName: `system.stats.${key}.max`,
    max: system.stats[key].max,
  }));
  if ("pips" in system)
    list.push({ label: field(system, "pips"), name: "system.pips", value: system.pips });
  // Creatures store their armour; mice and hirelings get it from worn armour, so it is read-only.
  if ("armor" in system) {
    const stored = "armor" in system.schema.fields;
    list.push({
      label: t("MAUSRITTER.Actor.Creature.FIELDS.armor.label"),
      name: stored ? "system.armor" : null,
      value: system.armor,
    });
  }
  if (actor.type === "character")
    list.push({ label: t("MAUSRITTER.Sheet.Grit"), value: system.grit });
  return list;
}

export class MausritterActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["mausritter", "sheet", "actor", "themed", "theme-light"],
    position: { width: 800, height: "auto" },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollSave: MausritterActorSheet.#rollSave,
      rest: MausritterActorSheet.#rest,
      createItem: MausritterActorSheet.#createItem,
      useItem: MausritterActorSheet.#useItem,
      editItem: MausritterActorSheet.#editItem,
      deleteItem: MausritterActorSheet.#deleteItem,
      rotateItem: MausritterActorSheet.#rotateItem,
      toggleGrip: MausritterActorSheet.#toggleGrip,
      markUsage: MausritterActorSheet.#markUsage,
    },
  };

  static TABS = {
    sheet: {
      tabs: [{ id: "inventory" }, { id: "notes" }],
      initial: "inventory",
      labelPrefix: "MAUSRITTER.Tab",
    },
  };

  static PARTS = {
    header: { template: `${TEMPLATES}/header.hbs` },
    tabs: { template: "templates/generic/tab-navigation.hbs" },
    inventory: { template: `${TEMPLATES}/inventory.hbs`, scrollable: [""] },
    notes: { template: `${TEMPLATES}/notes.hbs`, scrollable: [""] },
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const { system } = actor;
    return Object.assign(context, {
      actor,
      system,
      ledger: ledger(actor),
      boxes: boxes(actor),
      hurt: system.hp && system.hp.value < system.hp.max,
      nextLevelXp: system.level
        ? xpForLevel(system.level + 1).toLocaleString(game.i18n.lang)
        : null,
      limited: actor.limited,
    });
  }

  // Limited permission shows who the actor is, not their stats or gear.
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    return this.actor.limited ? { header: parts.header } : parts;
  }

  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    context.tab = context.tabs?.[partId];
    if (partId === "header") Object.assign(context, this.#headerContext());
    if (partId === "inventory") Object.assign(context, this.#inventoryContext());
    if (partId === "notes") {
      const enrich = (html) =>
        TextEditor.implementation.enrichHTML(html, {
          relativeTo: this.actor,
          secrets: this.actor.isOwner,
        });
      context.notesHTML = await enrich(this.actor.system.notes);
      if ("biography" in this.actor.system)
        context.biographyHTML = await enrich(this.actor.system.biography);
    }
    return context;
  }

  #headerContext() {
    const actor = this.actor;
    const { system } = actor;
    return {
      ledger: ledger(actor),
      boxes: boxes(actor),
      hurt: system.hp && system.hp.value < system.hp.max,
      nextLevelXp: system.level
        ? xpForLevel(system.level + 1).toLocaleString(game.i18n.lang)
        : null,
    };
  }

  #inventoryContext() {
    const actor = this.actor;
    const { placed, overflow } = actor.arrangeInventory();
    const areas = actor.inventoryLayout.map((area) => ({
      ...area,
      captions: (area.captions ?? []).map((key) => ({
        title: t(`MAUSRITTER.Area.${key}.label`),
        text: t(`MAUSRITTER.Area.${key}.caption`),
      })),
      slots: Array.from({ length: area.cols * area.rows }, (_, i) => {
        const x = i % area.cols;
        const y = Math.floor(i / area.cols);
        const label = area.labels?.[x]?.[y];
        return {
          col: x + 1,
          row: y + 1,
          ...(label ? { label: t(`MAUSRITTER.Area.${label}`) } : { number: i + 1 }),
        };
      }),
      locked:
        area.key === "grit"
          ? GRIT_UNLOCK_LEVELS.slice(area.cols).map((level) =>
              t("MAUSRITTER.Area.grit.locked", { level }),
            )
          : [],
      cards: placed
        .filter((block) => block.area === area.key)
        .map((block) => cardContext(actor.items.get(block.id), block)),
    }));
    return { areas, overflow: overflow.map((id) => cardContext(actor.items.get(id))) };
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    replaceBrokenImages(this.element);
    this.element.addEventListener("contextmenu", (event) => {
      const dots = event.target.closest(".usage-dots");
      if (!dots) return;
      event.preventDefault();
      this.#item(dots)?.markUsage(-1);
    });
  }

  /* -------------------------------------------- */
  /*  Drag and drop                               */
  /* -------------------------------------------- */

  async _onDragStart(event) {
    const card = event.currentTarget;
    const item = this.actor.items.get(card.dataset.itemId);
    if (!item) return;
    const { w, h } = footprint(item.system);
    const rect = card.getBoundingClientRect();
    const grab = {
      dx: Math.min(Math.floor(((event.clientX - rect.left) / rect.width) * w), w - 1),
      dy: Math.min(Math.floor(((event.clientY - rect.top) / rect.height) * h), h - 1),
    };
    event.dataTransfer.setData("text/plain", JSON.stringify({ ...item.toDragData(), grab }));
  }

  _onDragOver(event) {
    const grid = event.target.closest?.(".area-grid");
    this.element
      .querySelectorAll(".area-grid.over")
      .forEach((el) => el !== grid && el.classList.remove("over"));
    grid?.classList.add("over");
  }

  async _onDrop(event) {
    this.element.querySelectorAll(".area-grid.over").forEach((el) => el.classList.remove("over"));
    this.#grab = TextEditor.implementation.getDragEventData(event).grab ?? { dx: 0, dy: 0 };
    return super._onDrop(event);
  }

  // Which cell of a multi-cell card the cursor held, so the card lands where it was let go.
  #grab = { dx: 0, dy: 0 };

  #dropTarget(event) {
    const grid = event.target.closest?.(".area-grid");
    if (!grid) return null;
    const rect = grid.getBoundingClientRect();
    return {
      area: grid.dataset.area,
      x:
        Math.floor(((event.clientX - rect.left) / rect.width) * Number(grid.dataset.cols)) -
        this.#grab.dx,
      y:
        Math.floor(((event.clientY - rect.top) / rect.height) * Number(grid.dataset.rows)) -
        this.#grab.dy,
    };
  }

  #fits(item, block) {
    const { placed } = this.actor.arrangeInventory();
    return fits(
      this.actor.inventoryLayout,
      placed,
      { id: item.id, ...block },
      { condition: item.type === "condition" },
    );
  }

  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;
    const target = this.#dropTarget(event);
    const copy = event.ctrlKey || event.metaKey;

    if (item.parent === this.actor && !copy) {
      if (!target) return null;
      if (!this.#fits(item, { ...target, ...footprint(item.system) })) {
        ui.notifications.warn("MAUSRITTER.Inventory.NoRoom", { localize: true });
        return null;
      }
      return item.update({
        "system.position": { ...target, rotated: item.system.position.rotated },
      });
    }

    // The new item asks for the target cell; Item._preCreateOperation moves it if that is taken.
    const data = item.inCompendium
      ? game.items.fromCompendium(item, { clearFolder: true })
      : item.toObject();
    delete data._id;
    data.system.position = target ? { ...target, rotated: false } : EMPTY_POSITION;
    const [created] = await this.actor.createEmbeddedDocuments("Item", [data]);
    const source = item.parent;
    if (
      created &&
      source instanceof foundry.documents.Actor &&
      source !== this.actor &&
      !copy &&
      source.isOwner
    ) {
      await item.delete();
    }
    return created ?? null;
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  #item(target) {
    return this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
  }

  static #rollSave(event, target) {
    return this.actor.rollSave(target.dataset.stat);
  }

  static #rest() {
    return this.actor.rest();
  }

  static async #createItem() {
    const type = await choose(t("MAUSRITTER.Sheet.AddItem"), ITEM_TYPES, {
      label: (key) => t(`TYPES.Item.${key}`),
      initial: "item",
    });
    if (!type) return;
    const [item] = await this.actor.createEmbeddedDocuments("Item", [
      { name: t(`TYPES.Item.${type}`), type },
    ]);
    item?.sheet.render({ force: true });
  }

  static #useItem(event, target) {
    return this.#item(target)?.use();
  }

  static #editItem(event, target) {
    return this.#item(target)?.sheet.render({ force: true });
  }

  static async #deleteItem(event, target) {
    const item = this.#item(target);
    if (!item) return;
    const confirmed = await DialogV2.confirm({
      window: { title: t("MAUSRITTER.Sheet.Delete") },
      content: `<p>${t("MAUSRITTER.Sheet.DeleteConfirm", { item: item.name })}</p>`,
      rejectClose: false,
    });
    if (confirmed) await item.delete();
  }

  static async #rotateItem(event, target) {
    const item = this.#item(target);
    if (!item) return;
    const { area, x, y, rotated } = item.system.position;
    const { w, h } = footprint(item.system);
    if (!this.#fits(item, { area, x, y, w: h, h: w })) {
      return ui.notifications.warn("MAUSRITTER.Inventory.NoRoom", { localize: true });
    }
    await item.update({ "system.position.rotated": !rotated });
  }

  static #toggleGrip(event, target) {
    const item = this.#item(target);
    if (item?.system.damage.one && item.system.damage.two)
      item.update({ "system.twoPaws": !item.system.twoPaws });
  }

  static #markUsage(event, target) {
    return this.#item(target)?.markUsage(1);
  }
}

export class CharacterSheet extends MausritterActorSheet {
  static DEFAULT_OPTIONS = { classes: ["character"] };
}

export class HirelingSheet extends MausritterActorSheet {
  static DEFAULT_OPTIONS = { classes: ["hireling"], position: { width: 640 } };
}

export class CreatureSheet extends MausritterActorSheet {
  static DEFAULT_OPTIONS = { classes: ["creature"], position: { width: 600 } };

  _prepareTabs(group) {
    const tabs = super._prepareTabs(group);
    if (tabs.inventory) tabs.inventory.label = "MAUSRITTER.Tab.attacks";
    return tabs;
  }
}

export class StorageSheet extends MausritterActorSheet {
  static DEFAULT_OPTIONS = { classes: ["storage"], position: { width: "auto" } };
}
