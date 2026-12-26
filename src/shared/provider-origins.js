export const UNITY = "https://animeunity.cv";
export const SATURN = "https://www.animesaturn.net";
export const DIRECTORY = "https://www.animesaturn.me/";
const key = "al_saturn_directory_v1";

export function exactOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
        /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname)) return url.origin;
  } catch { /* Invalid external URL. */ }
  return null;
}

let session;
function readDirectory() {
  let data = session;
  try { data = JSON.parse(GM_getValue(key, "null")) || session; } catch { /* Session-only storage. */ }
  return data;
}

export function directoryCache() {
  const data = readDirectory();
  return data?.time > Date.now() - 86400000 && Array.isArray(data.origins) ? data.origins : null;
}

export function saveDirectory(origins) {
  session = {time:Date.now(), origins};
  try { GM_setValue(key, JSON.stringify(session)); } catch { /* Session-only storage. */ }
}

export function trustedProvider(origin) {
  if (origin === UNITY) return "AnimeUnity";
  return (directoryCache() || (readDirectory() ? [] : [SATURN])).includes(origin) ? "AnimeSaturn" : null;
}
