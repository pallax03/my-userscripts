import { Buddy } from "../buddy.js";
import { bindPanel } from "../slots.js";
import { iconHtml, Users } from "../../shared/icons.js";

export function initBuddyPicker(container, {selectedBuddy, viewer, defaultBuddy, emptyLabel = "Buddy", onSelect, onClear}) {
  const trigger = document.createElement("button");
  const panel = document.createElement("div");
  trigger.type = "button";
  trigger.className = "buddy-trigger";
  panel.className = "panel buddy-panel";
  trigger.innerHTML = selectedBuddy ? '<img alt="">' : iconHtml(Users, {width:16,height:16});
  if (selectedBuddy) {
    const avatar = trigger.querySelector("img");
    avatar.onerror = () => avatar.replaceWith(document.createRange().createContextualFragment(iconHtml(Users,{width:16,height:16})));
    avatar.src = Buddy.getAvatar(selectedBuddy) || "https://anilist.co/img/icons/icon.svg";
  }
  const label = document.createElement("span");
  label.textContent = selectedBuddy || emptyLabel;
  trigger.append(label);
  panel.innerHTML = '<input type="search" aria-label="Search Buddy" placeholder="Search friend"><div class="al-buddy-list" aria-live="polite"></div>';
  container.replaceChildren(trigger, panel);
  const close = bindPanel(trigger,panel);
  const input = panel.querySelector("input");
  const list = panel.querySelector(".al-buddy-list");
  let version = 0;
  let timer;
  async function pick(action) {
    if (await action() === false) return;
    if (panel.isConnected) { close(); trigger.focus(); }
  }
  if (selectedBuddy) {
    const remove = document.createElement("button");
    remove.textContent = "Remove buddy";
    remove.onclick = () => pick(onClear);
    panel.append(remove);
  }
  async function search(query, expected) {
    list.textContent = "Searching…";
    const users = await Buddy.searchFriends(query,viewer?.id);
    if (!panel.isConnected || version !== expected) return;
    list.replaceChildren();
    for (const user of users) {
      const button = document.createElement("button");
      const avatar = document.createElement("img");
      avatar.alt = "";
      avatar.onerror = () => avatar.remove();
      avatar.src = user.avatar?.medium || Buddy.getAvatar(user.name) || "https://anilist.co/img/icons/icon.svg";
      button.append(avatar,user.name);
      if (user.name.toLowerCase() === defaultBuddy?.toLowerCase()) button.append(" · Default");
      if (user.name === selectedBuddy) button.setAttribute("aria-current","true");
      button.onclick = () => pick(() => onSelect(user.name));
      list.append(button);
    }
    if (!users.length) list.textContent = "No matching friends";
  }
  input.oninput = () => {
    const expected = ++version;
    clearTimeout(timer);
    timer = setTimeout(()=>search(input.value.trim(),expected),150);
  };
  panel.addEventListener("keydown", event => {
    const buttons = [...list.querySelectorAll("button")];
    if (event.key === "Escape") { close(); trigger.focus(); }
    if (event.key === "Enter" && event.target === input && buttons.length) {
      event.preventDefault();
      buttons[0].click();
    }
    if (["ArrowDown","ArrowUp"].includes(event.key) && buttons.length) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const active = buttons.indexOf(event.target);
      const next = active < 0 ? (direction > 0 ? 0 : buttons.length-1)
        : (active + direction + buttons.length) % buttons.length;
      buttons[next].focus();
    }
  });
  trigger.addEventListener("click", () => requestAnimationFrame(() => {
    if (panel.hidden || ("showPopover" in panel && !panel.matches(":popover-open"))) return;
    input.focus();
    search(input.value.trim(),++version);
  }));
}
