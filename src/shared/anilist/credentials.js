import { TOKEN, CLIENT } from "./config.js";

let safariToken = null;
const modern = () => typeof GM_getValue !== "function" && typeof GM !== "undefined" && typeof GM.getValue === "function";

export async function readCredential(key, fallback = null) {
  if (modern()) return GM.getValue(key, fallback);
  return typeof GM_getValue === "function" ? GM_getValue(key, fallback) ?? fallback : fallback;
}

export async function writeCredential(key, value) {
  if (modern()) await GM.setValue(key, value);
  else GM_setValue(key, value);
  if (key === TOKEN && modern()) safariToken = value;
}

export async function clearCredential(key) {
  if (key === TOKEN) safariToken = null;
  if (modern()) await GM.deleteValue(key);
  else if (typeof GM_deleteValue === "function") GM_deleteValue(key);
}

export async function refreshCredentials() {
  if (modern()) safariToken = await readCredential(TOKEN);
}

export function cachedSafariToken() {
  return safariToken;
}

export async function configuredClient() {
  const personal = typeof __SAFARI_CLIENT_ID__ === "string" ? __SAFARI_CLIENT_ID__ : "";
  return personal || await readCredential(CLIENT, "");
}
