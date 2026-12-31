import { it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { validate } from "../scripts/validate.mjs";
import { version, scriptVersion } from "../scripts/release-info.mjs";
import { SITE } from "../src/shared/anilist/config.js";

it("validates a new script without a migration copy and rejects altered artifacts", t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), "release-test-"));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const site = path.join(root,"site");
  const legacy = path.join(root,"dist");
  fs.cpSync("dist", legacy, {recursive:true});
  fs.mkdirSync(path.join(site,"oauth"), {recursive:true});
  fs.mkdirSync(path.join(site,"dist"));
  const write = (file, data) => fs.writeFileSync(path.join(site,file), data);
  for (const page of ["index.html","oauth/index.html"]) write(page,"v" + version);
  for (const asset of ["config.js","setup.js","style.css"]) write(asset,"");
  const script = {name:"movie", outFile:"movie.user.js", meta:{name:"Movie", namespace:"demo", match:[]}};
  const header = `// ==UserScript==
// @name Movie
// @namespace demo
// @version ${scriptVersion}
// @updateURL ${SITE}dist/movie.meta.js
// @downloadURL ${SITE}dist/movie.user.js
// ==/UserScript==
`;
  const files = ["movie.user.js","movie.meta.js"];
  for (const file of files) write("dist/" + file,header);
  const digest = createHash("sha256").update(header).digest("hex");
  write("dist/SHA256SUMS", files.map(file => digest + "  " + file + "\n").join(""));
  const check = () => validate(site,legacy,[script]);
  check();
  write("extra.txt","");
  assert.throws(check,assert.AssertionError);
  fs.unlinkSync(path.join(site,"extra.txt"));
  write("dist/SHA256SUMS","invalid");
  assert.throws(check,/invalid/);
  for (const file of files) write("dist/" + file,header.replace("@name Movie","@name Wrong"));
  assert.throws(check,/Wrong/);
  fs.appendFileSync(path.join(legacy,"sync-anilist.user.js")," ");
  assert.throws(check,/migration copy changed/);
});
