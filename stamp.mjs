// T3 Code can keep the farm's files in memory across updates, so each one gets an address that changes with its contents.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function stamp(farm) {
  const page = path.join(farm, "index.html");
  const address = (name) =>
    `./${name}?v=${createHash("sha256").update(fs.readFileSync(path.join(farm, name))).digest("hex").slice(0, 10)}`;
  const swap = (html, from, to) => {
    if (html.split(from).length !== 2) throw new Error(`farm/index.html should have ${from} exactly once.`);
    return html.replace(from, () => to);
  };
  let html = fs.readFileSync(page, "utf8");
  const [whole, json] = html.match(/<script type="importmap">([^]*?)<\/script>/) ?? [];
  if (!whole) throw new Error("farm/index.html has no import map.");
  const map = JSON.parse(json);
  for (const name of fs.readdirSync(farm).filter((file) => file.endsWith(".js"))) map.imports[`./${name}`] = address(name);
  html = swap(html, whole, `<script type="importmap">${JSON.stringify(map)}</script>`);
  html = swap(html, 'src="./farm.js"', `src="${address("farm.js")}"`);
  html = swap(html, 'href="./farm.css"', `href="${address("farm.css")}"`);
  fs.writeFileSync(page, html);
}
