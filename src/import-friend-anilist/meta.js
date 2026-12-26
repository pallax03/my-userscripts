import { SITE } from "../shared/anilist/config.js";

export default (version) => ({
  name: "import-friend-anilist",
  entry: "src/import-friend-anilist/index.js",
  outFile: "import-friend-anilist.user.js",
  meta: {
    name: "AniList Friend List - Quick Add & Sync",
    namespace: "https://github.com/pallax03/my-userscripts",
    version,
    description: "Add and sync anime directly from a friend's AniList list into your collection with color-coded split buttons",
    author: "Alex Mazzoni",
    match: [
      SITE + "*",
      "https://anilist.co/user/*/animelist*"
    ],
    updateURL: "https://pallax03.github.io/my-userscripts/dist/import-friend-anilist.meta.js",
    downloadURL: "https://pallax03.github.io/my-userscripts/dist/import-friend-anilist.user.js",
    grant: ["GM.getValue", "GM.setValue", "GM.deleteValue", "GM_getValue", "GM_setValue", "GM_deleteValue"],
    "run-at": "document-idle"
  }
});
