import { Storage } from "../../shared/storage.js";
import { cleanTitle, generateSearchCandidates, extractSeason, scoreSearchResult } from "./base.js";

import { DIRECTORY, UNITY, SATURN, exactOrigin, directoryCache, saveDirectory } from "../../shared/provider-origins.js";

async function requestText(url) {
  const origin = new URL(url).origin;
  if (origin === location.origin || typeof GM_xmlhttpRequest !== "function") {
    try {
      const response = await fetch(url, {redirect:"error", signal:AbortSignal.timeout(3500)});
      return response.ok ? response.text() : null;
    } catch { return null; }
  }
  return new Promise(resolve => GM_xmlhttpRequest({
    method:"GET", url, anonymous:true, timeout:3500,
    onload: r => resolve(r.status === 200 && exactOrigin(r.finalUrl) === origin ? r.responseText : null),
    onerror: () => resolve(null), ontimeout: () => resolve(null)
  }));
}

async function requestJson(url) {
  try { return JSON.parse(await requestText(url)); } catch { return null; }
}

export async function refreshDirectory() {
  const html = await requestText(DIRECTORY);
  if (!html) return null;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const origins = [...new Set(Array.from(doc.querySelectorAll("ol li a[href]"), a => {
    const origin = exactOrigin(a.getAttribute("href"));
    return origin && new URL(origin).hostname.replace(/^www\./,"") === a.textContent.trim().toLowerCase().replace(/^www\./,"") ? origin : null;
  }).filter(Boolean))];
  if (!origins.length) return null;
  if (origins.includes(SATURN)) origins.unshift(...origins.splice(origins.indexOf(SATURN),1));
  saveDirectory(origins);
  return origins;
}

async function getTargetBaseUrl(providerName) {
  if (providerName === "AnimeUnity") return UNITY;
  const cached = directoryCache();
  const tried = new Set();
  async function available(origins) {
    for (const origin of origins || []) {
      if (tried.has(origin)) continue;
      tried.add(origin);
      if (Array.isArray((await requestJson(origin + "/api/search?q=naruto"))?.results)) return origin;
    }
  }
  const found = await available(cached || await refreshDirectory());
  if (found) return found;
  if (cached) {
    const next = await available(await refreshDirectory());
    if (next) return next;
  }
  return DIRECTORY;
}

/**
 * Resolves the absolute AnimeSaturn URL for a given AniList media and target episode
 * @param {Object} media
 * @param {number} targetEp
 * @returns {Promise<string>}
 */
export async function resolveSaturnUrl(media, targetEp = 1, localOrigin) {
  const asBase = localOrigin || await getTargetBaseUrl("AnimeSaturn");
  if (!media?.id || asBase === DIRECTORY) return asBase;

  const pref = Storage.get("al_pref_language") || "sub";
  const isDubPref = pref === "dub";

  const rawMap = Storage.get("al_as_map");
  const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
  const cached = map[media.id];

  if (cached?.verified && /^[\w-]+$/.test(cached.slug)) {
    const mediaSeason = extractSeason(media.title?.romaji || media.title?.english || media.title?.userPreferred || "");
    const cachedSeason = cached.title ? extractSeason(cached.title) : null;
    const seasonMatches = cachedSeason === null || cachedSeason === mediaSeason;

    if (seasonMatches && (cached.dub === undefined || (cached.dub === 1) === isDubPref || cached.hasAlternativeDub === false)) {
      return `${asBase}/anime/${cached.slug}/ep-${targetEp}`;
    }
  }

  const candidates = generateSearchCandidates(media);

  for (const query of candidates) {
    try {
      const data = await requestJson(`${asBase}/api/search?q=${encodeURIComponent(query)}`);
      const results = data?.results || [];
      if (!results.length) continue;

      const scored = results
        .map((r) => ({ result: r, score: scoreSearchResult(r, media, isDubPref) }))
        .sort((a, b) => b.score - a.score);

      const best = scored[0];
      if (best && best.score >= 50 && /^\/anime\/[\w-]+\/?$/.test(best.result?.url)) {
        const chosen = best.result;
        const slug = chosen.url.replace(/^\/anime\//, "").replace(/\/$/, "");
        const isDub = chosen.title?.includes("(ITA)") || chosen.url?.includes("-ita-") ? 1 : 0;

        map[media.id] = {
          slug, verified:true,
          dub: isDub,
          hasAlternativeDub: results.length > 1,
          title: chosen.title,
          updatedAt: Date.now()
        };
        Storage.set("al_as_map", map);

        return `${asBase}/anime/${slug}/ep-${targetEp}`;
      }
    } catch (_) {}
  }

  const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || "";
  return `${asBase}/filter?key=${encodeURIComponent(cleanTitle(title))}`;
}

/**
 * Resolves the absolute AnimeUnity URL for a given AniList media and target episode
 * Uses the search and numbered episode APIs.
 * @param {Object} media
 * @param {number} targetEp
 * @returns {Promise<string>}
 */
export async function resolveUnityUrl(media, targetEp = 1) {
  const auBase = await getTargetBaseUrl("AnimeUnity");
  if (!media?.id) return auBase;

  const pref = Storage.get("al_pref_language") || "sub";
  const prefDubInt = pref === "dub" ? 1 : 0;

  const direct = async (id, slug) => {
    const data = await requestJson(auBase + "/api/anime/" + id + "/episodes?start=" + targetEp);
    const videos = data?.episodes?.find(ep => Number(ep.number) === targetEp)?.videos?.filter(v => !v.is_hidden) || [];
    const video = videos.find(v => v.language === (prefDubInt ? "ita" : "jpn")) || videos[0];
    const page = auBase + "/anime/" + id + "-" + slug;
    return Number.isSafeInteger(video?.id) ? page + "/" + video.id : page;
  };

  const rawMap = Storage.get("al_au_map");
  const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
  const cached = map[media.id];

  if (cached?.verified && Number.isSafeInteger(cached.id) && /^[\w-]+$/.test(cached.slug)) {
    if (cached.dub === undefined || cached.dub === prefDubInt || cached.hasAlternativeDub === false) {
      return direct(cached.id, cached.slug);
    }
  }

  const candidates = generateSearchCandidates(media);

  for (const query of candidates) {
    try {
      const records = (await requestJson(auBase + "/api/search?q=" + encodeURIComponent(query)))?.data;
      if (!Array.isArray(records) || !records.length) continue;

      const matches = records.filter((r) => r.anilist_id === media.id);
      let chosen = null;
      if (matches.length > 0) {
        chosen = matches.find((r) => (r.dub === 1) === (prefDubInt === 1)) || matches[0];
      } else {
        const scored = records
          .map((r) => ({ record: r, score: scoreSearchResult(r, media, prefDubInt === 1) }))
          .sort((a, b) => b.score - a.score);
        if (scored[0] && scored[0].score >= 50) {
          chosen = scored[0].record;
        }
      }

      if (Number.isSafeInteger(chosen?.id) && /^[\w-]+$/.test(chosen.slug)) {
        map[media.id] = {
          id: chosen.id, verified:true,
          slug: chosen.slug,
          dub: chosen.dub,
          hasAlternativeDub: records.length > 1,
          title: chosen.title,
          updatedAt: Date.now()
        };
        Storage.set("al_au_map", map);
        return direct(chosen.id, chosen.slug);
      }
    } catch (_) {}
  }

  const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || "";
  return `${auBase}/archivio?title=${encodeURIComponent(cleanTitle(title))}`;
}
