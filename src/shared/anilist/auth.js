import { SITE, CALLBACK, CLIENT, PENDING, TOKEN, validAttempt, validClient } from "./config.js";
import { readCredential, writeCredential, clearCredential, refreshCredentials, configuredClient } from "./credentials.js";
import { showToast } from "../toast.js";

export const getTodayDate = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
};

export async function migrateAuth() {
  // Older releases mirrored a shared application's token into each site's storage.
  try { localStorage.removeItem(TOKEN); } catch { /* Storage can be disabled. */ }
  if (!validClient(await readCredential(CLIENT))) await clearCredential(TOKEN);
  await refreshCredentials();
}

// Each installed userscript has its own GM storage. Only the exact setup and
// callback pages may coordinate a single authorization across those stores.
export function setupPage(script) {
  if (location.origin !== new URL(SITE).origin) return false;
  const path = location.origin + location.pathname;
  if (window.top !== window || ![SITE, CALLBACK].includes(path)) return true;

  async function report(status, state) {
    const id = await configuredClient();
    const connected = !!await readCredential(TOKEN);
    document.dispatchEvent(new CustomEvent("al:status", {detail:JSON.stringify({script, status, id, connected, state})}));
  }

  function listen(command, handler) {
    document.addEventListener("al:" + command, event => {
      Promise.resolve().then(() => handler(event)).catch(() => report("error"));
    });
  }

  listen("discover", () => report("ready"));
  if (path === SITE) {
    listen("reset", async () => {
      for (const key of [TOKEN, CLIENT, PENDING]) await clearCredential(key);
      await report("reset");
    });
    listen("begin", async event => {
      const attempt = JSON.parse(event.detail);
      if (!validAttempt(attempt, attempt?.state)) return;
      await writeCredential(PENDING, event.detail);
      if (await readCredential(PENDING) === event.detail) await report("pending", attempt.state);
    });
  } else {
    let saving = false;
    listen("complete", async event => {
      if (saving) return;
      saving = true;
      try {
        const {state, token} = JSON.parse(event.detail);
        const pending = JSON.parse(await readCredential(PENDING, "null"));
        if (!validAttempt(pending, state) || typeof token !== "string" || !token) return;
        await clearCredential(PENDING);
        await clearCredential(TOKEN);
        await writeCredential(CLIENT, pending.id);
        await writeCredential(TOKEN, token);
        if (await readCredential(CLIENT) === pending.id && await readCredential(TOKEN) === token) await report("saved", state);
      } finally {
        saving = false;
      }
    });
  }
  report("ready").catch(() => {});
  return true;
}

export function openTokenModal(onTokenSaved) {
  const popup = window.open("about:blank", "_blank");
  if (popup) popup.opener = null;
  connect().catch(() => {
    popup?.close();
    showToast("Unable to connect AniList", true);
  });

  async function connect() {
    const client = await configuredClient();
    const destination = validClient(client) ? SITE + "?connect=1" : SITE;
    if (!popup) {
      location.assign(destination);
      return;
    }
    const previous = await readCredential(TOKEN);
    popup.location.replace(destination);
    const deadline = Date.now() + 600000;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 750));
      const token = await readCredential(TOKEN);
      if (token && token !== previous) {
        await refreshCredentials();
        onTokenSaved?.();
        return;
      }
      if (popup.closed) break;
    }
    showToast("Connection cancelled. Try again.", true);
  }
}
