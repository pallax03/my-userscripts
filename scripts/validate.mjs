import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { scripts, scriptVersion, files, version } from "./release-info.mjs";
import { SITE } from "../src/shared/anilist/config.js";

const dist = "_site/dist/";
const read = file => fs.readFileSync(dist + file, "utf8");
for (const file of [...files.map(f => dist + f), "_site/setup.js", "_site/config.js"]) {
  execFileSync(process.execPath, ["--check", file]);
}
for (const script of scripts) {
  const header = read(script.name + ".meta.js");
  const bundle = read(script.outFile);
  assert.ok(bundle.startsWith(header));
  assert.ok(header.endsWith("// ==/UserScript==\n"));
  for (const [key, expected] of Object.entries({
    name:script.meta.name, namespace:script.meta.namespace, version:scriptVersion,
    updateURL:SITE + "dist/" + script.name + ".meta.js",
    downloadURL:SITE + "dist/" + script.outFile
  })) {
    const lines = header.split("\n").filter(line => line.split(/\s+/)[1] === "@" + key);
    assert.deepEqual(lines.map(line => line.split(/\s+/).slice(2).join(" ")), [expected]);
  }
  assert.ok(header.includes(SITE + "*"));
  assert.doesNotMatch(bundle, /client_id=\d+|clientId:\s*["']\d+|client_secret|al_token\b|\b43(?:750)\b/i);
  const legacy = fs.readFileSync("dist/" + script.outFile,"utf8");
  assert.ok(legacy.includes(script.meta.updateURL) && legacy.includes(script.meta.downloadURL));
  assert.match(legacy, /@version\s+2\.1\.0\.0\s/);
}
const sums = files.map(file => createHash("sha256").update(read(file)).digest("hex") + "  " + file);
assert.equal(read("SHA256SUMS"), sums.join("\n") + "\n");
for (const route of ["index.html","oauth/index.html"]) {
  assert.ok(fs.readFileSync("_site/" + route, "utf8").includes("v" + version));
}
console.log("Verified both userscripts and setup pages for v" + version);
