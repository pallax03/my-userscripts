import { execFileSync } from "node:child_process";

const engines = process.env.PW_ENGINE ? [process.env.PW_ENGINE] : ["chrome", "webkit"];
for (const engine of engines) {
  if (!["chrome","webkit"].includes(engine)) throw new Error("Unknown browser " + engine);
  for (const suite of ["setup", "hermetic"]) {
    console.log("Running " + suite + " on " + engine);
    execFileSync(process.execPath, ["scripts/e2e-" + suite + ".mjs"], {
      env:{...process.env,PW_ENGINE:engine}, stdio:"inherit"
    });
  }
}
