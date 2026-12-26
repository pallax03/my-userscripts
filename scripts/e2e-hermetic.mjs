// Hermetic offline E2E suite: mocks AnimeUnity Inertia pages, Vixcloud iframe, AniList GraphQL, and AniSkip.
// Usage: node scripts/e2e-hermetic.mjs
import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";

const code = fs.readFileSync("_site/dist/sync-anilist.user.js", "utf8");

const CHROME_CANDIDATES = [
  process.env.PW_CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser"
].filter(Boolean);

const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (process.env.PW_ENGINE !== "webkit" && !executablePath) {
  console.error("No Chrome/Chromium executable found. Set PW_CHROME_PATH.");
  process.exit(1);
}

const shim = `
  const __store = {
    al_personal_client: "123456",
    anilist_token: "hermetic-test-token",
    al_pref_language: "sub"
  };
  window.GM_getValue = (k) => __store[k];
  window.GM_setValue = (k, v) => { __store[k] = v; };
  window.GM_deleteValue = (k) => { delete __store[k]; };
  window.GM_xmlhttpRequest = ({ method = "GET", url, headers, data, onload, onerror }) =>
    fetch(url, { method, headers, body: data })
      .then(async (r) => onload({ status: r.status, finalUrl:r.url, responseText: await r.text() }))
      .catch(onerror);
  window.unsafeWindow = window;
`;

function inertiaHtml(pageObj, extraBody = "") {
  const encoded = JSON.stringify(pageObj).replace(/&/g, "&amp;").replace(/'/g, "&#39;");
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="style-src 'self'"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AnimeUnity Mock</title></head>
<body>
  <div id="app" data-page='${encoded}'>
    <main><div class="container"><h1>Mock AnimeUnity</h1>${extraBody}</div></main>
  </div>
  <script>
    history.replaceState({ page: ${JSON.stringify(pageObj)} }, "", location.href);
  </script>
</body>
</html>`;
}

const ANIME_DATA = {
  id: 12,
  slug: "one-piece",
  mal_id: 21,
  anilist_id: 21,
  title: "One Piece",
  episodes_count: 1122
};

const EPISODES_DATA = {
  total: 1122,
  episodes: [
    { number: "3", videos: [{ id: 50571, language: "jpn", is_hidden: false }] },
    { number: "5", videos: [{ id: 50573, language: "jpn", is_hidden: false }] },
    { number: "6", videos: [{ id: 50574, language: "jpn", is_hidden: false }] },
    { number: "7", videos: [{ id: 50575, language: "jpn", is_hidden: false }] }
  ]
};

async function setupRoutes(ctx, state) {
  await ctx.route("**/*", async (route) => {
    const url = route.request().url();

    if (url === "https://www.animesaturn.me/") {
      return route.fulfill({contentType:"text/html", body:'<ol><li><a href="https://www.animemars.org/">Animemars.org</a></li></ol><a href="https://animesaturn.fake">Other</a>'});
    }
    if (url.startsWith("https://www.animemars.org/api/search")) {
      return route.fulfill({json:{results:[{title:"One Piece", anilist_id:21, url:"/anime/one-piece"}]}});
    }
    if (url.startsWith("https://www.animemars.org/anime/one-piece")) {
      return route.fulfill({contentType:"text/html",body:'<main><h1>One Piece</h1><a href="https://anilist.co/anime/21">AniList</a></main>'});
    }
    if (url.startsWith("https://graphql.anilist.co")) {
      const body = JSON.parse(route.request().postData() || "{}");
      const q = body.query || "";
      const vars = body.variables || {};

      if (q.includes("Viewer")) {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ data: { Viewer: { id: 1, name: "TestUser", avatar: { medium: "" } } } })
        });
      }

      if (q.includes("SaveMediaListEntry")) {
        state.mutations.push(vars);
        if (state.delay) await new Promise(resolve=>setTimeout(resolve,state.delay));
        if (state.fail) return route.fulfill({json:{errors:[{message:"Save failed"}]}});
        state.untracked = false;
        if (typeof vars.progress === "number") state.progress = vars.progress;
        if (vars.status) state.status = vars.status;
        if (typeof vars.notes === "string") state.notes = vars.notes;
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              SaveMediaListEntry: {
                id: 100,
                status: state.status,
                score: 9,
                progress: state.progress,
                notes: state.notes,
                repeat: 0
              }
            }
          })
        });
      }

      if (q.includes("MediaListCollection")) {
        // Check if buddy lookup or viewer collection
        if (vars.u === 2 || vars.userName === "brother") {
          return route.fulfill({
            contentType: "application/json",
            body: JSON.stringify({
              data: {
                MediaListCollection: {
                  lists: [{
                    entries: [{
                      id: 200,
                      mediaId: 21,
                      status: "CURRENT",
                      progress: state.buddyProgress,
                      media: { id: 21, idMal: 21, episodes: 1122, title: { romaji: "One Piece", english: "One Piece" } }
                    }]
                  }]
                }
              }
            })
          });
        }
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              MediaListCollection: {
                lists: [{
                  entries: [{
                    id: 100,
                    mediaId: 21,
                    status: state.status,
                    score: 9,
                    progress: state.progress,
                    notes: state.notes,
                    repeat: 0,
                    updatedAt: Math.floor(Date.now() / 1000),
                    media: {
                      id: 21,
                      idMal: 21,
                      episodes: 1122,
                      status: "RELEASING",
                      siteUrl: "https://anilist.co/anime/21",
                      coverImage: { large: "", medium: "" },
                      title: { romaji: "One Piece", english: "One Piece" },
                      nextAiringEpisode: state.nextAir || {episode:10,timeUntilAiring:86400}
                    }
                  }]
                }]
              }
            }
          })
        });
      }

      if (q.includes("MediaList(userName:")) {
        return route.fulfill({json:{data:{MediaList:{status:"CURRENT",progress:state.buddyProgress,notes:state.buddyNotes || "",user:{name:"brother"}}}}});
      }

      if (q.includes("User(")) {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({ data: { User: { id: 2, name: "brother", avatar: { medium: "" } } } })
        });
      }

      if (q.includes("Media(")) {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              Media: {
                id: 21,
                idMal: 21,
                episodes: 1122,
                format: "TV",
                status: "RELEASING",
                title: { romaji: "One Piece", english: "One Piece", userPreferred: "One Piece" },
                mediaListEntry: state.untracked ? null : {
                  id: 100,
                  status: state.status,
                  score: 9,
                  progress: state.progress,
                  notes: state.notes,
                  repeat: 0
                }
              }
            }
          })
        });
      }

      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: {} }) });
    }

    if (url.startsWith("https://api.aniskip.com")) {
      if (url.includes("/21/6?")) {
        return route.fulfill({
          contentType: "application/json",
          body: JSON.stringify({
            found: true,
            results: [{
              skipId: "skip-op-6",
              skipType: "op",
              interval: { startTime: 90, endTime: 180 },
              episodeLength: 1440
            }]
          })
        });
      }
      return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ found: false, results: [] }) });
    }

    if (url.startsWith("https://animeunity.cv/api/search")) {
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          data: [{ id: 12, slug: "one-piece", title: "One Piece", total_episodes: 1122, images: { poster: "/bx21-test.jpg" } }]
        })
      });
    }

    if (url.startsWith("https://animeunity.cv/api/anime/12/episodes")) {
      return route.fulfill({ contentType: "application/json", body: JSON.stringify(EPISODES_DATA) });
    }

    if (url.startsWith("https://animeunity.cv/anime/12-one-piece/50570")) {
      return route.fulfill({
        contentType: "text/html",
        body: inertiaHtml({
          props: { anime: ANIME_DATA, episode: { number: "1" }, loadedEpisodes: EPISODES_DATA }
        })
      });
    }

    if (url.startsWith("https://animeunity.cv/anime/12-one-piece/50574")) {
      return route.fulfill({
        contentType: "text/html",
        body: inertiaHtml({
          props: { anime: ANIME_DATA, episode: { number: "6" }, loadedEpisodes: EPISODES_DATA }
        })
      });
    }

    if (url.startsWith("https://animeunity.cv/anime/12-one-piece/50571")) {
      return route.fulfill({
        contentType: "text/html",
        body: inertiaHtml({
          props: { anime: ANIME_DATA, episode: { number: "3" }, loadedEpisodes: EPISODES_DATA }
        })
      });
    }

    if (url.startsWith("https://animeunity.cv/anime/12-one-piece")) {
      return route.fulfill({
        contentType: "text/html",
        body: inertiaHtml({
          props: { anime: ANIME_DATA, episode: { number: "1" }, loadedEpisodes: EPISODES_DATA }
        })
      });
    }

    if (url.startsWith("https://animeunity.cv")) {
      return route.fulfill({ contentType: "text/html", body: inertiaHtml({ props: {} }) });
    }

    // Block external images/assets offline
    return route.fulfill({ status: 204, body: "" });
  });
}

const engine = process.env.PW_ENGINE || "chrome";
const browser = engine === "webkit" ? await webkit.launch() : await chromium.launch({ executablePath });

try {
  const state = { progress: 5, status: "CURRENT", notes: "[sync:brother]", buddyProgress: 7, mutations: [] };

  // 1. Desktop flow: Home -> Detail -> Watch (85% sync + old-episode guard)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await setupRoutes(ctx, state);
  await ctx.addInitScript(`${shim}; document.addEventListener("DOMContentLoaded", () => setTimeout(() => { ${code}\n}, 50));`);
  const page = await ctx.newPage();

  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Home
  await page.goto("https://animeunity.cv/", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#al-home-continue-watching", { timeout: 10000 });
  await page.waitForSelector("#al-home-user-pill", { timeout: 10000 });
  const homeDock = await page.locator("#al-dock").boundingBox();
  assert.ok(homeDock && homeDock.x >= 0 && homeDock.x + homeDock.width <= 1280, "Home dock within desktop viewport");

  await page.getByRole("button",{name:"View all"}).click();
  await page.locator("dialog").getByRole("button",{name:"Watch 6"}).click();
  await page.waitForURL("**/50574");
  assert.equal(state.mutations.length,0);
  await page.goto("https://animeunity.cv/");
  await page.locator(".track").getByRole("button",{name:"AnimeSaturn"}).click();
  await page.waitForURL("https://www.animemars.org/anime/one-piece/ep-6");
  await page.click("#al-anime-trigger");
  await page.click("#al-cross-switch-btn");
  await page.waitForURL("https://animeunity.cv/anime/12-one-piece/50574");
  await page.click("#al-anime-trigger");
  await page.evaluate(() => {
    window.history.pushState(window.history.state,"","/archivio");
    document.dispatchEvent(new window.Event("inertia:navigate"));
  });
  await page.getByRole("button",{name:"Account menu"}).waitFor();
  assert.equal(await page.locator("#al-anime-trigger,#al-cross-switch-btn,#al-ep-save").count(),0);
  // Detail
  await page.goto("https://animeunity.cv/anime/12-one-piece", { waitUntil: "domcontentloaded" });
  await page.click("#al-anime-trigger");
  await page.waitForSelector("#al-bar-status");
  assert.equal(await page.locator(".al-dock-title").getAttribute("href"),"https://anilist.co/anime/21");
  await page.getByRole("button",{name:"Account menu"}).click();
  assert.equal(await page.locator("#al-home-user-pill .panel").innerText(),"Profile Logout");
  // Watch Ep 6 (next unwatched when progress=5) -> verify in-dock resume loading chip + AL_RESUME_SEEK + 86% sync
  await page.evaluate(() => {
    window.localStorage.setItem("al_resume_21", JSON.stringify({ ep: 6, time: 420, duration: 1500, percent: 28, updatedAt: Date.now() }));
  });
  await page.goto("https://animeunity.cv/anime/12-one-piece/50574", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".al-dock-al-value", { timeout: 10000 });
  await page.waitForSelector("#al-control-bar #al-dock-resume-loading", { timeout: 10000 });
  const watchText = await page.locator("#al-control-bar").innerText();
  assert.ok(watchText.includes("AniList 5/1122") && /AnimeUnity\s*6/.test(watchText), "Watch dock displays tracked/max progress and current episode");
  assert.ok(watchText.includes("7:00"), "Watch dock displays in-dock resume loading chip");
  await page.click("#al-anime-trigger");
  await page.waitForSelector("#al-skip-toggle-btn", { timeout: 10000 });
  await page.waitForSelector(".al-skip-pill-votes .is-upvote", { timeout: 5000 });
  await page.getByRole("button",{name:"Close anime actions"}).click();

  // Verify AL_RESUME_SEEK dispatch when iframe posts AL_PLAYER_READY
  const resumeSeekTarget = await page.evaluate(async () => {
    const iframe = document.createElement("iframe");
    iframe.srcdoc = "<script>window.receivedSeek = null; window.addEventListener('message', e => { if (e.data?.type === 'AL_RESUME_SEEK') window.receivedSeek = e.data.target; }); window.top.postMessage({ type: 'AL_PLAYER_READY', duration: 1500 }, '*');</" + "script>";
    document.body.appendChild(iframe);
    await new Promise((r) => setTimeout(r, 1250));
    return iframe.contentWindow?.receivedSeek ?? null;
  });
  assert.equal(resumeSeekTarget, 420, "Opening Ep 6 with saved resume dispatches AL_RESUME_SEEK to 420s");

  // Inside intro window [90, 180] with Auto-Skip OFF -> in-dock Skip button appears
  await page.evaluate(() => {
    window.postMessage({ type: "AL_PLAYBACK_STATE", currentTime: 95, duration: 1500, isPaused: false }, "*");
  });
  await page.waitForSelector("#al-skip-now-btn", { timeout: 5000 });

  const beforeMutations = state.mutations.length;
  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 1290, duration: 1500, paused: false } }, "*");
  });
  await page.waitForTimeout(500);
  const progressMut = state.mutations.slice(beforeMutations).find((m) => m.progress === 6);
  assert.ok(progressMut, "85% playback on Ep 6 incremented AniList progress to 6");

  // The outgoing player may pause after Inertia changes the URL.
  const beforeNext = state.mutations.length;
  await page.evaluate(() => {
    const next = window.structuredClone(window.history.state);
    next.page.props.episode.number = "7";
    window.history.pushState(next, "", "/anime/12-one-piece/50575");
  });
  const outgoing = page.frames().find(frame => frame.parentFrame());
  await outgoing.evaluate(() => {
    for (const duration of [0, 1440]) {
      window.top.postMessage({ type: "AL_PLAYBACK_STATE", currentTime: 1320, duration, isPaused: true }, "*");
    }
  });
  await page.waitForTimeout(900);
  assert.equal(state.mutations.length, beforeNext, "Late episode 6 playback must not save episode 7");
  assert.equal(await page.evaluate(() => window.localStorage.getItem("al_resume_21")), null);

  // Watch Ep 3 (older episode when progress=6) -> simulate 90% playback -> MUST NOT overwrite progress
  await page.goto("https://animeunity.cv/anime/12-one-piece/50571", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".al-dock-al-value", { timeout: 10000 });
  await page.waitForTimeout(200);

  const beforeOld = state.mutations.length;
  await page.getByText("Already watched", {exact:true}).click();
  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 1350, duration: 1500, paused: false } }, "*");
  });
  await page.waitForTimeout(500);
  const wrongMut = state.mutations.slice(beforeOld).find((m) => typeof m.progress === "number");
  assert.equal(wrongMut, undefined, "Old episode (Ep 3 < 6) must NEVER overwrite AniList progress");

  // Untracked anime Ep. 1: 30% saves local resume WITHOUT adding to AniList; 86% auto-adds as CURRENT Ep. 1
  state.progress = -1;
  state.untracked = true;
  await page.goto("https://animeunity.cv/anime/12-one-piece/50570", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".al-dock-al-value", { timeout: 10000 });
  await page.waitForTimeout(200);

  const beforeUntracked = state.mutations.length;
  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 450, duration: 1500, paused: true } }, "*");
  });
  await page.waitForTimeout(300);
  assert.equal(state.mutations.length, beforeUntracked, "Pausing at 30% on Ep. 1 must NOT add untracked anime to AniList");
  const localSaved = await page.evaluate(() => JSON.parse(window.localStorage.getItem("al_resume_21") || "null"));
  assert.equal(localSaved?.ep, 1, "Local-only resume saved for untracked Ep. 1");
  assert.equal(localSaved?.time, 450, "Local-only resume timestamp matches 450s");

  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 1290, duration: 1500, paused: false } }, "*");
  });
  await page.waitForTimeout(500);
  const autoAddMut = state.mutations.slice(beforeUntracked).find((m) => m.progress === 1 && m.status === "CURRENT");
  assert.ok(autoAddMut, "Finishing Ep. 1 (>= 85%) auto-adds untracked anime to AniList as CURRENT Ep. 1");

  // COMPLETED anime Ep. 1: 30% saves local resume WITHOUT touching AniList; 86% auto-switches to REPEATING Ep. 1
  state.untracked = false;
  state.status = "COMPLETED";
  state.progress = 12;
  await page.evaluate(() => window.localStorage.removeItem("al_resume_21"));
  await page.goto("https://animeunity.cv/anime/12-one-piece/50570", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".al-dock-al-value", { timeout: 10000 });
  await page.waitForTimeout(200);

  const beforeCompletedRewatch = state.mutations.length;
  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 450, duration: 1500, paused: true } }, "*");
  });
  await page.waitForTimeout(300);
  assert.equal(state.mutations.length, beforeCompletedRewatch, "Pausing at 30% on COMPLETED Ep. 1 keeps AniList COMPLETED untouched");
  const rewatchLocal = await page.evaluate(() => JSON.parse(window.localStorage.getItem("al_resume_21") || "null"));
  assert.equal(rewatchLocal, null, "No resume saved for already-watched COMPLETED Ep. 1");

  await page.evaluate(() => {
    window.postMessage({ type: "PLAYER_EVENT", data: { event: "playerstate", position: 1290, duration: 1500, paused: false } }, "*");
  });
  await page.waitForTimeout(500);
  const rewatchMut = state.mutations.slice(beforeCompletedRewatch).find((m) => m.progress === 1 && m.status === "REPEATING");
  assert.equal(rewatchMut, undefined, "Finishing Ep. 1 (>= 85%) of a COMPLETED anime keeps COMPLETED");

  // Explicit rewatch and progress corrections.
  await page.click("#al-anime-trigger");
  await page.click("#al-rewatch");
  const confirmRewatch = page.getByRole("dialog",{name:"Start rewatch?"});
  await confirmRewatch.getByRole("button",{name:"Cancel"}).click();
  assert.equal(state.progress,12);
  if (!await page.locator("#al-rewatch").isVisible()) await page.click("#al-anime-trigger");
  await page.click("#al-rewatch");
  await confirmRewatch.getByRole("button",{name:"Start rewatch"}).click();
  await page.locator('[aria-label="AniList 0/1122"]').waitFor();
  assert.equal(state.status,"REPEATING");

  state.untracked = true;
  await page.goto("https://animeunity.cv/anime/12-one-piece");
  await page.getByRole("button",{name:"Watch 1"}).waitFor();
  await page.getByRole("button",{name:"Add to list"}).click();
  await page.waitForSelector("#al-add",{state:"hidden"});
  assert.deepEqual(state.mutations.at(-1),{mediaId:21,status:"PLANNING",progress:0});

  state.progress = 5;
  state.status = "CURRENT";
  state.notes = "Keep this [sync:brother] [resume:ep=6,t=420,d=1500]";
  await page.goto("https://animeunity.cv/anime/12-one-piece/50574");
  await page.getByRole("button",{name:"Mark 6 watched"}).waitFor();
  await page.evaluate(()=>window.localStorage.setItem("al_resume_21",JSON.stringify({ep:6,time:420,duration:1500})));
  state.fail = true;
  await page.click("#al-ep-save");
  await page.getByText("AniList error: Save failed").waitFor();
  assert.equal(state.progress,5);
  assert.ok(await page.evaluate(()=>window.localStorage.getItem("al_resume_21")));
  state.fail = false;
  state.delay = 80;
  const previous = state.mutations.length;
  await page.locator("#al-ep-save").evaluate(el=>{el.click();el.click();});
  await page.locator('[aria-label="AniList 6/1122"]').waitFor();
  assert.equal(state.mutations.length,previous+1);
  assert.equal(state.notes,"Keep this [sync:brother]");
  await page.click("#al-anime-trigger");
  await page.click("#al-ep-dec");
  await page.locator('[aria-label="AniList 5/1122"]').waitFor();
  const finish = () => page.evaluate(()=>window.postMessage({type:"AL_PLAYBACK_STATE",currentTime:890,duration:1000},"*"));
  await finish();
  await page.waitForTimeout(150);
  assert.equal(state.progress,5);

  state.progress = 3;
  await page.reload();
  await page.getByRole("button",{name:"Mark 6 watched"}).waitFor();
  await finish();
  await page.getByText("Update AniList from 3 to 6?").waitFor();
  await page.getByRole("button",{name:"Cancel"}).click();
  await finish();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#al-slot-prompt button").count(),0);
  assert.equal(state.progress,3);
  await page.click("#al-ep-save");
  await page.getByRole("button",{name:"Confirm",exact:true}).click();
  await page.locator('[aria-label="AniList 6/1122"]').waitFor();
  // A cached viewer is refreshed concurrently with this Home collection read.
  state.nextAir = {episode:7,timeUntilAiring:172800};
  await page.goto("https://animeunity.cv/");
  await page.getByText("Next episode in 2d").click();
  assert.equal(new URL(page.url()).pathname,"/");
  state.nextAir = null;
  state.progress = 5;
  state.buddyProgress = 5;
  state.buddyNotes = "[resume:ep=6,t=520,d=1500]";
  state.notes = "Keep this [sync:brother] [resume:ep=6,t=240,d=1500]";
  await page.goto("https://animeunity.cv/anime/12-one-piece/50574");
  await page.click("#al-anime-trigger");
  state.fail = true;
  await page.getByRole("button",{name:"Sync resume"}).click();
  await page.getByText("AniList error: Save failed").waitFor();
  assert.ok(state.notes.includes("t=240"));
  assert.equal(await page.evaluate(()=>window.localStorage.getItem("al_resume_21")),null);
  state.fail = false;
  await page.click("#al-sync");
  await page.waitForSelector("#al-sync",{state:"hidden"});
  assert.equal(state.notes,"Keep this [sync:brother] [resume:ep=6,t=520,d=1500]");
  assert.equal(state.progress,5);
  // Top-level HTML video accepts a resume and yields to a manual seek during the grace period.
  for (const manual of [true,false]) {
    await page.reload();
    await page.waitForSelector("#al-dock-resume-loading");
    await page.evaluate(() => {
      const video = document.createElement("video");
      Object.defineProperty(video,"duration",{value:1500});
      Object.defineProperty(video,"currentTime",{value:0,writable:true});
      document.body.append(video);
    });
    if (manual) await page.locator("video").evaluate(video => {video.currentTime = 3; video.dispatchEvent(new window.Event("seeking"));});
    await page.waitForTimeout(1200);
    assert.equal(await page.locator("video").evaluate(video=>video.currentTime),manual ? 3 : 520);
  }
  assert.deepEqual(errors, [], "Zero uncaught pageerrors on desktop");
  await ctx.close();

  const layout = await browser.newContext();
  const layoutState = {progress:5,status:"CURRENT",notes:"",mutations:[]};
  await setupRoutes(layout,layoutState);
  await layout.addInitScript(shim + ';document.addEventListener("DOMContentLoaded",()=>{'+code+'});');
  const layoutPage = await layout.newPage();
  const layoutErrors = [];
  layoutPage.on("pageerror",err=>layoutErrors.push(err.message));
  await layoutPage.goto("https://animeunity.cv/anime/12-one-piece/50574");
  await layoutPage.waitForSelector("#al-anime-trigger");
  for (const width of [320,375,390,430,768,1024,1440,667]) {
    const height = width === 667 ? 375 : width < 500 ? 640 : 900;
    await layoutPage.setViewportSize({width,height});
    for (const colorScheme of ["light","dark"]) {
      await layoutPage.emulateMedia({colorScheme});
      const surface = await layoutPage.locator("#al-dock-row").evaluate(el=>window.getComputedStyle(el).backgroundColor);
      assert.equal(surface,colorScheme === "light" ? "rgb(255, 255, 255)" : "rgb(32, 40, 49)");
      const dock = await layoutPage.locator("#al-dock-row").boundingBox();
      assert.ok(dock.x >= 0 && dock.x + dock.width <= width && dock.y + dock.height <= height && dock.height < 135);
      if (process.env.AUDIT_SHOTS && [320,1440].includes(width)) {
        await layoutPage.locator("video").evaluateAll(nodes=>nodes.forEach(node=>node.remove()));
        await layoutPage.screenshot({path:`docs/audit/after-${width}-${colorScheme}.png`});
      }
      const player = await layoutPage.evaluate(() => {
        let v = document.querySelector("video");
        if (!v) {v = document.createElement("video");v.controls = true;v.style.cssText = "width:min(95vw,700px);height:min(30vh,220px)"; document.querySelector("main").append(v);}
        const rect = v.getBoundingClientRect();
        return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2) === v;
      });
      assert.equal(player,true,"Provider player remains visible and receives pointer events");
      await layoutPage.click("#al-anime-trigger");
      const controls = layoutPage.locator("#al-anime-menu :is(button,input,select,a):visible");
      for (const control of await controls.all()) {
        await control.scrollIntoViewIfNeeded();
        const box = await control.boundingBox();
        assert.ok(box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= width + 0.1, JSON.stringify({width,box,control:await control.evaluate(el=>el.outerHTML.slice(0,120))}));
        await control.click({trial:true, timeout:2500});
      }
      await layoutPage.getByRole("button",{name:"Close anime actions"}).click();
    }
  }
  // Compare identical embedded players with and without userscript injection.
  const baseline = await browser.newContext();
  await setupRoutes(baseline,layoutState);
  const plain = await baseline.newPage();
  await plain.goto(layoutPage.url());
  const geometry = async (target,width,height) => {
    await target.setViewportSize({width,height});
    return target.evaluate(async () => {
      let iframe = document.querySelector("#geometry-player");
      if (!iframe) {
        iframe = document.createElement("iframe");
        iframe.id = "geometry-player";
        iframe.style.cssText = "width:100%;aspect-ratio:16/9;border:0";
        iframe.srcdoc = '<body style="margin:0"><video controls style="display:block;width:100%;height:100%"></video></body>';
        const loaded = new Promise(resolve => iframe.onload = resolve);
        document.querySelector("main").prepend(iframe);
        await loaded;
      }
      const measure = el => {
        const rect = el.getBoundingClientRect();
        return [rect.width,rect.height,window.getComputedStyle(el).transform,window.getComputedStyle(el).zoom];
      };
      return [measure(iframe),measure(iframe.contentDocument.querySelector("video"))];
    });
  };
  for (const [w,h] of [[320,640],[667,375],[1440,900]]) {
    assert.deepEqual(await geometry(layoutPage,w,h),await geometry(plain,w,h));
  }
  await baseline.close();
  assert.deepEqual(layoutErrors,[]);
  await layout.close();
  const budget = await browser.newContext();
  const budgetState = { ...state, notes: "", status: "CURRENT", progress: 5, mutations: [] };
  await setupRoutes(budget, budgetState);
  await budget.addInitScript(`${shim}; document.addEventListener("DOMContentLoaded", () => { ${code} });`);
  const episode = await budget.newPage();
  const queries = [];
  episode.on("request", request => {
    if (request.url() === "https://graphql.anilist.co/") queries.push(request.postDataJSON().query);
  });
  await episode.goto("https://animeunity.cv/anime/12-one-piece/50574");
  await episode.waitForSelector(".al-dock-al-value");
  await episode.waitForTimeout(800);
  assert.equal(queries.length, 2, "Opening an episode without a Buddy needs Viewer and Media");
  await episode.evaluate(() => window.postMessage({ type: "AL_PLAYBACK_STATE", currentTime: 1320, duration: 1440 }, "*"));
  await episode.locator('[aria-label="AniList 6/1122"]').waitFor();
  assert.equal(queries.length, 3, "Completing an episode adds only one mutation");
  await budget.close();

  const friendCode = fs.readFileSync("_site/dist/import-friend-anilist.user.js", "utf8");
  const friend = await browser.newPage();
  const friendSaves = [];
  await friend.route("**/*", async route => {
    if (route.request().url().startsWith("https://graphql.anilist.co")) {
      const { query, variables } = route.request().postDataJSON();
      const entry = { id: 8, mediaId: 21, status: "CURRENT", startedAt: {year: 2020}, progress: 7 };
      let data;
      if (query.includes("Viewer")) data = { Viewer: { id: 1, name: "Me" } };
      else if (query.includes("SaveMediaListEntry")) {
        friendSaves.push(variables);
        data = { SaveMediaListEntry: { ...entry, ...variables } };
      } else data = { MediaListCollection: { lists: [{ entries: [entry] }] } };
      return route.fulfill({ json: { data } });
    }
    return route.fulfill({contentType: "text/html", headers:{"Content-Security-Policy":"style-src 'self'"}, body: '<div class="entry-card"><a href="/anime/21">Anime</a></div>'});
  });
  await friend.addInitScript(`${shim}; document.addEventListener("DOMContentLoaded", () => { ${friendCode} });`);
  await friend.goto("https://anilist.co/user/Friend/animelist");
  for (const colorScheme of ["dark","light"]) {
    await friend.emulateMedia({colorScheme});
    const surface = await friend.locator(".al-friend-bar").evaluate(el=>window.getComputedStyle(el).backgroundColor);
    assert.equal(surface,colorScheme === "light" ? "rgb(255, 255, 255)" : "rgb(32, 40, 49)");
  }
  await friend.locator(".al-btn-arrow").click();
  await friend.locator('[data-status="COMPLETED"].al-drop-opt').click();
  await friend.waitForSelector('.al-split-box[data-status="COMPLETED"]');
  assert.equal(friendSaves.length, 1);
  assert.equal(friendSaves[0].progress, undefined, "Unknown total preserves progress");
  assert.equal(friendSaves[0].startedAt, undefined, "Existing start date is preserved");
  await friend.close();
  console.log(`Hermetic E2E passed on ${engine}`);
} finally {
  await browser.close();
}
