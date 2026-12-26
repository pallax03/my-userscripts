# Streaming Sync and Friend List verification

## Player dock

The screenshots show the offline AnimeUnity fixture with episode 6 open and AniList at 5. At 320 px the primary action and anime menu occupy one row below the two progress labels. Corrections, the account menu and provider settings are accessible from the anime menu. At 1440 px the dock fits on one row. The white page belongs to the provider fixture in both themes.

| Viewport and theme | Before | After |
|---|---|---|
| 320 px, light | [Before](before-320-light.png) | [After](after-320-light.png) |
| 320 px, dark | [Before](before-320-dark.png) | [After](after-320-dark.png) |
| 1440 px, light | [Before](before-1440-light.png) | [After](after-1440-light.png) |
| 1440 px, dark | [Before](before-1440-dark.png) | [After](after-1440-dark.png) |

## Earlier distribution audit

| Installable userscript | Before, bytes | After, bytes | Reduction |
|---|---:|---:|---:|
| sync-anilist.user.js | 290,344 | 178,667 | 38.5% |
| import-friend-anilist.user.js | 59,673 | 39,594 | 33.6% |

JavaScript and SCSS in `src/` went from 12,847 to 6,485 lines, a net reduction of 6,362. This includes new source files and excludes generated bundles. The project still uses Vite, vite-plugin-monkey, Sass and Lucide. No UI dependency was added.

## Coverage

- Offline Chrome and Playwright WebKit exercise Home navigation, native dialogs, pause, completion, corrections, jump confirmation, rewatch, server failures, concurrent actions, Buddy resume and Friend List status changes.
- The layout checks cover 320, 375, 390, 430, 768, 1024 and 1440 px, plus 667 × 375 landscape. They switch color schemes on the open page, check the hit area of panel controls, test player visibility and capture page errors. Chrome produces the linked screenshots.
- Chrome and WebKit compare iframe and video geometry with and without injection. A separate anonymous desktop Chrome check on animeunity.cv measured the same 846 × 475.875 px iframe in both runs at a 1280 × 800 viewport, with CSS zoom 1 and no transform. Media requests were blocked during the live check.
- The request-budget test observes two AniList requests on episode open with no Buddy, then one mutation at completion.
- The player tests use synthetic playback events, a local iframe and an HTML video fixture. Physical iOS Safari, a real software keyboard, system zoom, live provider pages and live AniList mutations were outside the browser runs.

For a series still airing, the Home shelf uses the airing schedule or a valid saved position. If the next episode cannot be established, the card has no playback link. On the anime page, provider episode data also informs availability. AniList defines the season total as the count at completion. [AniList Media reference](https://docs.anilist.co/reference/object/media)

## Remaining provider markup dependencies

- AnimeUnity reads Inertia history or the `#app[data-page]` payload, uses same-origin search and episode APIs, and falls back to external ID links and the page heading. A provider container or `main` anchors the Home shelf.
- AnimeSaturn uses episode URLs, title elements, external ID links, poster IDs and episode tiles. It can fetch the same-origin anime detail page for metadata. Home uses a section, hero or main container as an anchor.
- Playback integration uses media events, iframe messages and player APIs. The controls live outside JWPlayer. Friend List uses AniList anime links and card or row containers to attach its per-title actions.
