import { watchDecision } from "../domain/tracking.js";
import { Settings } from "../settings.js";
import { Buddy } from "../buddy.js";
import { Resume } from "../resume.js";
import { scriptHost } from "../slots.js";

export function renderWatchingShelf({entries, viewer, onLogin, onWatch, onAlternate, alternateName}) {
  const host = scriptHost("al-home-continue-watching");
  const section = document.createElement("section");
  section.className = "shelf";
  section.innerHTML = `<header><h2>Continue Watching</h2><button>View all</button></header><div class="track"></div>
    <dialog aria-label="Continue Watching"><header><h2>Continue Watching</h2><button>Close</button></header>
    <div class="row"><label><input type="checkbox" name="unwatched"> Unwatched</label>
    <label><input type="checkbox" name="buddy"> Buddy</label></div><div class="grid"></div></dialog>`;
  host.shadowRoot.append(section);
  const items = entries.map(entry => ({entry, action:watchDecision(entry, entry.media, Resume.getLocal(entry.mediaId), Resume.extract(entry.notes))}));
  items.sort((a,b) => Number(!!b.action.resume)-Number(!!a.action.resume) || Number(!!b.action.episode)-Number(!!a.action.episode) || b.entry.updatedAt-a.entry.updatedAt);
  const draw = (mount, list) => {
    mount.replaceChildren();
    for (const {entry,action} of list) {
      const card = document.createElement("article");
      const media = entry.media;
      const title = media.title?.english || media.title?.romaji || "Anime";
      card.innerHTML = '<img alt="" loading="lazy"><strong></strong><span class="muted"></span>';
      const cover = media.coverImage?.large || media.coverImage?.medium;
      if (cover) card.firstElementChild.src = cover;
      else card.firstElementChild.hidden = true;
      card.querySelector("strong").textContent = title;
      card.querySelector("span").textContent = `AniList ${entry.progress}/${media.episodes || "?"}`;
      const control = document.createElement(action.episode ? "button" : "span");
      if (action.episode) {
        control.textContent = action.resume ? `Resume ${action.episode} · ${Resume.formatTime(action.resume.time)}` : `Watch ${action.episode}`;
        control.onclick = () => onWatch(media,action.episode);
      } else control.textContent = action.wait > 0 ? `Next episode in ${Math.ceil(action.wait/86400)}d` : "Caught up";
      card.append(control);
      if (action.episode) {
        const alternate = document.createElement("button");
        alternate.textContent = alternateName;
        alternate.title = "Watch episode " + action.episode + " on " + alternateName;
        alternate.onclick = async () => {
          alternate.disabled = true;
          try { await onAlternate(media, action.episode); }
          finally { alternate.disabled = false; }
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
  draw(track,items);
  const unwatched = section.querySelector("[name=unwatched]");
  const buddy = section.querySelector("[name=buddy]");
  unwatched.checked = Settings.get().shelfFilterUnwatched;
  buddy.checked = Settings.get().shelfFilterSync;
  const filter = () => draw(section.querySelector(".grid"),items.filter(({entry,action}) =>
    (!unwatched.checked || action.episode) && (!buddy.checked || Buddy.extract(entry.notes))));
  dialog.onchange = () => {
    Settings.set("shelfFilterUnwatched",unwatched.checked);
    Settings.set("shelfFilterSync",buddy.checked);
    filter();
  };
  view.onclick = () => { filter(); if (dialog.showModal) dialog.showModal(); else dialog.open = true; };
  dialog.querySelector("button").onclick = () => { if (dialog.close) dialog.close(); else dialog.open = false; };
  return host;
}
