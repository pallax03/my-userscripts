import css from "./styles.scss?inline";
import { applyStyles } from "../shared/styles.js";
import { Storage } from "../shared/storage.js";
import { showToast } from "../shared/toast.js";
import { AniListAPI } from "../shared/anilist/api.js";
import { setupPage, migrateAuth, getTodayDate, openTokenModal } from "../shared/anilist/auth.js";
import { iconHtml, KeyRound, Plus, Trash2, ChevronDown, Sliders } from "../shared/icons.js";
import { STATUS_CONFIG } from "../shared/anilist/statuses.js";
import { openFriendPreferencesModal } from "./components/preferences-modal.js";


let currentUser = null;
const userEntries = new Map();
let hideAlreadyAdded;

export const App = {
  getDefaultAction() {
    return Storage.get("al_default_action") || "PLANNING";
  },

  setDefaultAction(status) {
    Storage.set("al_default_action", status);
  },

  getPageUsername() {
    const match = window.location.pathname.match(/\/user\/([^/]+)\/animelist/i);
    return match ? decodeURIComponent(match[1]) : null;
  },

  isFriendList() {
    const pageUser = App.getPageUsername();
    if (!pageUser || !currentUser) return false;
    return pageUser.toLowerCase() !== currentUser.name.toLowerCase();
  },

  async initUser() {
    const token = Storage.get("anilist_token");
    if (!token) {
      App.renderFloatingBar();
      return;
    }

    const viewerData = await AniListAPI.getViewer(() => App.logout());
    if (!viewerData?.Viewer) {
      App.renderFloatingBar();
      return;
    }

    currentUser = viewerData.Viewer;

    if (!App.isFriendList()) {
      document.getElementById("al-friend-bar")?.remove();
      return;
    }

    const listData = await AniListAPI.getUserCollection(currentUser.id);
    if (listData?.MediaListCollection?.lists) {
      userEntries.clear();
      for (const list of listData.MediaListCollection.lists) {
        for (const entry of list.entries) {
          userEntries.set(entry.mediaId, entry);
        }
      }
    }

    App.renderFloatingBar();
    App.scanAndEnhanceDOM();
  },

  logout() {
    Storage.del("anilist_token");
    currentUser = null;
    userEntries.clear();
    document.querySelectorAll(".al-split-box, #al-friend-bar").forEach((el) => el.remove());
    showToast("AniList session disconnected");
    App.renderFloatingBar();
  },

  renderFloatingBar() {
    if (!App.isFriendList() && currentUser) {
      document.getElementById("al-friend-bar")?.remove();
      return;
    }

    let bar = document.getElementById("al-friend-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "al-friend-bar";
      bar.className = "al-friend-bar";
      document.body.appendChild(bar);
    }

    if (!currentUser) {
      bar.innerHTML = `
        <div class="al-bar-content">
          <span class="al-bar-warning">
            ${iconHtml(KeyRound, { width: 14, height: 14 })}
            <span>Connect your account</span>
          </span>
          <button type="button" class="al-btn primary al-bar-login">
            ${iconHtml(KeyRound, { width: 12, height: 12 })}
            <span>Connect AniList</span>
          </button>
        </div>`;
      bar.querySelector(".al-bar-login").onclick = () => openTokenModal(() => App.initUser());
      return;
    }

    const defAct = App.getDefaultAction();

    bar.innerHTML = `
      <div class="al-bar-content">
        <div class="al-bar-user" title="Logged in as ${currentUser.name}">
          <img src="${currentUser.avatar?.medium || "https://anilist.co/img/icons/icon.svg"}" class="al-avatar" alt="${currentUser.name}" />
          <span class="al-username">${currentUser.name}</span>
        </div>
        <div class="al-bar-divider"></div>
        <div class="al-bar-default" title="Default quick-add status">
          <select class="al-select" id="al-default-sel">
            ${Object.entries(STATUS_CONFIG)
              .map(([k, cfg]) => `<option value="${k}" ${defAct === k ? "selected" : ""}>${cfg.name}</option>`)
              .join("")}
          </select>
        </div>
        <div class="al-bar-divider"></div>
        <button type="button" class="al-bar-btn al-bar-prefs" title="Preferences">
          ${iconHtml(Sliders, { width: 14, height: 14 })}
        </button>
      </div>`;

    bar.querySelector("#al-default-sel").onchange = (e) => {
      const newAct = e.target.value;
      App.setDefaultAction(newAct);
      const cfg = STATUS_CONFIG[newAct] || STATUS_CONFIG.PLANNING;
      showToast(`Default action: ${cfg.name}`);

      document.querySelectorAll(".al-split-box:not(.is-added)").forEach((box) => {
        App.applyButtonTheme(box, newAct, false);
      });
    };

    bar.querySelector(".al-bar-prefs").onclick = () => {
      openFriendPreferencesModal({
        currentUser,
        hideAlreadyAdded,
        defaultAction: App.getDefaultAction(),
        onHideToggle: (active) => {
          hideAlreadyAdded = active;
          Storage.set("al_hide_friend_entries", active);
          App.applyVisibilityFilter();
        },
        onDefaultActionChange: (newAct) => {
          App.setDefaultAction(newAct);
          const cfg = STATUS_CONFIG[newAct] || STATUS_CONFIG.PLANNING;
          showToast(`Default action: ${cfg.name}`);
          App.renderFloatingBar();
          document.querySelectorAll(".al-split-box:not(.is-added)").forEach((box) => {
            App.applyButtonTheme(box, newAct, false);
          });
        },
        onLogout: () => App.logout()
      });
    };
  },

  applyVisibilityFilter() {
    document.querySelectorAll("[data-al-media-id]").forEach((card) => {
      const mediaId = parseInt(card.getAttribute("data-al-media-id"), 10);
      const exists = userEntries.has(mediaId);
      card.classList.toggle("al-card-hidden", hideAlreadyAdded && exists);
    });
  },

  applyButtonTheme(box, statusKey, isAdded) {
    const cfg = STATUS_CONFIG[statusKey] || STATUS_CONFIG.PLANNING;
    const mainBtn = box.querySelector(".al-btn-main");
    if (!mainBtn) return;

    box.dataset.status = statusKey;
    box.classList.toggle("is-added", isAdded);

    const icon = isAdded ? cfg.icon : Plus;
    mainBtn.innerHTML = `
      ${iconHtml(icon, { width: 12, height: 12 })}
      <span>${cfg.name}</span>
    `;
    mainBtn.title = isAdded ? `Status: ${cfg.name} (click to change)` : `Add as ${cfg.name}`;

    const delBtn = box.querySelector(".al-drop-del");
    if (delBtn) {
      delBtn.style.display = isAdded ? "flex" : "none";
    }
  },

  async handleSave(mediaId, status, totalEpisodes = null) {
    const isCompleted = status === "COMPLETED";
    const params = {
      mediaId,
      status,
      progress: isCompleted ? totalEpisodes || userEntries.get(mediaId)?.media?.episodes || undefined : undefined
    };

    if (isCompleted) {
      if (!userEntries.get(mediaId)?.completedAt?.year) params.completedAt = getTodayDate();
      if (!userEntries.get(mediaId)?.startedAt?.year) params.startedAt = getTodayDate();
    }

    const res = await AniListAPI.saveEntry(params);
    if (res?.SaveMediaListEntry) {
      userEntries.set(mediaId, res.SaveMediaListEntry);
      const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PLANNING;
      showToast(`Added as ${cfg.name}`);

      const card = document.querySelector(`[data-al-media-id="${mediaId}"]`);
      if (card) {
        const box = card.querySelector(".al-split-box");
        if (box) App.applyButtonTheme(box, status, true);
        if (hideAlreadyAdded) card.classList.add("al-card-hidden");
      }
    }
  },

  async handleDelete(mediaId, entryId) {
    if (confirm("Remove this anime from your AniList?")) {
      const res = await AniListAPI.deleteEntry(entryId);
      if (res?.DeleteMediaListEntry?.deleted) {
        userEntries.delete(mediaId);
        showToast("Anime removed from your list");

        const card = document.querySelector(`[data-al-media-id="${mediaId}"]`);
        if (card) {
          const box = card.querySelector(".al-split-box");
          if (box) App.applyButtonTheme(box, App.getDefaultAction(), false);
          card.classList.remove("al-card-hidden");
        }
      }
    }
  },

  enhanceEntry(container, mediaId, totalEpisodes) {
    container.setAttribute("data-al-media-id", mediaId);
    if (container.querySelector(".al-split-box")) return;

    const existing = userEntries.get(mediaId);
    const isAdded = !!existing;
    const defAct = App.getDefaultAction();
    const currentStatus = isAdded ? existing.status : defAct;

    const box = document.createElement("div");
    box.className = `al-split-box ${isAdded ? "is-added" : ""}`;
    box.onclick = (e) => e.stopPropagation();
    box.onmousedown = (e) => e.stopPropagation();

    box.innerHTML = `
      <button type="button" class="al-btn-main"></button>
      <button type="button" class="al-btn-arrow" title="Change status">
        ${iconHtml(ChevronDown, { width: 10, height: 10 })}
      </button>
      <div class="al-stat-drop">
        ${Object.entries(STATUS_CONFIG)
          .map(
            ([k, cfg]) => `
          <button type="button" class="al-drop-opt" data-status="${k}">
            <span class="al-stat-dot" data-status="${k}"></span>
            ${iconHtml(cfg.icon, { width: 12, height: 12 })}
            <span>${cfg.name}</span>
          </button>
        `
          )
          .join("")}
        <button type="button" class="al-drop-opt al-drop-del" data-del="1" style="display:${isAdded ? "flex" : "none"};">
          ${iconHtml(Trash2, { width: 12, height: 12 })}
          <span>Remove from list</span>
        </button>
      </div>`;

    App.applyButtonTheme(box, currentStatus, isAdded);

    const drop = box.querySelector(".al-stat-drop");
    const arrowBtn = box.querySelector(".al-btn-arrow");
    const mainBtn = box.querySelector(".al-btn-main");

    const toggleDropdown = (forceState) => {
      const willOpen = forceState !== undefined ? forceState : !drop.classList.contains("show");
      document.querySelectorAll(".al-stat-drop").forEach((d) => d.classList.remove("show"));
      document.querySelectorAll(".al-split-box").forEach((b) => b.classList.remove("is-open"));
      document.querySelectorAll(".al-card-open").forEach((c) => c.classList.remove("al-card-open"));

      if (willOpen) {
        drop.classList.add("show");
        box.classList.add("is-open");
        container.classList.add("al-card-open");
      }
    };

    arrowBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleDropdown();
    };

    mainBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!userEntries.has(mediaId)) {
        App.handleSave(mediaId, App.getDefaultAction(), totalEpisodes);
      } else {
        toggleDropdown();
      }
    };

    drop.querySelectorAll("button[data-status]").forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleDropdown(false);
        const selStatus = btn.getAttribute("data-status");
        App.handleSave(mediaId, selStatus, totalEpisodes);
      };
    });

    const delBtn = box.querySelector(".al-drop-del");
    if (delBtn) {
      delBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleDropdown(false);
        const curEntry = userEntries.get(mediaId);
        if (curEntry) {
          App.handleDelete(mediaId, curEntry.id);
        }
      };
    }

    const titleCell = container.querySelector(".title");
    const titleLink = titleCell?.querySelector("a");
    if (titleLink) titleLink.after(box);
    else (titleCell || container).append(box);

    if (hideAlreadyAdded && isAdded) {
      container.classList.add("al-card-hidden");
    }
  },

  scanAndEnhanceDOM(root = document) {
    if (!App.isFriendList() || !currentUser) return;

    const links = root.matches?.('a[href*="/anime/"]') ? [root] : root.querySelectorAll('a[href*="/anime/"]');
    links.forEach((link) => {
      const href = link.getAttribute("href");
      const match = href?.match(/\/anime\/(\d+)/);
      if (!match) return;

      const mediaId = parseInt(match[1], 10);
      const card = link.closest(".entry-card, .media-card, .entry, .row");
      if (card && !card.querySelector(".al-split-box")) {
        let totalEp = null;
        const epMatch = card.innerText?.match(/\/\s*(\d+)/);
        if (epMatch) totalEp = parseInt(epMatch[1], 10);

        App.enhanceEntry(card, mediaId, totalEp);
      }
    });
  },

  init() {
    App.initUser();

    document.addEventListener("click", () => {
      document.querySelectorAll(".al-stat-drop").forEach((d) => d.classList.remove("show"));
      document.querySelectorAll(".al-split-box").forEach((b) => b.classList.remove("is-open"));
      document.querySelectorAll(".al-card-open").forEach((c) => c.classList.remove("al-card-open"));
    });

    let lastPath = window.location.pathname;
    const navigate = () => {
      if (location.pathname === lastPath) return;
      lastPath = location.pathname;
      App.initUser();
    };
    new MutationObserver(records => {
      navigate();
      if (!App.isFriendList()) return;
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1) App.scanAndEnhanceDOM(node);
      }
    }).observe(document.body,{subtree:true,childList:true});
    window.addEventListener("popstate",navigate);
    window.navigation?.addEventListener("currententrychange",navigate);
    setInterval(navigate,2000);
  }
};

if (!setupPage("friend")) {
  applyStyles(document, css);
  migrateAuth().then(() => {
    hideAlreadyAdded = Storage.get("al_hide_friend_entries") || false;
    App.init();
  });
}
