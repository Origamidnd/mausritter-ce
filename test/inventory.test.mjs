import { describe, expect, it } from "vitest";
import { arrange, findFree, fits, layoutFor } from "../src/module/inventory.mjs";

const mouse = layoutFor("character", { grit: 1 });
const item = (
  id,
  position,
  size = { width: 1, height: 1 },
  condition = false,
  wieldable = false,
) => ({
  id,
  size,
  position,
  condition,
  wieldable,
});

describe("layoutFor", () => {
  it("opens grit slots by grit, up to three", () => {
    expect(layoutFor("character", { grit: 0 }).find((a) => a.key === "grit").cols).toBe(0);
    expect(layoutFor("character", { grit: 5 }).find((a) => a.key === "grit").cols).toBe(3);
  });

  it("sizes storage from the actor", () => {
    expect(layoutFor("storage", { width: 4, height: 3 })).toEqual([
      { key: "store", cols: 4, rows: 3 },
    ]);
  });
});

describe("fits", () => {
  it("rejects blocks outside the area or on top of others", () => {
    const placed = [{ id: "a", area: "pack", x: 0, y: 0, w: 1, h: 1 }];
    expect(fits(mouse, placed, { id: "b", area: "pack", x: 0, y: 0, w: 1, h: 1 })).toBe(false);
    expect(fits(mouse, placed, { id: "b", area: "pack", x: 2, y: 1, w: 2, h: 1 })).toBe(false);
    expect(fits(mouse, placed, { id: "b", area: "pack", x: 1, y: 0, w: 2, h: 1 })).toBe(true);
    expect(fits(mouse, placed, { id: "a", area: "pack", x: 0, y: 0, w: 1, h: 1 })).toBe(true);
  });

  it("does not treat two unsaved items as the same one", () => {
    const placed = [{ id: null, area: "pack", x: 0, y: 0, w: 1, h: 1 }];
    expect(fits(mouse, placed, { id: null, area: "pack", x: 0, y: 0, w: 1, h: 1 })).toBe(false);
  });

  it("keeps the grit slots for conditions", () => {
    const block = { id: "c", area: "grit", x: 0, y: 0, w: 1, h: 1 };
    expect(fits(mouse, [], block)).toBe(false);
    expect(fits(mouse, [], block, { condition: true })).toBe(true);
  });
});

describe("findFree", () => {
  it("rotates a long item when only the turned shape fits", () => {
    const placed = [
      { id: "a", area: "carried", x: 0, y: 0, w: 2, h: 2 },
      { id: "c", area: "pack", x: 0, y: 0, w: 3, h: 1 },
      { id: "d", area: "pack", x: 0, y: 1, w: 1, h: 1 },
    ];
    expect(findFree(mouse, placed, { id: "e", w: 1, h: 2 })).toEqual({
      id: "e",
      area: "pack",
      x: 1,
      y: 1,
      w: 2,
      h: 1,
      rotated: true,
    });
  });
});

describe("arrange", () => {
  it("keeps valid positions and fills the rest", () => {
    const { placed, overflow } = arrange(mouse, [
      item("sword", { area: "carried", x: 0, y: 0 }),
      item("legacy", { area: "", x: 0, y: 0 }),
    ]);
    expect(placed.map((p) => [p.id, p.area, p.x, p.y])).toEqual([
      ["sword", "carried", 0, 0],
      ["legacy", "pack", 0, 0],
    ]);
    expect(overflow).toEqual([]);
  });

  it("fits light armour across the off paw and a body slot", () => {
    const sword = item("sword", { area: "carried", x: 0, y: 0 });
    const armour = item("armour", null, { width: 2, height: 1 }, false, true);
    expect(arrange(mouse, [sword, armour]).placed[1]).toMatchObject({
      area: "carried",
      x: 0,
      y: 1,
      w: 2,
    });
  });

  it("puts gear in the pack and weapons in the paws", () => {
    const { placed } = arrange(mouse, [
      item("rope", null),
      item("spear", null, { width: 1, height: 2 }, false, true),
    ]);
    expect(placed.map((p) => [p.id, p.area, p.x, p.y])).toEqual([
      ["rope", "pack", 0, 0],
      ["spear", "carried", 0, 0],
    ]);
  });

  it("reports items that do not fit as overflow", () => {
    const items = Array.from({ length: 11 }, (_, i) => item(`i${i}`, null));
    expect(arrange(mouse, items).overflow).toEqual(["i10"]);
  });

  it("lets a condition sit in a grit slot", () => {
    const { placed } = arrange(mouse, [
      item("scared", { area: "grit", x: 0, y: 0 }, undefined, true),
    ]);
    expect(placed[0].area).toBe("grit");
  });
});
