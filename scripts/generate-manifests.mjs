// builds public/backdrops/manifest.json and public/stickers/manifest.json
// from whatever image files are sitting in those folders.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);
const THEMES = new Set(["classic", "christmas", "vintage", "playful"]);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "manifest.json") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (EXT.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function build(kind) {
  const base = path.join(root, "public", kind);
  fs.mkdirSync(base, { recursive: true });
  const items = walk(base)
    .sort()
    .map((file) => {
      const rel = path.relative(base, file).split(path.sep);
      const item = {
        src: `/${kind}/${rel.map(encodeURIComponent).join("/")}`,
        name: path.basename(file, path.extname(file)),
      };
      if (kind === "stickers") {
        item.theme = rel.length > 1 && THEMES.has(rel[0]) ? rel[0] : "classic";
      }
      return item;
    });
  fs.writeFileSync(path.join(base, "manifest.json"), JSON.stringify(items, null, 2) + "\n");
  console.log(`manifest: ${kind} -> ${items.length} file(s)`);
}

build("backdrops");
build("stickers");
