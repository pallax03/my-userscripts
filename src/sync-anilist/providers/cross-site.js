import { Storage } from "../../shared/storage.js";
import { generateSearchCandidates, scoreSearchResult } from "./base.js";
import { DIRECTORY, UNITY, exactOrigin, directoryCache, saveDirectory } from "../../shared/provider-origins.js";

async function requestText(url) {
  const target = new URL(url);
  const samePage = value => {
    if (exactOrigin(value) !== target.origin) return false;
    const final = new URL(value);
    return final.pathname.replace(/\/$/,"") === target.pathname.replace(/\/$/,"");
  };
  if (target.origin === location.origin || typeof GM_xmlhttpRequest !== "function") {
    try {
      const response = await fetch(url, {redirect:"error", credentials:"omit", signal:AbortSignal.timeout(3500)});
      return response.ok ? response.text() : null;
    } catch { return null; }
  }
  return new Promise(resolve => {
    try {
      GM_xmlhttpRequest({
        method:"GET", url, anonymous:true, timeout:3500,
        onload: r => resolve(r.status === 200 && samePage(r.finalUrl || r.responseURL) ? r.responseText : null),
        onerror: () => resolve(null), ontimeout: () => resolve(null), onabort: () => resolve(null)
      });
    } catch { resolve(null); }
  });
}

async function requestJson(url) {
  try { return JSON.parse(await requestText(url)); } catch { return null; }
}

const parseHtml = html => html ? new DOMParser().parseFromString(html, "text/html") : null;

let directoryRequest;
export function refreshDirectory() {
  directoryRequest ??= readDirectory().finally(() => { directoryRequest = null; });
  return directoryRequest;
}

async function readDirectory() {
  const doc = parseHtml(await requestText(DIRECTORY));
  if (!doc) return null;
  const origins = [...new Set(Array.from(doc.querySelectorAll("ol li a[href]"), a => {
    const origin = exactOrigin(a.getAttribute("href"));
    return origin && new URL(origin).hostname.replace(/^www\./,"") === a.textContent.trim().toLowerCase().replace(/^www\./,"") ? origin : null;
  }).filter(origin => origin && origin !== new URL(DIRECTORY).origin))];
  if (!origins.length) return null;
  saveDirectory(origins);
  return origins;
}

function readMap(key) {
  const map = Storage.get(key);
  return map && typeof map === "object" && !Array.isArray(map) ? map : {};
}

function linkId(doc, host) {
  for (const link of doc.querySelectorAll(`a[href^="https://${host}/anime/"]`)) {
    const id = Number(link.href.match(/\/anime\/(\d+)(?:\/|$)/)?.[1]);
    if (Number.isSafeInteger(id) && id > 0) return id;
  }
  return null;
}

function saturnMatches(doc, media) {
  const id = linkId(doc,"anilist.co");
  return id ? id === media.id : Boolean(media.idMal && linkId(doc,"myanimelist.net") === media.idMal);
}

const saturnSlug = /^[\w-]+$/;
const wantsDub = () => Storage.get("al_pref_language") === "dub";

async function findSaturnTitle(origin, media, map) {
  const matches = new Set();
  async function check(slug) {
    if (!saturnSlug.test(slug) || matches.has(slug)) return null;
    matches.add(slug);
    const url = `${origin}/anime/${slug}`;
    const doc = parseHtml(await requestText(url));
    return doc && saturnMatches(doc,media) ? {url,doc} : null;
  }
  const cached = map[media.id];
  if (cached?.verified && cached.origin === origin && cached.preference === wantsDub()) {
    const hit = await check(cached.slug);
    if (hit) return hit;
    delete map[media.id];
    Storage.set("al_as_map",map);
  }
  for (const query of generateSearchCandidates(media).slice(0,3)) {
    const {results} = await requestJson(`${origin}/api/search?q=${encodeURIComponent(query)}`) || {};
    if (!Array.isArray(results)) return null;
    const ranked = results.filter(r => /^\/anime\/[\w-]+\/?$/.test(r?.url))
      .map(r => ({slug:r.url.split("/")[2],score:scoreSearchResult(r,media,wantsDub())}))
      .sort((a,b) => b.score-a.score);
    for (const candidate of ranked.slice(0,4)) {
      const hit = await check(candidate.slug);
      if (!hit) continue;
      map[media.id] = {slug:candidate.slug,origin,verified:true,preference:wantsDub(),updatedAt:Date.now()};
      Storage.set("al_as_map",map);
      return hit;
    }
  }
  return null;
}

function episodeLink(doc, selector, base, paths) {
  for (const link of doc.querySelectorAll(selector)) {
    try {
      const url = new URL(link.getAttribute("href"),base);
      const path = url.pathname.replace(/\/$/,"");
      if (exactOrigin(url.href) === base.origin && paths.includes(path)) return url.origin + path;
    } catch { /* Skip malformed provider links. */ }
  }
  return null;
}

async function saturnPlayer({url,doc}, episode) {
  const detail = new URL(url);
  const playerPath = `${detail.pathname}/ep-${episode}`;
  const previewPath = playerPath.replace(/^\/anime\//,"/episode/");
  const entry = episodeLink(doc,'a[href*="/ep-"]',detail,[playerPath,previewPath]);
  if (!entry) return null;

  let page = parseHtml(await requestText(entry));
  if (!page) return null;
  let player = entry;
  if (new URL(entry).pathname === previewPath) {
    player = episodeLink(page,"a.ept-btn--play[href]",new URL(entry),[playerPath]);
    if (!player) return null;
    page = parseHtml(await requestText(player));
  }
  return page && episodeLink(page,"a.ep-tile.is-current[href], a.watch-ep-row.is-current[href]",new URL(player),[playerPath]);
}

export async function resolveSaturnUrl(media, episode, localOrigin) {
  if (!media?.id) return null;
  const map = readMap("al_as_map");
  let fallback = null;
  async function resolveAt(origin) {
    if (exactOrigin(origin) !== origin || origin === new URL(DIRECTORY).origin) return null;
    const hit = await findSaturnTitle(origin,media,map);
    if (!hit) return null;
    if (!episode) return hit.url;
    fallback ??= hit.url;
    return saturnPlayer(hit,episode);
  }
  if (localOrigin) {
    const local = await resolveAt(localOrigin);
    if (local) return local;
  }
  const origins = await refreshDirectory() || directoryCache() || [];
  for (const origin of origins) {
    if (origin === localOrigin) continue;
    const target = await resolveAt(origin);
    if (target) return target;
  }
  return fallback;
}

function unityProps(html) {
  try {
    return JSON.parse(parseHtml(html)?.querySelector("#app")?.dataset.page).props;
  } catch { return null; }
}

export async function resolveUnityUrl(media, episode) {
  if (!media?.id) return null;
  const map = readMap("al_au_map");
  const checked = new Set();
  async function check({id,slug}) {
    if (!Number.isSafeInteger(id) || id <= 0 || !/^[\w-]+$/.test(slug)) return null;
    const url = `${UNITY}/anime/${id}-${slug}`;
    if (checked.has(url)) return null;
    checked.add(url);
    const anime = unityProps(await requestText(url))?.anime;
    if (Number(anime?.id) !== id || (anime.anilist_id ? Number(anime.anilist_id) !== media.id :
      !media.idMal || Number(anime.mal_id) !== media.idMal)) return null;
    map[media.id] = {id,slug,verified:true,updatedAt:Date.now()};
    Storage.set("al_au_map",map);
    if (!episode) return url;
    const data = await requestJson(`${UNITY}/api/anime/${id}/episodes?start=${episode}`);
    const match = Array.isArray(data?.episodes) && data.episodes.find(record => Number(record?.number) === episode);
    const videos = Array.isArray(match?.videos) ? match.videos.filter(v => !v?.is_hidden && Number.isSafeInteger(v?.id) && v.id > 0) : [];
    const video = videos.find(v => v.language === (wantsDub() ? "ita" : "jpn")) || videos[0];
    if (!video) return url;
    const target = `${url}/${video.id}`;
    const props = unityProps(await requestText(target));
    return Number(props?.anime?.id) === id && Number(props?.episode?.number) === episode ? target : url;
  }
  if (map[media.id]?.verified) {
    const hit = await check(map[media.id]);
    if (hit) return hit;
    delete map[media.id];
    Storage.set("al_au_map",map);
  }
  for (const query of generateSearchCandidates(media).slice(0,3)) {
    const {data} = await requestJson(`${UNITY}/api/search?q=${encodeURIComponent(query)}`) || {};
    if (!Array.isArray(data)) continue;
    const ranked = data.filter(record => record && Number.isSafeInteger(record.id))
      .map(record => ({record,score:scoreSearchResult({...record,episodes:record.total_episodes},media,wantsDub())}))
      .sort((a,b) => b.score-a.score);
    for (const {record} of ranked.slice(0,4)) {
      const hit = await check(record);
      if (hit) return hit;
    }
  }
  return null;
}
