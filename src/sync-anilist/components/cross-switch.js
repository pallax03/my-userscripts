import { showToast } from "../../shared/toast.js";
import { Logger } from "../../shared/logger.js";
import { iconHtml, Globe, Tv, Loader2 } from "../../shared/icons.js";
import { slot } from "../slots.js";
import { resolveSaturnUrl, resolveUnityUrl } from "../providers/cross-site.js";

export async function openAlternate(media, episode, provider) {
  const page = location.href;
  try {
    const url = provider.name === "AnimeUnity" ? await resolveSaturnUrl(media, episode) : await resolveUnityUrl(media, episode);
    if (location.href !== page) return;
    if (url) location.assign(url);
    else showToast("Anime unavailable on the other provider", true);
  } catch (error) {
    Logger.warn("Provider unavailable", error);
    if (location.href === page) showToast("Provider unavailable", true);
  }
}

export function renderCrossSwitch({ media, activeEp = 0, provider = null } = {}) {
  const isUnity = provider?.name === "AnimeUnity";
  const targetSiteName = isUnity ? "AnimeSaturn" : "AnimeUnity";
  const targetIcon = isUnity ? Globe : Tv;
  const targetEp = activeEp > 0 ? activeEp : null;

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
  if (btn.parentElement !== container) {
    container.appendChild(btn);
  }

  btn.title = targetEp ? `Watch on ${targetSiteName} (Ep. ${targetEp})` : `Open on ${targetSiteName}`;
  const label = iconHtml(targetIcon, { width: 16, height: 16 }) + `<span class="desktop-name">${targetSiteName}</span>`;
  btn.setAttribute("aria-label",targetSiteName);
  btn.innerHTML = label;

  // Bind single click handler
  btn.onclick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    btn.classList.add("is-loading");
    btn.innerHTML = iconHtml(Loader2, { width: 16, height: 16, class: "al-spin" });

    btn.disabled = true;
    try {
      await openAlternate(media, targetEp, provider);
    } finally {
      btn.disabled = false;
      btn.classList.remove("is-loading");
      btn.innerHTML = label;
    }
  };
}
