import { bindPanel, slot } from "../slots.js";
import { iconHtml, User, LogOut } from "../../shared/icons.js";

export function renderNav(user, actions, provider) {
  const mount = slot("nav");
  const home = provider?.isHome();
  const key = [user?.id, user?.name, user?.avatar?.medium, home].join("/");
  if (mount.dataset.key === key) return;
  mount.dataset.key = key;
  mount.replaceChildren();
  if (!user) {
    if (home) {
      const login = document.createElement("button");
      login.className = "primary";
      login.textContent = "Connect AniList";
      login.onclick = actions.onLogin;
      mount.append(login);
    }
    return;
  }
  mount.innerHTML = `<div id="al-home-user-pill" class="${home ? "account-inline" : ""}">
    <button class="account-avatar" type="button" aria-label="Account menu"><img alt=""></button>
    <div class="panel"><a target="_blank" rel="noopener">${iconHtml(User)} Profile</a>
    <button type="button">${iconHtml(LogOut)} Logout</button></div></div>`;
  const trigger = mount.querySelector(".account-avatar");
  trigger.title = user.name;
  const avatar = trigger.querySelector("img");
  avatar.src = user.avatar?.medium || "https://anilist.co/img/icons/icon.svg";
  avatar.onerror = () => {
    avatar.replaceWith(document.createRange().createContextualFragment(iconHtml(User, {width:20,height:20})));
  };
  const panel = mount.querySelector(".panel");
  panel.querySelector("a").href = "https://anilist.co/user/" + encodeURIComponent(user.name);
  panel.querySelector("button").onclick = actions.onLogout;
  bindPanel(trigger, panel, {inline:home});
}
