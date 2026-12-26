export const SITE = "https://pallax03.github.io/my-userscripts/";
export const CALLBACK = SITE + "oauth/";
export const CLIENT = "al_personal_client";
export const PENDING = "al_pending_auth";
export const TOKEN = "anilist_token";

export function validClient(id) {
  return typeof id === "string" && /^[1-9]\d{0,14}$/.test(id);
}

export function validAttempt(attempt, state, now = Date.now()) {
  return validClient(attempt?.id) && typeof state === "string" &&
    /^[a-f0-9-]{36}$/.test(state) && state === attempt.state &&
    now >= attempt.time && now - attempt.time < 600000;
}
