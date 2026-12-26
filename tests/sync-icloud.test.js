import { it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { syncToICloud } from "../scripts/sync-icloud.mjs";

it("syncs only the requested local builds, including paths with spaces", t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), "safari-sync-"));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const target = path.join(root, "Mobile Documents", "Userscripts");
  const env = {SAFARI_USERSCRIPTS_ICLOUD_DIR:target};
  const scripts = [{outFile:"one.user.js"}, {outFile:"two.user.js"}];
  for (const {outFile} of scripts) fs.writeFileSync(path.join(root,outFile),"first");
  fs.writeFileSync(path.join(root,"one.meta.js"),"metadata");
  syncToICloud(root, scripts, {});
  syncToICloud(root, scripts, {...env, CI:"true"});
  assert.throws(() => syncToICloud(root, scripts, env), /directory unavailable/);
  fs.mkdirSync(target, {recursive:true});
  syncToICloud(root, scripts, env);
  assert.deepEqual(fs.readdirSync(target).sort(), ["one.user.js","two.user.js"]);
  for (const {outFile} of scripts) fs.writeFileSync(path.join(root,outFile),"rebuilt");
  syncToICloud(root, [scripts[1]], env);
  assert.equal(fs.readFileSync(path.join(target,"one.user.js"),"utf8"),"first");
  assert.equal(fs.readFileSync(path.join(target,"two.user.js"),"utf8"),"rebuilt");
});
