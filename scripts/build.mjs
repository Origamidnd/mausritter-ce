import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import * as sass from "sass";
import { compilePack } from "@foundryvtt/foundryvtt-cli";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "dist", "mausritter-ce");

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const dir of ["module", "templates", "lang", "assets"]) {
  const from = path.join(root, "src", dir);
  if (existsSync(from)) await cp(from, path.join(out, dir), { recursive: true });
}
await cp(path.join(root, "src", "system.json"), path.join(out, "system.json"));

const css = sass.compile(path.join(root, "src", "styles", "mausritter.scss"), { style: "expanded" });
await mkdir(path.join(out, "css"), { recursive: true });
await writeFile(path.join(out, "css", "mausritter.css"), css.css);

const packsSrc = path.join(root, "packs");
for (const entry of await readdir(packsSrc, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  await compilePack(path.join(packsSrc, entry.name), path.join(out, "packs", entry.name), {
    recursive: true,
  });
}

console.log(`Built ${path.relative(root, out)}`);
