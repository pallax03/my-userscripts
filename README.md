# AniList userscripts

[Install and connect AniList](https://pallax03.github.io/my-userscripts/) in English or Italian. Choose either script or install both.

- **Streaming Sync** tracks AnimeUnity and AnimeSaturn episodes, resumes playback, switches providers and supports Buddy Sync and AniSkip.
- **Friend List** adds anime or updates their status from a friend’s AniList list.

## First connection

1. Install Tampermonkey, enable userscripts in the browser and allow the scripts to run on the setup site. Return to the guide and check the installation.
2. Open [AniList developer settings](https://anilist.co/settings/developer). Choose **Create New Application** and use the exact redirect URL `https://pallax03.github.io/my-userscripts/oauth/` including the last slash.
3. Copy the numeric **Client ID** into the guide. Keep the Client Secret private. Choose **Connect AniList** and approve on AniList.

The guide saves the client ID and access token in each installed script's manager storage. Each browser needs setup once. If a token expires, choose **Connect AniList** again. To switch apps, reopen the guide and edit the ID. **Remove settings** clears the credentials for the scripts currently enabled on that page.

For existing users, approve the new site permission if requested and reconnect once with your personal client. Preferences and saved positions are retained. The manager checks for updates on its own schedule. Leave automatic updates enabled. Safari Userscripts supports the same guide. Each Safari device needs its own authorization.

## Development

Use Node.js 22. Install dependencies with `npm ci`, have Chrome available or set `PW_CHROME_PATH`, then install WebKit with `npx playwright-core install webkit`.

- `npm run dev` watches the sources locally.
- `npm run build` generates the guide, callback, both userscripts and metadata plus SHA-256 checksums in `_site/`.
- `npm run check` runs lint, unit tests, build, validation and the offline Chrome and WebKit suites. Use `PW_ENGINE=webkit npm run test:e2e` to run a single engine after building.
- Set `SAFARI_USERSCRIPTS_ICLOUD_DIR` in your local `.env` to copy both scripts to Safari automatically on build and each rebuilt script during `npm run dev`. See `.env.example` for a path with spaces. Set `SAFARI_ANILIST_CLIENT_ID` in the same file to preconfigure your personal copies. The iCloud folder distributes the scripts to Mac and iPhone. The extension stores the authorization on each device. Public builds and CI keep the generic configuration. `npm run sync:icloud` requests a build with a required destination.

## Release process

Use Conventional Commit PR titles and squash into `master`. A `fix:` triggers a patch, `feat:` a minor and `feat!:` a major release. Release Please updates the root changelog, package files and manifest. CI merges the verified release PR, publishes the tested files and checksums to GitHub Releases, deploys to Pages and compares the public downloads with the verified build.

Version `X.Y.Z` maps to Tampermonkey `2.X.Y.Z` so existing installations can upgrade. The two tracked files in `dist/` are fixed migration copies at `2.1.0.0` for the legacy raw download URLs. New releases are built in `_site/dist/`.

The GitHub App secrets `APP_ID` and `APP_PRIVATE_KEY` allow release automation. Enable Pages with GitHub Actions as its source. Retry a failed deployment on the current release commit by re-running CI. To roll back a faulty release, revert the affected changes via a new `fix:` PR and publish a higher version.

See [product contracts](docs/SPEC.md) and [release notes](CHANGELOG.md).
