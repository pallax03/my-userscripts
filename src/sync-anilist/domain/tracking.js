export const COMPLETION_RATIO = 0.85;

export function nextEpisode(progress) {
  return Math.max(0, progress) + 1;
}

export function episodeDecision({ progress = 0, activeEpisode, status }) {
  if (!Number.isSafeInteger(activeEpisode) || activeEpisode < 1 || status === "COMPLETED" || activeEpisode <= progress) return "watched";
  return activeEpisode === nextEpisode(progress) ? "advance" : "confirm";
}

export function validResume(resume, episode) {
  return resume?.ep === episode && Number.isFinite(resume.time) && resume.time > 10 &&
    Number.isFinite(resume.duration) && resume.duration > 0 && resume.time / resume.duration < COMPLETION_RATIO;
}

export function watchDecision(entry, media, ...resumes) {
  const progress = entry?.progress || 0;
  const episode = nextEpisode(progress);
  const resume = resumes.filter(r => validResume(r, episode)).sort((a,b) => b.time - a.time)[0];
  const air = media.nextAiringEpisode;
  let latestAired = media.latestAired || progress;
  if (media.status === "NOT_YET_RELEASED") latestAired = 0;
  else if (air?.episode) latestAired = air.episode - 1;
  else if (media.status === "FINISHED" && media.episodes) latestAired = media.episodes;
  else if (resume || (!entry && media.status === "RELEASING")) latestAired = Math.max(latestAired, episode);
  if (entry?.status === "COMPLETED" || episode > latestAired || (media.episodes && episode > media.episodes)) {
    return { episode: null, latestAired, resume: null, wait: air?.timeUntilAiring };
  }
  return { episode, latestAired, resume };
}

export function isEpisodeFinished({ currentTime = 0, duration = 0, percent = 0, isEnded = false } = {}) {
  return isEnded || (duration > 0 ? currentTime / duration : percent / 100) >= COMPLETION_RATIO;
}

export function shouldAutoTrack({activeEp, trackedProgress, status, isCancelled, ...playback}) {
  return !isCancelled && isEpisodeFinished(playback) &&
    episodeDecision({progress: trackedProgress, activeEpisode: activeEp, status}) === "advance";
}

export function computeProgressUpdate({mediaId, newProgress, totalEp = 0, entry = null, overrideStatus, intent = "advance", today}) {
  const progress = entry?.progress || 0;
  if (!Number.isSafeInteger(newProgress) || newProgress < 0 || (totalEp && newProgress > totalEp)) return null;
  if (intent === "plan") return !entry && newProgress === 0 ? {params: {mediaId, progress: 0, status: "PLANNING"}} : null;
  if (intent === "rewatch") return entry?.status === "COMPLETED" && newProgress === 0 ? {params: {mediaId, progress: 0, status: "REPEATING"}} : null;
  if (intent !== "correct" && (newProgress <= progress || entry?.status === "COMPLETED")) return null;
  if (intent === "advance" && newProgress !== nextEpisode(progress)) return null;
  if (newProgress === progress) return null;
  const isCompleted = overrideStatus === "COMPLETED" || (totalEp > 0 && newProgress === totalEp);
  const isRewatching = entry?.status === "REPEATING";
  const status = isCompleted ? "COMPLETED" : isRewatching ? "REPEATING" : "CURRENT";
  const params = {mediaId, progress: newProgress, status};
  if (today && newProgress && !entry?.startedAt?.year) params.startedAt = today;
  if (isCompleted && today && !entry?.completedAt?.year) params.completedAt = today;
  if (isCompleted && isRewatching) params.repeat = (entry.repeat || 0) + 1;
  return {params, isCompleted, isRewatching};
}
