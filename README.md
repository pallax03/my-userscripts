# AniList userscripts

Install Userscripts on Safari or Tampermonkey on Chrome, open a script link, then choose **Connect AniList**.

- [Streaming Sync](https://raw.githubusercontent.com/pallax03/my-userscripts/master/dist/sync-anilist.user.js) tracks episodes on AnimeUnity and AnimeSaturn, restores playback, and adds Continue Watching, Buddy sync and AniSkip controls.
- [Friend List](https://raw.githubusercontent.com/pallax03/my-userscripts/master/dist/import-friend-anilist.user.js) lets you add titles and change their status from a friend’s AniList list.

## Development

Edit the sources in `src/`. Run `npm ci`, then `npm run lint && npm test && npm run build && npm run validate && npm run test:e2e`. The two bundles in `dist/` serve installs and updates.
