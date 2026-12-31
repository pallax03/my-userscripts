import { chromium, webkit } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
import { CALLBACK, SITE } from "../src/shared/anilist/config.js";
import { scripts } from "./release-info.mjs";

const engine = process.env.PW_ENGINE || "chrome";
const executablePath = [process.env.PW_CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => p && fs.existsSync(p));
const browser = engine === "webkit" ? await webkit.launch() : await chromium.launch({executablePath});

try {
  for (const {count, modern} of [{count:0},{count:1},{count:2},{count:2,modern:true}]) {
    const page = await browser.newPage({locale:count === 1 ? "it-IT" : "en-US", viewport:{width:320,height:680}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    let rejectState = false;
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      assert.ok(!url.search.includes("private-test"));
      if (url.href.startsWith(SITE)) {
        const path = url.pathname.substring(new URL(SITE).pathname.length);
        const file = "_site/" + (path.endsWith("/") || !path ? path + "index.html" : path);
        return route.fulfill({path:file});
      }
      if (url.pathname === "/api/v2/oauth/authorize") {
        assert.equal(url.searchParams.get("client_id"),"123456");
        const state = rejectState ? "wrong" : url.searchParams.get("state");
        return route.fulfill({contentType:"text/html", body:'<a href="' + CALLBACK +
          '#access_token=private-test&state=' + state + '">Authorize</a>'});
      }
      if (url.hostname === "graphql.anilist.co") {
        assert.equal(route.request().headers().authorization,"Bearer private-test");
        return route.fulfill({json:{data:{Viewer:{id:123,name:"Mock Viewer"}}}});
      }
      return route.abort();
    });
    for (const script of scripts.slice(0,count)) {
      // Model isolated per-script storage across navigations in this test tab.
      const source = fs.readFileSync("_site/dist/" + script.outFile, "utf8");
      await page.addInitScript({content:`(() => {
        if (!location.href.startsWith("${SITE}")) return;
        const key = name => "mock:${script.name}:" + name;
        const get = (name, fallback) => sessionStorage.getItem(key(name)) ?? fallback;
        const set = (name, value) => sessionStorage.setItem(key(name),value);
        const del = name => sessionStorage.removeItem(key(name));
        const GM_getValue = ${modern ? "undefined" : "get"};
        const GM_setValue = set;
        const GM_deleteValue = del;
        const later = fn => async (...args) => {
          await new Promise(resolve => setTimeout(resolve,30));
          return fn(...args);
        };
        const GM = {getValue:later(get),setValue:later(set),deleteValue:later(del)};
        document.addEventListener("DOMContentLoaded", () => { ${source} });
      })();`});
    }
    await page.goto(SITE);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.ok(await fits());
    if (modern) await page.getByText("Installed",{exact:true}).first().waitFor();
    assert.equal(await page.locator("a[href$='.user.js']").count(),2-count);
    if (count) {
      await page.click("#next");
      assert.ok(await fits());
      assert.ok((await page.locator("code").last().innerText()).includes(CALLBACK));
      await page.click("#next");
      await page.fill("input","abc");
      await page.click("#next");
      assert.equal(page.url(),SITE);
      await page.fill("input","123456");
      await page.press("input","Enter");
      await page.getByRole("link",{name:"Authorize",exact:true}).click();
      await page.getByText("Mock Viewer").waitFor();
      assert.equal(page.url(),CALLBACK);
      assert.equal(await page.evaluate(() => window.localStorage.length),0);
      assert.ok(await fits());
      await page.setViewportSize({width:1366,height:840});
      await page.locator("#next").click({noWaitAfter:true});
      await page.waitForURL(SITE, {waitUntil:"domcontentloaded", timeout:15000});
      await page.locator("#reset").waitFor();
      assert.equal(await page.getByText(count === 1 ? "Collegato" : "Connected",{exact:true}).count(),count);
      await page.reload();
      await page.locator("#reset").waitFor();
      await page.click("#next");
      assert.equal(await page.inputValue("input"),"123456");
      rejectState = true;
      await page.click("#next");
      await page.getByRole("link",{name:"Authorize",exact:true}).click();
      await page.getByRole("heading",{name:count === 1 ? "Collegamento incompleto" : "Connection incomplete"}).waitFor();
      await page.locator("#next").click({noWaitAfter:true});
      await page.waitForURL(SITE, {waitUntil:"domcontentloaded", timeout:15000});
      page.once("dialog", dialog => dialog.accept());
      await page.click("#reset");
      await page.locator("#reset").waitFor({state:"hidden"});
      await page.waitForFunction(() => !Object.keys(window.sessionStorage).some(key => key.includes(":al_personal_client")));
      await page.reload();
      assert.equal(await page.locator("#reset:visible").count(),0);
    }
    if (process.env.SETUP_SHOTS && count === 0) {
      for (const width of [320,1366]) {
        await page.setViewportSize({width,height:820});
        await page.screenshot({path:"/private/tmp/setup-" + width + ".png",fullPage:true});
      }
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log("Setup and OAuth passed on " + engine);
} finally {
  await browser.close();
}
