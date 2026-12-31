import { applyStyles } from "../shared/styles.js";
import css from "./ui.scss?inline";

export function scriptHost(id) {
  const host = document.createElement("div");
  host.id = id;
  const root = host.attachShadow({mode:"open"});
  applyStyles(root, css);
  return host;
}

export function dockRoot() {
  let host = document.getElementById("al-dock");
  if (!host) {
    host = scriptHost("al-dock");
    host.style.cssText = "position:fixed;z-index:2147483645;right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));width:max-content;max-width:calc(100% - max(8px,env(safe-area-inset-left)) - max(8px,env(safe-area-inset-right)));";
    document.body.append(host);
    const row = document.createElement("div");
    row.id = "al-dock-row";
    const tools = document.createElement("div");
    tools.id = "al-dock-aux";
    host.shadowRoot.append(tools, row);
  }
  return host.shadowRoot;
}

export function slot(name) {
  const root = dockRoot();
  const id = "al-slot-" + name;
  let element = root.getElementById(id);
  if (!element) {
    element = document.createElement("div");
    element.id = id;
    const row = root.getElementById("al-dock-row");
    if (["actions","nav"].includes(name)) row.append(element);
    else if (["switch","skip","now"].includes(name)) root.getElementById("al-dock-aux").append(element);
    else row.before(element);
  }
  return element;
}

export function bindPanel(trigger, panel, {inline = false} = {}) {
  if (!inline && "showPopover" in panel) {
    panel.popover = "auto";
    trigger.popoverTargetElement = panel;
    return () => panel.hidePopover();
  }
  panel.hidden = true;
  trigger.setAttribute("aria-expanded","false");
  const close = () => { panel.hidden = true; trigger.setAttribute("aria-expanded","false"); };
  trigger.onclick = () => {
    panel.hidden = !panel.hidden;
    trigger.setAttribute("aria-expanded",String(!panel.hidden));
  };
  panel.onkeydown = e => { if (e.key === "Escape") { close(); trigger.focus(); } };
  return close;
}
