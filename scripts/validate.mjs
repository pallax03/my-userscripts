import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { scripts, scriptVersion, version } from "./release-info.mjs";
import { SITE } from "../src/shared/anilist/config.js";

const pinned = {
  "import-friend-anilist.user.js":"81b3b23c0fc2047ac0c1e5e4f8e1bf330b19241663953f1d207ca0c22b28abfc",
  "sync-anilist.user.js":"21b8776cc22b9519101555c766116292f2fc1d36f67fde95eec793bcc1f0c2e2"
};
const hash = data => createHash("sha256").update(data).digest("hex");

export function validate(site, legacyDir, registry) {
  const dist = path.join(site,"dist") + path.sep;
  const files = registry.flatMap(script => [script.outFile, script.name + ".meta.js"]);
  assert.deepEqual(fs.readdirSync(site).sort(), ["config.js","dist","index.html","oauth","setup.js","style.css"]);
  assert.deepEqual(fs.readdirSync(path.join(site,"oauth")), ["index.html"]);
  assert.deepEqual(fs.readdirSync(dist).sort(), [...files,"SHA256SUMS"].sort());
  for (const [file, digest] of Object.entries(pinned)) {
    assert.equal(hash(fs.readFileSync(path.join(legacyDir,file))), digest, file + " migration copy changed");
  }
  const read = file => fs.readFileSync(dist + file, "utf8");
  for (const file of [...files.map(f => dist + f), path.join(site,"setup.js"), path.join(site,"config.js")]) {
    execFileSync(process.execPath, ["--check", file]);
  }
  for (const script of registry) {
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
    if (script.meta.match.includes(SITE + "*")) assert.ok(header.includes(SITE + "*"));
    assert.doesNotMatch(bundle, /client_id=\d+|clientId:\s*["']\d+|client_secret|al_token\b|\b43(?:750)\b/i);
    if (!Object.hasOwn(pinned,script.outFile)) continue;
    const legacy = fs.readFileSync(path.join(legacyDir,script.outFile),"utf8");
    assert.ok(legacy.includes(script.meta.updateURL) && legacy.includes(script.meta.downloadURL));
    assert.match(legacy, /@version\s+2\.1\.0\.0\s/);
  }
  const sums = files.map(file => hash(read(file)) + "  " + file);
  assert.equal(read("SHA256SUMS"), sums.join("\n") + "\n");
  for (const route of ["index.html","oauth/index.html"]) {
    assert.ok(fs.readFileSync(path.join(site,route), "utf8").includes("v" + version));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  validate("_site", "dist", scripts);
  console.log("Verified " + scripts.length + " userscripts and setup pages for v" + version);
}
