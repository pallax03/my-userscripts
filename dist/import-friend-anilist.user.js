// ==UserScript==
// @name         AniList Friend List - Quick Add & Sync
// @namespace    https://github.com/pallax03/my-userscripts
// @version      2.1.0.0
// @author       Alex Mazzoni
// @description  Add and sync anime directly from a friend's AniList list into your collection with color-coded split buttons
// @license      MIT
// @source       https://github.com/pallax03/my-userscripts.git
// @downloadURL  https://pallax03.github.io/my-userscripts/dist/import-friend-anilist.user.js
// @updateURL    https://pallax03.github.io/my-userscripts/dist/import-friend-anilist.meta.js
// @match        https://pallax03.github.io/my-userscripts/*
// @match        https://anilist.co/user/*/animelist*
// @grant        GM_addStyle
// @grant        GM_deleteValue
// @grant        GM_getValue
// @grant        GM_setValue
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
	_css(".al-overlay,.al-toast{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){.al-overlay,.al-toast{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}.al-overlay,.al-toast{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);box-sizing:border-box;padding:16px}.al-overlay{overscroll-behavior:contain;width:min(420px,100vw - 24px);max-height:85dvh;margin:auto;overflow:auto}.al-overlay::backdrop{background:#121c2999}.al-overlay :is(button,input,select,a){font:inherit;min-width:44px;min-height:44px}.al-overlay :is(button,select,input){color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:6px 10px}.al-overlay button,.al-overlay select{cursor:pointer}.al-overlay .primary{background:var(--accent);color:var(--on-accent)}.al-overlay a{color:var(--accent);align-items:center;display:inline-flex}.al-overlay :is(.al-modal-header,.al-modal-header-left,.al-modal-actions,.al-pref-header){justify-content:space-between;align-items:center;gap:8px;display:flex}.al-overlay .al-modal-actions{justify-content:flex-end;margin-top:16px}.al-overlay .al-pref-info span{display:block}.al-overlay .al-pref-desc,.al-overlay .al-modal-subtitle{color:var(--muted)}.al-overlay .al-pref-group{border-bottom:1px solid var(--line);padding:8px 0}.al-overlay .al-avatar-sm{border-radius:50%;width:24px}.al-overlay input{max-width:100%}.al-toast{bottom:max(12px, env(safe-area-inset-bottom));right:max(12px, env(safe-area-inset-right));z-index:2147483647;position:fixed}.al-friend-bar,.al-split-box,.al-stat-drop{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--surface:#fff;--soft:#edf2f7;--ink:#192532;--muted:#465769;--accent:#114f9c;--on-accent:white;--success:#176140;--pending:#775000;--danger:#a52433;--line:#a6b1bc;--radius:12px;--space:8px;--target:44px;color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}@media (prefers-color-scheme:dark){.al-friend-bar,.al-split-box,.al-stat-drop{--lightningcss-light: ;--lightningcss-dark:initial;--surface:#202831;--soft:#303e4d;--ink:#f2f5f8;--muted:#c1ccda;--accent:#9dcaff;--on-accent:#09284b;--success:#8be2af;--pending:#ffce75;--danger:#ffadb4;--line:#738396}}.al-friend-bar,.al-split-box,.al-stat-drop{box-sizing:border-box;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius)}.al-friend-bar :is(button,select),.al-split-box :is(button,select),.al-stat-drop :is(button,select){min-height:var(--target);min-width:var(--target);font:inherit;color:var(--ink);background:var(--soft);cursor:pointer;border:0;border-radius:8px;padding:6px}.al-friend-bar :focus-visible,.al-split-box :focus-visible,.al-stat-drop :focus-visible{outline:3px solid var(--accent)}.al-friend-bar{z-index:99990;right:max(8px, env(safe-area-inset-right));bottom:max(8px, env(safe-area-inset-bottom));max-width:calc(100vw - 16px);padding:6px;position:fixed}.al-bar-content,.al-bar-user{flex-wrap:wrap;align-items:center;gap:6px;display:flex}.al-friend-bar img{border-radius:50%;width:24px;height:24px}.al-split-box{z-index:2;vertical-align:middle;gap:2px;margin:2px 4px;display:inline-flex;position:relative}.al-card-open,.al-split-box.is-open{z-index:850;overflow:visible}.al-stat-drop{z-index:851;min-width:156px;max-height:50dvh;padding:4px;display:none;position:absolute;top:100%;left:0;overflow:auto}.al-stat-drop.show{gap:2px;display:grid}.al-stat-drop button{text-align:start}.al-stat-drop .al-drop-del{color:var(--danger)}.al-split-box.is-added .al-btn-main{color:var(--success)}.al-card-hidden{display:none!important}.al-friend-bar select,.al-overlay select{appearance:none;height:44px}");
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
	var ChevronDown = [["path", { d: "m6 9 6 6 6-6" }]];
	var Clock = [["circle", {
		cx: "12",
		cy: "12",
		r: "10"
	}], ["path", { d: "M12 6v6l4 2" }]];
	var KeyRound = [["path", { d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" }], ["circle", {
		cx: "16.5",
		cy: "7.5",
		r: ".5",
		fill: "currentColor"
	}]];
	var LogOut = [
		["path", { d: "m16 17 5-5-5-5" }],
		["path", { d: "M21 12H9" }],
		["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }]
	];
	var Pause = [["rect", {
		x: "14",
		y: "3",
		width: "5",
		height: "18",
		rx: "1"
	}], ["rect", {
		x: "5",
		y: "3",
		width: "5",
		height: "18",
		rx: "1"
	}]];
	var Play = [["path", { d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" }]];
	var Plus = [["path", { d: "M5 12h14" }], ["path", { d: "M12 5v14" }]];
	var RotateCcw = [["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }], ["path", { d: "M3 3v5h5" }]];
	var SlidersVertical = [
		["path", { d: "M10 8h4" }],
		["path", { d: "M12 21v-9" }],
		["path", { d: "M12 8V3" }],
		["path", { d: "M17 16h4" }],
		["path", { d: "M19 12V3" }],
		["path", { d: "M19 21v-5" }],
		["path", { d: "M3 14h4" }],
		["path", { d: "M5 10V3" }],
		["path", { d: "M5 21v-7" }]
	];
	var Trash = [
		["path", { d: "M10 11v6" }],
		["path", { d: "M14 11v6" }],
		["path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }],
		["path", { d: "M3 6h18" }],
		["path", { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }]
	];
	var X = [["path", { d: "M18 6 6 18" }], ["path", { d: "m6 6 12 12" }]];
	function iconHtml(iconNode, attrs = {
		width: 12,
		height: 12
	}) {
		return createElement(iconNode, attrs).outerHTML;
	}
	var STATUS_CONFIG = {
		CURRENT: {
			key: "CURRENT",
			name: "Watching",
			color: "#3db4f2",
			icon: Play
		},
		PLANNING: {
			key: "PLANNING",
			name: "Plan to Watch",
			color: "#94a3b8",
			icon: Clock
		},
		COMPLETED: {
			key: "COMPLETED",
			name: "Completed",
			color: "#22c55e",
			icon: Check
		},
		PAUSED: {
			key: "PAUSED",
			name: "Paused",
			color: "#eab308",
			icon: Pause
		},
		REPEATING: {
			key: "REPEATING",
			name: "Rewatching",
			color: "#06b6d4",
			icon: RotateCcw
		},
		DROPPED: {
			key: "DROPPED",
			name: "Dropped",
			color: "#ef4444",
			icon: X
		}
	};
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
	function openFriendPreferencesModal({ currentUser, hideAlreadyAdded, defaultAction, onHideToggle, onDefaultActionChange, onLogout }) {
		const { modal, close } = createModal({
			id: "al-friend-prefs-overlay",
			className: "al-prefs-modal",
			variant: "drawer",
			icon: SlidersVertical,
			title: "Friend List Preferences",
			subtitle: "Customize list browsing and quick-add actions",
			body: `
      <!-- Hide already added toggle card -->
      <div class="al-pref-group ${hideAlreadyAdded ? "is-active" : ""}">
        <label class="al-pref-header">
          <div class="al-pref-info">
            <span class="al-pref-title">Hide anime in my list</span>
            <span class="al-pref-desc">Filter out anime already present in your AniList collection</span>
          </div>
          <input type="checkbox" class="al-switch al-toggle-hide" ${hideAlreadyAdded ? "checked" : ""} />
        </label>
      </div>

      <!-- Default action selection card -->
      <div class="al-pref-group">
        <div class="al-pref-header" style="cursor: default;">
          <div class="al-pref-info">
            <span class="al-pref-title">Default quick-add status</span>
            <span class="al-pref-desc">Status applied when clicking the primary card button</span>
          </div>
          <select class="al-select al-sel-default">
            ${Object.entries(STATUS_CONFIG).map(([k, cfg]) => `<option value="${k}" ${defaultAction === k ? "selected" : ""}>${cfg.name}</option>`).join("")}
          </select>
        </div>
      </div>

      <!-- Account session info card -->
      ${currentUser ? `
      <div class="al-pref-group">
        <div class="al-pref-header" style="cursor: default;">
          <div class="al-pref-info">
            <span class="al-pref-title" style="display:flex;align-items:center;gap:8px;">
              <img src="${currentUser.avatar?.medium || "https://anilist.co/img/icons/icon.svg"}" class="al-avatar-sm" alt="${currentUser.name}" />
              <span>Connected as <b>${currentUser.name}</b></span>
            </span>
            <span class="al-pref-desc">AniList OAuth session active</span>
          </div>
          <button type="button" class="al-btn secondary al-btn-logout" title="Disconnect account">
            ${iconHtml(LogOut, {
				width: 12,
				height: 12
			})}
            <span>Disconnect</span>
          </button>
        </div>
      </div>
      ` : ""}
    `,
			actions: [{
				label: "Done",
				primary: true,
				icon: Check
			}]
		});
		const hideToggle = modal.querySelector(".al-toggle-hide");
		const hideGroup = hideToggle?.closest(".al-pref-group");
		if (hideToggle) hideToggle.onchange = (e) => {
			const active = e.target.checked;
			hideGroup?.classList.toggle("is-active", active);
			if (typeof onHideToggle === "function") onHideToggle(active);
		};
		const defaultSel = modal.querySelector(".al-sel-default");
		if (defaultSel) defaultSel.onchange = (e) => {
			if (typeof onDefaultActionChange === "function") onDefaultActionChange(e.target.value);
		};
		const logoutBtn = modal.querySelector(".al-btn-logout");
		if (logoutBtn) logoutBtn.onclick = () => {
			close();
			if (typeof onLogout === "function") onLogout();
		};
	}
	var currentUser = null;
	var userEntries = new Map();
	var hideAlreadyAdded = Storage.get("al_hide_friend_entries") || false;
	var App = {
		getDefaultAction() {
			return Storage.get("al_default_action") || "PLANNING";
		},
		setDefaultAction(status) {
			Storage.set("al_default_action", status);
		},
		getPageUsername() {
			const match = window.location.pathname.match(/\/user\/([^/]+)\/animelist/i);
			return match ? decodeURIComponent(match[1]) : null;
		},
		isFriendList() {
			const pageUser = App.getPageUsername();
			if (!pageUser || !currentUser) return false;
			return pageUser.toLowerCase() !== currentUser.name.toLowerCase();
		},
		async initUser() {
			if (!Storage.get("anilist_token")) {
				App.renderFloatingBar();
				return;
			}
			const viewerData = await AniListAPI.getViewer(() => App.logout());
			if (!viewerData?.Viewer) {
				App.renderFloatingBar();
				return;
			}
			currentUser = viewerData.Viewer;
			if (!App.isFriendList()) {
				document.getElementById("al-friend-bar")?.remove();
				return;
			}
			const listData = await AniListAPI.getUserCollection(currentUser.id);
			if (listData?.MediaListCollection?.lists) {
				userEntries.clear();
				for (const list of listData.MediaListCollection.lists) for (const entry of list.entries) userEntries.set(entry.mediaId, entry);
			}
			App.renderFloatingBar();
			App.scanAndEnhanceDOM();
		},
		logout() {
			Storage.del("anilist_token");
			currentUser = null;
			userEntries.clear();
			document.querySelectorAll(".al-split-box, #al-friend-bar").forEach((el) => el.remove());
			showToast("AniList session disconnected");
			App.renderFloatingBar();
		},
		renderFloatingBar() {
			if (!App.isFriendList() && currentUser) {
				document.getElementById("al-friend-bar")?.remove();
				return;
			}
			let bar = document.getElementById("al-friend-bar");
			if (!bar) {
				bar = document.createElement("div");
				bar.id = "al-friend-bar";
				bar.className = "al-friend-bar";
				document.body.appendChild(bar);
			}
			if (!currentUser) {
				bar.innerHTML = `
        <div class="al-bar-content">
          <span class="al-bar-warning">
            ${iconHtml(KeyRound, {
					width: 14,
					height: 14
				})}
            <span>Connect your account</span>
          </span>
          <button type="button" class="al-btn primary al-bar-login">
            ${iconHtml(KeyRound, {
					width: 12,
					height: 12
				})}
            <span>Connect AniList</span>
          </button>
        </div>`;
				bar.querySelector(".al-bar-login").onclick = () => openTokenModal(() => App.initUser());
				return;
			}
			const defAct = App.getDefaultAction();
			bar.innerHTML = `
      <div class="al-bar-content">
        <div class="al-bar-user" title="Logged in as ${currentUser.name}">
          <img src="${currentUser.avatar?.medium || "https://anilist.co/img/icons/icon.svg"}" class="al-avatar" alt="${currentUser.name}" />
          <span class="al-username">${currentUser.name}</span>
        </div>
        <div class="al-bar-divider"></div>
        <div class="al-bar-default" title="Default quick-add status">
          <select class="al-select" id="al-default-sel">
            ${Object.entries(STATUS_CONFIG).map(([k, cfg]) => `<option value="${k}" ${defAct === k ? "selected" : ""}>${cfg.name}</option>`).join("")}
          </select>
        </div>
        <div class="al-bar-divider"></div>
        <button type="button" class="al-bar-btn al-bar-prefs" title="Preferences">
          ${iconHtml(SlidersVertical, {
				width: 14,
				height: 14
			})}
        </button>
      </div>`;
			bar.querySelector("#al-default-sel").onchange = (e) => {
				const newAct = e.target.value;
				App.setDefaultAction(newAct);
				showToast(`Default action: ${(STATUS_CONFIG[newAct] || STATUS_CONFIG.PLANNING).name}`);
				document.querySelectorAll(".al-split-box:not(.is-added)").forEach((box) => {
					App.applyButtonTheme(box, newAct, false);
				});
			};
			bar.querySelector(".al-bar-prefs").onclick = () => {
				openFriendPreferencesModal({
					currentUser,
					hideAlreadyAdded,
					defaultAction: App.getDefaultAction(),
					onHideToggle: (active) => {
						hideAlreadyAdded = active;
						Storage.set("al_hide_friend_entries", active);
						App.applyVisibilityFilter();
					},
					onDefaultActionChange: (newAct) => {
						App.setDefaultAction(newAct);
						showToast(`Default action: ${(STATUS_CONFIG[newAct] || STATUS_CONFIG.PLANNING).name}`);
						App.renderFloatingBar();
						document.querySelectorAll(".al-split-box:not(.is-added)").forEach((box) => {
							App.applyButtonTheme(box, newAct, false);
						});
					},
					onLogout: () => App.logout()
				});
			};
		},
		applyVisibilityFilter() {
			document.querySelectorAll("[data-al-media-id]").forEach((card) => {
				const mediaId = parseInt(card.getAttribute("data-al-media-id"), 10);
				const exists = userEntries.has(mediaId);
				card.classList.toggle("al-card-hidden", hideAlreadyAdded && exists);
			});
		},
		applyButtonTheme(box, statusKey, isAdded) {
			const cfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.PLANNING;
			const mainBtn = box.querySelector(".al-btn-main");
			if (!mainBtn) return;
			box.dataset.status = statusKey;
			box.classList.toggle("is-added", isAdded);
			mainBtn.innerHTML = `
      ${iconHtml(isAdded ? cfg.icon : Plus, {
				width: 12,
				height: 12
			})}
      <span>${cfg.name}</span>
    `;
			mainBtn.title = isAdded ? `Status: ${cfg.name} (click to change)` : `Add as ${cfg.name}`;
			const delBtn = box.querySelector(".al-drop-del");
			if (delBtn) delBtn.style.display = isAdded ? "flex" : "none";
		},
		async handleSave(mediaId, status, totalEpisodes = null) {
			const isCompleted = status === "COMPLETED";
			const params = {
				mediaId,
				status,
				progress: isCompleted ? totalEpisodes || userEntries.get(mediaId)?.media?.episodes || void 0 : void 0
			};
			if (isCompleted) {
				if (!userEntries.get(mediaId)?.completedAt?.year) params.completedAt = getTodayDate();
				if (!userEntries.get(mediaId)?.startedAt?.year) params.startedAt = getTodayDate();
			}
			const res = await AniListAPI.saveEntry(params);
			if (res?.SaveMediaListEntry) {
				userEntries.set(mediaId, res.SaveMediaListEntry);
				showToast(`Added as ${(STATUS_CONFIG[status] || STATUS_CONFIG.PLANNING).name}`);
				const card = document.querySelector(`[data-al-media-id="${mediaId}"]`);
				if (card) {
					const box = card.querySelector(".al-split-box");
					if (box) App.applyButtonTheme(box, status, true);
					if (hideAlreadyAdded) card.classList.add("al-card-hidden");
				}
			}
		},
		async handleDelete(mediaId, entryId) {
			if (confirm("Remove this anime from your AniList?")) {
				if ((await AniListAPI.deleteEntry(entryId))?.DeleteMediaListEntry?.deleted) {
					userEntries.delete(mediaId);
					showToast("Anime removed from your list");
					const card = document.querySelector(`[data-al-media-id="${mediaId}"]`);
					if (card) {
						const box = card.querySelector(".al-split-box");
						if (box) App.applyButtonTheme(box, App.getDefaultAction(), false);
						card.classList.remove("al-card-hidden");
					}
				}
			}
		},
		enhanceEntry(container, mediaId, totalEpisodes) {
			container.setAttribute("data-al-media-id", mediaId);
			if (container.querySelector(".al-split-box")) return;
			const existing = userEntries.get(mediaId);
			const isAdded = !!existing;
			const defAct = App.getDefaultAction();
			const currentStatus = isAdded ? existing.status : defAct;
			const box = document.createElement("div");
			box.className = `al-split-box ${isAdded ? "is-added" : ""}`;
			box.onclick = (e) => e.stopPropagation();
			box.onmousedown = (e) => e.stopPropagation();
			box.innerHTML = `
      <button type="button" class="al-btn-main"></button>
      <button type="button" class="al-btn-arrow" title="Change status">
        ${iconHtml(ChevronDown, {
				width: 10,
				height: 10
			})}
      </button>
      <div class="al-stat-drop">
        ${Object.entries(STATUS_CONFIG).map(([k, cfg]) => `
          <button type="button" class="al-drop-opt" data-status="${k}">
            <span class="al-stat-dot" data-status="${k}"></span>
            ${iconHtml(cfg.icon, {
				width: 12,
				height: 12
			})}
            <span>${cfg.name}</span>
          </button>
        `).join("")}
        <button type="button" class="al-drop-opt al-drop-del" data-del="1" style="display:${isAdded ? "flex" : "none"};">
          ${iconHtml(Trash, {
				width: 12,
				height: 12
			})}
          <span>Remove from list</span>
        </button>
      </div>`;
			App.applyButtonTheme(box, currentStatus, isAdded);
			const drop = box.querySelector(".al-stat-drop");
			const arrowBtn = box.querySelector(".al-btn-arrow");
			const mainBtn = box.querySelector(".al-btn-main");
			const toggleDropdown = (forceState) => {
				const willOpen = forceState !== void 0 ? forceState : !drop.classList.contains("show");
				document.querySelectorAll(".al-stat-drop").forEach((d) => d.classList.remove("show"));
				document.querySelectorAll(".al-split-box").forEach((b) => b.classList.remove("is-open"));
				document.querySelectorAll(".al-card-open").forEach((c) => c.classList.remove("al-card-open"));
				if (willOpen) {
					drop.classList.add("show");
					box.classList.add("is-open");
					container.classList.add("al-card-open");
				}
			};
			arrowBtn.onclick = (e) => {
				e.preventDefault();
				e.stopPropagation();
				toggleDropdown();
			};
			mainBtn.onclick = (e) => {
				e.preventDefault();
				e.stopPropagation();
				if (!userEntries.has(mediaId)) App.handleSave(mediaId, App.getDefaultAction(), totalEpisodes);
				else toggleDropdown();
			};
			drop.querySelectorAll("button[data-status]").forEach((btn) => {
				btn.onclick = (e) => {
					e.preventDefault();
					e.stopPropagation();
					toggleDropdown(false);
					const selStatus = btn.getAttribute("data-status");
					App.handleSave(mediaId, selStatus, totalEpisodes);
				};
			});
			const delBtn = box.querySelector(".al-drop-del");
			if (delBtn) delBtn.onclick = (e) => {
				e.preventDefault();
				e.stopPropagation();
				toggleDropdown(false);
				const curEntry = userEntries.get(mediaId);
				if (curEntry) App.handleDelete(mediaId, curEntry.id);
			};
			const titleCell = container.querySelector(".title");
			const titleLink = titleCell?.querySelector("a");
			if (titleLink) titleLink.after(box);
			else (titleCell || container).append(box);
			if (hideAlreadyAdded && isAdded) container.classList.add("al-card-hidden");
		},
		scanAndEnhanceDOM(root = document) {
			if (!App.isFriendList() || !currentUser) return;
			(root.matches?.("a[href*=\"/anime/\"]") ? [root] : root.querySelectorAll("a[href*=\"/anime/\"]")).forEach((link) => {
				const match = link.getAttribute("href")?.match(/\/anime\/(\d+)/);
				if (!match) return;
				const mediaId = parseInt(match[1], 10);
				const card = link.closest(".entry-card, .media-card, .entry, .row");
				if (card && !card.querySelector(".al-split-box")) {
					let totalEp = null;
					const epMatch = card.innerText?.match(/\/\s*(\d+)/);
					if (epMatch) totalEp = parseInt(epMatch[1], 10);
					App.enhanceEntry(card, mediaId, totalEp);
				}
			});
		},
		init() {
			App.initUser();
			document.addEventListener("click", () => {
				document.querySelectorAll(".al-stat-drop").forEach((d) => d.classList.remove("show"));
				document.querySelectorAll(".al-split-box").forEach((b) => b.classList.remove("is-open"));
				document.querySelectorAll(".al-card-open").forEach((c) => c.classList.remove("al-card-open"));
			});
			let lastPath = window.location.pathname;
			const navigate = () => {
				if (location.pathname === lastPath) return;
				lastPath = location.pathname;
				App.initUser();
			};
			new MutationObserver((records) => {
				navigate();
				if (!App.isFriendList()) return;
				for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) App.scanAndEnhanceDOM(node);
			}).observe(document.body, {
				subtree: true,
				childList: true
			});
			window.addEventListener("popstate", navigate);
			window.navigation?.addEventListener("currententrychange", navigate);
			setInterval(navigate, 2e3);
		}
	};
	if (!setupPage("friend")) {
		migrateAuth();
		App.init();
	}
})();
