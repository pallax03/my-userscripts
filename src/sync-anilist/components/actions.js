import { deriveDockState } from "../dock-model.js";
import { watchDecision } from "../domain/tracking.js";
import { Resume } from "../resume.js";
import { Buddy } from "../buddy.js";
import { initBuddyPicker } from "./buddy-picker.js";
import { bindPanel, slot } from "../slots.js";
import { AniListAPI } from "../../shared/anilist/api.js";
import { ANILIST_ICON_SVG, iconHtml, MoreHorizontal, X } from "../../shared/icons.js";

export function renderActions(media, hasToken, actions, context) {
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
  const {activeEp, isWatch, buddyData, myResume, resumeTarget, viewer, defaultBuddy} = context;
  const state = deriveDockState({media, activeEp, isWatch, buddyData, myResume});
  const {entry,progress,total} = state;
  const watch = watchDecision(entry,media,myResume);
  let bar = mount.querySelector("#al-control-bar");
  if (!bar) {
    mount.innerHTML = `<div id="al-control-bar"><div class="summary"><span class="service"><span class="provider-logo"></span><strong></strong></span><span class="service"><span class="list-logo" aria-hidden="true">${ANILIST_ICON_SVG}</span><span class="al-dock-al-value"></span></span></div>
      <div class="commands"><span id="al-dock-resume-loading"></span><span class="success"></span>
      <button id="al-add">Add to list</button><button class="primary" id="al-ep-save"></button>
      <button class="collapse" aria-label="Minimize dock">−</button><button id="al-anime-trigger" aria-label="Anime actions">${iconHtml(MoreHorizontal)}</button></div>
      <section id="al-anime-menu" class="panel" aria-label="Anime actions">
      <header><a class="al-dock-title" target="_blank" rel="noopener"></a><button aria-label="Close anime actions">${iconHtml(X)}</button></header>
      <section data-entry><label>Status <select id="al-bar-status"></select></label></section>
      <section data-entry><h3>Correct progress</h3><form class="row"><button id="al-ep-dec" type="button" aria-label="Subtract one episode">−1</button>
      <input type="number" step="1" min="0" required aria-label="Episode progress"><button id="al-ep-inc" type="button" aria-label="Add one episode">+1</button><button>Save</button></form></section>
      <section data-entry><h3>Buddy Sync</h3><div id="al-picker"></div><button id="al-sync"></button></section>
      <section class="extras"></section><section class="account"></section><section data-entry class="row"><button id="al-rewatch">Start rewatch</button><button class="danger" id="al-remove">Remove from list</button></section>
      </section></div>`;
    bar = mount.firstElementChild;
    const close = bindPanel(bar.querySelector("#al-anime-trigger"),bar.querySelector(".panel"));
    bar.querySelector("header button").onclick = close;
    for (const [value,label] of Object.entries(AniListAPI.statuses)) {
      bar.querySelector("select").add(new window.Option(label,value));
    }
  }
  const get = selector => bar.querySelector(selector);
  for (const name of ["switch","skip"]) {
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
  label.lastChild.textContent = isWatch ? String(activeEp || "?") : get("header a").textContent;
  label.setAttribute("aria-label", providerName + " " + label.lastChild.textContent);
  const progressLabel = get(".al-dock-al-value");
  progressLabel.innerHTML = '<span class="desktop-name">AniList </span>' + progress + "/" + (total || "?");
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
  status.textContent = isWatch && !mark ? (state.isPast ? "Already watched" : "Watched") : "";
  status.hidden = !status.textContent;
  const primary = get("#al-ep-save");
  primary.hidden = !mark && !watch.episode;
  primary.textContent = mark ? `Mark ${activeEp} watched` : `Watch ${watch.episode}`;
  primary.onclick = mark ? () => actions.onSave(activeEp) : () => actions.onWatch(watch.episode);
  get("#al-dock-resume-loading").hidden = !resumeTarget;
  get("#al-dock-resume-loading").textContent = resumeTarget ? Resume.formatTime(resumeTarget) : "";
  bar.querySelectorAll("[data-entry]").forEach(el => {el.hidden = !entry;});
  if (!entry) return;
  get("select").value = entry.status;
  get('option[value="REPEATING"]').disabled = true;
  get("select").onchange = e => {actions.onStatusChange(e.target.value); e.target.value = entry.status;};
  const input = get("input");
  if (input.dataset.saved !== String(progress)) {
    input.value = progress;
    input.dataset.saved = progress;
  }
  if (total) input.max = total;
  else input.removeAttribute("max");
  get("form").onsubmit = e => {e.preventDefault(); actions.onStepProgress(input.valueAsNumber);};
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
  get("#al-sync").textContent = state.buddySyncKind === "resume" ? "Sync resume" : `Sync to episode ${buddyData?.progress || 0}`;
  get("#al-sync").onclick = () => actions.onBuddySync({ep:buddyData.progress,isCompleted:state.isBuddyCompleted,buddyResume:state.buddyResumeToApply,syncKind:state.buddySyncKind});
}
