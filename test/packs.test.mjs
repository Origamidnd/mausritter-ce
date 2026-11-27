import { describe, expect, it } from "vitest";
import { buildPackSources, stableId } from "../scripts/packs.mjs";

const sources = await buildPackSources(new URL("../content", import.meta.url).pathname);

describe("pack sources", () => {
  it("builds every pack in both languages", () => {
    expect(Object.keys(sources).sort()).toEqual(
      ["conditions", "creatures", "items", "spells", "tables"]
        .flatMap((k) => [`${k}-en`, `${k}-ru`])
        .sort(),
    );
  });

  it("gives every document a unique stable id", () => {
    for (const docs of Object.values(sources)) {
      const ids = docs.map((doc) => doc._id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => /^[A-Za-z0-9]{16}$/.test(id))).toBe(true);
    }
    expect(stableId("items", "en", "sword")).toBe(stableId("items", "en", "sword"));
  });

  it("translates names in the Russian packs", () => {
    expect(sources["creatures-ru"].map((c) => c.name)).toContain("Кошка");
    expect(sources["conditions-ru"].find((c) => c.name === "Ранен").system.clear).toBe(
      "Полный отдых",
    );
  });

  it("links the spell table to the spells pack", () => {
    const table = sources["tables-en"].find((t) => t.flags["mausritter-ce"].key === "spells");
    const spellIds = new Set(sources["spells-en"].map((s) => s._id));
    for (const result of table.results)
      expect(spellIds.has(result.documentUuid.split(".").at(-1))).toBe(true);
  });
});
