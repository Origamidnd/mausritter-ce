import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../content/${name}.json`, import.meta.url)));

// Every translatable text in the content must exist in each language.
function untranslated(value, path = "") {
  if (value && typeof value === "object" && typeof value.en === "string") {
    const missing = value.en.trim() && !(typeof value.ru === "string" && value.ru.trim());
    return missing ? [path] : [];
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, v]) => untranslated(v, `${path}.${key}`));
  }
  return [];
}

describe("content", () => {
  for (const name of ["items", "conditions", "creatures", "tables", "creation"]) {
    it(`${name} is fully translated`, () => {
      expect(untranslated(read(name), name)).toEqual([]);
    });
  }
});
