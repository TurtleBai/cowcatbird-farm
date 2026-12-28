// Builds the screen for the T3 Code version on this computer, into the folder cowcatbird-ui.
// node build.mjs [version] [--keep]   --keep leaves the building parts for a faster next build
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stamp } from "./stamp.mjs";

const root = import.meta.dirname;
const repo = path.join(root, ".t3");
const web = path.join(repo, "apps/web");
const out = path.join(root, "cowcatbird-ui");
const windows = process.platform === "win32";
const env = { ...process.env, CI: "1", T3CODE_WEB_SOURCEMAP: "0" };

const stop = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};
const git = (...args) =>
  execFileSync("git", ["-c", "core.longpaths=true", "-c", "core.autocrlf=false", ...args], { cwd: repo, env, stdio: "pipe" });
const pnpm = (args, cwd = repo) =>
  execFileSync(windows ? "npx.cmd" : "npx", ["--yes", `pnpm@${pnpmVersion}`, ...args], { cwd, env, stdio: "inherit", shell: windows });

/** The version inside the installed app, read from its package file. */
function installed() {
  const mac = ["/Applications", path.join(os.homedir(), "Applications")].flatMap((folder) =>
    fs.existsSync(folder)
      ? fs
          .readdirSync(folder)
          .filter((name) => /^T3 Code.*\.app$/.test(name))
          .map((name) => path.join(folder, name, "Contents/Resources/app.asar"))
      : [],
  );
  const places = windows ? [path.join(process.env.LOCALAPPDATA ?? "", "Programs/t3code/resources/app.asar")] : mac;
  const file = places.find((place) => fs.existsSync(place));
  if (!file) return null;
  const handle = fs.openSync(file, "r");
  try {
    const head = Buffer.alloc(16);
    fs.readSync(handle, head, 0, 16, 0);
    const list = Buffer.alloc(head.readUInt32LE(12));
    fs.readSync(handle, list, 0, list.length, 16);
    const entry = JSON.parse(list).files["package.json"];
    const body = Buffer.alloc(entry.size);
    fs.readSync(handle, body, 0, entry.size, 8 + head.readUInt32LE(4) + Number(entry.offset));
    return JSON.parse(body).version;
  } finally {
    fs.closeSync(handle);
  }
}

const version = process.argv.slice(2).find((word) => !word.startsWith("--")) ?? installed();
if (!version) stop("Could not find T3 Code on this computer. Give its version yourself: node build.mjs 0.1.18");
if (!/^\d+\.\d+\.\d+[\w.-]*$/.test(version)) stop(`"${version}" is not a version.`);

console.log(`Getting T3 Code ${version}...`);
fs.mkdirSync(repo, { recursive: true });
if (!fs.existsSync(path.join(repo, ".git"))) git("init", "-q");
try {
  git("fetch", "-q", "--depth", "1", "https://github.com/pingdotgg/t3code.git", `refs/tags/v${version}`);
} catch {
  stop(`T3 Code has no public source for ${version}, or there is no internet.`);
}
git("checkout", "-q", "--force", "--detach", "FETCH_HEAD");
git("clean", "-qfd");
try {
  git("apply", "--whitespace=nowarn", path.join(root, "t3.patch"));
} catch (error) {
  stop(`T3 Code ${version} changed a spot that t3.patch also changes, so the patch needs an update.\n${error.stderr}`);
}
fs.cpSync(path.join(root, "web"), web, { recursive: true });
const crew = path.join(root, "crew.json");
if (fs.existsSync(crew)) fs.copyFileSync(crew, path.join(web, "public/farm/crew.json"));

const pnpmVersion = JSON.parse(fs.readFileSync(path.join(repo, "package.json"), "utf8")).packageManager.match(/pnpm@([\d.]+)/)[1];
try {
  pnpm(["install", "--frozen-lockfile", "--filter", "@t3tools/web...", "--filter", "@t3tools/monorepo", "--filter", "./oxlint-plugin-t3code"]);
  pnpm(["exec", "vp", "build"], web);
} catch {
  stop("The build did not work. The screen you had before is untouched.");
}

const dist = path.join(web, "dist");
if (!fs.existsSync(path.join(dist, "farm/index.html"))) stop("The build has no farm in it.");
stamp(path.join(dist, "farm"));
const files = (folder) =>
  fs.existsSync(folder)
    ? fs
        .readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)))
    : [];
// The page itself goes last: T3 Code reloads when it changes.
const fresh = files(dist);
for (const file of [...fresh.filter((name) => name !== "index.html"), "index.html"]) {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.copyFileSync(path.join(dist, file), path.join(out, file));
}
for (const file of files(out)) if (!fresh.includes(file)) fs.rmSync(path.join(out, file));
// Only the finished screen is needed from here on; the rest is a few gigabytes and is fetched again next time.
if (!process.argv.includes("--keep"))
  try {
    fs.rmSync(repo, { recursive: true, force: true, maxRetries: 3 });
  } catch {
    console.log(`Could not clear ${repo}. You can delete it yourself.`);
  }
console.log(`\nDone. In T3 Code: View, Use Custom Frontend, and pick this folder:\n${out}`);
