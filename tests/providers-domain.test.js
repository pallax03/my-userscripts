import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectProviderName } from "../src/sync-anilist/providers/index.js";
import { UNITY, SATURN, trustedProvider, saveDirectory } from "../src/shared/provider-origins.js";

describe("providers/index detectProviderName", () => {
  it("matches AnimeUnity across TLDs and subdomains", () => {
    for (const host of [
      "animeunity.cx",
      "www.animeunity.cx",
      "animeunity.to",
      "www.animeunity.to",
      "animeunity.cc",
      "animeunity.so",
      "animeunity.net",
      "sub.animeunity.co",
      "ANIMEUNITY.TV"
    ]) {
      assert.equal(detectProviderName(host), "AnimeUnity", `Expected AnimeUnity for ${host}`);
    }
  });

  it("matches AnimeSaturn and SaturnCDN across TLDs and subdomains", () => {
    for (const host of [
      "animesaturn.cx",
      "www.animesaturn.cx",
      "animesaturn.to",
      "animesaturn.cc",
      "animesaturn.so",
      "www.animesaturn.net",
      "sub.animesaturn.me",
      "play.saturncdn.net",
      "saturncdn.cx"
    ]) {
      assert.equal(detectProviderName(host), "AnimeSaturn", `Expected AnimeSaturn for ${host}`);
    }
  });

  it("returns null for unrelated, lookalike, or empty hostnames", () => {
    for (const host of [
      "",
      null,
      undefined,
      "anilist.co",
      "example.com",
      "notanimeunity.cx",
      "fake-animesaturn.net"
    ]) {
      assert.equal(detectProviderName(host), null, `Expected null for ${String(host)}`);
    }
  });
});

it("trusts pinned Unity and only published Saturn origins after a rotation", () => {
  assert.equal(trustedProvider(UNITY), "AnimeUnity");
  assert.equal(trustedProvider(SATURN), "AnimeSaturn");
  saveDirectory(["https://www.animemars.org"]);
  assert.equal(trustedProvider("https://www.animemars.org"), "AnimeSaturn");
  for (const origin of [SATURN,"https://animeunity.cx","https://animeunity.cv.example.org"]) {
    assert.equal(trustedProvider(origin), null);
  }
});

it("falls back to the directory when a cached host redirects to a clone and refresh fails", async () => {
  const {resolveSaturnUrl} = await import("../src/sync-anilist/providers/cross-site.js");
  const requests = [];
  globalThis.location = new URL(UNITY);
  globalThis.GM_xmlhttpRequest = ({url,onload,onerror}) => {
    requests.push(url);
    if (url.includes("/api/search")) {
      onload({status:200, finalUrl:"https://animesaturn.fake/api/search", responseText:'{"results":[]}'});
    } else onerror();
  };
  try {
    saveDirectory(["https://www.animesaturn.cc"]);
    assert.equal(await resolveSaturnUrl({id:21},6), "https://www.animesaturn.me/");
    assert.deepEqual(requests,["https://www.animesaturn.cc/api/search?q=naruto","https://www.animesaturn.me/"]);
  } finally {
    delete globalThis.location;
    delete globalThis.GM_xmlhttpRequest;
  }
});
