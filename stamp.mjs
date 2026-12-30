// The finishing touches on a build: the farm's scripts become one small file, and its picture gets a place on T3's opening screen.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const swap = (html, from, to, where) => {
  if (html.split(from).length !== 2) throw new Error(`${where} should have ${from} exactly once.`);
  return html.replace(from, () => to);
};

export function stamp(farm) {
  const page = path.join(farm, "index.html");
  // T3 Code can keep the farm's files in memory across updates, so each one gets an address that changes with its contents.
  const address = (name) =>
    `./${name}?v=${createHash("sha256").update(fs.readFileSync(path.join(farm, name))).digest("hex").slice(0, 10)}`;
  let html = fs.readFileSync(page, "utf8");
  const [whole, json] = html.match(/<script type="importmap">([^]*?)<\/script>/) ?? [];
  if (!whole) throw new Error("farm/index.html has no import map.");
  const { imports } = JSON.parse(json);
  const { buildSync } = createRequire(import.meta.url)(path.join(farm, "../../../../node_modules/.pnpm/node_modules/esbuild"));

  greet(farm, buildSync);
  // demo.js, the made-up animals for opening the page by itself, stays a file of its own that T3 never loads.
  const { outputFiles } = buildSync({
    entryPoints: ["farm.js", "demo.js"].map((name) => path.join(farm, name)),
    outdir: farm,
    write: false,
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2022",
    legalComments: "eof",
    logLevel: "error",
    alias: { three: path.join(farm, imports.three), "three/addons": path.join(farm, imports["three/addons/"]) },
    external: ["./demo.js"],
  });
  for (const name of fs.readdirSync(farm)) if (name.endsWith(".js")) fs.rmSync(path.join(farm, name));
  fs.rmSync(path.join(farm, imports.three));
  fs.rmSync(path.join(farm, imports["three/addons/"]), { recursive: true });
  for (const file of outputFiles) fs.writeFileSync(file.path, file.contents);

  html = swap(html, whole, "", "farm/index.html");
  html = swap(html, 'src="./farm.js"', `src="${address("farm.js")}"`, "farm/index.html");
  html = swap(html, 'href="./farm.css"', `href="${address("farm.css")}"`, "farm/index.html");
  fs.writeFileSync(page, html);
}

// Shows the farm's picture from the first moment. Without it the farm still works, it only appears later.
function greet(farm, buildSync) {
  const page = path.join(farm, "../index.html");
  const html = fs.readFileSync(page, "utf8");
  const shell = html.indexOf('id="boot-shell-progress"');
  const at = shell < 0 ? -1 : html.indexOf("<script", shell);
  if (at < 0 || !html.includes('id="boot-shell-logo"')) {
    console.warn("T3 Code's opening screen changed, so the farm's picture does not show there.");
    return;
  }
  const { outputFiles } = buildSync({ entryPoints: [path.join(farm, "opening.js")], write: false, minify: true, logLevel: "error" });
  fs.writeFileSync(page, `${html.slice(0, at)}<script>${outputFiles[0].text.trim()}</script>\n    ${html.slice(at)}`);
}
