import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import * as sass from "sass";
import { compilePack } from "@foundryvtt/foundryvtt-cli";
import { buildPackSources, manifestPacks } from "./packs.mjs";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "dist", "mausritter-ce");

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const dir of ["module", "templates", "lang", "assets"]) {
  const from = path.join(root, "src", dir);
  if (existsSync(from)) await cp(from, path.join(out, dir), { recursive: true });
}
const manifest = JSON.parse(await readFile(path.join(root, "src", "system.json"), "utf8"));
// The release workflow publishes the archive under the tag v<version>.
const download = `${manifest.url}/releases/download/v${manifest.version}/mausritter-ce.zip`;
await writeFile(
  path.join(out, "system.json"),
  JSON.stringify({ ...manifest, download, ...manifestPacks() }, null, 2),
);
await cp(path.join(root, "content"), path.join(out, "data"), { recursive: true });
for (const file of ["CREDITS.md", "LICENSE"]) await cp(path.join(root, file), path.join(out, file));

const FONTS = {
  overpass: ["latin-400", "cyrillic-400", "latin-600", "cyrillic-600", "latin-700", "cyrillic-700"],
};
const fontsOut = path.join(out, "assets", "fonts");
await mkdir(fontsOut, { recursive: true });
for (const [family, variants] of Object.entries(FONTS)) {
  const dir = path.join(root, "node_modules", "@fontsource", family);
  for (const variant of variants) {
    const file = `${family}-${variant}-normal.woff2`;
    await cp(path.join(dir, "files", file), path.join(fontsOut, file));
  }
  await cp(path.join(dir, "LICENSE"), path.join(fontsOut, `${family}-OFL.txt`));
}

const css = sass.compile(path.join(root, "src", "styles", "mausritter.scss"), {
  style: "expanded",
});
await mkdir(path.join(out, "css"), { recursive: true });
await writeFile(path.join(out, "css", "mausritter.css"), css.css);

const packSources = path.join(root, "dist", ".pack-sources");
await rm(packSources, { recursive: true, force: true });
await Promise.all(
  Object.entries(await buildPackSources(path.join(root, "content"))).map(
    async ([name, documents]) => {
      const dir = path.join(packSources, name);
      await mkdir(dir, { recursive: true });
      await Promise.all(
        documents.map((doc) =>
          writeFile(path.join(dir, `${doc._id}.json`), JSON.stringify(doc, null, 2)),
        ),
      );
      await compilePack(dir, path.join(out, "packs", name), { log: false });
    },
  ),
);

console.log(`Built ${path.relative(root, out)}`);
