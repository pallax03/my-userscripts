import { bindPanel, slot } from "../slots.js";

export function renderNav(user, actions, provider) {
  const mount = slot("nav");
  const key = [user?.name, provider?.isHome()].join("/");
  if (mount.dataset.key === key) return;
  mount.dataset.key = key;
  mount.innerHTML = user ? `<div id="al-home-user-pill"><button aria-label="Account menu">Account</button>
    <div class="panel"><a target="_blank" rel="noopener">Profile</a> <button>Logout</button></div></div>` : "";
  if (user) {
    bindPanel(mount.querySelector("button"),mount.querySelector(".panel"));
    mount.querySelector("a").href = "https://anilist.co/user/" + encodeURIComponent(user.name);
    mount.querySelector(".panel button").onclick = actions.onLogout;
  }
}
