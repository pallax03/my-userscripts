// ==UserScript==
// @name         AniList Streaming Sync
// @namespace    https://github.com/pallax03/my-userscripts
// @version      2.1.0.0
// @author       Alex Mazzoni
// @description  Automatically sync watched AnimeUnity and AnimeSaturn episodes to AniList and skip opening sequences with AniSkip
// @license      MIT
// @source       https://github.com/pallax03/my-userscripts.git
// @downloadURL  https://pallax03.github.io/my-userscripts/dist/sync-anilist.user.js
// @updateURL    https://pallax03.github.io/my-userscripts/dist/sync-anilist.meta.js
// @include      *://*.animeunity.*/*
// @include      *://animeunity.*/*
// @include      *://*.animesaturn.*/*
// @include      *://animesaturn.*/*
// @include      *://*.saturncdn.*/*
// @include      *://play.saturncdn.*/*
// @include      *://*.vixcloud.*/*
// @include      *://vixcloud.*/*
// @include      *://*.vixcloud2.*/*
// @include      *://vixcloud2.*/*
// @include      /^https?:\/\/(?:[a-z0-9-]+\.)?animeunity\.[a-z]{2,}\/.*$/
// @include      /^https?:\/\/(?:[a-z0-9-]+\.)?animesaturn\.[a-z]{2,}\/.*$/
// @include      /^https?:\/\/(?:[a-z0-9-]+\.)?saturncdn\.[a-z]{2,}\/.*$/
// @include      /^https?:\/\/(?:[a-z0-9-]+\.)?vixcloud[0-9]?\.[a-z]{2,}\/.*$/
// @include      /^https?:\/\/[^/]+\/embed\/\d+\?.*token=/
// @match        https://pallax03.github.io/my-userscripts/*
// @match        https://animeunity.cv/*
// @match        https://www.animemars.org/*
// @match        *://*.animeunity.to/*
// @match        *://animeunity.to/*
// @match        *://*.animeunity.so/*
// @match        *://animeunity.so/*
// @match        *://*.animeunity.tv/*
// @match        *://animeunity.tv/*
// @match        *://*.animeunity.co/*
// @match        *://animeunity.co/*
// @match        *://*.animeunity.cc/*
// @match        *://animeunity.cc/*
// @match        *://*.animeunity.fun/*
// @match        *://animeunity.fun/*
// @match        *://*.animeunity.cx/*
// @match        *://animeunity.cx/*
// @match        *://*.animesaturn.net/*
// @match        *://animesaturn.net/*
// @match        *://*.animesaturn.cx/*
// @match        *://animesaturn.cx/*
// @match        *://*.animesaturn.cc/*
// @match        *://animesaturn.cc/*
// @match        *://*.animesaturn.in/*
// @match        *://animesaturn.in/*
// @match        *://*.animesaturn.me/*
// @match        *://animesaturn.me/*
// @match        *://*.animesaturn.to/*
// @match        *://animesaturn.to/*
// @match        *://*.saturncdn.net/*
// @match        *://play.saturncdn.net/*
// @match        *://*.vixcloud.cc/*
// @match        *://vixcloud.cc/*
// @match        *://*.vixcloud.co/*
// @match        *://vixcloud.co/*
// @match        *://*.vixcloud.to/*
// @match        *://vixcloud.to/*
// @match        *://*.vixcloud.net/*
// @match        *://vixcloud.net/*
// @match        *://*.vixcloud.org/*
// @match        *://vixcloud.org/*
// @match        *://*.vixcloud.video/*
// @match        *://vixcloud.video/*
// @match        *://*.vixcloud2.cc/*
// @match        *://vixcloud2.cc/*
// @match        *://*.vixcloud2.co/*
// @match        *://vixcloud2.co/*
// @match        *://*.vixcloud2.to/*
// @match        *://vixcloud2.to/*
// @match        *://*.vixcloud2.net/*
// @match        *://vixcloud2.net/*
// @connect      graphql.anilist.co
// @connect      anilist.co
// @connect      api.aniskip.com
// @connect      animesaturn.net
// @connect      saturncdn.net
// @connect      animeunity.to
// @connect      animeunity.so
// @connect      animeunity.tv
// @connect      animeunity.co
// @connect      animeunity.cc
// @connect      animeunity.fun
// @connect      animeunity.cx
// @connect      animeunity.cv
// @connect      animesaturn.me
// @connect      animesaturn.cx
// @connect      animesaturn.cc
// @connect      animesaturn.com
// @connect      animemars.org
// @grant        GM_addStyle
// @grant        GM_deleteValue
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(function() {
	"use strict";
	var s = new Set();
	var _css = async (t) => {
		if (s.has(t)) return;
		s.add(t);
		((c) => {
			if (typeof GM_addStyle === "function") GM_addStyle(c);
			else (document.head || document.documentElement).appendChild(document.createElement("style")).append(c);
		})(t);
	};
	var Storage = {
		get: (k) => {
			let raw = null;
			try {
				if (typeof GM_getValue === "function") {
					const val = GM_getValue(k);
					if (val !== void 0 && val !== null) {
						if (typeof val === "object") return val;
						raw = val;
					}
				}
			} catch (_) {}
			if (k === "anilist_token") return raw;
			if (raw === null) try {
				raw = localStorage.getItem(k);
			} catch (_) {
				return null;
			}
			if (raw === null || raw === void 0) return null;
			if (typeof raw === "string") {
				if (raw === "[object Object]") return null;
				try {
					return JSON.parse(raw);
				} catch (_) {
					return raw;
				}
			}
			return raw;
		},
		set: (k, v) => {
			const strVal = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v);
			try {
				if (typeof GM_setValue === "function") GM_setValue(k, strVal);
			} catch (_) {}
			if (k === "anilist_token") return;
			try {
				localStorage.setItem(k, strVal);
			} catch (_) {}
		},
		del: (k) => {
			try {
				if (typeof GM_deleteValue === "function") GM_deleteValue(k);
			} catch (_) {}
			try {
				localStorage.removeItem(k);
			} catch (_) {}
		},
		remove: (k) => Storage.del(k)
	};
	function cleanTitle(title) {
		if (!title) return "";
		return title.replace(/\s*\((ITA|SUB|SUB ITA|DUB|ITA SUB|OVA|TV)\)/gi, "").replace(/\s+(ITA|SUB|DUB)$/gi, "").replace(/\[[^\]]+\]/g, "").trim();
	}
	function extractSeason(title) {
		if (!title) return 1;
		const t = title.toLowerCase();
		const seasonMatch = t.match(/\b(?:season|stagione)\s*(\d+)\b/i) || t.match(/\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
		if (seasonMatch) return parseInt(seasonMatch[1], 10);
		if (/\b(?:second\s+season|2nd\s+season)\b/i.test(t)) return 2;
		if (/\b(?:third\s+season|3rd\s+season)\b/i.test(t)) return 3;
		if (/\b(?:fourth\s+season|4th\s+season)\b/i.test(t)) return 4;
		if (/\b(?:final\s+season)\b/i.test(t)) return 4;
		if (/\bii\b/i.test(t)) return 2;
		if (/\biii\b/i.test(t)) return 3;
		if (/\biv\b/i.test(t)) return 4;
		const seasonBeforePart = t.match(/\b(\d+)\s+(?:part|parte)\s+\d+\b/i);
		if (seasonBeforePart) return parseInt(seasonBeforePart[1], 10);
		const partMatch = t.match(/\b(?:part|parte)\s*(\d+)\b/i);
		if (partMatch) return parseInt(partMatch[1], 10);
		const trailingMatch = t.replace(/\s*\((?:ita|sub|dub|sub ita)\)/gi, "").trim().match(/(?:^|\s+)(\d+)$/);
		if (trailingMatch) {
			const n = parseInt(trailingMatch[1], 10);
			if (n > 0 && n <= 20) return n;
		}
		return 1;
	}
	function scoreSearchResult(result, media, isDubPref = false) {
		if (!result || !media) return -999;
		let score = 0;
		const rTitle = result.title || result.title_eng || "";
		const rUrl = result.url || result.slug || "";
		const isDub = result.dub === 1 || rTitle.includes("(ITA)") || rUrl.includes("-ita-") || rUrl.endsWith("-ita");
		if (isDubPref) {
			if (isDub) score += 30;
			else score -= 20;
		} else if (!isDub) score += 30;
		else score -= 20;
		let anilistId = result.anilist_id;
		if (!anilistId && result.poster) {
			const m = String(result.poster).match(/\/bx?(\d+)[-_.]/i);
			if (m && m[1]) anilistId = parseInt(m[1], 10);
		}
		if (anilistId && Number(anilistId) !== Number(media.id)) return -999;
		const normalize = (value) => cleanTitle(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
		if (!anilistId && !Object.values(media.title || {}).some((title) => title && normalize(title) === normalize(rTitle))) return -999;
		if (anilistId && Number(anilistId) === Number(media.id)) score += 200;
		const mediaTitle = media.title?.romaji || media.title?.english || media.title?.userPreferred || "";
		if (extractSeason(mediaTitle) === extractSeason(rTitle)) score += 100;
		else score -= 100;
		const lowMedia = mediaTitle.toLowerCase();
		const lowRes = rTitle.toLowerCase();
		for (const sub of [
			"steel ball run",
			"stone ocean",
			"vento aureo",
			"diamond is unbreakable",
			"stardust crusaders",
			"phantom blood",
			"battle tendency"
		]) if (lowMedia.includes(sub) !== lowRes.includes(sub)) score -= 150;
		for (const word of [
			"quest",
			"picture drama",
			"recap",
			"special",
			"drama cd"
		]) if (lowRes.includes(word) && !lowMedia.includes(word)) score -= 100;
		const rEps = parseInt(result.episodes || result.episodes_count, 10);
		if (media.episodes && !isNaN(rEps) && rEps > 0) {
			if (rEps === media.episodes) score += 35;
			else if (Math.abs(rEps - media.episodes) <= 2) score += 15;
		}
		const targetYear = media.seasonYear || media.startDate?.year;
		const rYear = parseInt(result.year || result.date, 10);
		if (targetYear && !isNaN(rYear) && rYear > 0) {
			if (rYear === targetYear) score += 25;
			else if (Math.abs(rYear - targetYear) <= 1) score += 10;
		}
		const rType = (result.type || "").toUpperCase();
		if (media.format && rType) {
			if (media.format === rType) score += 20;
			else if (media.format === "TV" && (rType === "OVA" || rType === "MOVIE" || rType === "SPECIAL")) score -= 50;
		}
		return score;
	}
	function generateSearchCandidates(media) {
		if (!media) return [];
		const candidates = [];
		const priorityCandidates = [];
		const rom = media.title?.romaji;
		const eng = media.title?.english;
		const pref = media.title?.userPreferred;
		for (const raw of [
			rom,
			eng,
			pref
		]) {
			if (!raw) continue;
			const clean = cleanTitle(raw);
			if (raw.includes(":") || raw.includes(" - ") || raw.includes(" – ")) {
				const parts = raw.split(/[:–-]+/).map((p) => cleanTitle(p.trim())).filter((p) => p && p.length >= 3);
				for (const part of parts) {
					if (/^(?:\d+(?:st|nd|rd|th)?|[ivx]+)?\s*(?:&|and)?\s*(?:\d+(?:st|nd|rd|th)?|[ivx]+)?\s*(?:stage|part|cour|season)$/i.test(part)) continue;
					if (/^(?:stage|part|cour|season)\s*\d+$/i.test(part)) continue;
					if (/^(?:jojo no kimyou na bouken|jojo's bizarre adventure)$/i.test(part)) candidates.push(part);
					else priorityCandidates.push(part);
				}
			}
			if (clean && clean.length >= 3) candidates.push(clean);
			const season = extractSeason(raw);
			if (season > 1) {
				const baseName = clean.replace(/\b(?:second|third|fourth|\d+(?:st|nd|rd|th)?)\s+season\b/gi, "").replace(/\s+part\s+\d+/gi, "").trim();
				if (baseName && baseName.length >= 3) candidates.push(`${baseName} ${season}`);
			}
			const noSeason = clean.split(/\b(?:\d+th|1st|2nd|3rd|\d+)\s+season\b/i)[0].trim();
			if (noSeason && noSeason.length >= 3) candidates.push(noSeason);
			const words = clean.split(/\s+/).slice(0, 3).join(" ").trim();
			if (words.length >= 3) candidates.push(words);
		}
		const all = [...priorityCandidates, ...candidates];
		return [...new Set(all.filter((c) => c && c.length >= 3))];
	}
	var BaseProvider = class {
		constructor(name) {
			this.name = name;
		}
		isHome() {
			return false;
		}
		isAnimePage() {
			return false;
		}
		isWatchPage() {
			return false;
		}
		getAnimeInfo() {
			return {
				title: null,
				romajiTitle: null,
				anilistId: null,
				malId: null,
				currentEp: null,
				totalEp: null
			};
		}
		getShelfAnchor() {
			return null;
		}
		rememberMedia() {}
		highlightEpisodes() {}
		getActiveEpisode() {
			return null;
		}
		async resolveTargetUrl() {
			return null;
		}
	};
	var UNITY = "https://animeunity.cv";
	var SATURN = "https://www.animesaturn.net";
	var DIRECTORY = "https://www.animesaturn.me/";
	var key = "al_saturn_directory_v1";
	function exactOrigin(value) {
		try {
			const url = new URL(value);
			if (url.protocol === "https:" && !url.username && !url.password && !url.port && /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname)) return url.origin;
		} catch {}
		return null;
	}
	var session;
	function readDirectory() {
		let data = session;
		try {
			data = JSON.parse(GM_getValue(key, "null")) || session;
		} catch {}
		return data;
	}
	function directoryCache() {
		const data = readDirectory();
		return data?.time > Date.now() - 864e5 && Array.isArray(data.origins) ? data.origins : null;
	}
	function saveDirectory(origins) {
		session = {
			time: Date.now(),
			origins
		};
		try {
			GM_setValue(key, JSON.stringify(session));
		} catch {}
	}
	function trustedProvider(origin) {
		if (origin === "https://animeunity.cv") return "AnimeUnity";
		return (directoryCache() || (readDirectory() ? [] : ["https://www.animesaturn.net"])).includes(origin) ? "AnimeSaturn" : null;
	}
	async function requestText(url) {
		const origin = new URL(url).origin;
		if (origin === location.origin || typeof GM_xmlhttpRequest !== "function") try {
			const response = await fetch(url, {
				redirect: "error",
				signal: AbortSignal.timeout(3500)
			});
			return response.ok ? response.text() : null;
		} catch {
			return null;
		}
		return new Promise((resolve) => GM_xmlhttpRequest({
			method: "GET",
			url,
			anonymous: true,
			timeout: 3500,
			onload: (r) => resolve(r.status === 200 && exactOrigin(r.finalUrl) === origin ? r.responseText : null),
			onerror: () => resolve(null),
			ontimeout: () => resolve(null)
		}));
	}
	async function requestJson(url) {
		try {
			return JSON.parse(await requestText(url));
		} catch {
			return null;
		}
	}
	async function refreshDirectory() {
		const html = await requestText(DIRECTORY);
		if (!html) return null;
		const doc = new DOMParser().parseFromString(html, "text/html");
		const origins = [...new Set(Array.from(doc.querySelectorAll("ol li a[href]"), (a) => {
			const origin = exactOrigin(a.getAttribute("href"));
			return origin && new URL(origin).hostname.replace(/^www\./, "") === a.textContent.trim().toLowerCase().replace(/^www\./, "") ? origin : null;
		}).filter(Boolean))];
		if (!origins.length) return null;
		if (origins.includes("https://www.animesaturn.net")) origins.unshift(...origins.splice(origins.indexOf(SATURN), 1));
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
	async function resolveSaturnUrl(media, targetEp = 1, localOrigin) {
		const asBase = localOrigin || await getTargetBaseUrl("AnimeSaturn");
		if (!media?.id || asBase === "https://www.animesaturn.me/") return asBase;
		const isDubPref = (Storage.get("al_pref_language") || "sub") === "dub";
		const rawMap = Storage.get("al_as_map");
		const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
		const cached = map[media.id];
		if (cached?.verified && /^[\w-]+$/.test(cached.slug)) {
			const mediaSeason = extractSeason(media.title?.romaji || media.title?.english || media.title?.userPreferred || "");
			const cachedSeason = cached.title ? extractSeason(cached.title) : null;
			if ((cachedSeason === null || cachedSeason === mediaSeason) && (cached.dub === void 0 || cached.dub === 1 === isDubPref || cached.hasAlternativeDub === false)) return `${asBase}/anime/${cached.slug}/ep-${targetEp}`;
		}
		const candidates = generateSearchCandidates(media);
		for (const query of candidates) try {
			const results = (await requestJson(`${asBase}/api/search?q=${encodeURIComponent(query)}`))?.results || [];
			if (!results.length) continue;
			const best = results.map((r) => ({
				result: r,
				score: scoreSearchResult(r, media, isDubPref)
			})).sort((a, b) => b.score - a.score)[0];
			if (best && best.score >= 50 && /^\/anime\/[\w-]+\/?$/.test(best.result?.url)) {
				const chosen = best.result;
				const slug = chosen.url.replace(/^\/anime\//, "").replace(/\/$/, "");
				const isDub = chosen.title?.includes("(ITA)") || chosen.url?.includes("-ita-") ? 1 : 0;
				map[media.id] = {
					slug,
					verified: true,
					dub: isDub,
					hasAlternativeDub: results.length > 1,
					title: chosen.title,
					updatedAt: Date.now()
				};
				Storage.set("al_as_map", map);
				return `${asBase}/anime/${slug}/ep-${targetEp}`;
			}
		} catch (_) {}
		const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || "";
		return `${asBase}/filter?key=${encodeURIComponent(cleanTitle(title))}`;
	}
	async function resolveUnityUrl(media, targetEp = 1) {
		const auBase = await getTargetBaseUrl("AnimeUnity");
		if (!media?.id) return auBase;
		const prefDubInt = (Storage.get("al_pref_language") || "sub") === "dub" ? 1 : 0;
		const direct = async (id, slug) => {
			const videos = (await requestJson(auBase + "/api/anime/" + id + "/episodes?start=" + targetEp))?.episodes?.find((ep) => Number(ep.number) === targetEp)?.videos?.filter((v) => !v.is_hidden) || [];
			const video = videos.find((v) => v.language === (prefDubInt ? "ita" : "jpn")) || videos[0];
			const page = auBase + "/anime/" + id + "-" + slug;
			return Number.isSafeInteger(video?.id) ? page + "/" + video.id : page;
		};
		const rawMap = Storage.get("al_au_map");
		const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
		const cached = map[media.id];
		if (cached?.verified && Number.isSafeInteger(cached.id) && /^[\w-]+$/.test(cached.slug)) {
			if (cached.dub === void 0 || cached.dub === prefDubInt || cached.hasAlternativeDub === false) return direct(cached.id, cached.slug);
		}
		const candidates = generateSearchCandidates(media);
		for (const query of candidates) try {
			const records = (await requestJson(auBase + "/api/search?q=" + encodeURIComponent(query)))?.data;
			if (!Array.isArray(records) || !records.length) continue;
			const matches = records.filter((r) => r.anilist_id === media.id);
			let chosen = null;
			if (matches.length > 0) chosen = matches.find((r) => r.dub === 1 === (prefDubInt === 1)) || matches[0];
			else {
				const scored = records.map((r) => ({
					record: r,
					score: scoreSearchResult(r, media, prefDubInt === 1)
				})).sort((a, b) => b.score - a.score);
				if (scored[0] && scored[0].score >= 50) chosen = scored[0].record;
			}
			if (Number.isSafeInteger(chosen?.id) && /^[\w-]+$/.test(chosen.slug)) {
				map[media.id] = {
					id: chosen.id,
					verified: true,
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
		const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || "";
		return `${auBase}/archivio?title=${encodeURIComponent(cleanTitle(title))}`;
	}
	var AUDIO = {
		dub: "ita",
		sub: "jpn"
	};
	function getPage() {
		const live = typeof history !== "undefined" ? history.state?.page : null;
		if (live?.props) return live;
		try {
			const raw = typeof document !== "undefined" ? document.querySelector("#app")?.dataset?.page : null;
			return raw ? JSON.parse(raw) : null;
		} catch (_) {
			return null;
		}
	}
	function getAnimeMetadata(page = getPage()) {
		const a = page?.props?.anime;
		if (a) return {
			animeId: a.id,
			slug: a.slug,
			malId: a.mal_id || null,
			anilistId: a.anilist_id || null,
			title: a.title
		};
		if (typeof document === "undefined") return {
			malId: null,
			anilistId: null,
			title: null
		};
		const link = (host) => document.querySelector(`a[href*="${host}/anime/"]`)?.href.match(/anime\/(\d+)/)?.[1];
		return {
			malId: +link("myanimelist.net") || null,
			anilistId: +link("anilist.co") || null,
			title: document.querySelector("h1")?.innerText?.trim() || null
		};
	}
	function getCurrentEpisode(page = getPage(), pathname = typeof location !== "undefined" ? location.pathname : "") {
		const match = pathname.match(/\/anime\/\d+[^/]*\/(\d+)/);
		const hasPlayer = typeof document !== "undefined" && Boolean(document.querySelector("iframe[src*='vixcloud'], iframe[src*='embed']"));
		if (!match && !hasPlayer) return 0;
		if (match) {
			const videoId = parseInt(match[1], 10);
			const episodes = page?.props?.loadedEpisodes?.episodes || [];
			for (const ep of episodes) if (ep.videos?.some((v) => v.id === videoId)) {
				const found = parseInt(ep.number, 10);
				if (found > 0) return found;
			}
		}
		const epNum = parseInt(page?.props?.episode?.number, 10);
		if (epNum > 0) return epNum;
		return 0;
	}
	function getTotalEpisodes(page = getPage()) {
		return page?.props?.loadedEpisodes?.total || page?.props?.anime?.episodes_count || null;
	}
	var getJson = async (url) => {
		const res = await fetch(url, { headers: { Accept: "application/json" } });
		return res.ok ? res.json() : null;
	};
	async function fetchAnilistId({ id, slug }) {
		try {
			const html = await (await fetch(`/anime/${id}-${slug}`)).text();
			const page = new DOMParser().parseFromString(html, "text/html").querySelector("#app")?.dataset.page;
			return JSON.parse(page).props.anime.anilist_id;
		} catch (_) {
			return null;
		}
	}
	var loadMap = () => {
		if (Storage.get("al_au_ver") !== 2) {
			Storage.del("al_au_map");
			Storage.set("al_au_ver", 2);
		}
		const raw = Storage.get("al_au_map");
		return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
	};
	async function resolveAnimeUnityAnime(media) {
		if (!media?.id) return null;
		const map = loadMap();
		if (map[media.id]?.verified && map[media.id]?.id) return map[media.id];
		for (const query of generateSearchCandidates(media)) {
			const ranked = ((await getJson(`/api/search?q=${encodeURIComponent(query)}`).catch(() => null))?.data || []).map((r) => ({
				r,
				score: scoreSearchResult({
					...r,
					episodes: r.total_episodes
				}, media)
			})).sort((a, b) => b.score - a.score);
			let chosen = null;
			for (const { r } of ranked.slice(0, 4)) {
				const pm = String(r.images?.poster || "").match(/\/bx?(\d+)[-_.]/i);
				if (pm && parseInt(pm[1], 10) === media.id) {
					chosen = r;
					break;
				}
				if (await fetchAnilistId(r) === media.id) {
					chosen = r;
					break;
				}
			}
			if (!chosen && ranked[0]?.score >= 50) chosen = ranked[0].r;
			if (chosen) {
				const hit = {
					verified: true,
					id: chosen.id,
					slug: chosen.slug,
					title: chosen.title,
					matchingQuery: query
				};
				map[media.id] = hit;
				Storage.set("al_au_map", map);
				return hit;
			}
		}
		return null;
	}
	async function getEpisodeUrl({ id, slug }, ep = 1) {
		const base = `/anime/${id}-${slug}`;
		const startEp = ep > 0 ? ep : 1;
		const videos = (await getJson(`/api/anime/${id}/episodes?start=${startEp}`).catch(() => null))?.episodes?.find((e) => parseInt(e.number, 10) === startEp)?.videos?.filter((v) => !v.is_hidden) || [];
		const audio = AUDIO[Storage.get("al_pref_language")] || AUDIO.sub;
		const video = videos.find((v) => v.language === audio) || videos[0];
		return video ? `${base}/${video.id}` : null;
	}
	var AnimeUnityProvider = class extends BaseProvider {
		constructor() {
			super("AnimeUnity");
		}
		isHome() {
			return location.pathname === "/";
		}
		isAnimePage() {
			return /^\/anime\/\d+/.test(location.pathname);
		}
		isWatchPage() {
			return /^\/anime\/\d+[^/]*\/\d+/.test(location.pathname) || this.isAnimePage() && Boolean(document.querySelector("iframe[src*='vixcloud'], iframe[src*='embed']"));
		}
		getAnimeInfo() {
			const { malId, anilistId, title } = getAnimeMetadata();
			return {
				title,
				romajiTitle: title,
				anilistId,
				malId,
				currentEp: getCurrentEpisode(),
				totalEp: getTotalEpisodes()
			};
		}
		getActiveEpisode() {
			return getCurrentEpisode();
		}
		getShelfAnchor() {
			const container = document.querySelector("#home > .container, .container");
			if (container) return {
				element: container,
				position: "prepend"
			};
			const main = document.querySelector("main");
			return main ? {
				element: main,
				position: "prepend"
			} : null;
		}
		rememberMedia(media) {
			const { animeId, slug, anilistId } = getAnimeMetadata();
			if (!animeId || !slug) return;
			const map = Storage.get("al_au_map") || {};
			Storage.set("al_au_ver", 2);
			Storage.set("al_au_map", {
				...map,
				[media.id]: {
					id: animeId,
					slug,
					verified: anilistId === media.id,
					updatedAt: Date.now()
				}
			});
		}
		async resolveTargetUrl(media, targetEp = 1) {
			const anime = await resolveAnimeUnityAnime(media);
			return anime ? getEpisodeUrl(anime, targetEp) : null;
		}
	};
	function sanitizeSaturnCache() {
		const rawMap = Storage.get("al_as_map");
		if (!rawMap || typeof rawMap !== "object") return;
		let changed = false;
		if (rawMap["107263"]?.slug?.includes("haikyuu") && !rawMap["107263"]?.slug?.includes("quest")) {
			delete rawMap["107263"];
			changed = true;
		}
		if (rawMap["190327"]?.slug?.includes("stone-ocean")) {
			delete rawMap["190327"];
			changed = true;
		}
		if (rawMap["210482"]?.slug?.includes("stone-ocean")) {
			delete rawMap["210482"];
			changed = true;
		}
		if (changed) Storage.set("al_as_map", rawMap);
	}
	var AnimeSaturnProvider = class extends BaseProvider {
		constructor() {
			super("AnimeSaturn");
			sanitizeSaturnCache();
		}
		isHome() {
			const p = window.location.pathname;
			return p === "/" || p === "/home" || p === "";
		}
		isAnimePage() {
			const p = window.location.pathname;
			return p.startsWith("/anime/") && !p.includes("/ep-");
		}
		isWatchPage() {
			const p = window.location.pathname;
			return /\/ep-\d+/i.test(p);
		}
		getActiveEpisode() {
			const m = window.location.pathname.match(/\/ep-(\d+)/i);
			if (m && m[1]) return parseInt(m[1], 10);
			const activeTile = document.querySelector(".ep-tile.is-current");
			if (activeTile) {
				const epNum = parseInt(activeTile.innerText.trim(), 10);
				if (!isNaN(epNum)) return epNum;
			}
			const subMatch = (document.querySelector(".player-card__sub, .ept-sub")?.innerText || "").match(/episodio\s+(\d+)/i);
			if (subMatch && subMatch[1]) return parseInt(subMatch[1], 10);
			return null;
		}
		getAnimeInfo() {
			const cardTitle = document.querySelector(".player-card__title, .ept-title")?.innerText?.trim();
			const headTitle = document.querySelector(".ag-head h1, h1")?.innerText?.trim();
			const title = cleanTitle(cardTitle || headTitle || "");
			let romajiTitle = (document.querySelector(".ag-head")?.querySelector("p.text-ink-dim") || document.querySelector(".ept-jtitle"))?.innerText?.trim() || "";
			if (!romajiTitle || romajiTitle.toLowerCase().includes("niente trovato")) romajiTitle = title;
			let anilistId = null;
			let malId = null;
			const alLink = document.querySelector("a[href*=\"anilist.co/anime/\"]");
			if (alLink) {
				const match = alLink.getAttribute("href")?.match(/anilist\.co\/anime\/(\d+)/i);
				if (match && match[1]) anilistId = parseInt(match[1], 10);
			}
			const malLink = document.querySelector("a[href*=\"myanimelist.net/anime/\"]");
			if (malLink) {
				const match = malLink.getAttribute("href")?.match(/myanimelist\.net\/anime\/(\d+)/i);
				if (match && match[1]) malId = parseInt(match[1], 10);
			}
			if (!anilistId) {
				const mainPoster = document.querySelector(".ag-poster img, .anime-poster-card img");
				if (mainPoster) {
					const match = (mainPoster.getAttribute("src") || "").match(/\/b[x]?(\d+)[-_.]/i);
					if (match && match[1]) anilistId = parseInt(match[1], 10);
				}
			}
			const slugMatch = window.location.pathname.match(/\/anime\/([^/]+)/i);
			const currentSlug = slugMatch ? slugMatch[1] : null;
			if ((!anilistId || !malId) && currentSlug) {
				const rawMap = Storage.get("al_as_map");
				const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
				for (const [id, val] of Object.entries(map)) if (val.slug === currentSlug) {
					if (!anilistId) anilistId = parseInt(id, 10);
					if (!malId && val.malId) malId = parseInt(val.malId, 10);
					break;
				}
			}
			const currentEp = this.getActiveEpisode();
			let totalEp = document.querySelectorAll(".ep-tile").length || null;
			if (!totalEp) {
				const totalMatch = (document.querySelector(".player-card__sub")?.innerText || "").match(/(\d+)\s+episodi/i);
				if (totalMatch && totalMatch[1]) totalEp = parseInt(totalMatch[1], 10);
			}
			return {
				title,
				romajiTitle,
				anilistId,
				malId,
				currentEp,
				totalEp
			};
		}
		async fetchRemoteMetadata() {
			const slugMatch = window.location.pathname.match(/\/anime\/([^/]+)/i);
			const currentSlug = slugMatch ? slugMatch[1] : null;
			if (!currentSlug) return null;
			try {
				const res = await fetch(`/anime/${currentSlug}`);
				if (!res.ok) return null;
				const html = await res.text();
				const alMatch = html.match(/anilist\.co\/anime\/(\d+)/i);
				const malMatch = html.match(/myanimelist\.net\/anime\/(\d+)/i);
				const anilistId = alMatch && alMatch[1] ? parseInt(alMatch[1], 10) : null;
				const malId = malMatch && malMatch[1] ? parseInt(malMatch[1], 10) : null;
				if (anilistId) {
					const rawMap = Storage.get("al_as_map");
					const map = rawMap && typeof rawMap === "object" && !Array.isArray(rawMap) ? rawMap : {};
					map[anilistId] = {
						slug: currentSlug,
						malId: malId || void 0,
						updatedAt: Date.now()
					};
					Storage.set("al_as_map", map);
				}
				return {
					anilistId,
					malId
				};
			} catch (_) {
				return null;
			}
		}
		getShelfAnchor() {
			const latestSection = document.querySelector("section[data-latest]");
			if (latestSection) return {
				element: latestSection,
				position: "before"
			};
			const heroShell = document.querySelector(".hero-shell")?.closest("section");
			if (heroShell) return {
				element: heroShell,
				position: "after"
			};
			const container = document.querySelector(".container-page, main");
			if (container) return {
				element: container,
				position: "prepend"
			};
			return null;
		}
		rememberMedia(media) {
			const slug = location.pathname.match(/\/anime\/([^/]+)/)?.[1];
			if (!slug) return;
			const map = Storage.get("al_as_map") || {};
			Storage.set("al_as_map", {
				...map,
				[media.id]: {
					...map[media.id],
					slug,
					malId: media.idMal,
					updatedAt: Date.now()
				}
			});
		}
		highlightEpisodes(trackedProgress) {
			if (trackedProgress === void 0 || trackedProgress === null) return;
			const tiles = document.querySelectorAll(".ep-tile");
			const activeEp = this.getActiveEpisode();
			tiles.forEach((tile) => {
				let epNum = parseInt(tile.innerText.trim(), 10);
				if (isNaN(epNum)) {
					const m = (tile.getAttribute("href") || "").match(/\/ep-(\d+)/i);
					if (m) epNum = parseInt(m[1], 10);
				}
				if (isNaN(epNum)) return;
				const isDone = epNum <= trackedProgress;
				const isCurrent = epNum === activeEp;
				tile.classList.toggle("al-done", isDone);
				tile.classList.toggle("al-current", isCurrent);
			});
		}
		async resolveTargetUrl(media, targetEp = 1) {
			return resolveSaturnUrl(media, targetEp, location.origin);
		}
	};
	var currentProvider$1 = null;
	function getProvider() {
		if (currentProvider$1) return currentProvider$1;
		const providerName = trustedProvider(window.location.origin);
		if (providerName === "AnimeUnity") currentProvider$1 = new AnimeUnityProvider();
		else if (providerName === "AnimeSaturn") currentProvider$1 = new AnimeSaturnProvider();
		return currentProvider$1;
	}
	_css(".al-overlay,.al-toast{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){.al-overlay,.al-toast{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}.al-overlay,.al-toast{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);box-sizing:border-box;padding:16px}.al-overlay{overscroll-behavior:contain;width:min(420px,100vw - 24px);max-height:85dvh;margin:auto;overflow:auto}.al-overlay::backdrop{background:#121c2999}.al-overlay :is(button,input,select,a){font:inherit;min-width:44px;min-height:44px}.al-overlay :is(button,select,input){color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:6px 10px}.al-overlay button,.al-overlay select{cursor:pointer}.al-overlay .primary{background:var(--accent);color:var(--on-accent)}.al-overlay a{color:var(--accent);align-items:center;display:inline-flex}.al-overlay :is(.al-modal-header,.al-modal-header-left,.al-modal-actions,.al-pref-header){justify-content:space-between;align-items:center;gap:8px;display:flex}.al-overlay .al-modal-actions{justify-content:flex-end;margin-top:16px}.al-overlay .al-pref-info span{display:block}.al-overlay .al-pref-desc,.al-overlay .al-modal-subtitle{color:var(--muted)}.al-overlay .al-pref-group{border-bottom:1px solid var(--line);padding:8px 0}.al-overlay .al-avatar-sm{border-radius:50%;width:24px}.al-overlay input{max-width:100%}.al-toast{bottom:max(12px, env(safe-area-inset-bottom));right:max(12px, env(safe-area-inset-right));z-index:2147483647;position:fixed}#au-skip-intro-btn{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){#au-skip-intro-btn{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}#au-skip-intro-btn{z-index:2147483646;background:var(--surface);border:1px solid var(--line);border-radius:8px;align-items:center;gap:8px;min-height:44px;display:none;position:fixed;bottom:56px;right:12px}.al-aniskip-dock{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){.al-aniskip-dock{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}.al-aniskip-dock{bottom:max(100px, env(safe-area-inset-bottom));right:max(8px, env(safe-area-inset-right));z-index:2147483646;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);max-width:calc(100vw - 16px);max-height:60dvh;padding:8px;position:fixed;overflow:auto}.al-aniskip-dock :is(button,input,select){min-width:44px;max-width:100%;min-height:44px;font:inherit;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:8px}.al-aniskip-dock .al-dock-contrib-row{flex-wrap:wrap;gap:4px;padding-block:2px;display:flex}.al-aniskip-dock .is-hidden{display:none}.al-aniskip-dock .is-active,.al-aniskip-dock .is-active-target{outline:2px solid var(--accent)}.ep-tile.al-done{border-inline-start:3px solid #27845a}");
	function showToast(text, isAlert = false, duration = 2200) {
		if (!text) return;
		const dock = document.getElementById("al-dock");
		if (dock) {
			const root = dock.shadowRoot || dock;
			let banner = root.getElementById("al-dock-banner");
			if (!banner) {
				banner = document.createElement("div");
				banner.id = "al-dock-banner";
				banner.setAttribute("role", isAlert ? "alert" : "status");
				root.prepend(banner);
			}
			if (dock.__bannerTimer) clearTimeout(dock.__bannerTimer);
			banner.className = `al-dock-banner ${isAlert ? "is-alert" : ""}`;
			banner.textContent = text;
			banner.style.opacity = "1";
			banner.style.display = "inline-flex";
			dock.__bannerTimer = setTimeout(() => {
				banner.style.opacity = "0";
				setTimeout(() => {
					if (banner.style.opacity === "0") banner.style.display = "none";
				}, 250);
			}, duration);
			return;
		}
		document.querySelectorAll(".al-toast").forEach((el) => el.remove());
		const el = document.createElement("div");
		el.className = `al-toast ${isAlert ? "al-toast-alert" : ""}`;
		el.innerText = text;
		document.body.appendChild(el);
		setTimeout(() => {
			el.style.opacity = "0";
			el.style.transition = "opacity 0.3s";
			setTimeout(() => el.remove(), 300);
		}, duration);
	}
	if (typeof window !== "undefined" && window.self === window.top && !window.__AU_LOGGER_INIT__) {
		window.__AU_LOGGER_INIT__ = true;
		window.addEventListener("message", (e) => {
			if (e.data?.type === "AU_LOG_BRIDGE") {
				const { prefix, level, msg, data } = e.data;
				const tag = `%c${prefix}%c`;
				const tagStyle = "color: #38bdf8; font-weight: bold;";
				const resetStyle = "color: inherit;";
				if (level === "error") console.error(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
				else if (level === "warn") console.warn(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
				else console.log(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
			}
		});
	}
	function createLogger(prefix = "[AU]") {
		const isTop = typeof window !== "undefined" ? window.self === window.top : true;
		function logMessage(level, msg, data) {
			if (isTop) {
				const tag = `%c${prefix}%c`;
				const tagStyle = "color: #38bdf8; font-weight: bold;";
				const resetStyle = "color: inherit;";
				if (level === "error") console.error(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
				else if (level === "warn") console.warn(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
				else console.log(tag, tagStyle, resetStyle, msg, data !== void 0 ? data : "");
			} else try {
				window.top.postMessage({
					type: "AU_LOG_BRIDGE",
					prefix,
					level,
					msg,
					data: typeof data === "object" ? JSON.parse(JSON.stringify(data)) : data
				}, "*");
			} catch (_) {}
		}
		return {
			info: (msg, data) => logMessage("info", msg, data),
			warn: (msg, data) => logMessage("warn", msg, data),
			error: (msg, data) => logMessage("error", msg, data)
		};
	}
	var Logger = createLogger("[AU-Sync]");
	var reads = new Map();
	var retryAt = 0;
	var AniListAPI = {
		url: "https://graphql.anilist.co",
		statuses: {
			CURRENT: "Watching",
			COMPLETED: "Completed",
			PAUSED: "Paused",
			DROPPED: "Dropped",
			PLANNING: "Planning",
			REPEATING: "Rewatching"
		},
		async call(query, variables = {}, { silent = false, onAuthError = null } = {}) {
			const token = Storage.get("anilist_token");
			if (!token) return null;
			if (Date.now() < retryAt) return null;
			const key = query.startsWith("query") ? JSON.stringify([
				token,
				query,
				variables
			]) : null;
			if (key && reads.has(key)) return reads.get(key);
			const request = AniListAPI.request(query, variables, token, silent, onAuthError);
			if (key) reads.set(key, request);
			try {
				return await request;
			} finally {
				if (key) reads.delete(key);
			}
		},
		async request(query, variables, token, silent, onAuthError) {
			try {
				const res = await fetch(AniListAPI.url, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`
					},
					body: JSON.stringify({
						query,
						variables
					}),
					keepalive: true
				});
				if (res.status === 429) {
					retryAt = Date.now() + (Number(res.headers.get("Retry-After")) || 60) * 1e3;
					if (!silent) showToast("AniList is busy. Try again later.", true);
					return null;
				}
				const { data, errors } = await res.json();
				if (errors) {
					const first = errors[0];
					if (first?.status === 401 || first?.message?.includes("Invalid token")) {
						if (!silent) showToast("AniList token invalid or expired", true);
						if (typeof onAuthError === "function") onAuthError();
						return null;
					}
					if (first?.status === 404 || first?.message?.includes("Not Found")) return null;
					throw new Error(first.message);
				}
				return data;
			} catch (err) {
				if (!silent) showToast(`AniList error: ${err.message || "Network"}`, true);
				return null;
			}
		},
		getViewer: (onAuthError) => AniListAPI.call(`query { Viewer { id name avatar { medium } } }`, {}, {
			silent: true,
			onAuthError
		}),
		getMedia: (search) => AniListAPI.call(`query($s:String){Media(search:$s,type:ANIME){id idMal episodes format status nextAiringEpisode{episode timeUntilAiring} title{romaji english userPreferred}mediaListEntry{id status score progress notes repeat startedAt{year month day}completedAt{year month day}}}}`, { s: search }, { silent: true }),
		searchMedia: (search) => AniListAPI.call(`query($s:String){Page(page:1,perPage:5){media(search:$s,type:ANIME,sort:SEARCH_MATCH){id idMal episodes format status nextAiringEpisode{episode timeUntilAiring} title{romaji english userPreferred}mediaListEntry{id status score progress notes repeat startedAt{year month day}completedAt{year month day}}}}}`, { s: search }, { silent: true }),
		getMediaById: (id) => AniListAPI.call(`query($id:Int){Media(id:$id,type:ANIME){id idMal episodes format status nextAiringEpisode{episode timeUntilAiring} title{romaji english userPreferred}mediaListEntry{id status score progress notes repeat startedAt{year month day}completedAt{year month day}}}}`, { id: Number(id) }, { silent: true }),
		getMediaByMalId: (idMal) => AniListAPI.call(`query($id:Int){Media(idMal:$id,type:ANIME){id idMal episodes format status nextAiringEpisode{episode timeUntilAiring} title{romaji english userPreferred}mediaListEntry{id status score progress notes repeat startedAt{year month day}completedAt{year month day}}}}`, { id: Number(idMal) }, { silent: true }),
		getUserCollection: (userId) => AniListAPI.call(`query($u:Int){MediaListCollection(userId:$u,type:ANIME){lists{entries{id mediaId status score progress notes repeat startedAt{year month day}completedAt{year month day} media{id idMal episodes title{romaji english}}}}}}`, { u: userId }, { silent: true }),
		getUserWatching: (userId) => AniListAPI.call(`query($u:Int){MediaListCollection(userId:$u,type:ANIME,status_in:[CURRENT,REPEATING],sort:UPDATED_TIME_DESC){lists{entries{id mediaId status score progress notes repeat startedAt{year month day}completedAt{year month day}updatedAt media{id idMal episodes status siteUrl bannerImage coverImage{extraLarge large medium}title{romaji english}nextAiringEpisode{episode airingAt timeUntilAiring}}}}}}`, { u: userId }, { silent: true }),
		getUserFollowing: (userId, page = 1) => AniListAPI.call(`query($u:Int!,$p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} following(userId:$u){id name avatar{medium}}}}`, {
			u: Number(userId),
			p: Number(page)
		}, { silent: true }),
		getUserFollowers: (userId, page = 1) => AniListAPI.call(`query($u:Int!,$p:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage} followers(userId:$u){id name avatar{medium}}}}`, {
			u: Number(userId),
			p: Number(page)
		}, { silent: true }),
		searchUsers: (search) => AniListAPI.call(`query($s:String){Page(page:1,perPage:15){users(search:$s){id name avatar{medium}}}}`, { s: String(search) }, { silent: true }),
		getUserByName: (userName) => AniListAPI.call(`query($n:String){User(name:$n){id name avatar{medium}}}`, { n: String(userName) }, { silent: true }),
		getFriendWatching: (userName) => AniListAPI.call(`query($u:String){MediaListCollection(userName:$u,type:ANIME,status_in:[CURRENT,REPEATING,COMPLETED],sort:UPDATED_TIME_DESC){lists{entries{mediaId status progress notes media{id episodes title{romaji english}}}}}}`, { u: String(userName) }, { silent: true }),
		getFriendMediaEntry: (userName, mediaId) => AniListAPI.call(`query($u:String,$m:Int){MediaList(userName:$u,mediaId:$m,type:ANIME){id status progress notes media{episodes} user{name avatar{medium}}}}`, {
			u: String(userName),
			m: Number(mediaId)
		}, { silent: true }),
		saveEntry: (args) => AniListAPI.call(`mutation($mediaId:Int,$status:MediaListStatus,$score:Float,$progress:Int,$notes:String,$startedAt:FuzzyDateInput,$completedAt:FuzzyDateInput,$repeat:Int){
        SaveMediaListEntry(mediaId:$mediaId,status:$status,score:$score,progress:$progress,notes:$notes,startedAt:$startedAt,completedAt:$completedAt,repeat:$repeat){
          id mediaId status score progress notes repeat startedAt{year month day} completedAt{year month day}
        }
      }`, args),
		deleteEntry: (id) => AniListAPI.call(`mutation($id:Int){DeleteMediaListEntry(id:$id){deleted}}`, { id })
	};
	var SITE = "https://pallax03.github.io/my-userscripts/";
	var CLIENT = "al_personal_client";
	var PENDING = "al_pending_auth";
	var TOKEN = "anilist_token";
	function validClient(id) {
		return typeof id === "string" && /^[1-9]\d{0,14}$/.test(id);
	}
	function validAttempt(attempt, state, now = Date.now()) {
		return validClient(attempt?.id) && typeof state === "string" && /^[a-f0-9-]{36}$/.test(state) && state === attempt.state && now >= attempt.time && now - attempt.time < 6e5;
	}
	var getTodayDate = () => {
		const d = new Date();
		return {
			year: d.getFullYear(),
			month: d.getMonth() + 1,
			day: d.getDate()
		};
	};
	function migrateAuth() {
		try {
			localStorage.removeItem(TOKEN);
		} catch {}
		if (!validClient(GM_getValue("al_personal_client"))) GM_deleteValue(TOKEN);
	}
	function setupPage(script) {
		if (location.origin !== new URL("https://pallax03.github.io/my-userscripts/").origin) return false;
		const path = location.origin + location.pathname;
		if (window.top !== window || !["https://pallax03.github.io/my-userscripts/", "https://pallax03.github.io/my-userscripts/oauth/"].includes(path)) return true;
		function report(status) {
			document.dispatchEvent(new CustomEvent("al:status", { detail: JSON.stringify({
				script,
				status,
				id: GM_getValue(CLIENT, ""),
				connected: !!GM_getValue(TOKEN)
			}) }));
		}
		document.addEventListener("al:discover", () => report("ready"));
		if (path === "https://pallax03.github.io/my-userscripts/") {
			document.addEventListener("al:reset", () => {
				for (const key of [
					TOKEN,
					CLIENT,
					PENDING
				]) GM_deleteValue(key);
				report("reset");
			});
			document.addEventListener("al:begin", (event) => {
				const attempt = JSON.parse(event.detail);
				if (!validAttempt(attempt, attempt.state)) return;
				GM_setValue(PENDING, event.detail);
				if (GM_getValue("al_pending_auth") === event.detail) report("pending");
			});
		} else document.addEventListener("al:complete", (event) => {
			const { state, token } = JSON.parse(event.detail);
			const pending = JSON.parse(GM_getValue(PENDING, "null"));
			if (!validAttempt(pending, state) || typeof token !== "string" || !token) return;
			GM_deleteValue(PENDING);
			GM_deleteValue(TOKEN);
			GM_setValue(CLIENT, pending.id);
			GM_setValue(TOKEN, token);
			if (GM_getValue("al_personal_client") === pending.id && GM_getValue("anilist_token") === token) report("saved");
		});
		report("ready");
		return true;
	}
	function openTokenModal(onTokenSaved) {
		const destination = validClient(GM_getValue("al_personal_client")) ? SITE + "?connect=1" : SITE;
		const popup = window.open(destination, "_blank");
		if (!popup) {
			location.assign(destination);
			return;
		}
		popup.opener = null;
		const deadline = Date.now() + 6e5;
		const timer = setInterval(() => {
			const connected = GM_getValue(TOKEN);
			if (!connected && !popup.closed && Date.now() < deadline) return;
			clearInterval(timer);
			if (connected) onTokenSaved?.();
			else showToast("Connection cancelled. Try again.", true);
		}, 750);
	}
	var listeners = new Set();
	var Settings = {
		get() {
			const defaultBuddy = Storage.get("al_pref_default_buddy");
			const autoSkip = Storage.get("al_opt_autoskip");
			const shelfFilterUnwatched = Storage.get("al_shelf_filter_unwatched");
			const shelfFilterSync = Storage.get("al_shelf_filter_sync");
			return {
				autoSkip: autoSkip === true || autoSkip === "true",
				communityAniSkip: true,
				skipFallbackDuration: 85,
				shelfFilterUnwatched: shelfFilterUnwatched === true || shelfFilterUnwatched === "true",
				shelfFilterSync: shelfFilterSync === true || shelfFilterSync === "true",
				defaultBuddy: defaultBuddy ? String(defaultBuddy).trim() : ""
			};
		},
		set(key, val) {
			if (key === "autoSkip") Storage.set("al_opt_autoskip", String(val));
			else if (key === "shelfFilterUnwatched") Storage.set("al_shelf_filter_unwatched", String(val));
			else if (key === "shelfFilterSync") Storage.set("al_shelf_filter_sync", String(val));
			else if (key === "defaultBuddy") Storage.set("al_pref_default_buddy", String(val || "").trim());
			const current = Settings.get();
			listeners.forEach((fn) => {
				try {
					fn(current);
				} catch (_) {}
			});
		},
		subscribe(fn) {
			listeners.add(fn);
			return () => listeners.delete(fn);
		}
	};
	function nextEpisode(progress) {
		return Math.max(0, progress) + 1;
	}
	function episodeDecision({ progress = 0, activeEpisode, status }) {
		if (!Number.isSafeInteger(activeEpisode) || activeEpisode < 1 || status === "COMPLETED" || activeEpisode <= progress) return "watched";
		return activeEpisode === nextEpisode(progress) ? "advance" : "confirm";
	}
	function validResume(resume, episode) {
		return resume?.ep === episode && Number.isFinite(resume.time) && resume.time > 10 && Number.isFinite(resume.duration) && resume.duration > 0 && resume.time / resume.duration < .85;
	}
	function watchDecision(entry, media, ...resumes) {
		const progress = entry?.progress || 0;
		const episode = nextEpisode(progress);
		const resume = resumes.filter((r) => validResume(r, episode)).sort((a, b) => b.time - a.time)[0];
		const air = media.nextAiringEpisode;
		let latestAired = media.latestAired || progress;
		if (media.status === "NOT_YET_RELEASED") latestAired = 0;
		else if (air?.episode) latestAired = air.episode - 1;
		else if (media.status === "FINISHED" && media.episodes) latestAired = media.episodes;
		else if (resume || !entry && media.status === "RELEASING") latestAired = Math.max(latestAired, episode);
		if (entry?.status === "COMPLETED" || episode > latestAired || media.episodes && episode > media.episodes) return {
			episode: null,
			latestAired,
			resume: null,
			wait: air?.timeUntilAiring
		};
		return {
			episode,
			latestAired,
			resume
		};
	}
	function isEpisodeFinished({ currentTime = 0, duration = 0, percent = 0, isEnded = false } = {}) {
		return isEnded || (duration > 0 ? currentTime / duration : percent / 100) >= .85;
	}
	function computeProgressUpdate({ mediaId, newProgress, totalEp = 0, entry = null, overrideStatus, intent = "advance", today }) {
		const progress = entry?.progress || 0;
		if (!Number.isSafeInteger(newProgress) || newProgress < 0 || totalEp && newProgress > totalEp) return null;
		if (intent === "plan") return !entry && newProgress === 0 ? { params: {
			mediaId,
			progress: 0,
			status: "PLANNING"
		} } : null;
		if (intent === "rewatch") return entry?.status === "COMPLETED" && newProgress === 0 ? { params: {
			mediaId,
			progress: 0,
			status: "REPEATING"
		} } : null;
		if (intent !== "correct" && (newProgress <= progress || entry?.status === "COMPLETED")) return null;
		if (intent === "advance" && newProgress !== nextEpisode(progress)) return null;
		if (newProgress === progress) return null;
		const isCompleted = overrideStatus === "COMPLETED" || totalEp > 0 && newProgress === totalEp;
		const isRewatching = entry?.status === "REPEATING";
		const params = {
			mediaId,
			progress: newProgress,
			status: isCompleted ? "COMPLETED" : isRewatching ? "REPEATING" : "CURRENT"
		};
		if (today && newProgress && !entry?.startedAt?.year) params.startedAt = today;
		if (isCompleted && today && !entry?.completedAt?.year) params.completedAt = today;
		if (isCompleted && isRewatching) params.repeat = (entry.repeat || 0) + 1;
		return {
			params,
			isCompleted,
			isRewatching
		};
	}
	var Resume = {
		extract(notes) {
			if (!notes || typeof notes !== "string") return null;
			const match = notes.match(/\[resume:ep=(\d+),t=(\d+(?:\.\d+)?),d=(\d+(?:\.\d+)?)\]/i);
			if (!match) return null;
			const ep = parseInt(match[1], 10);
			const time = Number(match[2]);
			const duration = Number(match[3]);
			return {
				ep,
				time,
				duration,
				percent: duration > 0 ? Math.min(100, Math.max(0, Math.round(time / duration * 100))) : 0
			};
		},
		apply(notes, { ep, time, duration }) {
			const clean = (notes || "").replace(/\s*\[resume:[^\]]+\]/gi, "").trim();
			const tag = `[resume:ep=${Math.round(ep)},t=${time},d=${duration}]`;
			return clean ? `${clean} ${tag}` : tag;
		},
		clear(notes) {
			return (notes || "").replace(/\s*\[resume:[^\]]+\]/gi, "").trim();
		},
		formatTime(seconds) {
			if (!seconds || isNaN(seconds) || seconds <= 0) return "0:00";
			const s = Math.round(seconds);
			const hrs = Math.floor(s / 3600);
			const mins = Math.floor(s % 3600 / 60);
			const secs = s % 60;
			if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
			return `${mins}:${String(secs).padStart(2, "0")}`;
		},
		getLocal(mediaId) {
			if (!mediaId) return null;
			return Storage.get(`al_resume_${mediaId}`) || null;
		},
		setLocal(mediaId, data) {
			if (!mediaId || !data) return;
			Storage.set(`al_resume_${mediaId}`, {
				...data,
				updatedAt: Date.now()
			});
		},
		clearLocal(mediaId) {
			if (!mediaId) return;
			Storage.del(`al_resume_${mediaId}`);
		}
	};
	function isResumeEligibleEpisode({ trackedProgress, activeEp }) {
		if (typeof trackedProgress !== "number" || typeof activeEp !== "number" || activeEp <= 0) return false;
		return activeEp === nextEpisode(trackedProgress);
	}
	function resolveResumeAction({ trackedProgress, activeEp, status = null, currentTime = 0, localResume = null, anilistResume = null }) {
		if (status === "COMPLETED" || !isResumeEligibleEpisode({
			trackedProgress,
			activeEp
		})) return {
			action: "none",
			reason: "ineligible_episode"
		};
		if (currentTime > 5) return {
			action: "yield",
			reason: "already_playing"
		};
		const localValid = validResume(localResume, activeEp);
		const anilistValid = validResume(anilistResume, activeEp);
		if (localValid && anilistValid) return {
			action: "seek",
			time: (localResume.time >= anilistResume.time ? localResume : anilistResume).time
		};
		if (localValid) return {
			action: "seek",
			time: localResume.time
		};
		if (anilistValid) return {
			action: "seek",
			time: anilistResume.time
		};
		return {
			action: "none",
			reason: "no_valid_resume"
		};
	}
	var ui_default = ":host{all:initial;--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){:host{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}:host{display:block}*,:before,:after{box-sizing:border-box}[hidden]{display:none!important}button,select,input,a{font:inherit;min-height:var(--target);min-width:var(--target)}button,select,input{border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px;padding:6px 10px}button,a,select{cursor:pointer}button:disabled{opacity:.55;cursor:default}a{color:var(--accent);align-items:center;display:inline-flex}:focus-visible{outline:3px solid var(--accent);outline-offset:1px}.primary{background:var(--accent);color:var(--on-accent);border-color:#0000}.success{color:var(--success)}.danger{color:var(--danger)}#al-dock-row,#al-slot-prompt,#al-slot-now,#al-dock-banner{width:fit-content;margin-inline-start:auto}#al-dock-row,.panel,.shelf,dialog,#al-slot-prompt:not(:empty),#al-dock-banner{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);padding:var(--space);box-shadow:0 4px 20px #0002}#al-control-bar,.row,.summary,.commands,header,.al-dock-skip-cluster{align-items:center;gap:var(--space);flex-wrap:wrap;display:flex}.summary{font-variant-numeric:tabular-nums}.summary strong{font-weight:700}.summary span,.muted{color:var(--muted)}.panel{inset:auto max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) auto;overscroll-behavior:contain;z-index:2;width:min(330px,100vw - 16px);max-height:calc(100dvh - 20px);margin:0;position:fixed;overflow:auto}@supports (position-anchor:--al-menu){#al-anime-menu{position-anchor:--al-menu;bottom:anchor(top);position-try-fallbacks:flip-block;max-height:min(65dvh,520px)}#al-anime-trigger{anchor-name:--al-menu}}.panel header,header{justify-content:space-between}.panel section{border-block-start:1px solid var(--line);padding-block:8px}.panel h3{color:var(--muted);margin:0 0 6px;font-size:13px}.panel input[type=number]{width:5.5em}.al-buddy-list{max-height:25vh;overflow:auto}#al-slot-prompt:not(:empty){margin-block-end:4px}#al-dock-banner{font-size:13px}#al-slot-now:not(:empty){margin-block-end:4px}#al-slot-nav:empty,#al-slot-actions:empty{display:none}@container (width<=470px){.track{grid-auto-columns:min(46%,160px)}}.shelf{container-type:inline-size}.shelf h2,dialog h2{margin:0;font-size:18px}.track,.grid{gap:12px;padding:8px 2px;display:grid}.track{scroll-snap-type:x proximity;grid-auto-columns:minmax(136px,160px);grid-auto-flow:column;overflow-x:auto}.grid{grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr))}article{scroll-snap-align:start;align-content:start;gap:4px;display:grid}article img{object-fit:cover;background:var(--soft);border-radius:8px;width:100%;height:100px}article strong{overflow-wrap:anywhere}dialog{overscroll-behavior:contain;width:min(720px,100% - 24px);max-height:90dvh;overflow:auto}dialog::backdrop{background:#121c2999}@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto;transition:none;animation:none}}@media (width<=480px){#al-control-bar{gap:2px;display:grid}.summary{justify-content:space-between}.commands{justify-content:flex-end}}select{appearance:none;background:var(--soft);border:1px solid var(--line);height:44px;padding-inline:12px}summary{cursor:pointer;min-height:44px;color:var(--accent);padding:12px 4px;display:list-item}.al-buddy-list{gap:4px;display:grid}.al-aniskip-dock{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){.al-aniskip-dock{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}.al-aniskip-dock{bottom:max(100px, env(safe-area-inset-bottom));right:max(8px, env(safe-area-inset-right));z-index:2147483646;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);max-width:calc(100vw - 16px);max-height:60dvh;padding:8px;position:fixed;overflow:auto}.al-aniskip-dock :is(button,input,select){min-width:44px;max-width:100%;min-height:44px;font:inherit;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:8px}.al-aniskip-dock .al-dock-contrib-row{flex-wrap:wrap;gap:4px;padding-block:2px;display:flex}.al-aniskip-dock .is-hidden{display:none}.al-aniskip-dock .is-active,.al-aniskip-dock .is-active-target{outline:2px solid var(--accent)}.service,.provider-logo,.list-logo{align-items:center;gap:6px;display:inline-flex}.provider-logo,.list-logo{color:#fff;background:#1a2938;border-radius:8px;justify-content:center;width:30px;height:30px;font-size:12px;font-weight:750;overflow:hidden}.provider-logo img,.list-logo svg{object-fit:contain;width:100%;height:100%}#al-control-bar.minimized>:not(.commands),#al-control-bar.minimized .commands>:not(.collapse){display:none}#al-control-bar .summary{overflow-wrap:anywhere;min-width:0}@media (width>=769px){#al-dock-row{--target:54px;border-radius:18px;padding:12px;font-size:18px}#al-control-bar{gap:16px}}@media (width<=768px){#al-control-bar{display:grid}.desktop-name{display:none}.provider-logo,.list-logo{width:22px;height:22px}.summary{justify-content:space-between}}#al-dock-row:not(:has(button)){display:none}.summary .provider-logo{color:#fff;letter-spacing:.02em;background:#205846}.provider-logo[data-service=AnimeSaturn]{background:#553c7c}";
	function scriptHost(id) {
		const host = document.createElement("div");
		host.id = id;
		const root = host.attachShadow({ mode: "open" });
		const style = document.createElement("style");
		style.textContent = ui_default;
		root.append(style);
		return host;
	}
	function dockRoot() {
		let host = document.getElementById("al-dock");
		if (!host) {
			host = scriptHost("al-dock");
			host.style.cssText = "position:fixed;z-index:2147483645;right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));width:max-content;max-width:calc(100% - max(8px,env(safe-area-inset-left)) - max(8px,env(safe-area-inset-right)));";
			document.body.append(host);
			const row = document.createElement("div");
			row.id = "al-dock-row";
			host.shadowRoot.append(row);
		}
		return host.shadowRoot;
	}
	function slot(name) {
		const root = dockRoot();
		const id = "al-slot-" + name;
		let element = root.getElementById(id);
		if (!element) {
			element = document.createElement("div");
			element.id = id;
			const row = root.getElementById("al-dock-row");
			if (["actions", "nav"].includes(name)) row.append(element);
			else row.before(element);
		}
		return element;
	}
	function bindPanel(trigger, panel) {
		if ("showPopover" in panel) {
			panel.popover = "auto";
			trigger.popoverTargetElement = panel;
			return () => panel.hidePopover();
		}
		panel.hidden = true;
		const close = () => {
			panel.hidden = true;
			trigger.setAttribute("aria-expanded", "false");
		};
		trigger.onclick = () => {
			panel.hidden = !panel.hidden;
			trigger.setAttribute("aria-expanded", String(!panel.hidden));
		};
		panel.onkeydown = (e) => {
			if (e.key === "Escape") {
				close();
				trigger.focus();
			}
		};
		return close;
	}
	function renderNav(user, actions, provider) {
		const mount = slot("nav");
		const key = [user?.name, provider?.isHome()].join("/");
		if (mount.dataset.key === key) return;
		mount.dataset.key = key;
		mount.innerHTML = user ? `<div id="al-home-user-pill"><button aria-label="Account menu">Account</button>
    <div class="panel"><a target="_blank" rel="noopener">Profile</a> <button>Logout</button></div></div>` : "";
		if (user) {
			bindPanel(mount.querySelector("button"), mount.querySelector(".panel"));
			mount.querySelector("a").href = "https://anilist.co/user/" + encodeURIComponent(user.name);
			mount.querySelector(".panel button").onclick = actions.onLogout;
		}
	}
	var cache$1 = new Map();
	var CACHE_TTL_MS = 18e4;
	var avatarMap = new Map();
	var Buddy = {
		extract(notes) {
			if (!notes || typeof notes !== "string") return null;
			const match = notes.match(/\[sync:([a-zA-Z0-9_-]+)\]/i);
			return match ? match[1].trim() : null;
		},
		apply(notes, buddyName) {
			const clean = (notes || "").replace(/\s*\[sync:[^\]]+\]/gi, "").trim();
			if (buddyName && buddyName.trim()) return clean ? `${clean} [sync:${buddyName.trim()}]` : `[sync:${buddyName.trim()}]`;
			return clean;
		},
		getViewer() {
			return Storage.get("al_viewer") || null;
		},
		setViewer(viewer) {
			if (viewer) Storage.set("al_viewer", viewer);
			else Storage.del("al_viewer");
		},
		getAvatar(userName) {
			if (!userName) return null;
			const lower = userName.toLowerCase();
			if (avatarMap.has(lower)) return avatarMap.get(lower);
			const stored = Storage.get(`al_avatar_${lower}`);
			if (stored) {
				avatarMap.set(lower, stored);
				return stored;
			}
			return null;
		},
		setAvatar(userName, avatarUrl) {
			if (!userName || !avatarUrl) return;
			const lower = userName.toLowerCase();
			avatarMap.set(lower, avatarUrl);
			Storage.set(`al_avatar_${lower}`, avatarUrl);
		},
		async getFollowingCached(viewerId) {
			return Buddy.getFriendsCached(viewerId);
		},
		async getFriendsCached(viewerId) {
			const id = viewerId || Buddy.getViewer()?.id;
			if (!id) return [];
			const cacheKey = `al_friends_${id}`;
			const cached = Storage.get(cacheKey);
			if (cached && Array.isArray(cached.users) && Date.now() - cached.time < 216e5) {
				for (const u of cached.users) if (u.name && u.avatar?.medium) Buddy.setAvatar(u.name, u.avatar.medium);
				return cached.users;
			}
			try {
				async function loadUsers(method, field) {
					const first = await method(id, 1);
					const users = first?.Page?.[field] || [];
					if (!first?.Page?.pageInfo?.hasNextPage) return users;
					const second = await method(id, 2);
					return users.concat(second?.Page?.[field] || []);
				}
				const rawList = (await Promise.all([loadUsers(AniListAPI.getUserFollowing, "following"), loadUsers(AniListAPI.getUserFollowers, "followers")])).flat();
				const userMap = new Map();
				for (const u of rawList) if (u && u.name && !userMap.has(u.name.toLowerCase())) {
					userMap.set(u.name.toLowerCase(), u);
					if (u.avatar?.medium) Buddy.setAvatar(u.name, u.avatar.medium);
				}
				const users = Array.from(userMap.values());
				Storage.set(cacheKey, {
					users,
					time: Date.now()
				});
				return users;
			} catch (_) {
				return [];
			}
		},
		async searchFriends(query, viewerId) {
			const raw = (query || "").trim();
			const normalized = raw.toLowerCase();
			const id = viewerId || Buddy.getViewer()?.id;
			const list = [...await Buddy.getFriendsCached(id)];
			const defaultBuddy = Settings.get().defaultBuddy;
			if (defaultBuddy && !list.some((u) => u.name.toLowerCase() === defaultBuddy.toLowerCase())) list.unshift({
				name: defaultBuddy,
				avatar: { medium: Buddy.getAvatar(defaultBuddy) || "https://anilist.co/img/icons/icon.svg" }
			});
			if (!raw) return list;
			const localMatches = list.filter((u) => u.name.toLowerCase().includes(normalized));
			const seenNames = new Set(localMatches.map((u) => u.name.toLowerCase()));
			if (raw.length >= 2) try {
				const apiUsers = (await AniListAPI.searchUsers(raw))?.Page?.users || [];
				for (const u of apiUsers) if (u && u.name && !seenNames.has(u.name.toLowerCase())) {
					seenNames.add(u.name.toLowerCase());
					localMatches.push(u);
					if (u.avatar?.medium) Buddy.setAvatar(u.name, u.avatar.medium);
				}
			} catch (_) {}
			return localMatches;
		},
		async getBuddyCollection(buddyName) {
			if (!buddyName) return new Map();
			const key = `buddy_col_${buddyName.toLowerCase()}`;
			const cached = cache$1.get(key);
			if (cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.map;
			try {
				const lists = (await AniListAPI.getFriendWatching(buddyName))?.MediaListCollection?.lists || [];
				const map = new Map();
				for (const list of lists) for (const entry of list.entries || []) if (!map.has(entry.mediaId)) map.set(entry.mediaId, entry);
				cache$1.set(key, {
					map,
					time: Date.now()
				});
				return map;
			} catch (_) {
				return new Map();
			}
		},
		async getBuddyMediaEntry(buddyName, mediaId) {
			if (!buddyName || !mediaId) return null;
			const key = `buddy_col_${buddyName.toLowerCase()}`;
			const cached = cache$1.get(key);
			if (cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.map.get(mediaId) || null;
			try {
				const entry = (await AniListAPI.getFriendMediaEntry(buddyName, mediaId))?.MediaList || null;
				if (entry?.user?.name && entry.user.avatar?.medium) Buddy.setAvatar(entry.user.name, entry.user.avatar.medium);
				return entry;
			} catch (_) {
				return null;
			}
		}
	};
	function computeBuddySyncState({ myProgress = 0, myStatus = null, myResume = null, buddyProgress = 0, buddyStatus = null, buddyIsCompleted = false, buddyResume = null } = {}) {
		const isEpAhead = Number.isSafeInteger(buddyProgress) && buddyProgress > myProgress && myStatus !== "COMPLETED";
		const canSyncCompleted = Boolean((buddyIsCompleted || buddyStatus === "COMPLETED") && isEpAhead);
		const validBuddyResume = !canSyncCompleted && myStatus !== "COMPLETED" && validResume(buddyResume, nextEpisode(isEpAhead ? buddyProgress : myProgress)) ? buddyResume : null;
		const canSyncResume = Boolean(validBuddyResume && (!validResume(myResume, validBuddyResume.ep) || validBuddyResume.time > (myResume.time || 0) + 10));
		return {
			isEpAhead,
			canSyncCompleted,
			canSyncResume,
			canSync: Boolean(isEpAhead || canSyncCompleted || canSyncResume),
			syncKind: canSyncCompleted ? "completed" : isEpAhead ? "episode" : canSyncResume ? "resume" : "none",
			resumeToApply: canSyncResume ? validBuddyResume : null
		};
	}
	function deriveDockState({ media, activeEp = 0, isWatch = false, buddyData = null, myResume = null } = {}) {
		const entry = media?.mediaListEntry || null;
		const progress = entry?.progress || 0;
		const total = media?.episodes || 0;
		const isRewatching = entry?.status === "REPEATING";
		const isWatchEp = Boolean(isWatch && activeEp > 0);
		const isCurrentTracked = Boolean(isWatchEp && progress > 0 && activeEp === progress);
		const isPast = Boolean(isWatchEp && progress > 0 && activeEp < progress);
		const isAhead = Boolean(isWatchEp && episodeDecision({
			progress,
			activeEpisode: activeEp,
			status: entry?.status
		}) !== "watched");
		const isBuddyCompleted = Boolean(buddyData?.isCompleted);
		const buddySync = buddyData?.name ? computeBuddySyncState({
			myProgress: progress,
			myStatus: entry?.status || null,
			myResume,
			buddyProgress: buddyData?.progress || 0,
			buddyStatus: buddyData?.status || null,
			buddyIsCompleted: isBuddyCompleted,
			buddyResume: buddyData?.resume || null
		}) : {
			canSync: false,
			canSyncResume: false,
			syncKind: "none",
			resumeToApply: null
		};
		const canSyncBuddy = buddySync.canSync;
		const canDecrement = Boolean(entry && progress > 0);
		const canIncrement = Boolean(entry && (!total || progress < total));
		let episodeMode = "detail";
		if (isWatchEp) {
			if (!entry) episodeMode = "add";
			else if (isAhead || progress === 0) episodeMode = "pending";
			else if (isCurrentTracked) episodeMode = "tracked";
			else if (isPast) episodeMode = "past";
		} else if (!entry) episodeMode = "add";
		return {
			entry,
			progress,
			total,
			isRewatching,
			isWatchEp,
			isCurrentTracked,
			isPast,
			isAhead,
			isBuddyCompleted,
			canSyncBuddy,
			canSyncBuddyResume: buddySync.canSyncResume,
			buddySyncKind: buddySync.syncKind,
			buddyResumeToApply: buddySync.resumeToApply,
			canDecrement,
			canIncrement,
			episodeMode
		};
	}
	function initBuddyPicker(container, { selectedBuddy, viewer, onSelect, onClear }) {
		const details = document.createElement("details");
		details.innerHTML = "<summary></summary><input type=\"search\" aria-label=\"Search Buddy\" placeholder=\"Search friend\"><div class=\"al-buddy-list\"></div>";
		details.querySelector("summary").textContent = selectedBuddy || "Choose buddy";
		if (selectedBuddy) {
			const remove = document.createElement("button");
			remove.textContent = "Remove buddy";
			remove.onclick = onClear;
			details.append(remove);
		}
		const input = details.querySelector("input");
		const list = details.querySelector(".al-buddy-list");
		let version = 0;
		let timer;
		async function search(query, expected) {
			const users = await Buddy.searchFriends(query, viewer?.id);
			if (!details.isConnected || version !== expected) return;
			list.replaceChildren();
			for (const user of users) {
				const button = document.createElement("button");
				button.textContent = user.name;
				button.onclick = () => onSelect(user.name);
				list.append(button);
			}
			if (!users.length) list.textContent = "No matching friends";
		}
		input.oninput = () => {
			const expected = ++version;
			clearTimeout(timer);
			timer = setTimeout(() => search(input.value.trim(), expected), 150);
		};
		details.ontoggle = () => {
			if (details.open) {
				input.focus();
				search(input.value.trim(), ++version);
			} else {
				clearTimeout(timer);
				++version;
			}
		};
		container.replaceChildren(details);
	}
	var defaultAttributes = {
		xmlns: "http://www.w3.org/2000/svg",
		width: 24,
		height: 24,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": 2,
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	};
	var createSVGElement = ([tag, attrs, children]) => {
		const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
		Object.keys(attrs).forEach((name) => {
			element.setAttribute(name, String(attrs[name]));
		});
		if (children?.length) children.forEach((child) => {
			const childElement = createSVGElement(child);
			element.appendChild(childElement);
		});
		return element;
	};
	var createElement = (iconNode, customAttrs = {}) => {
		return createSVGElement([
			"svg",
			{
				...defaultAttributes,
				...customAttrs
			},
			iconNode
		]);
	};
	var Check = [["path", { d: "M20 6 9 17l-5-5" }]];
	var Ellipsis = [
		["circle", {
			cx: "12",
			cy: "12",
			r: "1"
		}],
		["circle", {
			cx: "19",
			cy: "12",
			r: "1"
		}],
		["circle", {
			cx: "5",
			cy: "12",
			r: "1"
		}]
	];
	var Globe = [
		["circle", {
			cx: "12",
			cy: "12",
			r: "10"
		}],
		["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" }],
		["path", { d: "M2 12h20" }]
	];
	var LoaderCircle = [["path", { d: "M21 12a9 9 0 1 1-6.219-8.56" }]];
	var Pencil = [["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" }], ["path", { d: "m15 5 4 4" }]];
	var Plus = [["path", { d: "M5 12h14" }], ["path", { d: "M12 5v14" }]];
	var SkipForward = [["path", { d: "M21 4v16" }], ["path", { d: "M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" }]];
	var ThumbsDown = [["path", { d: "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" }], ["path", { d: "M17 14V2" }]];
	var ThumbsUp = [["path", { d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" }], ["path", { d: "M7 10v12" }]];
	var Tv = [["path", { d: "m17 2-5 5-5-5" }], ["rect", {
		width: "20",
		height: "15",
		x: "2",
		y: "7",
		rx: "2"
	}]];
	var X = [["path", { d: "M18 6 6 18" }], ["path", { d: "m6 6 12 12" }]];
	function iconHtml(iconNode, attrs = {
		width: 12,
		height: 12
	}) {
		return createElement(iconNode, attrs).outerHTML;
	}
	var ANILIST_ICON_SVG = `<svg viewBox="0 0 172 172" width="13" height="13" style="display:block;flex-shrink:0;"><g fill-rule="evenodd"><path d="M111.322 111.157V41.029c0-4.019-2.217-6.237-6.236-6.237H91.365c-4.019 0-6.237 2.218-6.237 6.237v33.304c0 .938 9.037 5.293 9.273 6.214 6.885 26.902 1.496 48.433-5.031 49.438 10.672.528 11.846 5.659 3.897 2.153 1.216-14.354 5.961-14.326 19.602-.528.117.119 2.797 5.741 2.964 5.741h32.217c4.019 0 6.236-2.217 6.236-6.236v-13.721c0-4.019-2.217-6.237-6.236-6.237h-36.728z" fill="#02a9ff"/><path d="M54.365 34.792L18.331 137.351h27.996l6.098-17.74h30.49l5.96 17.74h27.857L80.836 34.792H54.365zm4.435 62.09l8.731-28.412 9.563 28.412H58.8z" fill="#fff"/></g></svg>`;
	function renderActions(media, hasToken, actions, context) {
		const mount = slot("actions");
		if (!hasToken || !media || context.isLoading) {
			mount.replaceChildren();
			if (!hasToken) {
				const login = document.createElement("button");
				login.textContent = "Connect AniList";
				login.onclick = actions.onConnect;
				mount.append(login);
			} else mount.textContent = context.isLoading ? "Syncing…" : "Anime unavailable";
			return;
		}
		const { activeEp, isWatch, buddyData, myResume, resumeTarget, viewer, defaultBuddy } = context;
		const state = deriveDockState({
			media,
			activeEp,
			isWatch,
			buddyData,
			myResume
		});
		const { entry, progress, total } = state;
		const watch = watchDecision(entry, media, myResume);
		let bar = mount.querySelector("#al-control-bar");
		if (!bar) {
			mount.innerHTML = `<div id="al-control-bar"><div class="summary"><span class="service"><span class="provider-logo"></span><strong></strong></span><span class="service"><span class="list-logo" aria-hidden="true">${ANILIST_ICON_SVG}</span><span class="al-dock-al-value"></span></span></div>
      <div class="commands"><span id="al-dock-resume-loading"></span><span class="success"></span>
      <button id="al-add">Add to list</button><button class="primary" id="al-ep-save"></button>
      <button class="collapse" aria-label="Minimize dock">−</button><button id="al-anime-trigger" aria-label="Anime actions">${iconHtml(Ellipsis)}</button></div>
      <section id="al-anime-menu" class="panel" aria-label="Anime actions">
      <header><a class="al-dock-title" target="_blank" rel="noopener"></a><button aria-label="Close anime actions">${iconHtml(X)}</button></header>
      <section data-entry><label>Status <select id="al-bar-status"></select></label></section>
      <section data-entry><h3>Correct progress</h3><form class="row"><button id="al-ep-dec" type="button" aria-label="Subtract one episode">−1</button>
      <input type="number" step="1" min="0" required aria-label="Episode progress"><button id="al-ep-inc" type="button" aria-label="Add one episode">+1</button><button>Save</button></form></section>
      <section data-entry><h3>Buddy Sync</h3><div id="al-picker"></div><button id="al-sync"></button></section>
      <section class="extras"></section><section class="account"></section><section data-entry class="row"><button id="al-rewatch">Start rewatch</button><button class="danger" id="al-remove">Remove from list</button></section>
      </section></div>`;
			bar = mount.firstElementChild;
			const close = bindPanel(bar.querySelector("#al-anime-trigger"), bar.querySelector(".panel"));
			bar.querySelector("header button").onclick = close;
			for (const [value, label] of Object.entries(AniListAPI.statuses)) bar.querySelector("select").add(new window.Option(label, value));
		}
		const get = (selector) => bar.querySelector(selector);
		for (const name of ["switch", "skip"]) {
			const el = slot(name);
			if (el.parentNode !== get(".extras")) get(".extras").append(el);
			el.hidden = name === "skip" && !isWatch;
		}
		if (slot("nav").parentNode !== get(".account")) get(".account").append(slot("nav"));
		get("header a").textContent = media.title?.english || media.title?.romaji || "AniList";
		get("header a").href = "https://anilist.co/anime/" + media.id;
		const providerName = context.provider.name;
		const logo = get(".provider-logo");
		if (!logo.childNodes.length) {
			logo.dataset.service = providerName;
			logo.textContent = providerName === "AnimeUnity" ? "AU" : "AS";
			const icon = document.querySelector("link[rel~=\"icon\"]");
			if (icon && icon.href && icon.href.startsWith(location.origin + "/")) {
				const img = document.createElement("img");
				img.alt = "";
				img.onload = () => logo.replaceChildren(img);
				img.src = icon.href;
			}
		}
		const label = get(".summary strong");
		label.innerHTML = "<span class=\"desktop-name\"></span><span></span>";
		label.firstChild.textContent = providerName + " ";
		label.lastChild.textContent = isWatch ? String(activeEp || "?") : get("header a").textContent;
		label.setAttribute("aria-label", providerName + " " + label.lastChild.textContent);
		const progressLabel = get(".al-dock-al-value");
		progressLabel.innerHTML = "<span class=\"desktop-name\">AniList </span>" + progress + "/" + (total || "?");
		progressLabel.setAttribute("aria-label", "AniList " + progress + "/" + (total || "?"));
		get(".collapse").onclick = () => {
			const minimized = bar.classList.toggle("minimized");
			get(".collapse").setAttribute("aria-label", minimized ? "Expand dock" : "Minimize dock");
			get(".collapse").textContent = minimized ? "+" : "−";
		};
		get("#al-add").hidden = !!entry || isWatch;
		get("#al-add").onclick = actions.onAdd;
		const mark = isWatch && state.isAhead;
		const status = get(".success");
		status.textContent = isWatch && !mark ? state.isPast ? "Already watched" : "Watched" : "";
		status.hidden = !status.textContent;
		const primary = get("#al-ep-save");
		primary.hidden = !mark && !watch.episode;
		primary.textContent = mark ? `Mark ${activeEp} watched` : `Watch ${watch.episode}`;
		primary.onclick = mark ? () => actions.onSave(activeEp) : () => actions.onWatch(watch.episode);
		get("#al-dock-resume-loading").hidden = !resumeTarget;
		get("#al-dock-resume-loading").textContent = resumeTarget ? Resume.formatTime(resumeTarget) : "";
		bar.querySelectorAll("[data-entry]").forEach((el) => {
			el.hidden = !entry;
		});
		if (!entry) return;
		get("select").value = entry.status;
		get("option[value=\"REPEATING\"]").disabled = true;
		get("select").onchange = (e) => {
			actions.onStatusChange(e.target.value);
			e.target.value = entry.status;
		};
		const input = get("input");
		if (input.dataset.saved !== String(progress)) {
			input.value = progress;
			input.dataset.saved = progress;
		}
		if (total) input.max = total;
		else input.removeAttribute("max");
		get("form").onsubmit = (e) => {
			e.preventDefault();
			actions.onStepProgress(input.valueAsNumber);
		};
		get("#al-ep-dec").disabled = !state.canDecrement;
		get("#al-ep-dec").onclick = () => actions.onStepProgress(progress - 1);
		get("#al-ep-inc").disabled = !state.canIncrement;
		get("#al-ep-inc").onclick = () => actions.onStepProgress(progress + 1);
		get("#al-rewatch").hidden = entry.status !== "COMPLETED";
		get("#al-rewatch").onclick = actions.onRewatch;
		get("#al-remove").onclick = actions.onDelete;
		const buddy = Buddy.extract(entry.notes) || "";
		const picker = get("#al-picker");
		const pickerKey = [
			media.id,
			buddy,
			viewer?.id
		].join("/");
		if (picker.dataset.key !== pickerKey) {
			picker.dataset.key = pickerKey;
			initBuddyPicker(picker, {
				selectedBuddy: buddy,
				viewer,
				defaultBuddy,
				emptyLabel: "Choose buddy",
				onSelect: actions.onBuddyChange,
				onClear: () => actions.onBuddyChange("")
			});
		}
		get("#al-sync").hidden = !state.canSyncBuddy;
		get("#al-sync").textContent = state.buddySyncKind === "resume" ? "Sync resume" : `Sync to episode ${buddyData?.progress || 0}`;
		get("#al-sync").onclick = () => actions.onBuddySync({
			ep: buddyData.progress,
			isCompleted: state.isBuddyCompleted,
			buddyResume: state.buddyResumeToApply,
			syncKind: state.buddySyncKind
		});
	}
	function renderWatchingShelf({ entries, viewer, onLogin, onWatch, onAlternate, alternateName }) {
		const host = scriptHost("al-home-continue-watching");
		const section = document.createElement("section");
		section.className = "shelf";
		section.innerHTML = `<header><h2>Continue Watching</h2><button>View all</button></header><div class="track"></div>
    <dialog aria-label="Continue Watching"><header><h2>Continue Watching</h2><button>Close</button></header>
    <div class="row"><label><input type="checkbox" name="unwatched"> Unwatched</label>
    <label><input type="checkbox" name="buddy"> Buddy</label></div><div class="grid"></div></dialog>`;
		host.shadowRoot.append(section);
		const items = entries.map((entry) => ({
			entry,
			action: watchDecision(entry, entry.media, Resume.getLocal(entry.mediaId), Resume.extract(entry.notes))
		}));
		items.sort((a, b) => Number(!!b.action.resume) - Number(!!a.action.resume) || Number(!!b.action.episode) - Number(!!a.action.episode) || b.entry.updatedAt - a.entry.updatedAt);
		const draw = (mount, list) => {
			mount.replaceChildren();
			for (const { entry, action } of list) {
				const card = document.createElement("article");
				const media = entry.media;
				const title = media.title?.english || media.title?.romaji || "Anime";
				card.innerHTML = "<img alt=\"\" loading=\"lazy\"><strong></strong><span class=\"muted\"></span>";
				const cover = media.coverImage?.large || media.coverImage?.medium;
				if (cover) card.firstElementChild.src = cover;
				else card.firstElementChild.hidden = true;
				card.querySelector("strong").textContent = title;
				card.querySelector("span").textContent = `AniList ${entry.progress}/${media.episodes || "?"}`;
				const control = document.createElement(action.episode ? "button" : "span");
				if (action.episode) {
					control.textContent = action.resume ? `Resume ${action.episode} · ${Resume.formatTime(action.resume.time)}` : `Watch ${action.episode}`;
					control.onclick = () => onWatch(media, action.episode);
				} else control.textContent = action.wait > 0 ? `Next episode in ${Math.ceil(action.wait / 86400)}d` : "Caught up";
				card.append(control);
				if (action.episode) {
					const alternate = document.createElement("button");
					alternate.textContent = alternateName;
					alternate.title = "Watch episode " + action.episode + " on " + alternateName;
					alternate.onclick = async () => {
						alternate.disabled = true;
						try {
							await onAlternate(media, action.episode);
						} finally {
							alternate.disabled = false;
						}
					};
					card.append(alternate);
				}
				mount.append(card);
			}
			if (!list.length) mount.textContent = "No matching anime";
		};
		const dialog = section.querySelector("dialog");
		const view = section.querySelector("header button");
		const track = section.querySelector(".track");
		if (!viewer) {
			view.textContent = "Connect AniList";
			view.onclick = onLogin;
			return host;
		}
		draw(track, items);
		const unwatched = section.querySelector("[name=unwatched]");
		const buddy = section.querySelector("[name=buddy]");
		unwatched.checked = Settings.get().shelfFilterUnwatched;
		buddy.checked = Settings.get().shelfFilterSync;
		const filter = () => draw(section.querySelector(".grid"), items.filter(({ entry, action }) => (!unwatched.checked || action.episode) && (!buddy.checked || Buddy.extract(entry.notes))));
		dialog.onchange = () => {
			Settings.set("shelfFilterUnwatched", unwatched.checked);
			Settings.set("shelfFilterSync", buddy.checked);
			filter();
		};
		view.onclick = () => {
			filter();
			if (dialog.showModal) dialog.showModal();
			else dialog.open = true;
		};
		dialog.querySelector("button").onclick = () => {
			if (dialog.close) dialog.close();
			else dialog.open = false;
		};
		return host;
	}
	function createModal({ id = "al-modal-overlay", className = "", variant = "modal", icon = null, title = "", subtitle = "", body = "", actions = [], onClose = null } = {}) {
		document.getElementById(id)?.remove();
		const isDrawer = variant === "drawer";
		const overlay = document.createElement("dialog");
		overlay.setAttribute("aria-label", title);
		overlay.id = id;
		overlay.className = `al-overlay ${isDrawer ? "al-overlay-drawer" : ""}`.trim();
		const modal = document.createElement("div");
		modal.className = `al-modal ${isDrawer ? "al-drawer" : ""} ${className}`.trim();
		const header = document.createElement("div");
		header.className = "al-modal-header";
		header.innerHTML = `
    <div class="al-modal-header-left">
      ${icon ? `<div class="al-modal-icon">${iconHtml(icon, {
			width: 22,
			height: 22
		})}</div>` : ""}
      <div>
        <h3 class="al-modal-title">${title}</h3>
        ${subtitle ? `<p class="al-modal-subtitle">${subtitle}</p>` : ""}
      </div>
    </div>
    <button type="button" class="al-modal-close-btn" aria-label="Close dialog">
      ${iconHtml(X, {
			width: 18,
			height: 18
		})}
    </button>
  `;
		modal.appendChild(header);
		const bodyEl = document.createElement("div");
		bodyEl.className = "al-modal-body";
		if (typeof body === "string") bodyEl.innerHTML = body;
		else if (body instanceof HTMLElement) bodyEl.appendChild(body);
		modal.appendChild(bodyEl);
		const close = () => {
			if (overlay.open && overlay.close) overlay.close();
			overlay.remove();
			onClose?.();
		};
		overlay.addEventListener("cancel", (e) => {
			e.preventDefault();
			close();
		});
		header.querySelector(".al-modal-close-btn")?.addEventListener("click", (e) => {
			e.stopPropagation();
			close();
		});
		const openedAt = Date.now();
		overlay.onclick = (e) => {
			if (Date.now() - openedAt < 200) return;
			if (e.target === overlay) close();
		};
		const actionsEl = document.createElement("div");
		actionsEl.className = "al-modal-actions";
		const finalActions = actions && actions.length > 0 ? actions : [{
			label: "Done",
			primary: true,
			icon: Check
		}];
		for (const act of finalActions) {
			const btn = document.createElement("button");
			btn.type = "button";
			if (act.id) btn.id = act.id;
			btn.className = `al-btn ${act.primary ? "primary" : act.danger ? "danger" : "secondary"}`.trim();
			btn.innerHTML = `
      ${act.icon ? iconHtml(act.icon, {
				width: 14,
				height: 14
			}) : ""}
      <span>${act.label}</span>
    `;
			btn.onclick = (e) => {
				if (typeof act.onClick === "function") act.onClick({
					close,
					modal,
					overlay,
					event: e
				});
				else close();
			};
			actionsEl.appendChild(btn);
		}
		modal.appendChild(actionsEl);
		overlay.appendChild(modal);
		(document.body || document.documentElement).appendChild(overlay);
		if (overlay.showModal) overlay.showModal();
		else overlay.open = true;
		return {
			overlay,
			modal,
			body: bodyEl,
			close
		};
	}
	function isValidSegment(segment) {
		return Boolean(segment && typeof segment.start === "number" && typeof segment.end === "number" && Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start);
	}
	function resolveSkipSegment({ aniskipOp = null, nativeIntro = null } = {}) {
		if (isValidSegment(aniskipOp)) return {
			...aniskipOp,
			source: aniskipOp.source || "aniskip"
		};
		if (isValidSegment(nativeIntro)) return {
			...nativeIntro,
			source: nativeIntro.source || "native"
		};
		return null;
	}
	function hasPostCredits(edSegment, duration = 0, minRemaining = 5) {
		return Boolean(isValidSegment(edSegment) && typeof duration === "number" && Number.isFinite(duration) && duration > 0 && duration - edSegment.end >= minRemaining);
	}
	function resolveEdSkipTarget({ edSegment = null, duration = 0, minRemaining = 5 } = {}) {
		if (!isValidSegment(edSegment)) return null;
		const postCredits = hasPostCredits(edSegment, duration, minRemaining);
		return {
			target: postCredits ? Math.max(0, edSegment.end - 1) : duration > 0 ? Math.min(duration, edSegment.end) : edSegment.end,
			hasPostCredits: postCredits,
			source: edSegment.source || "aniskip"
		};
	}
	function resolveManualSkipTarget({ currentPos = 0, duration = 0, segment = null, edSegment = null, fallbackDuration = 85 } = {}) {
		const pos = typeof currentPos === "number" && Number.isFinite(currentPos) && currentPos >= 0 ? currentPos : 0;
		const dur = typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : 0;
		const fallback = typeof fallbackDuration === "number" && Number.isFinite(fallbackDuration) && fallbackDuration > 0 ? fallbackDuration : 85;
		if (isValidSegment(segment)) {
			const showStart = Math.max(0, segment.start - 1.5);
			const showEnd = Math.max(showStart, segment.end - 2);
			if (pos >= showStart && pos <= showEnd) return {
				target: Math.max(0, segment.end - 1),
				mode: "segment",
				source: segment.source || "aniskip"
			};
		}
		if (isValidSegment(edSegment)) {
			const showStart = Math.max(0, edSegment.start - 1.5);
			const showEnd = Math.max(showStart, edSegment.end - 2);
			if (pos >= showStart && pos <= showEnd) {
				const edRes = resolveEdSkipTarget({
					edSegment,
					duration: dur
				});
				return {
					target: edRes.target,
					mode: "segment",
					kind: "ed",
					hasPostCredits: edRes.hasPostCredits,
					source: edRes.source
				};
			}
		}
		const rawTarget = pos + fallback;
		return {
			target: dur > 0 ? Math.max(0, Math.min(dur - 1, rawTarget)) : rawTarget,
			mode: "fallback",
			source: "fallback"
		};
	}
	var ANISKIP_API_URL = "https://api.aniskip.com/v2";
	var PRESET_PROVIDERS = [
		"Crunchyroll",
		"Netflix",
		"Prime Video",
		"Disney+",
		"HIDIVE",
		"Fansub"
	];
	function seekPlayerTime(targetSec) {
		if (typeof targetSec !== "number" || isNaN(targetSec) || targetSec < 0) return;
		const t = Math.max(0, Math.round(targetSec * 10) / 10);
		document.querySelectorAll("iframe").forEach((frame) => {
			try {
				frame.contentWindow?.postMessage({
					type: "AU_SEEK_PLAYER",
					time: t
				}, "*");
			} catch (_) {}
		});
		const v = document.querySelector("video");
		if (v) try {
			v.currentTime = t;
		} catch (_) {}
	}
	function getSubmitterId() {
		let id = Storage.get("aniskip_submitter_id");
		if (!id) {
			if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") id = crypto.randomUUID();
			else id = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
				const r = Math.random() * 16 | 0;
				return (c === "x" ? r : r & 3 | 8).toString(16);
			});
			Storage.set("aniskip_submitter_id", id);
		}
		return id;
	}
	function getSavedProvider() {
		return Storage.get("aniskip_provider") || "Crunchyroll";
	}
	function saveProvider(val) {
		if (val && typeof val === "string") Storage.set("aniskip_provider", val.trim());
	}
	function getVoteStatus(skipId) {
		if (!skipId) return null;
		return Storage.get(`aniskip_vote_${skipId}`) || null;
	}
	async function voteSkipTime({ skipId, voteType }) {
		if (!skipId || !voteType) return false;
		if (getVoteStatus(skipId) === voteType) {
			showToast("Already voted on AniSkip", false, 2e3);
			return false;
		}
		try {
			const res = await fetch(`${ANISKIP_API_URL}/skip-times/vote/${skipId}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ voteType })
			});
			if (res.status === 429) {
				showToast("AniSkip: Vote limit reached. Try again later.", true, 3e3);
				return false;
			}
			if (!res.ok) {
				const errData = await res.json().catch(() => ({}));
				Logger.warn("AniSkip vote failed:", errData);
				showToast(errData.message || "Failed to submit vote", true, 3e3);
				return false;
			}
			Storage.set(`aniskip_vote_${skipId}`, voteType);
			showToast(`✓ AniSkip: ${voteType === "upvote" ? "Upvote recorded!" : "Downvote recorded!"}`, false, 2500);
			return true;
		} catch (err) {
			Logger.error("AniSkip vote error:", err);
			showToast("Connection error with AniSkip", true, 3e3);
			return false;
		}
	}
	async function createSkipTime({ malId, epNum, skipType = "op", startTime, endTime, episodeLength, providerName = "Crunchyroll" }) {
		if (!malId || !epNum) throw new Error("Missing anime or episode metadata");
		const start = Math.max(0, Math.round(startTime * 10) / 10);
		const end = Math.round(endTime * 10) / 10;
		const duration = Math.round((episodeLength || 0) * 10) / 10;
		const interval = end - start;
		if (interval < 5) throw new Error("Interval must be at least 5 seconds");
		if (interval > 240) throw new Error("Interval cannot exceed 4 minutes");
		const effectiveProvider = String(providerName || "Crunchyroll").trim();
		saveProvider(effectiveProvider);
		const payload = {
			skipType,
			providerName: effectiveProvider,
			startTime: start,
			endTime: end,
			episodeLength: duration > 0 ? duration : Math.max(end + 60, 1420),
			submitterId: getSubmitterId()
		};
		const res = await fetch(`${ANISKIP_API_URL}/skip-times/${malId}/${epNum}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload)
		});
		if (res.status === 429) throw new Error("Daily submission limit reached for this episode (max 10/day)");
		const data = await res.json().catch(() => ({}));
		if (!res.ok) throw new Error(data.message || `AniSkip Error (${res.status})`);
		return { skipId: data.skipId };
	}
	var dockContainer = null;
	var dockState = null;
	var lastPlaybackTime = 0;
	var lastPlaybackDuration = 0;
	function isAniSkipDockOpen() {
		return Boolean(dockContainer?.isConnected);
	}
	function broadcastDockState(isOpen) {
		document.querySelectorAll("iframe").forEach((frame) => {
			try {
				frame.contentWindow?.postMessage({
					type: "AU_ANISKIP_DOCK_STATE",
					open: isOpen
				}, "*");
			} catch (_) {}
		});
	}
	function requestPlayerCurrentTime() {
		document.querySelectorAll("iframe").forEach((frame) => {
			try {
				frame.contentWindow?.postMessage({ type: "AU_REQUEST_CURRENT_TIME" }, "*");
			} catch (_) {}
		});
	}
	function dismissAniSkipDock() {
		broadcastDockState(false);
		dockContainer?.remove();
		dockContainer = null;
		dockState = null;
	}
	function getCurrentPlaybackTime() {
		const v = document.querySelector("video");
		if (v && typeof v.currentTime === "number" && !isNaN(v.currentTime)) return v.currentTime;
		return lastPlaybackTime;
	}
	function getRecommendedDuration() {
		const settings = Settings.get();
		return typeof settings.skipFallbackDuration === "number" && settings.skipFallbackDuration > 0 ? settings.skipFallbackDuration : 85;
	}
	function openAniSkipDock({ malId, epNum, currentTime = 0, duration = 0, initialStart = null, initialEnd = null, skipType = "op", existingOp = null, existingEd = null, provider, onSuccess }) {
		if (typeof currentTime === "number" && currentTime > 0) lastPlaybackTime = currentTime;
		if (typeof duration === "number" && duration > 0) lastPlaybackDuration = duration;
		const currentPos = Math.max(0, Math.round((currentTime || lastPlaybackTime || 0) * 10) / 10);
		const totalDur = Math.round((duration || lastPlaybackDuration || 0) * 10) / 10;
		const recDuration = getRecommendedDuration();
		const isEditing = typeof initialStart === "number";
		const start = isEditing ? initialStart : currentPos;
		const end = typeof initialEnd === "number" ? initialEnd : totalDur > 0 ? Math.min(totalDur, start + recDuration) : start + recDuration;
		dockState = {
			malId,
			epNum,
			skipType: skipType || "op",
			providerName: getSavedProvider(),
			startTime: start,
			endTime: Math.round(end * 10) / 10,
			episodeLength: totalDur,
			isManualIn: isEditing,
			isManualOut: isEditing,
			activeTarget: "in",
			lastManualTarget: isEditing ? "in" : null,
			lastCustomStart: isEditing ? initialStart : null,
			lastCustomEnd: isEditing ? initialEnd : null,
			existingOp,
			existingEd,
			provider,
			onSuccess
		};
		broadcastDockState(true);
		requestPlayerCurrentTime();
		if (isEditing) seekPlayerTime(start);
		renderAniSkipDock();
	}
	function applyInPoint(timeOverride = null) {
		if (!dockState) return;
		const cur = typeof timeOverride === "number" ? timeOverride : getCurrentPlaybackTime();
		const recDuration = getRecommendedDuration();
		const curSec = Math.round(cur);
		const inSec = Math.round(dockState.startTime);
		if (Math.abs(cur - dockState.startTime) < 1 || curSec === inSec) dockState.startTime = Math.max(0, inSec - 1);
		else dockState.startTime = Math.max(0, Math.round(cur * 10) / 10);
		seekPlayerTime(dockState.startTime);
		dockState.isManualIn = true;
		dockState.activeTarget = "in";
		dockState.lastManualTarget = "in";
		if (!dockState.isManualOut || dockState.endTime <= dockState.startTime) {
			const totalDur = dockState.episodeLength || 0;
			const smartEnd = totalDur > 0 ? Math.min(totalDur, dockState.startTime + recDuration) : dockState.startTime + recDuration;
			dockState.endTime = Math.round(smartEnd * 10) / 10;
		}
		renderAniSkipDock();
	}
	function applyOutPoint(timeOverride = null) {
		if (!dockState) return;
		const cur = typeof timeOverride === "number" ? timeOverride : getCurrentPlaybackTime();
		const recDuration = getRecommendedDuration();
		const curSec = Math.round(cur);
		const outSec = Math.round(dockState.endTime);
		if (Math.abs(cur - dockState.endTime) < 1 || curSec === outSec) dockState.endTime = Math.max(dockState.startTime + 5, outSec - 1);
		else dockState.endTime = Math.round(cur * 10) / 10;
		seekPlayerTime(dockState.endTime);
		dockState.isManualOut = true;
		dockState.activeTarget = "out";
		dockState.lastManualTarget = "out";
		if (!dockState.isManualIn || dockState.startTime >= dockState.endTime) dockState.startTime = Math.max(0, Math.round((dockState.endTime - recDuration) * 10) / 10);
		renderAniSkipDock();
	}
	function handleAniSkipArrow(key) {
		if (!dockState) return;
		const delta = key === "ArrowLeft" || key === "ArrowDown" ? -1 : 1;
		if ((dockState.activeTarget || "in") === "in") {
			const nextStart = Math.max(0, Math.round((dockState.startTime + delta) * 10) / 10);
			if (nextStart < dockState.endTime - 5 || !dockState.isManualOut) {
				dockState.startTime = nextStart;
				dockState.isManualIn = true;
				dockState.lastManualTarget = "in";
				seekPlayerTime(dockState.startTime);
				if (!dockState.isManualOut) dockState.endTime = Math.round((dockState.startTime + getRecommendedDuration()) * 10) / 10;
			}
		} else {
			const nextEnd = Math.max(dockState.startTime + 5, Math.round((dockState.endTime + delta) * 10) / 10);
			dockState.endTime = nextEnd;
			dockState.isManualOut = true;
			dockState.lastManualTarget = "out";
			seekPlayerTime(dockState.endTime);
		}
		renderAniSkipDock();
	}
	function toggleAutoCustomDuration() {
		if (!dockState) return;
		const recDuration = getRecommendedDuration();
		const totalDur = dockState.episodeLength || 0;
		if (dockState.isManualIn && dockState.isManualOut) {
			dockState.lastCustomStart = dockState.startTime;
			dockState.lastCustomEnd = dockState.endTime;
			if (dockState.lastManualTarget === "out") {
				dockState.startTime = Math.max(0, Math.round((dockState.endTime - recDuration) * 10) / 10);
				dockState.isManualIn = false;
				seekPlayerTime(dockState.startTime);
			} else {
				const smartEnd = totalDur > 0 ? Math.min(totalDur, dockState.startTime + recDuration) : dockState.startTime + recDuration;
				dockState.endTime = Math.round(smartEnd * 10) / 10;
				dockState.isManualOut = false;
				seekPlayerTime(dockState.endTime);
			}
		} else if (typeof dockState.lastCustomStart === "number" && typeof dockState.lastCustomEnd === "number") {
			dockState.startTime = dockState.lastCustomStart;
			dockState.endTime = dockState.lastCustomEnd;
			dockState.isManualIn = true;
			dockState.isManualOut = true;
			seekPlayerTime(dockState.startTime);
		}
		renderAniSkipDock();
	}
	function handleAniSkipHotkey(action, currentTime = 0, duration = 0, context = {}) {
		const { malId, epNum, provider, onSuccess, existingOp = null, existingEd = null, skipType = null } = context;
		if (!malId || !epNum) return;
		if (typeof currentTime === "number" && currentTime > 0) lastPlaybackTime = currentTime;
		if (typeof duration === "number" && duration > 0) lastPlaybackDuration = duration;
		if (!dockState) openAniSkipDock({
			malId,
			epNum,
			currentTime,
			duration,
			skipType: skipType || (duration > 0 && currentTime > duration * .5 ? "ed" : "op"),
			existingOp,
			existingEd,
			provider,
			onSuccess
		});
		if (action === "start") applyInPoint(currentTime);
		else if (action === "end") applyOutPoint(currentTime);
	}
	function renderAniSkipDock() {
		if (!dockState) return;
		const mountPoint = document.fullscreenElement || slot("calibration");
		if (!dockContainer) {
			dockContainer = document.createElement("div");
			dockContainer.id = "al-aniskip-dock";
			dockContainer.className = "al-aniskip-dock";
			dockContainer.addEventListener("mouseenter", requestPlayerCurrentTime);
		}
		if (dockContainer.parentElement !== mountPoint) mountPoint.appendChild(dockContainer);
		const { skipType, providerName, startTime, endTime, isManualIn, isManualOut, activeTarget } = dockState;
		const interval = Math.round((endTime - startTime) * 10) / 10;
		const isValid = interval >= 5 && interval <= 240;
		const isPreset = PRESET_PROVIDERS.includes(providerName);
		const isAllManual = isManualIn && isManualOut;
		const recDuration = getRecommendedDuration();
		dockContainer.innerHTML = `
    <div class="al-dock-inner">
      <div class="al-dock-contrib-row">
        <!-- Type Selector -->
        <div class="al-dock-types">
          <button type="button" class="al-dock-type ${skipType === "op" ? "is-active" : ""}" data-type="op" title="Opening sequence">
            OP
          </button>
          <button type="button" class="al-dock-type ${skipType === "ed" ? "is-active" : ""}" data-type="ed" title="Ending sequence">
            ED
          </button>
        </div>

        <!-- Guided Provider Selector -->
        <div class="al-dock-provider-wrap" title="Video source / release provider">
          <span class="al-dock-provider-icon">${iconHtml(Tv, {
			width: 12,
			height: 12
		})}</span>
          <select class="al-dock-provider-select">
            ${PRESET_PROVIDERS.map((p) => `<option value="${p}" ${providerName === p ? "selected" : ""}>${p}</option>`).join("")}
            <option value="custom" ${!isPreset ? "selected" : ""}>Custom...</option>
          </select>
          <input type="text" class="al-dock-provider-custom ${!isPreset ? "" : "is-hidden"}" placeholder="Provider" spellcheck="false" />
        </div>

        <!-- Live Duration & Status Toggle Button (Auto vs Custom) -->
        <button type="button" class="al-dock-dur-btn al-dock-dur-badge ${isValid ? "is-valid" : "is-invalid"} ${isAllManual ? "is-custom" : "is-auto"}" title="${isAllManual ? `Click to recalculate Auto duration from ${dockState.lastManualTarget === "out" ? "Out" : "In"}` : `Assisted auto duration (${recDuration}s). Click to restore custom`}">
          ${interval}s ${isAllManual ? "Custom ✓" : "Auto"}
        </button>

        <!-- Submit Action with Enter badge -->
        <button type="button" class="al-dock-submit-btn ${isValid ? "" : "is-disabled"}" title="Submit to AniSkip (Key: Enter)">
          <span class="al-dock-kbd">↵</span>
          <span>Submit</span>
        </button>

        <!-- Close Action -->
        <button type="button" class="al-dock-close-btn" title="Close dock (Key: Esc)">
          ${iconHtml(X, {
			width: 13,
			height: 13
		})}
        </button>
      </div>

      <div class="al-dock-contrib-row">
        <!-- In Point Split-Pill (Left: Set/Mark with [, Right: Preview Seek) -->
        <div class="al-dock-split-pill ${isManualIn ? "is-manual" : "is-auto"} ${activeTarget === "in" ? "is-active-target" : ""}" title="Left: Set In (Key: [) | Right: Jump to In point">
          <button type="button" class="al-dock-pill-btn al-dock-in-mark" title="Set In (Key: [). Click repeatedly to step 1s back">
            <span class="al-dock-kbd">[</span>
            <span class="al-dock-pill-tag">In</span>
          </button>
          <button type="button" class="al-dock-pill-btn al-dock-in-seek" title="Seek video to ${Resume.formatTime(startTime)}">
            <b class="al-dock-pill-time">${Resume.formatTime(startTime)}</b>
            <span class="al-dock-pill-arrow">⤏</span>
          </button>
        </div>

        <!-- Out Point Split-Pill (Left: Set/Mark with ], Right: Preview Seek) -->
        <div class="al-dock-split-pill ${isManualOut ? "is-manual" : "is-auto"} ${activeTarget === "out" ? "is-active-target" : ""}" title="Left: Set Out (Key: ]) | Right: Jump to Out point">
          <button type="button" class="al-dock-pill-btn al-dock-out-mark" title="Set Out (Key: ]). Click repeatedly to step 1s back">
            <span class="al-dock-kbd">]</span>
            <span class="al-dock-pill-tag">Out</span>
          </button>
          <button type="button" class="al-dock-pill-btn al-dock-out-seek" title="Seek video to ${Resume.formatTime(endTime)}">
            <b class="al-dock-pill-time">${Resume.formatTime(endTime)}</b>
            <span class="al-dock-pill-arrow">⤏</span>
          </button>
        </div>
      </div>
    </div>
  `;
		dockContainer.querySelectorAll(".al-dock-type").forEach((btn) => {
			btn.addEventListener("click", (e) => {
				e.stopPropagation();
				const nextType = btn.dataset.type || "op";
				if (dockState.skipType === nextType) return;
				dockState.skipType = nextType;
				const existing = nextType === "ed" ? dockState.existingEd : dockState.existingOp;
				if (existing && typeof existing.start === "number" && typeof existing.end === "number") {
					dockState.startTime = existing.start;
					dockState.endTime = existing.end;
					dockState.isManualIn = true;
					dockState.isManualOut = true;
					dockState.lastCustomStart = existing.start;
					dockState.lastCustomEnd = existing.end;
				} else {
					const cur = Math.max(0, Math.round(getCurrentPlaybackTime() * 10) / 10);
					const rec = getRecommendedDuration();
					const totalDur = dockState.episodeLength || 0;
					dockState.startTime = cur;
					dockState.endTime = Math.round((totalDur > 0 ? Math.min(totalDur, cur + rec) : cur + rec) * 10) / 10;
					dockState.isManualIn = false;
					dockState.isManualOut = false;
				}
				renderAniSkipDock();
			});
		});
		const providerSelect = dockContainer.querySelector(".al-dock-provider-select");
		const providerCustom = dockContainer.querySelector(".al-dock-provider-custom");
		providerCustom.value = isPreset ? "" : providerName;
		providerSelect?.addEventListener("change", (e) => {
			const val = e.target.value;
			if (val === "custom") {
				providerCustom.classList.remove("is-hidden");
				providerCustom.focus();
				if (providerCustom.value) {
					dockState.providerName = providerCustom.value;
					saveProvider(providerCustom.value);
				}
			} else {
				providerCustom.classList.add("is-hidden");
				dockState.providerName = val;
				saveProvider(val);
			}
		});
		providerCustom?.addEventListener("input", (e) => {
			dockState.providerName = e.target.value;
			saveProvider(e.target.value);
		});
		dockContainer.querySelector(".al-dock-in-mark")?.addEventListener("click", (e) => {
			e.stopPropagation();
			applyInPoint();
		});
		dockContainer.querySelector(".al-dock-in-seek")?.addEventListener("click", (e) => {
			e.stopPropagation();
			dockState.activeTarget = "in";
			seekPlayerTime(dockState.startTime);
			renderAniSkipDock();
		});
		dockContainer.querySelector(".al-dock-out-mark")?.addEventListener("click", (e) => {
			e.stopPropagation();
			applyOutPoint();
		});
		dockContainer.querySelector(".al-dock-out-seek")?.addEventListener("click", (e) => {
			e.stopPropagation();
			dockState.activeTarget = "out";
			seekPlayerTime(dockState.endTime);
			renderAniSkipDock();
		});
		dockContainer.querySelector(".al-dock-dur-btn")?.addEventListener("click", (e) => {
			e.stopPropagation();
			toggleAutoCustomDuration();
		});
		dockContainer.querySelector(".al-dock-submit-btn")?.addEventListener("click", async (e) => {
			e.stopPropagation();
			if (!isValid) return;
			await submitCurrentDock();
		});
		dockContainer.querySelector(".al-dock-close-btn")?.addEventListener("click", (e) => {
			e.stopPropagation();
			dismissAniSkipDock();
		});
	}
	async function submitCurrentDock() {
		if (!dockState) return;
		const btn = dockContainer?.querySelector(".al-dock-submit-btn");
		if (btn) {
			btn.disabled = true;
			btn.innerHTML = `${iconHtml(LoaderCircle, {
				width: 12,
				height: 12
			})} <span>Saving...</span>`;
		}
		try {
			const res = await createSkipTime({
				malId: dockState.malId,
				epNum: dockState.epNum,
				skipType: dockState.skipType,
				startTime: dockState.startTime,
				endTime: dockState.endTime,
				episodeLength: dockState.episodeLength,
				providerName: dockState.providerName
			});
			showToast("✓ Skip time saved to AniSkip!", false, 3e3);
			const successData = {
				start: dockState.startTime,
				end: dockState.endTime,
				episodeLength: dockState.episodeLength,
				skipType: dockState.skipType,
				skipId: res.skipId
			};
			const cb = dockState.onSuccess;
			dismissAniSkipDock();
			if (typeof cb === "function") cb(successData);
		} catch (err) {
			Logger.error("AniSkip submission failed:", err);
			showToast(`AniSkip: ${err.message}`, true, 4e3);
			if (btn) {
				btn.disabled = false;
				btn.innerHTML = `<span class="al-dock-kbd">↵</span> <span>Submit</span>`;
			}
		}
	}
	window.addEventListener("keydown", (e) => {
		if (!isAniSkipDockOpen()) return;
		const tag = e.composedPath()[0]?.tagName?.toLowerCase();
		if (tag === "input" || tag === "textarea" || tag === "select") return;
		if (e.key === "Escape") {
			e.preventDefault();
			dismissAniSkipDock();
		} else if (e.key === "Enter") {
			e.preventDefault();
			submitCurrentDock();
		} else if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
			e.preventDefault();
			handleAniSkipArrow(e.key);
		}
	});
	window.addEventListener("message", (e) => {
		if (e.data?.type === "AL_PLAYBACK_STATE") {
			if (typeof e.data.currentTime === "number" && !isNaN(e.data.currentTime)) lastPlaybackTime = e.data.currentTime;
			if (typeof e.data.duration === "number" && !isNaN(e.data.duration) && e.data.duration > 0) lastPlaybackDuration = e.data.duration;
		} else if (e.data?.type === "AU_ANISKIP_ARROW") handleAniSkipArrow(e.data.key);
	});
	window.addEventListener("focus", () => {
		if (isAniSkipDockOpen()) requestPlayerCurrentTime();
	});
	var cache = new Map();
	var activeMalId = null;
	var activeEp = null;
	var aniskipOp = null;
	var aniskipEd = null;
	var nativeIntro = null;
	var nativeOutro = null;
	var activeOp = null;
	var activeEd = null;
	var activeDuration = 0;
	var fetchToken = 0;
	var episodeAutoSkipOverride = null;
	var currentProvider = null;
	var lastKnownCurrentTime = 0;
	var lastKnownDuration = 0;
	function resetSkipPage() {
		++fetchToken;
		activeMalId = activeEp = aniskipOp = aniskipEd = nativeIntro = nativeOutro = null;
		activeOp = activeEd = episodeAutoSkipOverride = currentProvider = null;
		lastKnownCurrentTime = lastKnownDuration = activeDuration = 0;
		dismissAniSkipDock();
	}
	function syncActiveOp() {
		activeOp = resolveSkipSegment({
			aniskipOp,
			nativeIntro
		});
		activeEd = resolveSkipSegment({
			aniskipOp: aniskipEd,
			nativeIntro: nativeOutro
		});
	}
	function isEpisodeAutoSkipActive() {
		if (episodeAutoSkipOverride !== null) return episodeAutoSkipOverride;
		return Settings.get().autoSkip;
	}
	function toggleEpisodeAutoSkip() {
		episodeAutoSkipOverride = !isEpisodeAutoSkipActive();
		broadcastOp();
		renderAutoSkipButton(currentProvider);
		return episodeAutoSkipOverride;
	}
	function getEffectiveIds() {
		return {
			malId: activeMalId || currentProvider?.getAnimeInfo?.()?.malId || null,
			epNum: activeEp || currentProvider?.getActiveEpisode?.() || 1
		};
	}
	function handleSuccessfulContribution(newData) {
		if (newData?.skipType === "ed" || newData?.skipType === "mixed-ed") aniskipEd = {
			...newData,
			source: "aniskip"
		};
		else aniskipOp = {
			...newData,
			source: "aniskip"
		};
		syncActiveOp();
		const { malId, epNum } = getEffectiveIds();
		if (malId && epNum) {
			const cacheKey = `${malId}_${epNum}`;
			cache.set(cacheKey, {
				op: aniskipOp,
				ed: aniskipEd,
				queriedLength: activeDuration
			});
		}
		broadcastOp();
		renderAutoSkipButton(currentProvider);
	}
	function openSkipContribute() {
		const { malId, epNum } = getEffectiveIds();
		if (!malId) {
			Logger.warn("Cannot open AniSkip dock: MAL ID missing");
			return false;
		}
		const dur = activeDuration || lastKnownDuration;
		const preferEd = dur > 0 && lastKnownCurrentTime > dur * .5;
		const initialType = preferEd ? "ed" : "op";
		const seg = preferEd ? activeEd : activeOp;
		openAniSkipDock({
			malId,
			epNum,
			currentTime: lastKnownCurrentTime,
			duration: dur,
			initialStart: seg?.start ?? null,
			initialEnd: seg?.end ?? null,
			skipType: seg?.skipType || initialType,
			existingOp: activeOp,
			existingEd: activeEd,
			provider: currentProvider,
			onSuccess: handleSuccessfulContribution
		});
		return true;
	}
	function renderAutoSkipButton(provider) {
		if (!provider?.isWatchPage()) return;
		if (provider) currentProvider = provider;
		const container = slot("skip");
		if (!container) return;
		if (!currentProvider?.isWatchPage?.()) {
			container.innerHTML = "";
			container.style.display = "none";
			container.dataset.rendered = "0";
			return;
		}
		container.style.display = "";
		const settings = Settings.get();
		const isActive = isEpisodeAutoSkipActive();
		const hasAnySegment = Boolean(activeOp || activeEd);
		const dur = activeDuration || lastKnownDuration;
		const inOpWindow = Boolean(activeOp && !isActive && lastKnownCurrentTime >= Math.max(0, activeOp.start - 1.5) && lastKnownCurrentTime <= Math.max(activeOp.start, activeOp.end - 2));
		const inEdWindow = Boolean(!inOpWindow && activeEd && !isActive && lastKnownCurrentTime >= Math.max(0, activeEd.start - 1.5) && lastKnownCurrentTime <= Math.max(activeEd.start, activeEd.end - 2));
		const inSkipWindow = inOpWindow || inEdWindow;
		const voteSeg = inEdWindow || activeEd && dur > 0 && lastKnownCurrentTime > dur * .5 || !activeOp ? activeEd : activeOp;
		const currentVote = settings.communityAniSkip && voteSeg?.skipId ? getVoteStatus(voteSeg.skipId) : null;
		const renderKey = `${activeOp ? `${activeOp.start}-${activeOp.end}-${activeOp.source || "aniskip"}-${activeOp.skipId || ""}` : "none"}|${activeEd ? `${activeEd.start}-${activeEd.end}-${activeEd.source || "aniskip"}-${activeEd.skipId || ""}` : "none"}|${isActive}|${settings.communityAniSkip}|${inOpWindow}|${inEdWindow}|${voteSeg?.skipId || ""}|${currentVote || ""}`;
		if (container.__lastSkipKey === renderKey && container.dataset.rendered === "1") return;
		container.__lastSkipKey = renderKey;
		container.dataset.rendered = "1";
		if (!hasAnySegment) {
			slot("now").replaceChildren();
			if (!settings.communityAniSkip) {
				container.innerHTML = "";
				return;
			}
			container.innerHTML = `
      <div class="al-dock-skip-cluster">
        <button type="button" class="al-dock-chip is-pending" id="al-skip-add-btn" title="Add intro / ending timestamps (Key: [ / ])">
          ${iconHtml(Plus, {
				width: 11,
				height: 11
			})}
          <span>Intro/ED</span>
        </button>
      </div>
    `;
			container.querySelector("#al-skip-add-btn")?.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				openSkipContribute();
			});
			return;
		}
		const srcLabel = (activeOp || activeEd).source === "native" ? "Native" : "AniSkip";
		const nowLabel = inEdWindow ? "Skip ending" : "Skip intro";
		const voteKindLabel = voteSeg === activeEd ? "ED" : "OP";
		container.innerHTML = `
    <div class="al-dock-skip-cluster">
      <button type="button" class="al-dock-chip al-is-toggle ${isActive ? "is-tracked" : "is-pending"}" id="al-skip-toggle-btn" title="${srcLabel}: ${isActive ? "Auto-skip ON (OP & ED)" : "Auto-skip OFF"}">
        ${iconHtml(SkipForward, {
			width: 11,
			height: 11
		})}
        <span>Auto-skip ${isActive ? "on" : "off"}</span>
      </button>
      ${settings.communityAniSkip && voteSeg?.skipId ? `
        <div class="al-skip-pill-votes" title="Vote ${voteKindLabel} skip timing">
          <button type="button" class="al-skip-vote-btn is-upvote ${currentVote === "upvote" ? "is-voted" : ""}" title="Accurate ${voteKindLabel} (+1)">
            ${iconHtml(ThumbsUp, {
			width: 11,
			height: 11
		})}
          </button>
          <button type="button" class="al-skip-vote-btn is-downvote ${currentVote === "downvote" ? "is-voted" : ""}" title="Inaccurate ${voteKindLabel} (-1)">
            ${iconHtml(ThumbsDown, {
			width: 11,
			height: 11
		})}
          </button>
        </div>
      ` : ""}
      ${settings.communityAniSkip ? `
        <button type="button" class="al-dock-step-btn" id="al-skip-edit-btn" title="Calibrate OP / ED (Key: [ / ])">
          ${iconHtml(Pencil, {
			width: 10,
			height: 10
		})}
        </button>
      ` : ""}
    </div>
  `;
		const now = slot("now");
		now.replaceChildren();
		if (inSkipWindow) {
			const button = document.createElement("button");
			button.id = "al-skip-now-btn";
			button.textContent = nowLabel;
			button.onclick = triggerSkip;
			now.append(button);
		}
		container.querySelector("#al-skip-toggle-btn")?.addEventListener("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			toggleEpisodeAutoSkip();
		});
		container.querySelector(".is-upvote")?.addEventListener("click", async (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (await voteSkipTime({
				skipId: voteSeg.skipId,
				voteType: "upvote"
			})) renderAutoSkipButton(currentProvider);
		});
		container.querySelector(".is-downvote")?.addEventListener("click", async (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (await voteSkipTime({
				skipId: voteSeg.skipId,
				voteType: "downvote"
			})) renderAutoSkipButton(currentProvider);
		});
		container.querySelector("#al-skip-edit-btn")?.addEventListener("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			openSkipContribute();
		});
	}
	function broadcastOp() {
		const settings = Settings.get();
		const msg = {
			type: "AU_SKIP_OP",
			op: activeOp,
			ed: activeEd,
			autoSkip: isEpisodeAutoSkipActive(),
			skipFallbackDuration: settings.skipFallbackDuration
		};
		document.querySelectorAll("iframe").forEach((frame) => {
			try {
				frame.contentWindow?.postMessage(msg, "*");
			} catch (_) {}
		});
	}
	async function checkSkipIntro(malId, epNum, duration = 0) {
		if (!malId || !epNum) return;
		const roundedDur = Math.round(duration || 0);
		const isNew = malId !== activeMalId || epNum !== activeEp;
		const isEpSwitch = activeMalId !== null && malId !== activeMalId || activeEp !== null && epNum !== activeEp;
		if (isNew) {
			activeMalId = malId;
			activeEp = epNum;
			activeDuration = roundedDur;
			aniskipOp = null;
			aniskipEd = null;
			if (isEpSwitch) {
				nativeIntro = null;
				nativeOutro = null;
			}
			syncActiveOp();
			episodeAutoSkipOverride = null;
			broadcastOp();
			renderAutoSkipButton(currentProvider);
		} else if (roundedDur > 0) activeDuration = roundedDur;
		const cacheKey = `${malId}_${epNum}`;
		if (cache.has(cacheKey)) {
			const cached = cache.get(cacheKey);
			if (!(roundedDur > 0 && !cached?.op && cached?.queriedLength === 0)) {
				aniskipOp = cached?.op || null;
				aniskipEd = cached?.ed || null;
				syncActiveOp();
				broadcastOp();
				renderAutoSkipButton(currentProvider);
				return;
			}
		}
		const token = ++fetchToken;
		try {
			const res = await fetch(`https://api.aniskip.com/v2/skip-times/${malId}/${epNum}?types=op&types=ed&episodeLength=${activeDuration}`);
			if (token !== fetchToken) return;
			if (!res.ok) {
				aniskipOp = null;
				aniskipEd = null;
				cache.set(cacheKey, {
					op: null,
					ed: null,
					queriedLength: activeDuration
				});
				syncActiveOp();
				broadcastOp();
				renderAutoSkipButton(currentProvider);
				return;
			}
			const data = await res.json();
			const toSegment = (r) => r ? {
				start: r.interval.startTime,
				end: r.interval.endTime,
				episodeLength: r.episodeLength || 0,
				skipType: r.skipType,
				skipId: r.skipId,
				source: "aniskip"
			} : null;
			const op = data.results?.find((r) => r.skipType === "op" || r.skipType === "mixed-op");
			const ed = data.results?.find((r) => r.skipType === "ed" || r.skipType === "mixed-ed");
			aniskipOp = toSegment(op);
			aniskipEd = toSegment(ed);
			cache.set(cacheKey, {
				op: aniskipOp,
				ed: aniskipEd,
				queriedLength: activeDuration
			});
			syncActiveOp();
			Logger.info(`📡 AniSkip result for Ep ${epNum}:`, activeOp || "No opening found");
			broadcastOp();
			renderAutoSkipButton(currentProvider);
		} catch (err) {
			Logger.warn("AniSkip fetch failed:", err);
			syncActiveOp();
			broadcastOp();
			renderAutoSkipButton(currentProvider);
		}
	}
	function handleHotkeyAction(action, timeOverride = null) {
		if (!Settings.get().communityAniSkip) return;
		const { malId, epNum } = getEffectiveIds();
		if (!malId) return;
		handleAniSkipHotkey(action, typeof timeOverride === "number" ? timeOverride : lastKnownCurrentTime, activeDuration || lastKnownDuration, {
			malId,
			epNum,
			existingOp: activeOp,
			existingEd: activeEd,
			provider: currentProvider,
			onSuccess: handleSuccessfulContribution
		});
	}
	function triggerSkip() {
		document.querySelectorAll("iframe").forEach((frame) => {
			try {
				frame.contentWindow?.postMessage({ type: "AU_TRIGGER_SKIP" }, "*");
			} catch (_) {}
		});
		const topVideo = document.querySelector("video");
		if (topVideo) {
			const fallbackDuration = Settings.get().skipFallbackDuration || 85;
			const resolution = resolveManualSkipTarget({
				currentPos: topVideo.currentTime || 0,
				duration: topVideo.duration || 0,
				segment: activeOp,
				edSegment: activeEd,
				fallbackDuration
			});
			topVideo.currentTime = resolution.target;
			showToast(resolution.source === "fallback" ? `⏩ Skipped +${fallbackDuration}s` : resolution.kind === "ed" ? resolution.hasPostCredits ? "⏩ Skipped ending -> Post-credits" : "⏩ Ending skipped (no post-credits)" : `⏩ Skipped intro (${resolution.source === "native" ? "Native" : "AniSkip"})`, false, 2e3);
		}
	}
	function initSkipIntroTop() {
		window.addEventListener("message", (e) => {
			if (!currentProvider?.isWatchPage()) return;
			if (e.data?.type === "AU_FRAME_READY" || e.data?.type === "AL_PLAYER_READY") {
				const frameDur = e.data.duration ? Math.round(e.data.duration) : 0;
				if (frameDur > 0 && !aniskipOp && activeMalId && activeEp) checkSkipIntro(activeMalId, activeEp, frameDur);
				else broadcastOp();
			} else if (e.data?.type === "AU_NATIVE_TIMESTAMPS" && (e.data.intro || e.data.outro)) {
				const prevKey = `${activeOp?.start || ""}-${activeOp?.end || ""}|${activeEd?.start || ""}-${activeEd?.end || ""}`;
				if (e.data.intro) nativeIntro = {
					start: e.data.intro.start,
					end: e.data.intro.end,
					episodeLength: activeDuration || lastKnownDuration,
					skipType: "op",
					source: "native"
				};
				if (e.data.outro) nativeOutro = {
					start: e.data.outro.start,
					end: e.data.outro.end,
					episodeLength: activeDuration || lastKnownDuration,
					skipType: "ed",
					source: "native"
				};
				syncActiveOp();
				const nextKey = `${activeOp?.start || ""}-${activeOp?.end || ""}|${activeEd?.start || ""}-${activeEd?.end || ""}`;
				if ((activeOp || activeEd) && nextKey !== prevKey) {
					broadcastOp();
					renderAutoSkipButton(currentProvider);
					if (activeOp && !document.getElementById("al-dock-banner")?.textContent) showToast(`⏩ Intro ready (${activeOp.source === "native" ? "Native" : "AniSkip"})`, false, 1800);
				}
			} else if (e.data?.type === "AL_PLAYBACK_STATE") {
				if (typeof e.data.currentTime === "number") lastKnownCurrentTime = e.data.currentTime;
				if (typeof e.data.duration === "number" && e.data.duration > 0) lastKnownDuration = e.data.duration;
				if ((activeOp || activeEd) && !isEpisodeAutoSkipActive()) renderAutoSkipButton(currentProvider);
			} else if (e.data?.type === "AU_SKIP_EXECUTED") {
				let label;
				if (e.data.source === "fallback") label = `⏩ Skipped +${e.data.fallbackDuration || 85}s`;
				else if (e.data.kind === "ed") label = e.data.hasPostCredits ? `⏩ ${e.data.mode === "auto" ? "Auto-skipped" : "Skipped"} ending -> Post-credits` : "⏩ Ending skipped (no post-credits)";
				else label = `⏩ ${e.data.mode === "auto" ? "Auto-skipped" : "Skipped"} intro (${e.data.source === "native" ? "Native" : "AniSkip"})`;
				showToast(label, false, 2e3);
			} else if (e.data?.type === "AU_ANISKIP_HOTKEY") handleHotkeyAction(e.data.action || (e.data.key === "]" || e.data.key === "o" ? "end" : "start"), e.data.currentTime);
		});
		window.addEventListener("keydown", (e) => {
			const tag = e.composedPath()[0]?.tagName?.toLowerCase();
			if (tag === "input" || tag === "textarea" || tag === "select") return;
			if (e.key === "s" || e.key === "S") {
				triggerSkip();
				return;
			}
			const keyLower = e.key?.toLowerCase();
			const isStart = keyLower === "i" || e.key === "[" || e.code === "BracketLeft";
			const isEnd = keyLower === "o" || e.key === "]" || e.code === "BracketRight";
			if (isStart) handleHotkeyAction("start");
			else if (isEnd) handleHotkeyAction("end");
		}, true);
		Settings.subscribe(() => {
			broadcastOp();
			renderAutoSkipButton(currentProvider);
		});
	}
	function initPlayer() {
		let rawOp = null;
		let rawEd = null;
		let nativeOp = null;
		let nativeEd = null;
		let currentOp = null;
		let currentEd = null;
		let autoSkip = false;
		let skipFallbackDuration = 85;
		let btn = null;
		let isBtnVisible = false;
		let currentBtnKind = "op";
		let lastReportedDur = 0;
		let hasAutoSkippedOp = false;
		let hasAutoSkippedEd = false;
		let lastSkipTime = 0;
		let pendingResumeSeek = null;
		let activeResumeTarget = null;
		let activeGuardInterval = null;
		let hasReportedPlayerReady = false;
		let lastNativeTimestampKey = "";
		let lastBroadcastTime = 0;
		let manuallySought = false;
		let isProgrammaticSeek = false;
		let programmaticSeekTimeout = null;
		let isAniSkipDockOpen = false;
		let dockSyncInterval = null;
		function markProgrammaticSeek(durationMs = 600) {
			isProgrammaticSeek = true;
			if (programmaticSeekTimeout) clearTimeout(programmaticSeekTimeout);
			programmaticSeekTimeout = setTimeout(() => {
				isProgrammaticSeek = false;
				programmaticSeekTimeout = null;
			}, durationMs);
		}
		function handleSeeking() {
			if (!isProgrammaticSeek) {
				manuallySought = true;
				cancelActiveResume();
			}
		}
		function cancelActiveResume() {
			activeResumeTarget = null;
			pendingResumeSeek = null;
			if (activeGuardInterval) {
				clearInterval(activeGuardInterval);
				activeGuardInterval = null;
			}
		}
		function broadcastPlaybackState(force = false) {
			const now = Date.now();
			const minInterval = isAniSkipDockOpen ? 200 : 750;
			if (!force && now - lastBroadcastTime < minInterval) return;
			lastBroadcastTime = now;
			const pos = getPos();
			const dur = getDuration();
			const video = document.querySelector("video");
			const jw = getPlayer();
			const vds = getVidstack();
			let isPaused = true;
			let isEnded = false;
			if (jw && typeof jw.getState === "function") {
				const st = jw.getState();
				isPaused = st === "paused" || st === "idle" || Boolean(video && video.paused);
				isEnded = st === "complete" || Boolean(video && video.ended);
			} else if (vds && typeof vds.paused !== "undefined") {
				isPaused = Boolean(vds.paused || video && video.paused);
				isEnded = Boolean(vds.ended || video && video.ended);
			} else if (video) {
				isPaused = video.paused;
				isEnded = video.ended;
			}
			try {
				window.top.postMessage({
					type: "AL_PLAYBACK_STATE",
					currentTime: pos,
					duration: dur,
					isPaused,
					isEnded
				}, "*");
			} catch (_) {}
		}
		function handlePlayResumeGuard() {
			if (activeResumeTarget !== null && activeResumeTarget > 10) {
				const target = activeResumeTarget;
				setTimeout(() => {
					const currentPos = getPos();
					if (activeResumeTarget === target && currentPos < 5) {
						Logger.info(`↺ Anti-reset guard: restoring playhead to ${target}s`);
						seekTo(target);
					}
				}, 350);
			}
		}
		function applyResumeSeek(target) {
			if (typeof target !== "number" || target <= 0) return;
			if (getPos() > 5 || manuallySought) return;
			activeResumeTarget = target;
			const dur = getDuration();
			if (dur > 0 && target < dur - 5) {
				seekTo(target);
				Logger.info(`↺ Applying companion seekTo ${target}s`);
				pendingResumeSeek = null;
				setTimeout(() => {
					if (getPos() < 5 && activeResumeTarget === target) {
						Logger.info(`↺ Retrying seekTo ${target}s after reset`);
						seekTo(target);
					}
					if (getPos() >= Math.max(5, target - 15)) try {
						window.top.postMessage({
							type: "AL_RESUME_CONFIRMED",
							time: target
						}, "*");
					} catch (_) {}
				}, 450);
			} else pendingResumeSeek = target;
		}
		function getPlayer() {
			const uWin = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
			return typeof uWin.jwplayer === "function" ? uWin.jwplayer() : null;
		}
		function getVidstack() {
			return document.querySelector("media-player");
		}
		function getPos() {
			const jw = getPlayer();
			if (jw && typeof jw.getPosition === "function") {
				const p = jw.getPosition();
				if (typeof p === "number" && !isNaN(p)) return p;
			}
			const vds = getVidstack();
			if (vds && typeof vds.currentTime === "number" && !isNaN(vds.currentTime)) return vds.currentTime;
			return document.querySelector("video")?.currentTime || 0;
		}
		function getDuration() {
			const jw = getPlayer();
			if (jw && typeof jw.getDuration === "function") {
				const d = jw.getDuration();
				if (typeof d === "number" && !isNaN(d) && d > 0) return d;
			}
			const vds = getVidstack();
			if (vds && typeof vds.duration === "number" && !isNaN(vds.duration) && vds.duration > 0) return vds.duration;
			return document.querySelector("video")?.duration || 0;
		}
		function notifyReady() {
			const dur = getDuration();
			if (dur > 0) {
				if (Math.round(dur) !== Math.round(lastReportedDur)) {
					lastReportedDur = dur;
					hasReportedPlayerReady = false;
				}
				if (!hasReportedPlayerReady) {
					hasReportedPlayerReady = true;
					try {
						window.top.postMessage({
							type: "AL_PLAYER_READY",
							duration: dur
						}, "*");
					} catch (_) {}
				}
				computeAdjustedOp();
				if (pendingResumeSeek !== null) applyResumeSeek(pendingResumeSeek);
			}
		}
		function bindMediaEvents() {
			const video = document.querySelector("video");
			if (video && !video.__au_skip_bound) {
				video.__au_skip_bound = true;
				video.addEventListener("timeupdate", () => {
					checkTime();
					broadcastPlaybackState();
				});
				video.addEventListener("play", () => {
					handlePlayResumeGuard();
					broadcastPlaybackState(true);
				});
				video.addEventListener("seeking", () => {
					handleSeeking();
					broadcastPlaybackState(true);
				});
				video.addEventListener("seeked", () => broadcastPlaybackState(true));
				video.addEventListener("pause", () => {
					broadcastPlaybackState(true);
					setTimeout(() => broadcastPlaybackState(true), 100);
				});
				video.addEventListener("ended", () => broadcastPlaybackState(true));
				video.addEventListener("canplay", () => notifyReady());
				video.addEventListener("playing", () => notifyReady());
				video.addEventListener("loadedmetadata", () => {
					notifyReady();
					computeAdjustedOp();
					broadcastPlaybackState(true);
				});
				video.addEventListener("durationchange", () => {
					notifyReady();
					computeAdjustedOp();
					broadcastPlaybackState(true);
				});
			}
			const jw = getPlayer();
			if (jw && typeof jw.on === "function" && !jw.__au_skip_bound) {
				jw.__au_skip_bound = true;
				jw.on("time", () => {
					checkTime();
					broadcastPlaybackState();
				});
				jw.on("play", () => {
					handlePlayResumeGuard();
					notifyReady();
					broadcastPlaybackState(true);
				});
				jw.on("seek", () => {
					handleSeeking();
					broadcastPlaybackState(true);
				});
				jw.on("seeked", () => broadcastPlaybackState(true));
				jw.on("pause", () => {
					broadcastPlaybackState(true);
					setTimeout(() => broadcastPlaybackState(true), 100);
				});
				jw.on("complete", () => broadcastPlaybackState(true));
				jw.on("ready", () => notifyReady());
				jw.on("firstFrame", () => notifyReady());
				jw.on("meta", () => {
					notifyReady();
					computeAdjustedOp();
					broadcastPlaybackState(true);
				});
			}
			const vds = getVidstack();
			if (vds && !vds.__au_skip_bound) {
				vds.__au_skip_bound = true;
				vds.addEventListener("can-play", () => notifyReady());
				vds.addEventListener("play", () => {
					handlePlayResumeGuard();
					broadcastPlaybackState(true);
				});
				vds.addEventListener("seeking", () => {
					handleSeeking();
					broadcastPlaybackState(true);
				});
				vds.addEventListener("seeked", () => broadcastPlaybackState(true));
				vds.addEventListener("pause", () => {
					broadcastPlaybackState(true);
					setTimeout(() => broadcastPlaybackState(true), 100);
				});
				vds.addEventListener("ended", () => broadcastPlaybackState(true));
			}
		}
		function adjustSegmentForBumper(rawSeg, dur) {
			if (!rawSeg) return null;
			let offset = 0;
			if (dur > 0 && rawSeg.episodeLength > 0) {
				const diff = rawSeg.episodeLength - dur;
				if (diff >= .5 && diff <= 35 && (rawSeg.start >= diff || rawSeg.start <= 3 && diff <= 10)) offset = diff;
			}
			return {
				start: Math.max(0, rawSeg.start - offset),
				end: Math.max(0, rawSeg.end - offset)
			};
		}
		function computeAdjustedOp() {
			const dur = getDuration();
			currentOp = adjustSegmentForBumper(rawOp || nativeOp, dur);
			currentEd = adjustSegmentForBumper(rawEd || nativeEd, dur);
		}
		function checkNativeTimestamps() {
			const timestamps = (typeof unsafeWindow !== "undefined" ? unsafeWindow : window).video?.timestamps || window.video?.timestamps;
			if (!Array.isArray(timestamps) || timestamps.length === 0) return;
			const introTs = timestamps.find((t) => t.kind === "intro" && t.end_time > t.start_time);
			const outroTs = timestamps.find((t) => t.kind === "outro" && t.end_time > t.start_time);
			if (!introTs && !outroTs) return;
			const intro = introTs ? {
				start: introTs.start_time,
				end: introTs.end_time
			} : null;
			const outro = outroTs ? {
				start: outroTs.start_time,
				end: outroTs.end_time
			} : null;
			const tsKey = `${intro?.start || ""}-${intro?.end || ""}|${outro?.start || ""}-${outro?.end || ""}`;
			if (tsKey === lastNativeTimestampKey) return;
			lastNativeTimestampKey = tsKey;
			if (intro) nativeOp = {
				start: intro.start,
				end: intro.end,
				episodeLength: getDuration(),
				source: "native"
			};
			if (outro) nativeEd = {
				start: outro.start,
				end: outro.end,
				episodeLength: getDuration(),
				source: "native"
			};
			if (intro || outro) computeAdjustedOp();
			try {
				window.top.postMessage({
					type: "AU_NATIVE_TIMESTAMPS",
					intro,
					outro
				}, "*");
			} catch (_) {}
		}
		function seekTo(target) {
			if (typeof target !== "number" || isNaN(target) || target < 0) return;
			markProgrammaticSeek(1500);
			const jw = getPlayer();
			if (jw && typeof jw.seek === "function") try {
				jw.seek(target);
				broadcastPlaybackState(true);
				return;
			} catch (_) {}
			const vds = getVidstack();
			if (vds && typeof vds.currentTime !== "undefined") try {
				vds.currentTime = target;
				broadcastPlaybackState(true);
				return;
			} catch (_) {}
			const v = document.querySelector("video");
			if (v) try {
				v.currentTime = target;
			} catch (_) {}
			broadcastPlaybackState(true);
		}
		function skipIntro(isAuto = false) {
			if (!currentOp) return;
			const target = Math.max(0, currentOp.end - 1);
			Logger.info(`⏩ ${isAuto ? "Auto-skipped" : "User skipped"} intro to ${target.toFixed(2)}s`);
			seekTo(target);
			try {
				window.top.postMessage({
					type: "AU_SKIP_EXECUTED",
					mode: isAuto ? "auto" : "manual",
					kind: "op",
					source: (rawOp || nativeOp)?.source || "aniskip",
					target
				}, "*");
			} catch (_) {}
		}
		function skipEnding(isAuto = false) {
			if (!currentEd) return;
			const dur = getDuration();
			const res = resolveEdSkipTarget({
				edSegment: currentEd,
				duration: dur
			});
			if (!res) return;
			Logger.info(`⏩ ${isAuto ? "Auto-skipped" : "User skipped"} ending to ${res.target.toFixed(2)}s (postCredits: ${res.hasPostCredits})`);
			seekTo(res.target);
			try {
				window.top.postMessage({
					type: "AU_SKIP_EXECUTED",
					mode: isAuto ? "auto" : "manual",
					kind: "ed",
					hasPostCredits: res.hasPostCredits,
					source: (rawEd || nativeEd)?.source || "aniskip",
					target: res.target
				}, "*");
			} catch (_) {}
		}
		function handleSkipAction() {
			cancelActiveResume();
			const now = Date.now();
			if (now - lastSkipTime < 500) return;
			lastSkipTime = now;
			const resolution = resolveManualSkipTarget({
				currentPos: getPos(),
				duration: getDuration(),
				segment: currentOp,
				edSegment: currentEd,
				fallbackDuration: skipFallbackDuration
			});
			if (resolution.mode === "segment") Logger.info(`⏩ User skipped ${resolution.kind || "op"} (${resolution.source}) to ${resolution.target.toFixed(2)}s`);
			else Logger.info(`⏩ Fallback skip (+${skipFallbackDuration}s) to ${resolution.target.toFixed(2)}s`);
			seekTo(resolution.target);
			try {
				window.top.postMessage({
					type: "AU_SKIP_EXECUTED",
					mode: resolution.mode,
					kind: resolution.kind || (resolution.mode === "segment" ? "op" : void 0),
					hasPostCredits: resolution.hasPostCredits,
					source: resolution.source,
					fallbackDuration: skipFallbackDuration,
					target: resolution.target
				}, "*");
			} catch (_) {}
		}
		function ensureButton() {
			if (btn && btn.parentElement) return;
			btn = document.createElement("button");
			btn.id = "au-skip-intro-btn";
			btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"></polygon><polygon points="19 5 19 19"></polygon></svg>
      <span>Skip Intro (S)</span>
    `;
			[
				"mousedown",
				"mouseup",
				"pointerdown",
				"touchstart",
				"click"
			].forEach((evt) => {
				btn.addEventListener(evt, (e) => {
					e.stopPropagation();
					e.stopImmediatePropagation();
					if (evt === "click") {
						e.preventDefault();
						if (currentBtnKind === "ed") skipEnding(false);
						else skipIntro(false);
					}
				}, true);
			});
			(document.body || document.documentElement).appendChild(btn);
		}
		function checkTime() {
			bindMediaEvents();
			checkNativeTimestamps();
			if (activeResumeTarget !== null && getPos() >= activeResumeTarget - 3) activeResumeTarget = null;
			if (getDuration() > 0 && Math.round(getDuration()) !== Math.round(lastReportedDur)) notifyReady();
			if (!rawOp && !nativeOp && !rawEd && !nativeEd) {
				if (btn && isBtnVisible) {
					btn.style.display = "none";
					isBtnVisible = false;
				}
				return;
			}
			computeAdjustedOp();
			if (!currentOp && !currentEd) {
				if (btn && isBtnVisible) {
					btn.style.display = "none";
					isBtnVisible = false;
				}
				return;
			}
			const pos = getPos();
			const dur = getDuration();
			if (autoSkip) {
				if (btn && isBtnVisible) {
					btn.style.display = "none";
					isBtnVisible = false;
				}
				if (currentOp) {
					if (pos >= currentOp.start && pos < currentOp.end - 1) {
						if (!hasAutoSkippedOp) {
							hasAutoSkippedOp = true;
							skipIntro(true);
							return;
						}
					} else if (pos < currentOp.start - 5) hasAutoSkippedOp = false;
				}
				if (currentEd) {
					if (pos >= currentEd.start && pos < currentEd.end - 1) {
						if (!hasAutoSkippedEd) {
							hasAutoSkippedEd = true;
							skipEnding(true);
							return;
						}
					} else if (pos < currentEd.start - 5) hasAutoSkippedEd = false;
				}
				return;
			}
			const inOp = Boolean(currentOp && pos >= Math.max(0, currentOp.start - 1.5) && pos <= Math.max(currentOp.start, currentOp.end - 2));
			const inEd = Boolean(!inOp && currentEd && pos >= Math.max(0, currentEd.start - 1.5) && pos <= Math.max(currentEd.start, currentEd.end - 2));
			if (inOp || inEd) {
				ensureButton();
				const nextKind = inEd ? "ed" : "op";
				const nextLabel = inEd ? hasPostCredits(currentEd, dur) ? "Skip to Post-Credits (S)" : "Skip Ending (S)" : "Skip Intro (S)";
				currentBtnKind = nextKind;
				const span = btn.querySelector("span");
				if (span && span.textContent !== nextLabel) span.textContent = nextLabel;
				if (!isBtnVisible) {
					btn.style.display = "inline-flex";
					isBtnVisible = true;
				}
			} else if (isBtnVisible && btn) {
				btn.style.display = "none";
				isBtnVisible = false;
			}
		}
		window.addEventListener("message", (e) => {
			if (e.data?.type === "AU_SKIP_OP") {
				rawOp = e.data.op || null;
				rawEd = e.data.ed || null;
				autoSkip = !!e.data.autoSkip;
				if (typeof e.data.skipFallbackDuration === "number" && e.data.skipFallbackDuration > 0) skipFallbackDuration = e.data.skipFallbackDuration;
				hasAutoSkippedOp = false;
				hasAutoSkippedEd = false;
				computeAdjustedOp();
				checkTime();
			} else if (e.data?.type === "AU_TRIGGER_SKIP") handleSkipAction();
			else if (e.data?.type === "AU_SEEK_PLAYER") {
				if (typeof e.data.time === "number" && !isNaN(e.data.time)) seekTo(e.data.time);
			} else if (e.data?.type === "AL_RESUME_SEEK") applyResumeSeek(e.data.target);
			else if (e.data?.type === "AU_ANISKIP_DOCK_STATE") {
				isAniSkipDockOpen = !!e.data.open;
				if (isAniSkipDockOpen) {
					broadcastPlaybackState(true);
					if (!dockSyncInterval) dockSyncInterval = setInterval(() => {
						if (isAniSkipDockOpen) broadcastPlaybackState();
					}, 200);
				} else if (dockSyncInterval) {
					clearInterval(dockSyncInterval);
					dockSyncInterval = null;
				}
			} else if (e.data?.type === "AU_REQUEST_CURRENT_TIME") broadcastPlaybackState(true);
		});
		window.addEventListener("keydown", (e) => {
			const tag = document.activeElement?.tagName?.toLowerCase();
			if (tag === "input" || tag === "textarea" || tag === "select") return;
			const keyLower = e.key?.toLowerCase();
			const isStart = keyLower === "i" || e.key === "[" || e.code === "BracketLeft";
			const isEnd = keyLower === "o" || e.key === "]" || e.code === "BracketRight";
			const isArrow = e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown";
			if (isAniSkipDockOpen && isArrow) {
				e.preventDefault();
				e.stopPropagation();
				try {
					window.top.postMessage({
						type: "AU_ANISKIP_ARROW",
						key: e.key
					}, "*");
				} catch (_) {}
				return;
			}
			if (e.key === "s" || e.key === "S") {
				e.preventDefault();
				handleSkipAction();
			} else if (isStart || isEnd) {
				const pos = getPos();
				const dur = getDuration();
				try {
					window.top.postMessage({
						type: "AU_ANISKIP_HOTKEY",
						action: isStart ? "start" : "end",
						key: e.key,
						currentTime: pos,
						duration: dur
					}, "*");
				} catch (_) {}
			}
		}, true);
		checkTime();
		setInterval(checkTime, 2e3);
		notifyReady();
	}
	async function openAlternate(media, episode, provider) {
		const page = location.href;
		try {
			const url = provider.name === "AnimeUnity" ? await resolveSaturnUrl(media, episode) : await resolveUnityUrl(media, episode);
			if (location.href === page && url) location.assign(url);
		} catch (error) {
			Logger.warn("Provider unavailable", error);
			if (location.href === page) showToast("Provider unavailable", true);
		}
	}
	function renderCrossSwitch({ media, activeEp = 0, provider = null } = {}) {
		const isUnity = provider?.name === "AnimeUnity";
		const targetSiteName = isUnity ? "AnimeSaturn" : "AnimeUnity";
		const targetIcon = isUnity ? Globe : Tv;
		const targetEp = activeEp > 0 ? activeEp : 1;
		const container = slot("switch");
		const existing = container.querySelector("#al-cross-switch-btn");
		if (!container || !media) {
			existing?.remove();
			return;
		}
		let btn = existing;
		if (!btn) {
			btn = document.createElement("button");
			btn.type = "button";
			btn.id = "al-cross-switch-btn";
		}
		btn.className = `al-switch-pill-btn ${isUnity ? "for-saturn" : "for-unity"}`;
		if (btn.parentElement !== container) container.appendChild(btn);
		btn.title = `Watch on ${targetSiteName} (Ep. ${targetEp})`;
		btn.innerHTML = iconHtml(targetIcon, {
			width: 16,
			height: 16
		}) + " " + targetSiteName;
		btn.onclick = async (e) => {
			e.preventDefault();
			e.stopPropagation();
			btn.classList.add("is-loading");
			btn.innerHTML = iconHtml(LoaderCircle, {
				width: 16,
				height: 16,
				class: "al-spin"
			});
			btn.disabled = true;
			try {
				await openAlternate(media, targetEp, provider);
			} finally {
				btn.disabled = false;
				btn.classList.remove("is-loading");
				btn.innerHTML = iconHtml(targetIcon) + " " + targetSiteName;
			}
		};
	}
	var provider = null;
	var currentUser = null;
	var currentMedia = null;
	var trackedProgress = -1;
	var lastActiveEp = 0;
	var isMediaLoading = false;
	var homeEntries = null;
	var homeFetching = false;
	var currentBuddyData = null;
	var cancelledEps = new Set();
	var isHome = () => provider?.isHome() || false;
	var syncVersion = 0;
	var mediaPath = "";
	var seekTimer;
	var seekFrame;
	var seekKey;
	var nativeVideo;
	var nativePath;
	var nativeSeekObserved = false;
	var writeTail = Promise.resolve();
	function writeCurrent(change) {
		const media = currentMedia;
		const path = location.pathname;
		const version = syncVersion;
		const operation = writeTail.then(async () => {
			if (isMediaLoading || !media || media !== currentMedia || path !== location.pathname || path !== mediaPath || version !== syncVersion) return false;
			return change(media, media.mediaListEntry);
		});
		writeTail = operation.catch((err) => Logger.warn("AniList write failed", err));
		return operation;
	}
	function requestProgress(ep, automatic = false) {
		const decision = episodeDecision({
			progress: trackedProgress,
			activeEpisode: ep,
			status: currentMedia?.mediaListEntry?.status
		});
		if (decision === "watched") return;
		if (decision === "advance") return App.setProgress(ep);
		const key = "al_jump_" + getResumeKey(ep);
		if (automatic && sessionStorage.getItem(key)) return;
		sessionStorage.setItem(key, "1");
		const prompt = slot("prompt");
		const media = currentMedia;
		const path = location.pathname;
		const progress = trackedProgress;
		prompt.innerHTML = "<span></span> <button>Cancel</button> <button class=\"primary\">Confirm</button>";
		prompt.querySelector("span").textContent = `Update AniList from ${Math.max(0, progress)} to ${ep}?`;
		const [cancel, confirm] = prompt.querySelectorAll("button");
		cancel.onclick = () => prompt.replaceChildren();
		confirm.onclick = () => {
			prompt.replaceChildren();
			if (media === currentMedia && path === location.pathname && progress === trackedProgress) App.setProgress(ep, "confirmed");
		};
	}
	async function openEpisode(media, episode) {
		if (!episode) return;
		const path = location.pathname;
		try {
			const url = await provider.resolveTargetUrl(media, episode);
			if (path !== location.pathname) return;
			const title = encodeURIComponent(media.title?.english || media.title?.romaji || "");
			location.href = url || (provider.name === "AnimeUnity" ? "/archivio?title=" : "/filter?key=") + title;
		} catch {
			showToast("Episode unavailable", true);
		}
	}
	var lastNotesSyncTime = 0;
	var lastSyncedResumeTime = 0;
	var pendingResumeTarget = null;
	var pendingResumeEp = null;
	var resumedEpKey = null;
	var lastObservedCurrentTime = 0;
	var lastPlayerWindow = null;
	var playerPath = "";
	var lastSyncedMediaId = null;
	var resumeLoadingToastKey = null;
	function bestResume(media) {
		const episode = (media?.mediaListEntry?.progress || 0) + 1;
		return [Resume.extract(media?.mediaListEntry?.notes), Resume.getLocal(media?.id)].filter((r) => validResume(r, episode)).sort((a, b) => b.time - a.time)[0];
	}
	function getResumeKey(activeEp) {
		const ep = activeEp || provider?.getActiveEpisode?.() || 1;
		return `${currentMedia?.id || "media"}_ep${ep}`;
	}
	function isEpisodeEligibleForResume(ep) {
		return isResumeEligibleEpisode({
			trackedProgress,
			activeEp: ep
		});
	}
	function prepareResumeTarget(force = false) {
		const activeEp = provider?.getActiveEpisode?.() || 1;
		const currentKey = getResumeKey(activeEp);
		if (resumedEpKey === currentKey && !force) return;
		let targetTime = null;
		if (currentMedia) {
			const decision = resolveResumeAction({
				trackedProgress,
				activeEp,
				status: currentMedia?.mediaListEntry?.status || null,
				currentTime: lastObservedCurrentTime,
				localResume: Resume.getLocal(currentMedia.id),
				anilistResume: Resume.extract(currentMedia?.mediaListEntry?.notes)
			});
			if (decision.action === "yield") {
				resumedEpKey = currentKey;
				pendingResumeTarget = null;
				pendingResumeEp = null;
				return;
			}
			if (decision.action === "seek") targetTime = decision.time;
		}
		if (targetTime && targetTime > 0) {
			pendingResumeTarget = targetTime;
			pendingResumeEp = activeEp;
			if (provider?.isWatchPage?.() && resumeLoadingToastKey !== currentKey) {
				resumeLoadingToastKey = currentKey;
				showToast(`↺ Restoring Ep. ${activeEp} at ${Resume.formatTime(targetTime)}...`, false, 2e3);
				App.render();
			}
		} else if (force || currentMedia) {
			pendingResumeTarget = null;
			pendingResumeEp = null;
		}
	}
	function dispatchResumeSeek(targetWindow = null) {
		const activeEp = pendingResumeEp || provider?.getActiveEpisode?.() || 1;
		if (!pendingResumeTarget || resumedEpKey === getResumeKey(activeEp)) return;
		const payload = {
			type: "AL_RESUME_SEEK",
			target: pendingResumeTarget
		};
		const win = targetWindow || lastPlayerWindow;
		const video = !win && nativePath === location.pathname ? nativeVideo : null;
		const target = win || video;
		const key = getResumeKey(activeEp);
		if (!target || video && (!video.isConnected || nativeSeekObserved || !(video.duration > 0))) return;
		if (seekKey === key && seekFrame === target) return;
		clearTimeout(seekTimer);
		seekFrame = target;
		seekKey = key;
		seekTimer = setTimeout(() => {
			if (pendingResumeTarget !== payload.target || provider?.getActiveEpisode() !== activeEp || key !== getResumeKey(activeEp) || lastObservedCurrentTime > 5 || win !== lastPlayerWindow) return;
			if (win) win.postMessage(payload, "*");
			else if (video.isConnected && nativePath === location.pathname && !nativeSeekObserved && video.currentTime <= 5 && validResume({
				ep: activeEp,
				time: payload.target,
				duration: video.duration
			}, activeEp)) {
				video.currentTime = payload.target;
				resumedEpKey = key;
				pendingResumeTarget = null;
				pendingResumeEp = null;
				App.render();
			}
		}, 1e3);
	}
	function syncResumeToNotes(mediaId, ep, time, duration) {
		return writeCurrent(async (media, entry) => {
			if (!entry || media.id !== mediaId || cancelledEps.has(ep) || !isEpisodeEligibleForResume(ep) || entry.status === "COMPLETED") return;
			const notes = Resume.apply(entry.notes, {
				ep,
				time,
				duration
			});
			if (notes === entry.notes) return;
			if ((await AniListAPI.saveEntry({
				mediaId,
				notes
			}))?.SaveMediaListEntry) entry.notes = notes;
		});
	}
	function handlePlaybackState({ currentTime, duration, isPaused, isEnded }) {
		if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime) || currentTime < 0 || currentTime > duration) return;
		lastObservedCurrentTime = typeof currentTime === "number" ? currentTime : 0;
		if (isMediaLoading || mediaPath !== location.pathname || !currentMedia || isHome() || !provider?.isWatchPage?.()) return;
		const activeEp = provider?.getActiveEpisode?.() || 1;
		if (activeEp !== lastActiveEp) return;
		const percent = duration > 0 ? currentTime / duration * 100 : 0;
		const isEligible = isEpisodeEligibleForResume(activeEp);
		const finished = isEpisodeFinished({
			currentTime,
			duration,
			isEnded
		});
		const alreadyTrackedOrCancelled = cancelledEps.has(activeEp) || !isEligible;
		if (currentTime > 5) {
			resumedEpKey = getResumeKey(activeEp);
			pendingResumeTarget = null;
		}
		if (!alreadyTrackedOrCancelled && currentMedia.mediaListEntry?.status !== "COMPLETED" && !finished && currentTime > 5) Resume.setLocal(currentMedia.id, {
			ep: activeEp,
			time: currentTime,
			duration,
			percent: Math.round(percent)
		});
		const entryStatus = currentMedia?.mediaListEntry?.status;
		if (isPaused) {
			if (!alreadyTrackedOrCancelled && !finished && entryStatus !== "COMPLETED" && currentUser?.id && currentTime > 5) syncResumeToNotes(currentMedia.id, activeEp, currentTime, duration);
			App.render();
		}
		if (finished && currentUser?.id && !cancelledEps.has(activeEp)) {
			const decision = episodeDecision({
				progress: trackedProgress,
				activeEpisode: activeEp,
				status: entryStatus
			});
			if (decision === "advance") {
				cancelledEps.add(activeEp);
				const media = currentMedia;
				requestProgress(activeEp, true)?.then((saved) => {
					if (!saved && currentMedia === media) cancelledEps.delete(activeEp);
				});
			} else if (decision === "confirm") requestProgress(activeEp, true);
			return;
		}
		if (!alreadyTrackedOrCancelled && !finished && entryStatus !== "COMPLETED" && currentUser?.id && currentTime > 15) {
			const now = Date.now();
			const timeDiff = Math.abs(currentTime - lastSyncedResumeTime);
			if (now - lastNotesSyncTime >= 6e4 && timeDiff >= 15) {
				lastNotesSyncTime = now;
				lastSyncedResumeTime = currentTime;
				syncResumeToNotes(currentMedia.id, activeEp, currentTime, duration);
			}
		}
	}
	function handleActiveEpisodeChange(newActiveEp) {
		if (!newActiveEp || newActiveEp === lastActiveEp) return;
		clearTimeout(seekTimer);
		seekKey = null;
		if (playerPath !== location.pathname) lastPlayerWindow = null;
		lastNotesSyncTime = 0;
		lastSyncedResumeTime = 0;
		lastActiveEp = newActiveEp;
		resumedEpKey = null;
		lastObservedCurrentTime = 0;
		const info = provider?.getAnimeInfo() || {};
		const malId = currentMedia?.idMal || info.malId;
		if (malId) checkSkipIntro(malId, newActiveEp);
		renderAutoSkipButton(provider);
		prepareResumeTarget(true);
		if (pendingResumeTarget) dispatchResumeSeek();
		App.render();
	}
	async function findMediaByTitle(title, expectedTotalEp = null) {
		if (!title) return null;
		const cleaned = cleanTitle(title);
		const targetSeason = extractSeason(title);
		const candidates = (await AniListAPI.searchMedia(cleaned || title))?.Page?.media || [];
		if (candidates.length > 0) {
			const scored = candidates.map((m) => {
				let score = 0;
				const mTitle = m.title?.romaji || m.title?.english || m.title?.userPreferred || "";
				if (extractSeason(mTitle) === targetSeason) score += 100;
				else score -= 100;
				if (expectedTotalEp && m.episodes) {
					if (m.episodes === expectedTotalEp) score += 40;
					else if (Math.abs(m.episodes - expectedTotalEp) <= 2) score += 15;
					else if (m.episodes <= 3 && expectedTotalEp > 10) score -= 60;
				}
				if (m.format === "TV") score += 30;
				else if (m.format === "OVA" || m.format === "SPECIAL") score -= 50;
				const lowerM = mTitle.toLowerCase();
				const lowerQ = cleaned.toLowerCase();
				for (const word of [
					"quest",
					"picture drama",
					"recap",
					"special",
					"drama cd"
				]) if (lowerM.includes(word) && !lowerQ.includes(word)) score -= 80;
				return {
					media: m,
					score
				};
			}).sort((a, b) => b.score - a.score);
			if (scored[0] && scored[0].score > 0) return scored[0].media;
			return candidates[0];
		}
		return null;
	}
	function injectHomeShelf(shelfElement) {
		const existing = document.getElementById("al-home-continue-watching");
		if (existing) {
			if (existing !== shelfElement) existing.replaceWith(shelfElement);
			return;
		}
		const anchor = provider?.getShelfAnchor?.();
		if (!anchor || !anchor.element) return;
		anchor.element[{
			after: "after",
			before: "before",
			prepend: "prepend",
			append: "append"
		}[anchor.position] || "append"](shelfElement);
	}
	async function loadHomeWatching() {
		if (homeFetching) return;
		homeFetching = true;
		if (!currentUser?.id) {
			homeEntries = [];
			homeFetching = false;
			renderHome();
			return;
		}
		try {
			const user = currentUser;
			const data = await AniListAPI.getUserWatching(user.id);
			if (user.id !== currentUser?.id) return;
			homeEntries = (data?.MediaListCollection?.lists || []).flatMap((l) => l.entries || []);
			homeEntries.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
		} catch (err) {
			Logger.warn("Error loading watching collection:", err);
			homeEntries = [];
		} finally {
			homeFetching = false;
			renderHome();
		}
	}
	var openAuth = () => openTokenModal(async () => {
		await App.loadUser();
		if (isHome()) await loadHomeWatching();
		else App.sync();
	});
	function renderHome() {
		if (!isHome()) {
			document.getElementById("al-home-continue-watching")?.remove();
			return;
		}
		if (homeEntries === null && homeFetching) return;
		injectHomeShelf(renderWatchingShelf({
			entries: homeEntries || [],
			viewer: currentUser,
			onLogin: openAuth,
			onWatch: openEpisode,
			alternateName: provider.name === "AnimeUnity" ? "AnimeSaturn" : "AnimeUnity",
			onAlternate: (media, ep) => openAlternate(media, ep, provider)
		}));
	}
	var App = {
		async loadUser() {
			if (!Storage.get("anilist_token")) {
				currentUser = null;
				App.render();
				return;
			}
			const data = await AniListAPI.getViewer(() => App.logout());
			if (data?.Viewer) {
				currentUser = data.Viewer;
				Buddy.setViewer(currentUser);
				if (isHome()) loadHomeWatching();
				App.render();
			}
		},
		logout() {
			Storage.del("anilist_token");
			Buddy.setViewer(null);
			++syncVersion;
			currentUser = null;
			currentMedia = null;
			homeEntries = null;
			currentBuddyData = null;
			trackedProgress = -1;
			lastActiveEp = 0;
			cancelledEps.clear();
			App.render();
			showToast("Disconnected from AniList");
		},
		setProgress(newProgress, intent = "advance", { buddyResume, overrideStatus } = {}) {
			return writeCurrent(async (media, entry) => {
				const update = computeProgressUpdate({
					mediaId: media.id,
					newProgress,
					totalEp: media.episodes,
					entry,
					intent,
					overrideStatus,
					today: getTodayDate()
				});
				if (!update) return false;
				const { params } = update;
				if (validResume(buddyResume, newProgress + 1)) params.notes = Resume.apply(entry?.notes, buddyResume);
				else if (entry?.notes?.includes("[resume:")) params.notes = Resume.clear(entry.notes);
				const result = await AniListAPI.saveEntry(params);
				if (!result?.SaveMediaListEntry) return false;
				media.mediaListEntry = {
					...entry,
					...params,
					...result.SaveMediaListEntry
				};
				if (validResume(buddyResume, newProgress + 1)) Resume.setLocal(media.id, buddyResume);
				else if (intent !== "plan") Resume.clearLocal(media.id);
				if (media === currentMedia && location.pathname === mediaPath) {
					trackedProgress = media.mediaListEntry.progress;
					if (intent === "rewatch") cancelledEps.clear();
					if (intent === "correct") cancelledEps.add(lastActiveEp);
					pendingResumeTarget = null;
					slot("prompt").replaceChildren();
					App.render();
				}
				showToast(intent === "plan" ? "Added to list" : intent === "rewatch" ? "Rewatch started" : `Episode ${newProgress} saved`);
				return true;
			});
		},
		render() {
			const hasToken = !!Storage.get("anilist_token");
			const activeEp = provider?.getActiveEpisode?.() || 0;
			const isWatch = !!provider?.isWatchPage?.();
			renderNav(currentUser, {
				onLogin: openAuth,
				onLogout: () => App.logout()
			}, provider);
			if (!provider?.isAnimePage() && !provider?.isWatchPage()) {
				dockRoot().getElementById("al-dock-row").append(slot("nav"));
				slot("actions").replaceChildren();
				for (const name of [
					"skip",
					"switch",
					"now",
					"prompt"
				]) slot(name).replaceChildren();
				renderHome();
				return;
			}
			renderActions(currentMedia, hasToken, {
				onConnect: openAuth,
				onAdd: () => App.setProgress(0, "plan"),
				onWatch: (ep) => openEpisode(currentMedia, ep),
				onRewatch: () => {
					const media = currentMedia;
					const progress = trackedProgress;
					createModal({
						title: "Start rewatch?",
						body: `AniList progress ${progress} → 0`,
						actions: [{ label: "Cancel" }, {
							label: "Start rewatch",
							primary: true,
							onClick: ({ close }) => {
								close();
								if (media === currentMedia && trackedProgress === progress) App.setProgress(0, "rewatch");
							}
						}]
					});
				},
				onBuddySync: ({ ep, isCompleted, buddyResume, syncKind }) => {
					if (syncKind !== "resume") return App.setProgress(ep, "buddy", {
						buddyResume,
						overrideStatus: isCompleted ? "COMPLETED" : null
					});
					return writeCurrent(async (media, entry) => {
						if (!computeBuddySyncState({
							myProgress: entry.progress,
							myStatus: entry.status,
							myResume: bestResume(media),
							buddyProgress: ep,
							buddyResume
						}).canSyncResume) return;
						const notes = Resume.apply(entry.notes, buddyResume);
						if (!(await AniListAPI.saveEntry({
							mediaId: media.id,
							notes
						}))?.SaveMediaListEntry) return;
						Resume.setLocal(media.id, buddyResume);
						entry.notes = notes;
						if (media === currentMedia) {
							seekKey = null;
							prepareResumeTarget(true);
							dispatchResumeSeek();
							App.render();
						}
					});
				},
				onStatusChange: (status) => writeCurrent(async (media, entry) => {
					if (!Object.hasOwn(AniListAPI.statuses, status) || status === "REPEATING" || status === entry.status) return;
					const params = {
						mediaId: media.id,
						status
					};
					if (status === "COMPLETED") {
						if (media.episodes) params.progress = Math.max(entry.progress, media.episodes);
						if (!entry.completedAt?.year) params.completedAt = getTodayDate();
						if (entry.status === "REPEATING") params.repeat = (entry.repeat || 0) + 1;
					}
					if (["COMPLETED", "CURRENT"].includes(status) && !entry.startedAt?.year) params.startedAt = getTodayDate();
					const result = await AniListAPI.saveEntry(params);
					if (!result?.SaveMediaListEntry) return;
					Object.assign(entry, params, result.SaveMediaListEntry);
					if (media === currentMedia) {
						trackedProgress = entry.progress;
						App.render();
					}
				}),
				onBuddyChange: (newBuddy) => writeCurrent(async (media, entry) => {
					const notes = Buddy.apply(entry.notes, newBuddy);
					if (!(await AniListAPI.saveEntry({
						mediaId: media.id,
						notes
					}))?.SaveMediaListEntry) return false;
					entry.notes = notes;
					if (newBuddy) Settings.set("defaultBuddy", newBuddy);
					if (media === currentMedia) App.sync();
					return true;
				}),
				onDelete: () => {
					if (!confirm("Remove this anime from your AniList?")) return;
					writeCurrent(async (media, entry) => {
						if (!(await AniListAPI.deleteEntry(entry.id))?.DeleteMediaListEntry?.deleted) return;
						media.mediaListEntry = null;
						Resume.clearLocal(media.id);
						if (media === currentMedia) {
							trackedProgress = -1;
							cancelledEps.add(activeEp);
							App.render();
						}
					});
				},
				onSave: (ep) => requestProgress(ep),
				onStepProgress: (ep) => {
					if (ep === trackedProgress) return;
					const alreadyBlocked = cancelledEps.has(activeEp);
					cancelledEps.add(activeEp);
					const media = currentMedia;
					App.setProgress(ep, "correct").then((saved) => {
						if (!saved && !alreadyBlocked && media === currentMedia) cancelledEps.delete(activeEp);
					});
				}
			}, {
				isLoading: isMediaLoading,
				viewer: currentUser,
				defaultBuddy: Settings.get().defaultBuddy,
				buddyData: currentBuddyData,
				myResume: bestResume(currentMedia),
				provider,
				activeEp,
				trackedProgress,
				isWatch,
				resumeTarget: pendingResumeTarget || 0
			});
			provider?.highlightEpisodes(trackedProgress);
			renderCrossSwitch({
				media: currentMedia,
				activeEp: activeEp || currentMedia && watchDecision(currentMedia.mediaListEntry, currentMedia, bestResume(currentMedia)).episode,
				provider
			});
			if (isWatch && activeEp > 0) renderAutoSkipButton(provider);
		},
		async sync() {
			const version = ++syncVersion;
			const path = location.pathname;
			if (!provider?.isAnimePage() && !provider?.isWatchPage()) return;
			await writeTail;
			if (version !== syncVersion || path !== location.pathname) return;
			if (!Storage.get("anilist_token")) {
				currentMedia = null;
				trackedProgress = -1;
				isMediaLoading = false;
				App.render();
				return;
			}
			try {
				isMediaLoading = true;
				App.render();
				const info = provider?.getAnimeInfo() || {};
				const ids = !info.anilistId && !info.malId && provider.fetchRemoteMetadata ? await provider.fetchRemoteMetadata() || info : info;
				let media;
				if (ids.anilistId) media = (await AniListAPI.getMediaById(ids.anilistId))?.Media;
				else if (ids.malId) media = (await AniListAPI.getMediaByMalId(ids.malId))?.Media;
				else media = await findMediaByTitle(info.romajiTitle || info.title, info.totalEp);
				if (version !== syncVersion || path !== location.pathname) return;
				currentMedia = media;
				mediaPath = path;
				if (media) {
					media.latestAired = info.totalEp;
					provider.rememberMedia(media);
				}
				if (currentMedia?.id && currentMedia.id !== lastSyncedMediaId) {
					lastSyncedMediaId = currentMedia.id;
					lastActiveEp = 0;
					lastObservedCurrentTime = 0;
					if (playerPath !== path) lastPlayerWindow = null;
					cancelledEps.clear();
				}
				trackedProgress = currentMedia?.mediaListEntry ? currentMedia.mediaListEntry.progress : -1;
				const buddyName = Buddy.extract(currentMedia?.mediaListEntry?.notes);
				if (buddyName && currentMedia?.id) {
					const buddyEntry = await Buddy.getBuddyMediaEntry(buddyName, currentMedia.id);
					if (version !== syncVersion || path !== location.pathname) return;
					const buddyEp = buddyEntry?.progress || 0;
					const isBuddyCompleted = buddyEntry?.status === "COMPLETED" || buddyEntry?.media?.episodes && buddyEp >= buddyEntry.media.episodes;
					currentBuddyData = {
						name: buddyName,
						avatar: Buddy.getAvatar(buddyName) || buddyEntry?.user?.avatar?.medium || "https://anilist.co/img/icons/icon.svg",
						progress: buddyEp,
						status: buddyEntry?.status,
						isCompleted: !!isBuddyCompleted,
						resume: Resume.extract(buddyEntry?.notes)
					};
				} else currentBuddyData = null;
				if (!isHome() && provider?.isWatchPage?.()) {
					const ep = provider?.getActiveEpisode?.() || 0;
					const malId = currentMedia?.idMal || info.malId;
					if (malId && ep > 0) checkSkipIntro(malId, ep);
					if (ep > 0) handleActiveEpisodeChange(ep);
					if (ep > 0 && resumedEpKey !== getResumeKey(ep)) {
						prepareResumeTarget();
						if (pendingResumeTarget) dispatchResumeSeek();
					}
				} else if (!isHome() && provider?.isAnimePage?.() && currentMedia) {
					const urlEp = new URLSearchParams(window.location.search).get("ep");
					const targetEp = Number(urlEp);
					if (Number.isSafeInteger(targetEp) && targetEp > 0) {
						const targetUrl = await provider.resolveTargetUrl(currentMedia, targetEp);
						if (version === syncVersion && path === location.pathname && targetUrl && targetUrl !== window.location.pathname) {
							window.location.href = targetUrl;
							return;
						}
					}
				}
			} catch (err) {
				Logger.warn("Error during AniList sync:", err);
			} finally {
				if (version === syncVersion) {
					isMediaLoading = false;
					App.render();
				}
			}
		},
		init() {
			initSkipIntroTop();
			App.loadUser();
			window.addEventListener("message", (e) => {
				if ([
					"AL_PLAYBACK_STATE",
					"PLAYER_EVENT",
					"AL_RESUME_CONFIRMED"
				].includes(e.data?.type) && e.source !== window && e.source !== lastPlayerWindow) return;
				if (e.data?.type === "AL_PLAYBACK_STATE") handlePlaybackState(e.data);
				else if (e.data?.type === "PLAYER_EVENT" && e.data?.data?.event === "playerstate") {
					const d = e.data.data;
					handlePlaybackState({
						currentTime: typeof d.position === "number" ? d.position : 0,
						duration: typeof d.duration === "number" ? d.duration : 0,
						isPaused: !!d.paused,
						isEnded: d.reason === "complete"
					});
				} else if (e.data?.type === "AL_PLAYER_READY" || e.data?.type === "AU_FRAME_READY") {
					if (!Array.from(document.querySelectorAll("iframe")).some((frame) => frame.contentWindow === e.source)) return;
					lastPlayerWindow = e.source;
					playerPath = location.pathname;
					if (!provider?.isWatchPage?.()) return;
					const ep = provider?.getActiveEpisode?.() || 0;
					if (ep > 0 && resumedEpKey !== getResumeKey(ep)) {
						if (!pendingResumeTarget) prepareResumeTarget();
						if (pendingResumeTarget) dispatchResumeSeek(e.source || lastPlayerWindow);
					}
				} else if (e.data?.type === "AL_RESUME_CONFIRMED") {
					const activeEp = pendingResumeEp || provider?.getActiveEpisode?.() || 1;
					const currentKey = getResumeKey(activeEp);
					if (resumedEpKey === currentKey) return;
					resumedEpKey = currentKey;
					const resumeTime = e.data.time || pendingResumeTarget;
					pendingResumeTarget = null;
					pendingResumeEp = null;
					sessionStorage.removeItem("al_resume_time");
					if (resumeTime) showToast(`↺ Resumed Ep. ${activeEp} at ${Resume.formatTime(resumeTime)}`, false, 2500);
					App.render();
				}
			});
			const handlePageExit = () => {
				if (mediaPath === location.pathname && currentMedia && currentUser?.id && currentMedia.mediaListEntry?.status !== "COMPLETED") {
					const local = Resume.getLocal(currentMedia.id);
					if (local && local.time > 15 && !cancelledEps.has(local.ep) && isEpisodeEligibleForResume(local.ep) && !isEpisodeFinished({
						currentTime: local.time,
						duration: local.duration,
						percent: local.percent
					})) syncResumeToNotes(currentMedia.id, local.ep, local.time, local.duration);
				}
			};
			document.addEventListener("visibilitychange", () => {
				if (document.hidden) handlePageExit();
			});
			window.addEventListener("beforeunload", handlePageExit);
			window.addEventListener("pagehide", handlePageExit);
			let lastPath;
			function navigate() {
				if (location.pathname === lastPath) return;
				lastPath = location.pathname;
				++syncVersion;
				currentMedia = null;
				mediaPath = "";
				trackedProgress = -1;
				isMediaLoading = false;
				clearTimeout(seekTimer);
				resetSkipPage();
				document.getElementById("al-dock")?.remove();
				currentBuddyData = null;
				pendingResumeTarget = null;
				lastPlayerWindow = null;
				lastActiveEp = 0;
				slot("prompt").replaceChildren();
				slot("now").replaceChildren();
				if (isHome()) {
					++syncVersion;
					currentMedia = null;
					App.render();
					if (currentUser) loadHomeWatching();
				} else {
					document.getElementById("al-home-continue-watching")?.remove();
					App.render();
					App.sync();
				}
			}
			function bindVideo() {
				const video = document.querySelector("video");
				if (!video || video === nativeVideo && nativePath === location.pathname) return;
				nativeVideo = video;
				nativePath = location.pathname;
				nativeSeekObserved = false;
				const path = location.pathname;
				const broadcast = () => {
					if (video === nativeVideo && video.isConnected && path === location.pathname) handlePlaybackState({
						currentTime: video.currentTime,
						duration: video.duration,
						isPaused: video.paused,
						isEnded: video.ended
					});
				};
				video.addEventListener("seeking", () => {
					if (video !== nativeVideo || path !== location.pathname) return;
					nativeSeekObserved = true;
					pendingResumeTarget = null;
					resumedEpKey = getResumeKey(lastActiveEp);
				});
				video.addEventListener("loadedmetadata", () => {
					if (video === nativeVideo && path === location.pathname) dispatchResumeSeek();
				});
				dispatchResumeSeek();
				for (const event of [
					"pause",
					"ended",
					"timeupdate",
					"seeked"
				]) video.addEventListener(event, broadcast);
			}
			window.addEventListener("popstate", navigate);
			window.navigation?.addEventListener("currententrychange", navigate);
			document.addEventListener("inertia:navigate", navigate);
			new MutationObserver((records) => {
				navigate();
				if (records.some((r) => Array.from(r.addedNodes).some((n) => n.nodeType === 1 && (n.matches("video") || n.querySelector("video"))))) bindVideo();
				if (isHome() && !document.getElementById("al-home-continue-watching") && !homeFetching) renderHome();
			}).observe(document.body, {
				childList: true,
				subtree: true
			});
			setInterval(navigate, 2e3);
			bindVideo();
			navigate();
		}
	};
	var isPlayerFrame = window.self !== window.top || window.location.hostname.includes("vixcloud") || window.location.hostname.includes("saturncdn");
	if (setupPage("sync")) {} else if (isPlayerFrame) initPlayer();
	else startProvider();
	async function startProvider() {
		if (/^(?:www\.)?(?:animesaturn\.[a-z]+|animemars\.org)$/.test(location.hostname) && !directoryCache() && location.hostname !== "www.animesaturn.me") await refreshDirectory();
		provider = getProvider();
		if (!provider) return;
		migrateAuth();
		currentUser = Storage.get("anilist_token") ? Buddy.getViewer() : null;
		App.init();
	}
})();
