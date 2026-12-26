import { Buddy } from "../buddy.js";

export function initBuddyPicker(container, {selectedBuddy, viewer, onSelect, onClear}) {
  const details = document.createElement("details");
  details.innerHTML = '<summary></summary><input type="search" aria-label="Search Buddy" placeholder="Search friend"><div class="al-buddy-list"></div>';
  details.querySelector("summary").textContent = selectedBuddy || "Choose buddy";
  if (selectedBuddy) {
    const remove = document.createElement("button");
    remove.textContent = "Remove buddy";
    remove.onclick = onClear;
    details.append(remove);
  }
  const input = details.querySelector("input");
  const list = details.querySelector(".al-buddy-list");
  let version = 0;
  let timer;
  async function search(query, expected) {
    const users = await Buddy.searchFriends(query,viewer?.id);
    if (!details.isConnected || version !== expected) return;
    list.replaceChildren();
    for (const user of users) {
      const button = document.createElement("button");
      button.textContent = user.name;
      button.onclick = () => onSelect(user.name);
      list.append(button);
    }
    if (!users.length) list.textContent = "No matching friends";
  }
  input.oninput = () => {
    const expected = ++version;
    clearTimeout(timer);
    timer = setTimeout(()=>search(input.value.trim(),expected),150);
  };
  details.ontoggle = () => {
    if (details.open) {input.focus(); search(input.value.trim(),++version);}
    else {clearTimeout(timer); ++version;}
  };
  container.replaceChildren(details);
}
