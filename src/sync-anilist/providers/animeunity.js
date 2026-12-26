import { BaseProvider } from "./base.js";
import { getAnimeMetadata, getCurrentEpisode, getTotalEpisodes, getEpisodeUrl, resolveAnimeUnityAnime } from "../../shared/animeunity/site.js";
import { Storage } from "../../shared/storage.js";

export class AnimeUnityProvider extends BaseProvider {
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
    return /^\/anime\/\d+[^/]*\/\d+/.test(location.pathname) ||
      this.isAnimePage() && Boolean(document.querySelector("iframe[src*='vixcloud'], iframe[src*='embed']"));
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
    if (container) return { element: container, position: "prepend" };
    const main = document.querySelector("main");
    return main ? { element: main, position: "prepend" } : null;
  }

  rememberMedia(media) {
    const {animeId,slug,anilistId} = getAnimeMetadata();
    if (!animeId || !slug) return;
    const map = Storage.get("al_au_map") || {};
    Storage.set("al_au_ver",2);
    Storage.set("al_au_map",{...map,[media.id]:{id:animeId,slug,verified:anilistId === media.id,updatedAt:Date.now()}});
  }

  async resolveTargetUrl(media, targetEp = 1) {
    const anime = await resolveAnimeUnityAnime(media);
    return anime ? getEpisodeUrl(anime, targetEp) : null;
  }
}
