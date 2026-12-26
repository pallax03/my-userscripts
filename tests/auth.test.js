import { it } from "node:test";
import assert from "node:assert/strict";
import { validAttempt, validClient } from "../src/shared/anilist/config.js";
import { migrateAuth } from "../src/shared/anilist/auth.js";
import { Storage } from "../src/shared/storage.js";

it("requires a numeric client and a matching, unexpired attempt", () => {
  for (const id of ["", "0", "012", "1.5", "1e2", "123&state=x", null]) assert.equal(validClient(id),false);
  const state = "a".repeat(36);
  const attempt = {id:"123", state, time:100};
  assert.ok(validAttempt(attempt,state,101));
  assert.equal(validAttempt(attempt,state,600100),false);
  assert.equal(validAttempt(attempt,"b".repeat(36),101),false);
  assert.equal(validAttempt(attempt,state,99),false);
});

it("migrates only legacy credentials and never mirrors a new token to the page", async () => {
  const gm = new Map([["anilist_token","legacy"],["al_resume_21","resume"]]);
  const page = new Map(gm);
  globalThis.GM_getValue = k => gm.get(k);
  globalThis.GM_setValue = (k,v) => gm.set(k,v);
  globalThis.GM_deleteValue = k => gm.delete(k);
  globalThis.localStorage = {getItem:k => page.get(k),setItem:(k,v) => page.set(k,v),removeItem:k => page.delete(k)};
  try {
    await migrateAuth();
    assert.equal(Storage.get("anilist_token"),null);
    assert.equal(Storage.get("al_resume_21"),"resume");
    gm.set("al_personal_client","123");
    Storage.set("anilist_token","personal");
    assert.equal(page.has("anilist_token"),false);
    await migrateAuth();
    assert.equal(Storage.get("anilist_token"),"personal");
  } finally {
    for (const name of ["GM_getValue","GM_setValue","GM_deleteValue","localStorage"]) delete globalThis[name];
  }
});

it("loads an existing Safari token using only the async userscript API", async () => {
  const {clearCredential, configuredClient, writeCredential} = await import("../src/shared/anilist/credentials.js");
  const values = new Map([["anilist_token","retained"],["al_personal_client","123456"]]);
  globalThis.GM = {
    getValue: async (key, fallback) => values.get(key) ?? fallback,
    setValue: async (key, value) => values.set(key, value),
    deleteValue: async key => values.delete(key)
  };
  try {
    await migrateAuth();
    assert.equal(await configuredClient(),"123456");
    assert.equal(Storage.get("anilist_token"),"retained");
    await writeCredential("anilist_token","renewed");
    assert.equal(Storage.get("anilist_token"),"renewed");
    assert.equal(values.get("anilist_token"),"renewed");
    await clearCredential("anilist_token");
    assert.equal(Storage.get("anilist_token"),null);
    assert.equal(await configuredClient(),"123456");
  } finally { delete globalThis.GM; }
});
