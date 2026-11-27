import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const keys = (object, prefix = "") =>
  Object.entries(object).flatMap(([key, value]) =>
    typeof value === "object" ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  );

const load = (lang) =>
  JSON.parse(readFileSync(new URL(`../src/lang/${lang}.json`, import.meta.url)));

describe("translations", () => {
  it("has the same keys in every language", () => {
    expect(keys(load("ru")).sort()).toEqual(keys(load("en")).sort());
  });
});
