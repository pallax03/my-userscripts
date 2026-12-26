import fs from "node:fs";
import sync from "../src/sync-anilist/meta.js";
import friend from "../src/import-friend-anilist/meta.js";

export const version = JSON.parse(fs.readFileSync("package.json", "utf8")).version;
const manifest = JSON.parse(fs.readFileSync(".release-please-manifest.json", "utf8"));
if (manifest["."] !== version || !/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error("Release manifest and package.json must specify the same stable version");
}

// The old Streaming Sync series ended at 1.7.1. Preserve monotonic updates.
export const scriptVersion = "2." + version;
export const scripts = [sync(scriptVersion), friend(scriptVersion)];
export const files = scripts.flatMap(s => [s.outFile, s.name + ".meta.js"]);
