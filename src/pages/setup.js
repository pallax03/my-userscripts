import { CALLBACK, SITE, validAttempt, validClient } from "./config.js";

const $ = selector => document.querySelector(selector);
const onCallback = location.pathname === new URL(CALLBACK).pathname;
const response = new URLSearchParams(location.hash.slice(1));
if (onCallback) history.replaceState(null, "", CALLBACK);
let language = sessionStorage.getItem("language") || (navigator.language.startsWith("it") ? "it" : "en");
const t = (en, it) => language === "it" ? it : en;
const names = {sync:"Streaming Sync", friend:"Friend List"};
const files = {sync:"sync-anilist", friend:"import-friend-anilist"};
const installed = new Map();
const body = $("#body");
const status = $("[role=status]");
const next = $("#next");
const back = $("#back");
let step = onCallback ? 3 : 0;
let client = "";
let viewer;
let problem = false;
let reconnect = !onCallback && location.search === "?connect=1";
let sending = false;

function signal(command, data) {
  document.dispatchEvent(new CustomEvent("al:" + command, {detail:JSON.stringify(data)}));
}

function go(number) {
  step = number;
  draw();
  $("h1").focus();
}

async function begin() {
  if (!installed.size || !validClient(client) || sending) return;
  const attempt = {id:client, state:crypto.randomUUID(), time:Date.now(), scripts:[...installed.keys()]};
  sending = true;
  for (const key of attempt.scripts) installed.set(key,{...installed.get(key),status:"waiting"});
  signal("begin", attempt);
  const acknowledged = (key, status) => {
    const item = installed.get(key);
    return item?.status === status && (!item.state || item.state === attempt.state);
  };
  if (!await waitFor(() => attempt.scripts.every(key => acknowledged(key, "pending")))) {
    sending = false;
    status.textContent = t("Allow script storage, then retry.", "Abilita la memoria degli script e riprova.");
    return;
  }
  sessionStorage.setItem("attempt", JSON.stringify(attempt));
  const url = new URL("https://anilist.co/api/v2/oauth/authorize");
  url.search = new URLSearchParams({client_id:client, response_type:"token", state:attempt.state});
  location.assign(url);
}

async function waitFor(condition) {
  for (let i = 0; i < 50; i++) {
    if (condition()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

async function complete() {
  const attempt = JSON.parse(sessionStorage.getItem("attempt") || "null");
  sessionStorage.removeItem("attempt");
  const token = response.get("access_token");
  const state = response.get("state");
  try {
    if (!token || !validAttempt(attempt, state)) throw new Error();
    const res = await fetch("https://graphql.anilist.co", {
      method:"POST", headers:{"Content-Type":"application/json", Authorization:"Bearer " + token},
      body:JSON.stringify({query:"query { Viewer { id name avatar { medium } } }"})
    });
    const account = (await res.json()).data?.Viewer;
    if (!account?.id) throw new Error();
    if (!await waitFor(() => attempt.scripts.every(key => installed.has(key)))) throw new Error();
    signal("complete", {state, token});
    if (!await waitFor(() => attempt.scripts.every(key => {
      const item = installed.get(key);
      return item.status === "saved" && (!item.state || item.state === state);
    }))) throw new Error();
    viewer = account;
  } catch {
    problem = true;
  } finally {
    response.delete("access_token");
    draw();
  }
}

function copyRow(label, value) {
  const row = document.createElement("div");
  row.className = "item";
  row.innerHTML = '<div><b></b><code></code></div><button></button>';
  row.querySelector("b").textContent = label;
  row.querySelector("code").textContent = value;
  const button = row.querySelector("button");
  button.textContent = t("Copy", "Copia");
  button.setAttribute("aria-label", button.textContent + " " + label);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = t("Copied", "Copiato");
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(row.querySelector("code"));
      status.textContent = t("Copy the selected text.", "Copia il testo selezionato.");
    }
  };
  body.append(row);
}

function draw() {
  document.documentElement.lang = language;
  $("select").value = language;
  const steps = language === "it" ? ["Installa", "Crea l’app", "Collega", "Conferma"] : ["Install", "Create app", "Connect", "Confirm"];
  $("ol").innerHTML = steps.map((text,i) => '<li' + (i === step ? ' aria-current="step"' : '') + '>' + text + '</li>').join("");
  $("#count").textContent = t("Step ", "Passaggio ") + (step + 1) + " / 4";
  $("#reset").hidden = onCallback || ![...installed.values()].some(item => item.id);
  $("#reset").textContent = t("Remove settings", "Cancella configurazione");
  back.hidden = step === 0 || onCallback;
  back.textContent = t("Back", "Indietro");
  back.onclick = () => go(step - 1);
  next.hidden = false;
  next.textContent = t("Continue", "Continua");
  next.onclick = () => go(step + 1);
  status.textContent = "";
  body.replaceChildren();
  const heading = $("h1");
  const desc = $("#description");
  if (step === 0) {
    heading.textContent = t("Choose your scripts", "Scegli i tuoi script");
    desc.innerHTML = t('Install <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey</a>, then choose one or both scripts. Return here after installing.',
      'Installa <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey</a>, poi scegli uno o entrambi gli script e torna qui.');
    for (const [key,name] of Object.entries(names)) {
      const detail = key === "sync" ? t("Track episodes on AnimeUnity and AnimeSaturn.", "Aggiorna i progressi da AnimeUnity e AnimeSaturn.") :
        t("Add anime from a friend’s list.", "Aggiungi anime dalla lista di un amico.");
      const info = installed.get(key);
      const label = info?.connected ? t("Connected", "Collegato") : t("Installed", "Installato");
      body.insertAdjacentHTML("beforeend", '<div class="item"><div><b>' + name + '</b><p>' + detail + '</p></div>' +
        (info ? '<b>' + label + '</b>' : '<a class="button" href="./dist/' + files[key] + '.user.js">' + t("Install", "Installa") + '</a>') + '</div>');
    }
    next.textContent = installed.size ? t("Continue", "Continua") : t("Check installation", "Verifica installazione");
    next.onclick = () => {
      if (!installed.size) {
        sessionStorage.setItem("checked","1");
        location.reload();
      } else go(client ? 2 : 1);
    };
    if (!installed.size && sessionStorage.getItem("checked")) status.textContent = t("Enable Tampermonkey and allow userscripts on this site, then try again.", "Attiva Tampermonkey e consenti gli script su questo sito, poi riprova.");
    const refresh = document.createElement("button");
    refresh.textContent = t("Refresh", "Aggiorna");
    refresh.onclick = () => location.reload();
    if (installed.size === 1) body.append(refresh);
  } else if (step === 1) {
    heading.textContent = t("Create your AniList app", "Crea la tua app AniList");
    desc.textContent = t("Open the developer settings, choose Create New Application and paste these two values. Save and return here.", "Apri le impostazioni, scegli Create New Application e incolla questi due valori. Salva e torna qui.");
    body.innerHTML = '<a target="_blank" rel="noopener" href="https://anilist.co/settings/developer">' + t("Open AniList settings ↗", "Apri le impostazioni AniList ↗") + '</a>';
    copyRow("Name", "My AniList scripts");
    copyRow("Redirect URL", CALLBACK);
    next.textContent = t("I have a Client ID", "Ho il Client ID");
  } else if (step === 2) {
    heading.textContent = t("Connect AniList", "Collega AniList");
    desc.textContent = t("Copy the number labelled Client ID from your app. Keep the Client Secret private. Your script manager keeps it across updates.", "Copia il numero accanto a Client ID nella tua app. Tieni il Client Secret per te. L’estensione conserva l’ID anche dopo gli aggiornamenti.");
    body.innerHTML = '<label>Client ID<input required inputmode="numeric" pattern="[1-9][0-9]{0,14}" autocomplete="off"></label>';
    const input = $("input");
    input.value = client;
    input.oninput = () => { client = input.value.trim(); };
    input.onkeydown = e => { if (e.key === "Enter") next.click(); };
    next.textContent = t("Connect AniList", "Collega AniList");
    next.onclick = () => {
      input.value = client;
      if (input.reportValidity()) begin();
    };
  } else {
    heading.textContent = problem ? t("Connection incomplete", "Collegamento incompleto") : viewer ? t("Connected", "Collegamento riuscito") : t("Checking your account…", "Verifica dell’account…");
    desc.textContent = problem ? t("Start again in the same tab. Check the Client ID and Redirect URL and allow the scripts on this site.", "Riprova in questa scheda. Controlla Client ID e Redirect URL e abilita gli script su questo sito.") :
      viewer ? t("Return to your original tab. You can close this tab.", "Torna alla scheda di partenza. Puoi chiudere questa scheda.") : "";
    if (viewer) {
      const img = document.createElement("img");
      img.alt = "";
      if (viewer.avatar?.medium?.startsWith("https://s4.anilist.co/")) img.src = viewer.avatar.medium;
      if (img.hasAttribute("src")) body.append(img);
      const name = document.createElement("h2");
      name.textContent = viewer.name;
      body.append(name);
    }
    next.hidden = !problem && !viewer;
    next.textContent = problem ? t("Try again", "Riprova") : t("Manage scripts", "Gestisci script");
    next.onclick = () => location.replace(SITE);
  }
}

document.addEventListener("al:status", event => {
  const item = JSON.parse(event.detail);
  if (!Object.hasOwn(names, item.script)) return;
  installed.set(item.script,item);
  if (item.status === "reset" && step === 0) draw();
  if (item.status !== "ready") return;
  if (!client && validClient(item.id)) client = item.id;
  if (!onCallback && step === 0) draw();
  if (reconnect && validClient(client)) {
    reconnect = false;
    setTimeout(begin, 350);
  }
});
$("select").onchange = e => {
  language = e.target.value;
  sessionStorage.setItem("language", language);
  draw();
};
$("#reset").onclick = () => {
  if (confirm(t("Disconnect both scripts and remove the saved ID?", "Scollegare gli script e cancellare l’ID salvato?"))) {
    for (const [key,item] of installed) installed.set(key,{...item,status:"resetting",id:"",connected:false});
    signal("reset");
    client = "";
    go(0);
  }
};
draw();
signal("discover");
if (onCallback) complete();
