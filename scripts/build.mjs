import { build } from "vite";
import monkey from "vite-plugin-monkey";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { scripts, files, version } from "./release-info.mjs";

const watch = process.argv.includes("--watch");
const outDir = path.resolve("_site/dist");
fs.mkdirSync(outDir, {recursive:true});
fs.mkdirSync("_site/oauth", {recursive:true});

function buildGuide() {
  const page = fs.readFileSync("src/pages/index.html", "utf8").replace("__VERSION__", version);
  fs.writeFileSync("_site/index.html", page);
  fs.writeFileSync("_site/oauth/index.html", page);
  for (const asset of ["setup.js", "style.css"]) fs.copyFileSync("src/pages/" + asset, "_site/" + asset);
  fs.copyFileSync("src/shared/anilist/config.js", "_site/config.js");
}

function metadata(script) {
  const code = fs.readFileSync(path.join(outDir, script.outFile), "utf8");
  const header = code.match(/^\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
  if (!header) throw new Error("Missing userscript metadata in " + script.name);
  fs.writeFileSync(path.join(outDir, script.name + ".meta.js"), header[0] + "\n");
}

buildGuide();
if (watch) fs.watch("src/pages", buildGuide);
for (const script of scripts) {
  const result = await build({
    configFile:false,
    plugins:[monkey({
      entry:path.resolve(script.entry),
      userscript:script.meta,
      build:{fileName:script.outFile}
    })],
    build:{outDir, emptyOutDir:false, minify:false, watch:watch ? {} : null}
  });
  if (watch) result.on("event", event => {
    if (event.code === "END") {
      metadata(script);
      buildGuide();
    }
  });
  else metadata(script);
}
if (!watch) {
  const lines = files.map(file => {
    const hash = createHash("sha256").update(fs.readFileSync(path.join(outDir,file))).digest("hex");
    return hash + "  " + file;
  });
  fs.writeFileSync(path.join(outDir,"SHA256SUMS"),lines.join("\n") + "\n");
}
