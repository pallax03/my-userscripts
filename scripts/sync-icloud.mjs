import fs from "node:fs";
import path from "node:path";
import { scripts } from "./release-info.mjs";

if (fs.existsSync(".env")) process.loadEnvFile();
const target = process.env.SAFARI_USERSCRIPTS_ICLOUD_DIR?.trim().replace(/^~/,process.env.HOME);
if (!target || !fs.statSync(target).isDirectory()) throw new Error("Set SAFARI_USERSCRIPTS_ICLOUD_DIR to a directory");
for (const {outFile} of scripts) fs.copyFileSync(path.join("_site/dist", outFile), path.join(target,outFile));
