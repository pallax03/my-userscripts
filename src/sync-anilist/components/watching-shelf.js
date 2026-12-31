import { watchDecision } from "../domain/tracking.js";
import { Settings } from "../settings.js";
import { Buddy, computeBuddySyncState } from "../buddy.js";
import { Resume } from "../resume.js";
import { initBuddyPicker } from "./buddy-picker.js";
import { scriptHost } from "../slots.js";
import { AniListAPI } from "../../shared/anilist/api.js";
import { iconHtml, MoreHorizontal, Play, Zap, Users, X, ChevronLeft, ChevronRight, Trash2, ArrowRightLeft, Link, Check, Clock } from "../../shared/icons.js";

function cardFor({entry, playback, partner}, options) {
  const {media} = entry;
  const title = media.title?.english || media.title?.romaji || "Anime";
  const buddy = Buddy.extract(entry.notes);
  const local = Resume.getLocal(media.id);
  const remote = Resume.extract(entry.notes);
  const buddyResume = Resume.extract(partner?.notes);
  const sync = computeBuddySyncState({
    myProgress:entry.progress, myStatus:entry.status,
    myResume:watchDecision(entry,media,local,remote).resume,
    buddyProgress:partner?.progress, buddyStatus:partner?.status, buddyResume
  });
  const card = document.createElement("article");
  card.dataset.media = media.id;
  card.innerHTML = `<div class="card-cover"><img alt="" loading="lazy" decoding="async" hidden>
    <div class="cover-fallback">${iconHtml(Play,{width:24,height:24})}</div><span class="buddy-badge" hidden></span></div>
    <div class="card-body"><div class="card-front"><div class="card-heading"><a target="_blank" rel="noopener"></a>
    <button type="button" class="card-more" aria-expanded="false">${iconHtml(MoreHorizontal,{width:16,height:16})}</button></div>
    <div class="card-meter"><div class="card-meta"><span class="muted"></span><span class="availability"></span></div>
    <progress aria-label="AniList progress" hidden></progress></div><div class="card-buttons"></div></div>
    <section class="card-panel" aria-label="Card actions" hidden><header><strong>Actions</strong>
    <button type="button" aria-label="Close card actions">${iconHtml(X,{width:15,height:15})}</button></header>
    <div class="card-panel-body"><div class="card-edit"><form class="card-progress"><button type="button" aria-label="Subtract one episode">−</button>
    <input type="number" step="1" min="0" required aria-label="Watched episodes">
    <button type="button" aria-label="Add one episode">+</button></form>
    <button type="button" class="danger card-remove" title="Remove from AniList" aria-label="Remove from AniList">${iconHtml(Trash2,{width:14,height:14})}</button></div>
    <div class="card-status-select"><select aria-label="AniList status"></select></div><div class="card-panel-footer"><div class="card-buddy"></div><div class="card-secondary"></div></div>
    </div></section></div>`;
  const get = selector => card.querySelector(selector);
  const cover = media.coverImage?.large || media.coverImage?.medium;
  if (cover) {
    const image = get("img");
    const coverBox = get(".card-cover");
    image.onerror = () => { image.hidden = true; coverBox.classList.remove("has-cover"); };
    image.onload = () => coverBox.classList.add("has-cover");
    image.hidden = false;
    image.src = cover;
  }
  if (buddy) {
    const badge = get(".buddy-badge");
    const avatar = document.createElement("img");
    avatar.src = Buddy.getAvatar(buddy) || "https://anilist.co/img/icons/icon.svg";
    avatar.alt = "";
    avatar.onerror = () => avatar.remove();
    badge.append(avatar, partner?.progress != null ? "Ep. " + partner.progress : buddy);
    badge.title = buddy;
    badge.hidden = false;
  }
  const link = get(".card-heading a");
  link.textContent = title;
  link.href = "https://anilist.co/anime/" + media.id;
  const trigger = get(".card-more");
  trigger.setAttribute("aria-label", "Actions for " + title);
  const panel = get(".card-panel");
  panel.id = "al-card-actions-" + media.id;
  trigger.setAttribute("aria-controls",panel.id);
  const front = get(".card-front");
  const dismiss = get(".card-panel header button");
  function toggleActions(open) {
    trigger.setAttribute("aria-expanded",String(open));
    panel.hidden = !open;
    front.inert = open;
    (open ? dismiss : trigger).focus({preventScroll:true});
  }
  trigger.onclick = () => toggleActions(true);
  dismiss.onclick = () => toggleActions(false);
  panel.addEventListener("keydown",event => {
    if (event.key === "Escape" && !event.target.closest(".buddy-panel")) toggleActions(false);
  });
  trigger.classList.toggle("has-sync-alert", sync.canSync);
  const resume = playback.resume;
  get(".muted").textContent = resume ? `Ep. ${resume.ep} · ${Resume.formatTime(resume.time)} / ${Resume.formatTime(resume.duration)}`
    : `AniList ${entry.progress}/${media.episodes || "?"}`;
  get(".availability").textContent = playback.episode ? Math.max(0, playback.latestAired - entry.progress) > 1
    ? `+${playback.latestAired-entry.progress} eps` : "Ready"
    : playback.wait > 0 ? `Next episode in ${Math.ceil(playback.wait/86400)}d` : "Caught up";
  get(".availability").toggleAttribute("data-ready",!!playback.episode);
  const meter = get("progress");
  meter.max = resume?.duration || media.episodes || playback.latestAired || Math.max(1,entry.progress);
  meter.value = resume?.time ?? entry.progress;
  meter.hidden = false;
  meter.toggleAttribute("data-resume",!!resume);

  let pending = false;
  async function mutate(action,value) {
    if (pending) return false;
    pending = true;
    card.setAttribute("aria-busy","true");
    try { return await options.onChange(entry,action,value); }
    finally { pending = false; card.removeAttribute("aria-busy"); }
  }
  function button(parent, text, click, className = "") {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = text;
    element.onclick = async () => {
      element.disabled = true;
      try { await click(); } finally { element.disabled = false; }
    };
    parent.append(element);
    return element;
  }
  function setIcon(element, icon, label) {
    element.innerHTML = iconHtml(icon,{width:14,height:14});
    element.setAttribute("aria-label",label);
    element.title = label;
  }
  const main = get(".card-buttons");
  const secondary = get(".card-secondary");
  const syncLabel = sync.syncKind === "resume" ? "Sync resume" : sync.canSyncCompleted ? "Sync completed" : `Sync Ep. ${partner?.progress}`;
  if (sync.canSync && sync.syncKind !== "resume") {
    const syncButton = button(main,syncLabel,() => mutate("sync",partner),"card-sync");
    syncButton.insertAdjacentHTML("afterbegin",iconHtml(Link,{width:14,height:14}));
  }
  if (playback.episode) {
    const watch = () => options.onWatch(media,playback.episode);
    const label = (resume ? "Resume " : "Watch ") + playback.episode;
    const play = button(main.childElementCount ? secondary : main,resume ? "Resume" : "Play",watch,resume ? "card-resume" : "card-play");
    if (play.parentNode === secondary) setIcon(play,Play,label);
    else {
      play.insertAdjacentHTML("afterbegin",iconHtml(Play,{width:14,height:14}));
      play.setAttribute("aria-label",label);
      play.title = label;
    }
    const coverLink = button(get(".card-cover"),"",watch,"cover-play");
    coverLink.setAttribute("aria-label",`Play ${title}`);
  } else if (!main.childElementCount) {
    const status = document.createElement("span");
    status.className = "card-idle";
    status.innerHTML = iconHtml(playback.wait > 0 ? Clock : Check,{width:14,height:14});
    status.append(playback.wait > 0 ? `Ep. ${entry.progress}` : "Caught up");
    main.append(status);
  }
  if (sync.canSync && sync.syncKind === "resume") {
    setIcon(button(main,"",() => mutate("sync",partner),"card-sync-icon"),Link,syncLabel);
  }
  if (resume) setIcon(button(main,"",() => mutate("resume"),"clear-resume"),X,"Clear resume");
  const alternate = button(secondary,"",() => options.onAlternate(media,playback.episode));
  setIcon(alternate,ArrowRightLeft,options.alternateName);
  const field = get("input");
  field.value = entry.progress;
  if (media.episodes > 0) field.max = media.episodes;
  const [dec,inc] = get("form").querySelectorAll('button[type="button"]');
  dec.disabled = entry.progress <= 0;
  inc.disabled = media.episodes > 0 && entry.progress >= media.episodes;
  dec.onclick = () => mutate("progress",entry.progress-1);
  inc.onclick = () => mutate("progress",entry.progress+1);
  async function commitField() {
    if (pending) return;
    if (!field.validity.valid) {
      field.value = entry.progress;
      return;
    }
    const progress = field.valueAsNumber;
    if (progress === entry.progress) return;
    if (!await mutate("progress",progress)) field.value = entry.progress;
  }
  field.addEventListener("blur",commitField);
  field.addEventListener("keydown",event => {
    if (event.key === "Escape") field.value = entry.progress;
    if (event.key === "Enter") {
      event.preventDefault();
      void commitField();
    }
  });
  get("form").onsubmit = event => {
    event.preventDefault();
    void commitField();
  };
  const select = get("select");
  for (const [value,label] of Object.entries(AniListAPI.statuses)) {
    if (value !== "REPEATING" || entry.status === value) select.add(new window.Option(label,value));
  }
  select.value = entry.status;
  select.onchange = async () => {
    const value = select.value;
    select.value = entry.status;
    await mutate("status",value);
  };
  get(".card-remove").onclick = () => {
    if (confirm("Remove this anime from your AniList?")) return mutate("remove");
  };
  initBuddyPicker(get(".card-buddy"),{selectedBuddy:buddy, viewer:options.viewer, defaultBuddy:Settings.get().defaultBuddy,
    onSelect:name => mutate("buddy",name), onClear:() => mutate("buddy","")});
  return card;
}

export function renderWatchingShelf(options, previous) {
  const {entries, viewer, onLogin, partners} = options;
  const host = scriptHost("al-home-continue-watching");
  const section = document.createElement("section");
  section.className = "shelf";
  section.innerHTML = `<header><div class="shelf-title">${iconHtml(Play,{width:18,height:18})}<h2>Continue Watching</h2><span class="shelf-count" aria-live="polite"></span></div>
    <div class="shelf-tools"><div class="shelf-filters"><button type="button" aria-pressed="false">${iconHtml(Zap)} Unwatched <span></span></button>
    <button type="button" aria-pressed="false">${iconHtml(Users)} Sync <span></span></button></div>
    <div class="shelf-arrows" hidden><button type="button" aria-label="Previous anime">${iconHtml(ChevronLeft)}</button>
    <button type="button" aria-label="More anime">${iconHtml(ChevronRight)}</button></div></div></header>
    <div class="track" tabindex="0" role="region" aria-label="Watching anime"></div><p class="shelf-empty" hidden></p>`;
  host.shadowRoot.append(section);
  const track = section.querySelector(".track");
  const empty = section.querySelector(".shelf-empty");
  const filters = section.querySelector(".shelf-filters");
  if (!viewer) {
    filters.replaceChildren();
    const login = document.createElement("button");
    login.textContent = "Connect AniList";
    login.className = "primary";
    login.onclick = onLogin;
    filters.append(login);
    track.hidden = true;
    return host;
  }
  const items = entries.map(entry => ({entry,partner:partners?.get(entry.mediaId),playback:watchDecision(
    entry,entry.media,Resume.getLocal(entry.mediaId),Resume.extract(entry.notes))}));
  items.sort((a,b) => Number(!!b.playback.resume)-Number(!!a.playback.resume)
    || Number(!!b.playback.episode)-Number(!!a.playback.episode) || b.entry.updatedAt-a.entry.updatedAt);
  const [unwatched,sync] = filters.querySelectorAll("button");
  const hasBuddy = item => !!Buddy.extract(item.entry.notes);
  unwatched.querySelector("span").textContent = items.filter(item => item.playback.episode).length;
  sync.querySelector("span").textContent = items.filter(hasBuddy).length;
  const arrows = section.querySelector(".shelf-arrows");
  const [previousColumn,nextColumn] = arrows.querySelectorAll("button");
  function updateArrows() {
    const end = track.scrollWidth-track.clientWidth;
    arrows.hidden = track.hidden || end <= 1;
    previousColumn.disabled = track.scrollLeft <= 1;
    nextColumn.disabled = track.scrollLeft >= end-1;
  }
  function scrollColumn(direction) {
    const card = track.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    track.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior});
  }
  previousColumn.onclick = () => scrollColumn(-1);
  nextColumn.onclick = () => scrollColumn(1);
  track.addEventListener("scroll",updateArrows,{passive:true});
  new window.ResizeObserver(updateArrows).observe(track);
  function draw() {
    const {shelfFilterUnwatched, shelfFilterSync} = Settings.get();
    unwatched.setAttribute("aria-pressed",String(shelfFilterUnwatched));
    sync.setAttribute("aria-pressed",String(shelfFilterSync));
    const visible = items.filter(item => (!shelfFilterUnwatched || item.playback.episode) && (!shelfFilterSync || hasBuddy(item)));
    section.querySelector(".shelf-title span").textContent = visible.length;
    track.style.setProperty("--shelf-rows",visible.length > 1 ? 2 : 1);
    track.replaceChildren(...visible.map(item => cardFor(item,options)));
    track.hidden = !visible.length;
    updateArrows();
    empty.hidden = !!visible.length;
    empty.textContent = entries.length ? "No anime match these filters" : "No anime in Watching";
  }
  unwatched.onclick = () => { Settings.set("shelfFilterUnwatched",!Settings.get().shelfFilterUnwatched); draw(); };
  sync.onclick = () => { Settings.set("shelfFilterSync",!Settings.get().shelfFilterSync); draw(); };
  draw();
  const oldTrack = previous?.shadowRoot?.querySelector(".track");
  const scroll = oldTrack?.scrollLeft || 0;
  const active = previous?.shadowRoot?.activeElement;
  const activeId = active?.closest("article")?.dataset.media;
  const actionsOpen = active?.closest(".card-panel") && activeId;
  Promise.resolve().then(() => {
    if (!host.isConnected) return;
    track.scrollLeft = scroll;
    if (!activeId) return;
    const trigger = track.querySelector(`article[data-media="${Number(activeId)}"] .card-more`);
    if (trigger) {
      trigger.focus({preventScroll:true});
      if (actionsOpen) trigger.click();
    }
  });
  return host;
}
