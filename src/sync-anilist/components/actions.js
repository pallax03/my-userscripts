import { deriveDockState } from "../dock-model.js";
import { watchDecision } from "../domain/tracking.js";
import { Resume } from "../resume.js";
import { Buddy } from "../buddy.js";
import { initBuddyPicker } from "./buddy-picker.js";
import { slot } from "../slots.js";
import { AniListAPI } from "../../shared/anilist/api.js";
import { ANILIST_ICON_SVG, Bookmark, iconHtml, Trash2, Minus, Plus } from "../../shared/icons.js";

export function renderActions(media, hasToken, actions, context) {
  const mount = slot("actions");
  if (!hasToken || !media || context.isLoading) {
    mount.getRootNode().host.removeAttribute("data-minimized");
    mount.replaceChildren();
    if (!hasToken) {
      const login = document.createElement("button");
      login.textContent = "Connect AniList";
      login.onclick = actions.onConnect;
      mount.append(login);
    } else mount.textContent = context.isLoading ? "Syncing…" : "Anime unavailable";
    return;
  }
  const {activeEp, isWatch, buddyData, myResume, resumeTarget, viewer, defaultBuddy} = context;
  const state = deriveDockState({media, activeEp, isWatch, buddyData, myResume});
  const {entry,progress,total} = state;
  const watch = watchDecision(entry,media,myResume);
  let bar = mount.querySelector("#al-control-bar");
  if (!bar) {
    mount.innerHTML = `<div id="al-control-bar"><div class="series"><a class="dock-series" target="_blank" rel="noopener"></a><label data-entry class="dock-status">${iconHtml(Bookmark)}<select id="al-bar-status" aria-label="AniList status"></select></label><div class="account"></div></div><div class="playback"><div class="summary"><span class="service"><span class="provider-logo"></span><strong></strong></span><span class="service progress-chip"><button data-entry id="al-ep-dec" type="button" aria-label="Subtract one episode">${iconHtml(Minus,{width:15,height:15})}</button><span class="list-logo" aria-hidden="true">${ANILIST_ICON_SVG}</span><span class="al-dock-al-value"></span><button data-entry id="al-ep-inc" type="button" aria-label="Add one episode">${iconHtml(Plus,{width:15,height:15})}</button></span></div>
      <div class="commands"><span id="al-dock-resume-loading"></span><span class="success"></span>
      <button data-entry id="al-rewatch">Start rewatch</button><button id="al-add">Add to list</button><button class="primary" id="al-ep-save"></button>
      </div></div><div class="dock-tools"><div class="dock-buddy" data-entry><div id="al-picker"></div><button id="al-sync"></button></div><button class="collapse" aria-label="Minimize dock">−</button><button data-entry class="danger" id="al-remove" aria-label="Remove from AniList" title="Remove from AniList">${iconHtml(Trash2,{width:17,height:17})}</button></div></div>`;
    bar = mount.firstElementChild;
    for (const [value,label] of Object.entries(AniListAPI.statuses)) {
      bar.querySelector("select").add(new window.Option(label,value));
    }
  }
  const get = selector => bar.querySelector(selector);
  if (slot("nav").parentNode !== get(".account")) get(".account").append(slot("nav"));
  get(".dock-series").textContent = media.title?.english || media.title?.romaji || "AniList";
  get(".dock-series").href = "https://anilist.co/anime/" + media.id;
  const providerName = context.provider.name;
  const logo = get(".provider-logo");
  if (!logo.childNodes.length) {
    logo.dataset.service = providerName;
    logo.textContent = providerName === "AnimeUnity" ? "AU" : "AS";
    const icon = document.querySelector('link[rel~="icon"]');
    if (icon && icon.href && icon.href.startsWith(location.origin + "/")) {
      const img = document.createElement("img");
      img.alt = "";
      img.onload = () => logo.replaceChildren(img);
      img.src = icon.href;
    }
  }
  const label = get(".summary strong");
  label.innerHTML = '<span class="desktop-name"></span><span></span>';
  label.firstChild.textContent = providerName + " ";
  label.lastChild.textContent = isWatch ? String(activeEp || "?") : "";
  label.setAttribute("aria-label", providerName + " " + label.lastChild.textContent);
  const progressLabel = get(".al-dock-al-value");
  progressLabel.innerHTML = '<span class="desktop-name">AniList </span>' + progress + "/" + (total || "?");
  progressLabel.setAttribute("aria-label", "AniList " + progress + "/" + (total || "?"));
  get(".collapse").onclick = () => {
    const minimized = bar.classList.toggle("minimized");
    bar.getRootNode().host.toggleAttribute("data-minimized",minimized);
    get(".collapse").setAttribute("aria-label", minimized ? "Expand dock" : "Minimize dock");
    get(".collapse").textContent = minimized ? "+" : "−";
  };
  get("#al-add").hidden = !!entry || isWatch;
  get("#al-add").onclick = actions.onAdd;
  const mark = isWatch && state.isAhead;
  const status = get(".success");
  status.textContent = isWatch && !mark ? (state.isPast ? "Already watched" : "Watched") : "";
  status.hidden = !status.textContent;
  const primary = get("#al-ep-save");
  primary.hidden = !mark && !watch.episode;
  primary.textContent = mark ? `Mark ${activeEp}` : `Watch ${watch.episode}`;
  if (mark) {
    const suffix = document.createElement("span");
    suffix.className = "desktop-name";
    suffix.textContent = " watched";
    primary.append(suffix);
  }
  primary.setAttribute("aria-label",primary.textContent);
  primary.onclick = mark ? () => actions.onSave(activeEp) : () => actions.onWatch(watch.episode);
  get("#al-dock-resume-loading").hidden = !resumeTarget;
  get("#al-dock-resume-loading").textContent = resumeTarget ? Resume.formatTime(resumeTarget) : "";
  bar.querySelectorAll("[data-entry]").forEach(el => {el.hidden = !entry;});
  if (!entry) return;
  get("select").value = entry.status;
  get('option[value="REPEATING"]').disabled = true;
  get("select").onchange = e => {actions.onStatusChange(e.target.value); e.target.value = entry.status;};
  get("#al-ep-dec").disabled = !state.canDecrement;
  get("#al-ep-dec").onclick = () => actions.onStepProgress(progress - 1);
  get("#al-ep-inc").disabled = !state.canIncrement;
  get("#al-ep-inc").onclick = () => actions.onStepProgress(progress + 1);
  get("#al-rewatch").hidden = entry.status !== "COMPLETED";
  get("#al-rewatch").onclick = actions.onRewatch;
  get("#al-remove").onclick = actions.onDelete;
  const buddy = Buddy.extract(entry.notes) || "";
  const picker = get("#al-picker");
  const pickerKey = [media.id,buddy,viewer?.id].join("/");
  if (picker.dataset.key !== pickerKey) {
    picker.dataset.key = pickerKey;
    initBuddyPicker(picker,{selectedBuddy:buddy,viewer,defaultBuddy,emptyLabel:"Choose buddy",onSelect:actions.onBuddyChange,onClear:()=>actions.onBuddyChange("")});
  }
  get("#al-sync").hidden = !state.canSyncBuddy;
  const sync = get("#al-sync");
  const syncLabel = state.buddySyncKind === "resume" ? "Sync resume" : `Sync to episode ${buddyData?.progress || 0}`;
  sync.innerHTML = '<span class="desktop-name"></span><span class="compact-name" aria-hidden="true">Sync</span>';
  sync.firstChild.textContent = syncLabel;
  sync.setAttribute("aria-label",syncLabel);
  if (buddyData?.avatar && state.canSyncBuddy) {
    const avatar = document.createElement("img");
    avatar.src = buddyData.avatar;
    avatar.alt = "";
    avatar.onerror = () => avatar.remove();
    sync.prepend(avatar);
  }
  get("#al-sync").onclick = () => actions.onBuddySync({ep:buddyData.progress,isCompleted:state.isBuddyCompleted,buddyResume:state.buddyResumeToApply,syncKind:state.buddySyncKind});
}
