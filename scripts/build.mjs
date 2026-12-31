import { build } from "vite";
import monkey from "vite-plugin-monkey";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { scripts, files, version } from "./release-info.mjs";
import { syncToICloud } from "./sync-icloud.mjs";
import { validClient } from "../src/shared/anilist/config.js";

const local = !process.env.CI && !process.argv.includes("--public");
if (local && fs.existsSync(".env")) process.loadEnvFile();
const safari = local && !!process.env.SAFARI_USERSCRIPTS_ICLOUD_DIR?.trim();
if (process.argv.includes("--sync-icloud") && !safari) {
  throw new Error("Run locally with SAFARI_USERSCRIPTS_ICLOUD_DIR set to a directory");
}
const personalId = safari ? process.env.SAFARI_ANILIST_CLIENT_ID?.trim() || "" : "";
if (personalId && !validClient(personalId)) throw new Error("SAFARI_ANILIST_CLIENT_ID must be a numeric Client ID");
const publicDir = path.resolve("_site/dist");

function buildGuide() {
  fs.mkdirSync("_site/oauth", {recursive:true});
  const page = fs.readFileSync("src/pages/index.html", "utf8").replace("__VERSION__", version);
  fs.writeFileSync("_site/index.html", page);
  fs.writeFileSync("_site/oauth/index.html", page);
  for (const asset of ["setup.js", "style.css"]) fs.copyFileSync("src/pages/" + asset, "_site/" + asset);
  fs.copyFileSync("src/shared/anilist/config.js", "_site/config.js");
}

async function buildScripts(outDir, personal = false) {
  for (const script of scripts) {
    const meta = {...script.meta};
    if (personal) {
      delete meta.updateURL;
      delete meta.downloadURL;
    }
    await build({
      configFile:false, envDir:false, publicDir:false,
      define:{__SAFARI_CLIENT_ID__:JSON.stringify(personal ? personalId : "")},
      plugins:[monkey({
        entry:path.resolve(script.entry),
        userscript:meta,
        build:{fileName:script.outFile}
      })],
      build:{outDir, emptyOutDir:false, minify:false}
    });
    if (personal) continue;
    const code = fs.readFileSync(path.join(outDir, script.outFile), "utf8");
    const header = code.match(/^\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
    if (!header) throw new Error("Missing userscript metadata in " + script.name);
    fs.writeFileSync(path.join(outDir, script.name + ".meta.js"), header[0] + "\n");
  }
}

async function buildAll() {
  buildGuide();
  await buildScripts(publicDir);
  const lines = files.map(file => {
    const hash = createHash("sha256").update(fs.readFileSync(path.join(publicDir,file))).digest("hex");
    return hash + "  " + file;
  });
  fs.writeFileSync(path.join(publicDir,"SHA256SUMS"),lines.join("\n") + "\n");
  if (safari) {
    const privateDir = fs.mkdtempSync(path.join(tmpdir(), "safari-userscripts-"));
    try {
      await buildScripts(privateDir, true);
      syncToICloud(privateDir, scripts);
    } finally {
      fs.rmSync(privateDir, {recursive:true, force:true});
    }
  }
}

if (process.argv.includes("--watch")) {
  let timer;
  let running = false;
  let pending = false;
  async function rebuild() {
    pending = true;
    if (running) return;
    running = true;
    try {
      while (pending) {
        pending = false;
        try { await buildAll(); } catch (error) { console.error(error); }
      }
    } finally { running = false; }
  }
  fs.watch("src", {recursive:true}, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 120);
  });
  await rebuild();
} else await buildAll();
