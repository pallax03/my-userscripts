import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";

export function syncToICloud(outDir, scripts, env = process.env) {
  if (env.CI) return;
  const target = env.SAFARI_USERSCRIPTS_ICLOUD_DIR?.trim().replace(/^~(?=\/|$)/, homedir());
  if (!target) return;
  if (!fs.statSync(target, {throwIfNoEntry:false})?.isDirectory()) {
    throw new Error("Safari Userscripts directory unavailable: " + target);
  }
  for (const {outFile} of scripts) {
    const temporary = path.join(target, "." + outFile + "." + randomUUID() + ".tmp");
    try {
      fs.copyFileSync(path.join(outDir, outFile), temporary);
      fs.renameSync(temporary, path.join(target, outFile));
    } finally {
      fs.rmSync(temporary, {force:true});
    }
    console.log("Synced to Safari iCloud: " + outFile);
  }
}
