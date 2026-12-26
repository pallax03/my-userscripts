import { SITE, CALLBACK, CLIENT, PENDING, TOKEN, validAttempt, validClient } from "./config.js";
import { showToast } from "../toast.js";

export const getTodayDate = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
};

export function migrateAuth() {
  // Older releases mirrored a shared application's token into each site's storage.
  try { localStorage.removeItem(TOKEN); } catch { /* Storage can be disabled. */ }
  if (!validClient(GM_getValue(CLIENT))) GM_deleteValue(TOKEN);
}

// Each installed userscript has its own GM storage. Only the exact setup and
// callback pages may coordinate a single authorization across those stores.
export function setupPage(script) {
  if (location.origin !== new URL(SITE).origin) return false;
  const path = location.origin + location.pathname;
  if (window.top !== window || ![SITE, CALLBACK].includes(path)) return true;

  function report(status) {
    document.dispatchEvent(new CustomEvent("al:status", {detail:JSON.stringify({
      script, status, id:GM_getValue(CLIENT, ""), connected:!!GM_getValue(TOKEN)
    })}));
  }

  document.addEventListener("al:discover", () => report("ready"));
  if (path === SITE) {
    document.addEventListener("al:reset", () => {
      for (const key of [TOKEN, CLIENT, PENDING]) GM_deleteValue(key);
      report("reset");
    });
    document.addEventListener("al:begin", event => {
      const attempt = JSON.parse(event.detail);
      if (!validAttempt(attempt, attempt.state)) return;
      GM_setValue(PENDING, event.detail);
      if (GM_getValue(PENDING) === event.detail) report("pending");
    });
  } else {
    document.addEventListener("al:complete", event => {
      const {state, token} = JSON.parse(event.detail);
      const pending = JSON.parse(GM_getValue(PENDING, "null"));
      if (!validAttempt(pending, state) || typeof token !== "string" || !token) return;
      GM_deleteValue(PENDING);
      GM_deleteValue(TOKEN);
      GM_setValue(CLIENT, pending.id);
      GM_setValue(TOKEN, token);
      if (GM_getValue(CLIENT) === pending.id && GM_getValue(TOKEN) === token) report("saved");
    });
  }
  report("ready");
  return true;
}

export function openTokenModal(onTokenSaved) {
  const destination = validClient(GM_getValue(CLIENT)) ? SITE + "?connect=1" : SITE;
  const popup = window.open(destination, "_blank");
  if (!popup) {
    location.assign(destination);
    return;
  }
  popup.opener = null;
  const deadline = Date.now() + 600000;
  const timer = setInterval(() => {
    const connected = GM_getValue(TOKEN);
    if (!connected && !popup.closed && Date.now() < deadline) return;
    clearInterval(timer);
    if (connected) onTokenSaved?.();
    else showToast("Connection cancelled. Try again.", true);
  }, 750);
}
