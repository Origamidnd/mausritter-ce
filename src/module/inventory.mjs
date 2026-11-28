// Inventory grid: an actor has named areas (paws, body, pack...), each a small grid of cells.
// An item covers a w×h block of cells; rotating it swaps w and h.

import { MAX_GRIT } from "./rules.mjs";

export const WIELDABLE = ["weapon", "armor"];

// Names of the empty slots, by column then row; slots without a name show their number.
const CARRIED_LABELS = [
  ["carried.main", "carried.off"],
  ["body.label", "body.label"],
];

export function layoutFor(type, { grit = 0, width = 3, height = 2 } = {}) {
  switch (type) {
    // Paws and body share one 2×2 area: column 0 is the paws, column 1 the body, so light armour
    // (off paw + body) and two-handed weapons (both paws) fit as the rules describe.
    case "character":
      return [
        { key: "carried", cols: 2, rows: 2, labels: CARRIED_LABELS, captions: ["paws", "body"] },
        { key: "pack", cols: 3, rows: 2, captions: ["pack"] },
        {
          key: "grit",
          cols: Math.min(grit, MAX_GRIT),
          rows: 1,
          conditionsOnly: true,
          labels: [["grit.label"]],
          captions: ["grit"],
        },
      ];
    case "hireling":
      return [
        { key: "carried", cols: 2, rows: 2, labels: CARRIED_LABELS, captions: ["paws", "body"] },
        { key: "pack", cols: 2, rows: 1, captions: ["pack"] },
      ];
    case "storage":
      return [{ key: "store", cols: width, rows: height }];
    default:
      return [];
  }
}

export function footprint({ size, position }) {
  const { width: w, height: h } = size;
  return position?.rotated ? { w: h, h: w } : { w, h };
}

const overlaps = (a, b) =>
  a.area === b.area && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function fits(layout, placed, block, { condition = false } = {}) {
  const area = layout.find((a) => a.key === block.area);
  if (!area || (area.conditionsOnly && !condition)) return false;
  if (block.x < 0 || block.y < 0 || block.x + block.w > area.cols || block.y + block.h > area.rows)
    return false;
  const self = (other) => block.id != null && other.id === block.id;
  return !placed.some((other) => !self(other) && overlaps(other, block));
}

// Weapons and armour try the paws and body first; everything else goes to the pack first.
export function findFree(layout, placed, { id, w, h, condition = false, wieldable = false }) {
  const areas = layout.filter((area) => !area.conditionsOnly);
  const preferred = wieldable
    ? areas
    : [...areas.filter((a) => a.key !== "carried"), ...areas.filter((a) => a.key === "carried")];
  for (const area of preferred) {
    for (const [bw, bh, rotated] of [
      [w, h, false],
      [h, w, true],
    ]) {
      for (let y = 0; y < area.rows; y++) {
        for (let x = 0; x < area.cols; x++) {
          const block = { id, area: area.key, x, y, w: bw, h: bh };
          if (fits(layout, placed, block, { condition }))
            return { ...block, rotated: rotated && w !== h };
        }
      }
    }
  }
  return null;
}

// Where an item goes: the requested spot if it fits, else its stored spot, else the first free one.
export function place(layout, placed, entry, target = entry.position) {
  const { w, h } = footprint(entry);
  const { condition, wieldable } = entry;
  if (target?.area) {
    const block = {
      id: entry.id,
      area: target.area,
      x: target.x,
      y: target.y,
      w,
      h,
      rotated: !!entry.position?.rotated,
    };
    if (fits(layout, placed, block, { condition })) return block;
  }
  return findFree(layout, placed, {
    id: entry.id,
    ...footprint({ size: entry.size }),
    condition,
    wieldable,
  });
}

export const positionOf = ({ area, x, y, rotated }) => ({ area, x, y, rotated });

// Places items in order; whatever does not fit ends up in `overflow`: the actor is encumbered.
export function arrange(layout, items) {
  const placed = [];
  const overflow = [];
  for (const item of items) {
    const block = place(layout, placed, item);
    if (block) placed.push(block);
    else overflow.push(item.id);
  }
  return { placed, overflow };
}
