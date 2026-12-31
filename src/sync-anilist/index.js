import { refreshDirectory } from "./providers/cross-site.js";
import { directoryCache } from "../shared/provider-origins.js";
import { getProvider } from "./providers/index.js";
import css from "./styles.scss?inline";
import { applyStyles } from "../shared/styles.js";
import { Storage } from "../shared/storage.js";
import { showToast } from "../shared/toast.js";
import { Logger } from "../shared/logger.js";
import { AniListAPI } from "../shared/anilist/api.js";
import { setupPage, migrateAuth, getTodayDate, openTokenModal } from "../shared/anilist/auth.js";
import { cleanTitle, extractSeason } from "./providers/base.js";

import { Settings } from "./settings.js";
import { Resume, resolveResumeAction, isResumeEligibleEpisode } from "./resume.js";
import { episodeDecision, validResume, isEpisodeFinished, computeProgressUpdate } from "./domain/tracking.js";
import { renderNav } from "./components/nav.js";
import { renderActions } from "./components/actions.js";
import { renderWatchingShelf } from "./components/watching-shelf.js";
import { Buddy, computeBuddySyncState } from "./buddy.js";
import { dockRoot, slot } from "./slots.js";
import { createModal } from "../shared/modal.js";
import { resetSkipPage, checkSkipIntro, initSkipIntroTop, renderAutoSkipButton } from "./components/skip-intro.js";
import { initPlayer } from "./player.js";
import { openAlternate, renderCrossSwitch } from "./components/cross-switch.js";

let provider = null;
let currentUser = null;
let currentMedia = null;

let trackedProgress = -1;
let lastActiveEp = 0;
let isMediaLoading = false;

let homeEntries = null;
let homeFetching = false;
let homePartners = new Map();

let currentBuddyData = null;

const cancelledEps = new Set();
const isHome = () => provider?.isHome() || false;
let syncVersion = 0;
let mediaPath = "";
let seekTimer;
let seekFrame;
let seekKey;
let nativeVideo;
let nativePath;
let nativeSeekObserved = false;

let writeTail = Promise.resolve();
function writeCurrent(change) {
  const media = currentMedia;
  const path = location.pathname;
  const version = syncVersion;
  const operation = writeTail.then(async () => {
    if (isMediaLoading || !media || media !== currentMedia || path !== location.pathname || path !== mediaPath || version !== syncVersion) return false;
    return change(media, media.mediaListEntry);
  });
  writeTail = operation.catch(err => Logger.warn("AniList write failed", err));
  return operation;
}

function requestProgress(ep, automatic = false) {
  const decision = episodeDecision({ progress: trackedProgress, activeEpisode: ep, status: currentMedia?.mediaListEntry?.status });
  if (decision === "watched") return;
  if (decision === "advance") return App.setProgress(ep);
  const key = "al_jump_" + getResumeKey(ep);
  if (automatic && sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  const prompt = slot("prompt");
  const media = currentMedia;
  const path = location.pathname;
  const progress = trackedProgress;
  prompt.innerHTML = '<span></span> <button>Cancel</button> <button class="primary">Confirm</button>';
  prompt.querySelector("span").textContent = `Update AniList from ${Math.max(0,progress)} to ${ep}?`;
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
    if (url) location.assign(url);
    else showToast("Episode unavailable", true);
  } catch { showToast("Episode unavailable", true); }
}

let lastNotesSyncTime = 0;
let lastSyncedResumeTime = 0;

let pendingResumeTarget = null;
let pendingResumeEp = null;
let resumedEpKey = null;
let lastObservedCurrentTime = 0;
let lastPlayerWindow = null;
let playerPath = "";
let lastSyncedMediaId = null;
let resumeLoadingToastKey = null;

function bestResume(media) {
  const episode = (media?.mediaListEntry?.progress || 0) + 1;
  return [Resume.extract(media?.mediaListEntry?.notes),Resume.getLocal(media?.id)].filter(r => validResume(r,episode)).sort((a,b)=>b.time-a.time)[0];
}

function getResumeKey(activeEp) {
  const ep = activeEp || provider?.getActiveEpisode?.() || 1;
  const mediaId = currentMedia?.id || "media";
  return `${mediaId}_ep${ep}`;
}

function isEpisodeEligibleForResume(ep) {
  return isResumeEligibleEpisode({ trackedProgress, activeEp: ep });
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
    if (decision.action === "seek") {
      targetTime = decision.time;
    }
  }

  if (targetTime && targetTime > 0) {
    pendingResumeTarget = targetTime;
    pendingResumeEp = activeEp;
    if (provider?.isWatchPage?.() && resumeLoadingToastKey !== currentKey) {
      resumeLoadingToastKey = currentKey;
      showToast(`↺ Restoring Ep. ${activeEp} at ${Resume.formatTime(targetTime)}...`, false, 2000);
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

  const payload = { type: "AL_RESUME_SEEK", target: pendingResumeTarget };
  const win = targetWindow || lastPlayerWindow;

  const video = !win && nativePath === location.pathname ? nativeVideo : null;
  const target = win || video;
  const key = getResumeKey(activeEp);
  if (!target || (video && (!video.isConnected || nativeSeekObserved || !(video.duration > 0)))) return;
  if (seekKey === key && seekFrame === target) return;
  clearTimeout(seekTimer);
  seekFrame = target;
  seekKey = key;
  seekTimer = setTimeout(() => {
    if (pendingResumeTarget !== payload.target || provider?.getActiveEpisode() !== activeEp ||
        key !== getResumeKey(activeEp) || lastObservedCurrentTime > 5 || win !== lastPlayerWindow) return;
    if (win) {
      win.postMessage(payload, "*");
    } else if (video.isConnected && nativePath === location.pathname && !nativeSeekObserved &&
        video.currentTime <= 5 && validResume({ep:activeEp,time:payload.target,duration:video.duration},activeEp)) {
      video.currentTime = payload.target;
      resumedEpKey = key;
      pendingResumeTarget = null;
      pendingResumeEp = null;
      App.render();
    }
  }, 1000);
}

function syncResumeToNotes(mediaId, ep, time, duration) {
  return writeCurrent(async (media, entry) => {
    if (!entry || media.id !== mediaId || cancelledEps.has(ep) || !isEpisodeEligibleForResume(ep) || entry.status === "COMPLETED") return;
    const notes = Resume.apply(entry.notes, {ep,time,duration});
    if (notes === entry.notes) return;
    const result = await AniListAPI.saveEntry({mediaId,notes});
    if (result?.SaveMediaListEntry) entry.notes = notes;
  });
}

function handlePlaybackState({ currentTime, duration, isPaused, isEnded }) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(currentTime) || currentTime < 0 || currentTime > duration) return;
  lastObservedCurrentTime = typeof currentTime === "number" ? currentTime : 0;
  if (isMediaLoading || mediaPath !== location.pathname || !currentMedia || isHome() || !provider?.isWatchPage?.()) return;
  const activeEp = provider?.getActiveEpisode?.() || 1;
  if (activeEp !== lastActiveEp) return;
  const percent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const isEligible = isEpisodeEligibleForResume(activeEp);

  const finished = isEpisodeFinished({ currentTime, duration, isEnded });
  const alreadyTrackedOrCancelled = cancelledEps.has(activeEp) || !isEligible;

  // Respect playback already restored by the site.
  if (currentTime > 5) {
    resumedEpKey = getResumeKey(activeEp);
    pendingResumeTarget = null;
  }

  // 1. Fast local cache update (strictly ONLY for eligible, unfinished episodes)
  if (!alreadyTrackedOrCancelled && currentMedia.mediaListEntry?.status !== "COMPLETED" && !finished && currentTime > 5) {
    Resume.setLocal(currentMedia.id, {
      ep: activeEp,
      time: currentTime,
      duration,
      percent: Math.round(percent)
    });
  }

  // 2. Refresh UI on pause & sync resume to notes (only for active Watching/Rewatching, unfinished)
  const entryStatus = currentMedia?.mediaListEntry?.status;
  if (isPaused) {
    if (!alreadyTrackedOrCancelled && !finished && entryStatus !== "COMPLETED" && currentUser?.id && currentTime > 5) {
      syncResumeToNotes(currentMedia.id, activeEp, currentTime, duration);
    }
    App.render();
  }

  // 3. Trigger: Video Completion (>= 85% or ended) via pure domain rule
  if (finished && currentUser?.id && !cancelledEps.has(activeEp)) {
    const decision = episodeDecision({progress:trackedProgress, activeEpisode:activeEp, status:entryStatus});
    if (decision === "advance") {
      cancelledEps.add(activeEp);
      const media = currentMedia;
      requestProgress(activeEp, true)?.then(saved => {
        if (!saved && currentMedia === media) cancelledEps.delete(activeEp);
      });
    } else if (decision === "confirm") requestProgress(activeEp, true);
    return;
  }

  // 4. Cloud Sync to notes (periodic while playing, only if unfinished)
  if (!alreadyTrackedOrCancelled && !finished && entryStatus !== "COMPLETED" && currentUser?.id && currentTime > 15) {
    const now = Date.now();
    const timeDiff = Math.abs(currentTime - lastSyncedResumeTime);
    if (now - lastNotesSyncTime >= 60000 && timeDiff >= 15) {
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
  if (malId) {
    checkSkipIntro(malId, newActiveEp);
  }
  renderAutoSkipButton(provider);

  prepareResumeTarget(true);
  if (pendingResumeTarget) {
    dispatchResumeSeek();
  }

  App.render();
}

async function findMediaByTitle(title, expectedTotalEp = null) {
  if (!title) return null;
  const cleaned = cleanTitle(title);
  const targetSeason = extractSeason(title);

  // Use candidate Page search for season & format filtering
  const searchRes = await AniListAPI.searchMedia(cleaned || title);
  const candidates = searchRes?.Page?.media || [];

  if (candidates.length > 0) {
    const scored = candidates
      .map((m) => {
        let score = 0;
        const mTitle = m.title?.romaji || m.title?.english || m.title?.userPreferred || "";
        const mSeason = extractSeason(mTitle);
        if (mSeason === targetSeason) score += 100;
        else score -= 100;

        if (expectedTotalEp && m.episodes) {
          if (m.episodes === expectedTotalEp) score += 40;
          else if (Math.abs(m.episodes - expectedTotalEp) <= 2) score += 15;
          else if (m.episodes <= 3 && expectedTotalEp > 10) score -= 60;
        }

        if (m.format === "TV") score += 30;
        else if (m.format === "OVA" || m.format === "SPECIAL") score -= 50;

        // Extra penalty for titles containing spin-off keywords when search query didn't have them
        const lowerM = mTitle.toLowerCase();
        const lowerQ = cleaned.toLowerCase();
        for (const word of ["quest", "picture drama", "recap", "special", "drama cd"]) {
          if (lowerM.includes(word) && !lowerQ.includes(word)) {
            score -= 80;
          }
        }

        return { media: m, score };
      })
      .sort((a, b) => b.score - a.score);

    if (scored[0] && scored[0].score > 0) {
      return scored[0].media;
    }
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

  const position = { after:"after", before:"before", prepend:"prepend", append:"append" };
  anchor.element[position[anchor.position] || "append"](shelfElement);
}

async function loadHomePartners(entries, userId) {
  const groups = new Map();
  for (const entry of entries) {
    const buddy = Buddy.extract(entry.notes)?.toLowerCase();
    if (!buddy) continue;
    if (!groups.has(buddy)) groups.set(buddy, []);
    groups.get(buddy).push(entry.mediaId);
  }
  const partners = new Map();
  for (const [buddy, ids] of groups) {
    if (userId !== currentUser?.id || !isHome()) return;
    const collection = await Buddy.getBuddyCollection(buddy);
    for (const id of ids) {
      if (collection.has(id)) partners.set(id, collection.get(id));
    }
  }
  if (userId !== currentUser?.id || homeEntries !== entries || !isHome()) return;
  homePartners = partners;
  renderHome();
}

function statusUpdate(media, entry, status) {
  if (!Object.hasOwn(AniListAPI.statuses,status) || status === "REPEATING" || status === entry.status) return null;
  const params = {mediaId:media.id,status};
  if (status === "COMPLETED") {
    if (media.episodes) params.progress = Math.max(entry.progress,media.episodes);
    if (!entry.completedAt?.year) params.completedAt = getTodayDate();
    if (entry.status === "REPEATING") params.repeat = (entry.repeat || 0) + 1;
  }
  if (["COMPLETED","CURRENT"].includes(status) && !entry.startedAt?.year) params.startedAt = getTodayDate();
  return params;
}

function changeHomeEntry(snapshot, action, value) {
  const userId = currentUser?.id;
  const path = location.pathname;
  const version = syncVersion;
  const current = () => userId && userId === currentUser?.id && path === location.pathname
    && version === syncVersion && isHome();
  const operation = writeTail.then(async () => {
    if (!current()) return false;
    const entry = homeEntries?.find(item => item.id === snapshot.id);
    if (!entry || entry !== snapshot) return false;
    const media = entry.media;
    if (action === "remove") {
      const result = await AniListAPI.deleteEntry(entry.id);
      if (!result?.DeleteMediaListEntry?.deleted) return false;
      if (current()) {
        homeEntries = homeEntries.filter(item => item.id !== entry.id);
        homePartners.delete(entry.mediaId);
        Resume.clearLocal(media.id);
        renderHome();
      }
      return true;
    }

    let params = {mediaId:media.id};
    let resume;
    let clearResume = false;
    if (action === "status") {
      params = statusUpdate(media,entry,value);
      if (params && Object.hasOwn(params,"progress")) clearResume = true;
    } else if (action === "buddy") {
      params.notes = Buddy.apply(entry.notes,value);
    } else if (action === "resume") {
      clearResume = true;
    } else if (action === "progress" || action === "sync") {
      let progress = value;
      let intent = "correct";
      let overrideStatus;
      if (action === "sync") {
        if (homePartners.get(entry.mediaId) !== value) return false;
        const buddyResume = Resume.extract(value.notes);
        const state = computeBuddySyncState({myProgress:entry.progress,myStatus:entry.status,
          myResume:bestResume({id:media.id,mediaListEntry:entry}), buddyProgress:value.progress,
          buddyStatus:value.status,buddyResume});
        if (!state.canSync) return false;
        resume = state.resumeToApply;
        progress = state.isEpAhead ? value.progress : entry.progress;
        if (!state.isEpAhead) params.notes = Resume.apply(entry.notes,resume);
        else {
          intent = "buddy";
          overrideStatus = state.canSyncCompleted ? "COMPLETED" : undefined;
        }
      }
      if (progress !== entry.progress || action === "progress") {
        params = computeProgressUpdate({mediaId:media.id,newProgress:progress,totalEp:media.episodes,
          entry,intent,overrideStatus,today:getTodayDate()})?.params;
        if (params) {
          if (resume) params.notes = Resume.apply(entry.notes,resume);
          else clearResume = true;
        }
      }
    }
    if (!params) return false;
    if (clearResume && Resume.extract(entry.notes)) params.notes = Resume.clear(entry.notes);
    if (Object.keys(params).length > 1) {
      const result = await AniListAPI.saveEntry(params);
      if (!result?.SaveMediaListEntry) return false;
      Object.assign(params,result.SaveMediaListEntry);
    }
    if (current() && homeEntries?.includes(entry)) {
      if (clearResume) Resume.clearLocal(media.id);
      if (resume) Resume.setLocal(media.id,resume);
      if (action === "buddy") {
        if (value) Settings.set("defaultBuddy",value);
        homePartners.delete(entry.mediaId);
      }
      const updated = {...entry,...params};
      homeEntries = homeEntries.flatMap(item => item !== entry ? [item] :
        ["CURRENT","REPEATING"].includes(updated.status) ? [updated] : []);
      renderHome();
      if (action === "buddy") void loadHomePartners(homeEntries,userId);
    }
    return true;
  });
  const result = operation.catch(error => { Logger.warn("Shelf update failed",error); return false; });
  writeTail = result;
  return result;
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
    const previous = homeEntries;
    const data = await AniListAPI.getUserWatching(user.id);
    if (user.id !== currentUser?.id || homeEntries !== previous) return;
    if (!data?.MediaListCollection && previous) return;
    const lists = data?.MediaListCollection?.lists || [];
    homeEntries = lists.flatMap((l) => l.entries || []);
    homeEntries.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    homePartners.clear();
    void loadHomePartners(homeEntries,user.id);

  } catch (err) {
    Logger.warn("Error loading watching collection:", err);
    homeEntries = [];

  } finally {
    homeFetching = false;
    renderHome();
  }
}

const openAuth = () => openTokenModal(async () => {
  await App.loadUser();
  if (isHome()) await loadHomeWatching();
  else App.sync();
});

function renderHome() {
  if (!isHome()) {
    const existing = document.getElementById("al-home-continue-watching");
    existing?.remove();
    return;
  }

  if (currentUser && homeEntries === null && homeFetching) return;
  const shelf = renderWatchingShelf({entries:homeEntries || [], viewer:currentUser, onLogin:openAuth,
    partners:homePartners, onChange:changeHomeEntry, onWatch:openEpisode,
    alternateName:provider.name === "AnimeUnity" ? "AnimeSaturn" : "AnimeUnity",
    onAlternate:(media, episode) => openAlternate(media, episode, provider)
  }, document.getElementById("al-home-continue-watching"));
  injectHomeShelf(shelf);
}

export const App = {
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
    homePartners.clear();

    currentBuddyData = null;
    trackedProgress = -1;
    lastActiveEp = 0;
    cancelledEps.clear();
    App.render();
    showToast("Disconnected from AniList");
  },

  setProgress(newProgress, intent = "advance", {buddyResume, overrideStatus} = {}) {
    return writeCurrent(async (media, entry) => {
      const update = computeProgressUpdate({mediaId:media.id, newProgress, totalEp:media.episodes,
        entry, intent, overrideStatus, today:getTodayDate()});
      if (!update) return false;
      const {params} = update;
      if (validResume(buddyResume,newProgress + 1)) params.notes = Resume.apply(entry?.notes,buddyResume);
      else if (entry?.notes?.includes("[resume:")) params.notes = Resume.clear(entry.notes);
      const result = await AniListAPI.saveEntry(params);
      if (!result?.SaveMediaListEntry) return false;
      media.mediaListEntry = {...entry,...params,...result.SaveMediaListEntry};
      if (validResume(buddyResume,newProgress + 1)) Resume.setLocal(media.id,buddyResume);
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
      onLogout: () => App.logout(),

    }, provider);

    if (!provider?.isAnimePage() && !provider?.isWatchPage()) {
      dockRoot().getElementById("al-dock-row").append(slot("nav"));
      slot("actions").replaceChildren();
      for (const name of ["skip","switch","now","prompt"]) slot(name).replaceChildren();
      renderHome();
      return;
    }

    renderActions(currentMedia, hasToken, {
      onConnect: openAuth,
      onAdd: () => App.setProgress(0,"plan"),
      onWatch: ep => openEpisode(currentMedia,ep),
      onRewatch: () => {
        const media = currentMedia;
        const progress = trackedProgress;
        createModal({title:"Start rewatch?",body:`AniList progress ${progress} → 0`,actions:[
          {label:"Cancel"}, {label:"Start rewatch",primary:true,onClick:({close})=>{
            close();
            if (media === currentMedia && trackedProgress === progress) App.setProgress(0,"rewatch");
          }}
        ]});
      },
      onBuddySync: ({ep,isCompleted,buddyResume,syncKind}) => {
        if (syncKind !== "resume") return App.setProgress(ep,"buddy",{buddyResume,overrideStatus:isCompleted ? "COMPLETED" : null});
        return writeCurrent(async (media,entry) => {
          const state = computeBuddySyncState({myProgress:entry.progress,myStatus:entry.status,myResume:bestResume(media),buddyProgress:ep,buddyResume});
          if (!state.canSyncResume) return;
          const notes = Resume.apply(entry.notes,buddyResume);
          const result = await AniListAPI.saveEntry({mediaId:media.id,notes});
          if (!result?.SaveMediaListEntry) return;
          Resume.setLocal(media.id,buddyResume);
          entry.notes = notes;
          if (media === currentMedia) { seekKey = null; prepareResumeTarget(true); dispatchResumeSeek(); App.render(); }
        });
      },
      onStatusChange: status => writeCurrent(async (media,entry) => {
        const params = statusUpdate(media,entry,status);
        if (!params) return;
        const result = await AniListAPI.saveEntry(params);
        if (!result?.SaveMediaListEntry) return;
        Object.assign(entry,params,result.SaveMediaListEntry);
        if (media === currentMedia) {trackedProgress = entry.progress; App.render();}
      }),
      onBuddyChange: newBuddy => writeCurrent(async (media,entry) => {
        const notes = Buddy.apply(entry.notes,newBuddy);
        const result = await AniListAPI.saveEntry({mediaId:media.id,notes});
        if (!result?.SaveMediaListEntry) return false;
        entry.notes = notes;
        if (newBuddy) Settings.set("defaultBuddy",newBuddy);
        if (media === currentMedia) void App.sync();
        return true;
      }),
      onDelete: () => {
        if (!confirm("Remove this anime from your AniList?")) return;
        writeCurrent(async (media,entry) => {
          if (!(await AniListAPI.deleteEntry(entry.id))?.DeleteMediaListEntry?.deleted) return;
          media.mediaListEntry = null;
          Resume.clearLocal(media.id);
          if (media === currentMedia) { trackedProgress = -1; cancelledEps.add(activeEp); App.render(); }
        });
      },
      onSave: ep => requestProgress(ep),
      onStepProgress: ep => {
        if (ep === trackedProgress) return;
        const alreadyBlocked = cancelledEps.has(activeEp);
        cancelledEps.add(activeEp);
        const media = currentMedia;
        App.setProgress(ep,"correct").then(saved => {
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
    renderCrossSwitch({ media: currentMedia, activeEp: isWatch ? activeEp : null, provider });
    if (isWatch && activeEp > 0) {
      renderAutoSkipButton(provider);
    }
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
      const ids = !info.anilistId && !info.malId && provider.fetchRemoteMetadata
        ? await provider.fetchRemoteMetadata() || info
        : info;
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

      // Extract and fetch buddy progress for this media
      const buddyName = Buddy.extract(currentMedia?.mediaListEntry?.notes);
      if (buddyName && currentMedia?.id) {
        const buddyEntry = await Buddy.getBuddyMediaEntry(buddyName, currentMedia.id);
        if (version !== syncVersion || path !== location.pathname) return;
        const buddyEp = buddyEntry?.progress || 0;
        const isBuddyCompleted = buddyEntry?.status === "COMPLETED" || (buddyEntry?.media?.episodes && buddyEp >= buddyEntry.media.episodes);
        currentBuddyData = {
          name: buddyName,
          avatar: Buddy.getAvatar(buddyName) || buddyEntry?.user?.avatar?.medium || "https://anilist.co/img/icons/icon.svg",
          progress: buddyEp,
          status: buddyEntry?.status,
          isCompleted: !!isBuddyCompleted,
          resume: Resume.extract(buddyEntry?.notes)
        };
      } else {
        currentBuddyData = null;
      }

      if (!isHome() && provider?.isWatchPage?.()) {
        const ep = provider?.getActiveEpisode?.() || 0;
        const malId = currentMedia?.idMal || info.malId;
        if (malId && ep > 0) {
          checkSkipIntro(malId, ep);
        }
        if (ep > 0) handleActiveEpisodeChange(ep);
        if (ep > 0 && resumedEpKey !== getResumeKey(ep)) {
          prepareResumeTarget();
          if (pendingResumeTarget) {
            dispatchResumeSeek();
          }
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
      if (["AL_PLAYBACK_STATE", "PLAYER_EVENT", "AL_RESUME_CONFIRMED"].includes(e.data?.type) && e.source !== window && e.source !== lastPlayerWindow) return;
      if (e.data?.type === "AL_PLAYBACK_STATE") {
        handlePlaybackState(e.data);
      } else if (e.data?.type === "PLAYER_EVENT" && e.data?.data?.event === "playerstate") {
        const d = e.data.data;
        handlePlaybackState({
          currentTime: typeof d.position === "number" ? d.position : 0,
          duration: typeof d.duration === "number" ? d.duration : 0,
          isPaused: !!d.paused,
          isEnded: d.reason === "complete"
        });
      } else if (e.data?.type === "AL_PLAYER_READY" || e.data?.type === "AU_FRAME_READY") {
        if (!Array.from(document.querySelectorAll("iframe")).some(frame => frame.contentWindow === e.source)) return;
        lastPlayerWindow = e.source;
        playerPath = location.pathname;
        if (!provider?.isWatchPage?.()) return;
        const ep = provider?.getActiveEpisode?.() || 0;
        if (ep > 0 && resumedEpKey !== getResumeKey(ep)) {
          if (!pendingResumeTarget) {
            prepareResumeTarget();
          }
          // Give native site resume brief grace period before applying cross-device AniList fallback
          if (pendingResumeTarget) {
            const targetWin = e.source || lastPlayerWindow;
            dispatchResumeSeek(targetWin);
          }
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

        if (resumeTime) {
          showToast(`↺ Resumed Ep. ${activeEp} at ${Resume.formatTime(resumeTime)}`, false, 2500);
        }
        App.render();
      }
    });

    const handlePageExit = () => {
      if (mediaPath === location.pathname && currentMedia && currentUser?.id && currentMedia.mediaListEntry?.status !== "COMPLETED") {
        const local = Resume.getLocal(currentMedia.id);

        if (
          local &&
          local.time > 15 &&
          !cancelledEps.has(local.ep) &&
          isEpisodeEligibleForResume(local.ep) &&
          !isEpisodeFinished({
            currentTime: local.time,
            duration: local.duration,
            percent: local.percent,
          })
        ) {
          syncResumeToNotes(currentMedia.id, local.ep, local.time, local.duration);
        }
      }
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        handlePageExit();
      }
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
      if (!video || (video === nativeVideo && nativePath === location.pathname)) return;
      nativeVideo = video;
      nativePath = location.pathname;
      nativeSeekObserved = false;
      const path = location.pathname;
      const broadcast = () => {
        if (video === nativeVideo && video.isConnected && path === location.pathname)
          handlePlaybackState({currentTime:video.currentTime,duration:video.duration,isPaused:video.paused,isEnded:video.ended});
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
      for (const event of ["pause","ended","timeupdate","seeked"]) video.addEventListener(event,broadcast);
    }
    window.addEventListener("popstate",navigate);
    window.navigation?.addEventListener("currententrychange",navigate);
    document.addEventListener("inertia:navigate",navigate);
    new MutationObserver(records => {
      navigate();
      if (records.some(r => Array.from(r.addedNodes).some(n => n.nodeType === 1 && (n.matches("video") || n.querySelector("video"))))) bindVideo();
      if (isHome() && !document.getElementById("al-home-continue-watching") && !homeFetching) renderHome();
    }).observe(document.body,{childList:true,subtree:true});
    setInterval(navigate,2000);
    bindVideo();
    navigate();
  }
};

const isPlayerFrame = window.self !== window.top || window.location.hostname.includes("vixcloud") || window.location.hostname.includes("saturncdn");

if (setupPage("sync")) {
  // The setup page handles both userscripts.
} else if (isPlayerFrame) {
  applyStyles(document, css);
  initPlayer();
} else {
  startProvider();
}

async function startProvider() {
  const saturnHost = /^(?:www\.)?(?:animesaturn\.[a-z]+|animemars\.org)$/.test(location.hostname);
  if (saturnHost && !directoryCache() && location.hostname !== "www.animesaturn.me") await refreshDirectory();
  provider = getProvider();
  if (!provider) return;
  applyStyles(document, css);
  await migrateAuth();
  currentUser = Storage.get("anilist_token") ? Buddy.getViewer() : null;
  App.init();
}
