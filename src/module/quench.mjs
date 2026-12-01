// In-world tests for the Quench module. They run only in a world where Quench is enabled, create
// their own actors and remove them, along with the chat messages they post, when done.

const PACKS = ["items", "spells", "conditions", "creatures", "tables"];

function scratch({ before, after }) {
  const created = [];
  const messages = [];
  const track = (message) => messages.push(message.id);
  before(() => Hooks.on("createChatMessage", track));
  after(async () => {
    Hooks.off("createChatMessage", track);
    await ChatMessage.implementation.deleteDocuments(
      messages.filter((id) => game.messages.has(id)),
    );
    await Actor.implementation.deleteDocuments(created.map((actor) => actor.id));
  });
  return async (data) => {
    const actor = await Actor.implementation.create({ name: "Quench", ...data });
    created.push(actor);
    return actor;
  };
}

const mouse = (system = {}) => ({
  type: "character",
  system: {
    hp: { value: 4, max: 4 },
    stats: { str: { value: 8, max: 8 }, dex: { value: 8, max: 8 }, wil: { value: 8, max: 8 } },
    ...system,
  },
});

const item = (type, name, system = {}) => ({
  type,
  name,
  system: { size: { width: 1, height: 1 }, usage: { value: 0, max: 3 }, ...system },
});

function compendiumBatch({ describe, it, assert }) {
  const lang = game.i18n.lang.startsWith("ru") ? "ru" : "en";
  describe("Compendiums", () => {
    for (const name of PACKS) {
      it(`${name} loads without invalid documents`, async () => {
        const pack = game.packs.get(`mausritter-ce.${name}-${lang}`);
        assert.ok(pack, "pack exists");
        const documents = await pack.getDocuments();
        assert.equal(documents.length, pack.index.size);
        assert.isEmpty(pack.invalidDocumentIds ?? []);
      });
    }

    it("spell table results link to spells", async () => {
      const pack = game.packs.get(`mausritter-ce.tables-${lang}`);
      const tables = await pack.getDocuments();
      const linked = tables.flatMap((table) =>
        table.results.filter((result) => result.documentUuid?.includes(".spells-")),
      );
      assert.isNotEmpty(linked);
      for (const result of linked) assert.ok(await fromUuid(result.documentUuid), result.name);
    });
  });
}

function rulesBatch(context) {
  const { describe, it, assert } = context;
  const create = scratch(context);

  describe("Inventory", () => {
    it("places new items in free slots and the rest in overflow", async () => {
      const actor = await create(mouse());
      const things = Array.from({ length: 11 }, (_, i) => item("item", `Thing ${i}`));
      await actor.createEmbeddedDocuments("Item", things);
      const { placed, overflow } = actor.arrangeInventory();
      assert.equal(placed.length, 10);
      assert.equal(overflow.length, 1);
    });

    it("opens grit slots by level", async () => {
      const actor = await create(mouse());
      const grit = [];
      for (const level of [1, 2, 3, 5]) {
        await actor.update({ "system.level": level });
        grit.push(actor.inventoryLayout.find((area) => area.key === "grit").cols);
      }
      assert.deepEqual(grit, [0, 1, 2, 3]);
    });

    it("counts armour only while it is worn", async () => {
      const actor = await create(mouse());
      const [armor] = await actor.createEmbeddedDocuments("Item", [
        item("armor", "Plate", { armor: 1, size: { width: 1, height: 2 } }),
      ]);
      assert.equal(armor.system.position.area, "carried");
      assert.equal(actor.system.armor, 1);
      await armor.update({ "system.position": { area: "pack", x: 0, y: 0, rotated: false } });
      assert.equal(actor.system.armor, 0);
    });
  });

  describe("Damage and conditions", () => {
    it("takes damage through armour, then HP, then STR", async () => {
      const actor = await create(mouse({ stats: { str: { value: 20, max: 20 } } }));
      await actor.createEmbeddedDocuments("Item", [item("armor", "Jerkin", { armor: 1 })]);
      await actor.applyDamage(7);
      assert.equal(actor.system.hp.value, 0);
      assert.equal(actor.system.stats.str.value, 18);
    });

    it("adds a condition with its effect and clear text", async () => {
      const actor = await create(mouse());
      await actor.addCondition("injured");
      const condition = actor.items.find((i) => i.type === "condition");
      assert.ok(condition.system.clear);
      assert.ok(condition.system.description);
      assert.equal(condition.flags["mausritter-ce"]?.key, "injured");
    });

    it("restores HP and stats on a full rest", async () => {
      const actor = await create(
        mouse({ hp: { value: 0, max: 4 }, stats: { str: { value: 2, max: 8 } } }),
      );
      await actor.rest("full");
      assert.equal(actor.system.hp.value, 4);
      assert.equal(actor.system.stats.str.value, 8);
    });
  });

  describe("Rolls and usage", () => {
    it("posts a save card", async () => {
      const actor = await create(mouse());
      const result = await actor.rollSave("str", { mode: "advantage" });
      assert.equal(result.roll.formula, "2d20kl");
    });

    it("attacks with the die for the current grip", async () => {
      const actor = await create(mouse());
      const [sword] = await actor.createEmbeddedDocuments("Item", [
        item("weapon", "Sword", { damage: { one: "d6", two: "d8" } }),
      ]);
      assert.equal((await sword.attack({ mode: "normal" })).formula, "1d6");
      await sword.update({ "system.twoPaws": true });
      assert.equal((await sword.attack({ mode: "normal" })).formula, "1d8");
    });

    it("keeps usage between zero and its maximum", async () => {
      const actor = await create(mouse());
      const [torch] = await actor.createEmbeddedDocuments("Item", [item("item", "Torch")]);
      for (let i = 0; i < 5; i++) await torch.markUsage(1);
      assert.equal(torch.system.usage.value, 3);
      assert.isTrue(torch.system.depleted);
      for (let i = 0; i < 5; i++) await torch.markUsage(-1);
      assert.equal(torch.system.usage.value, 0);
    });

    it("refuses to cast a depleted spell", async () => {
      const actor = await create(mouse());
      const [spell] = await actor.createEmbeddedDocuments("Item", [
        item("spell", "Spell", { usage: { value: 3, max: 3 } }),
      ]);
      await spell.cast({ power: 1 });
      assert.equal(spell.system.usage.value, 3);
    });
  });
}

function sheetBatch(context) {
  const { describe, it, assert } = context;
  const create = scratch(context);

  describe("Sheets", () => {
    for (const type of ["character", "hireling", "creature", "storage"]) {
      it(`renders the ${type} sheet with every item type`, async () => {
        const actor = await create({ type });
        await actor.createEmbeddedDocuments("Item", [
          item("item", "Thing"),
          item("weapon", "Sword"),
          item("armor", "Jerkin"),
          item("spell", "Spell"),
          item("condition", "Hurt"),
        ]);
        await actor.sheet.render({ force: true });
        try {
          assert.isTrue(actor.sheet.rendered);
          assert.notMatch(actor.sheet.element.innerText, /MAUSRITTER\./);
          for (const owned of actor.items) {
            await owned.sheet.render({ force: true });
            assert.notMatch(owned.sheet.element.innerText, /MAUSRITTER\./, owned.type);
            await owned.sheet.close();
          }
        } finally {
          await actor.sheet.close();
        }
      });
    }
  });
}

export function registerTests(quench) {
  const options = { preSelected: true };
  quench.registerBatch("mausritter-ce.compendiums", compendiumBatch, {
    ...options,
    displayName: "Mausritter CE: compendiums",
  });
  quench.registerBatch("mausritter-ce.rules", rulesBatch, {
    ...options,
    displayName: "Mausritter CE: rules",
  });
  quench.registerBatch("mausritter-ce.sheets", sheetBatch, {
    ...options,
    displayName: "Mausritter CE: sheets",
  });
}
