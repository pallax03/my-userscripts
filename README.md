# my-userscripts

Browser userscripts for entertainment tracking. The current collection connects to AniList.

[Install and connect AniList](https://pallax03.github.io/my-userscripts/) in English or Italian. Choose either script or install both.

- **Streaming Sync** tracks AnimeUnity and AnimeSaturn episodes, resumes playback, switches providers and supports Buddy Sync and AniSkip.
- **Friend List** adds anime or updates their status from a friend’s AniList list.

## First connection

1. Install Tampermonkey, enable userscripts in the browser and allow the scripts to run on the setup site. Return to the guide and check the installation.
2. Open [AniList developer settings](https://anilist.co/settings/developer). Choose **Create New Application** and use the exact redirect URL `https://pallax03.github.io/my-userscripts/oauth/` including the last slash.
3. Copy the numeric **Client ID** into the guide. Keep the Client Secret private. Choose **Connect AniList** and approve on AniList.

The guide saves the client ID and access token in each installed script's manager storage. Each browser needs setup once. If a token expires, choose **Connect AniList** again. To switch apps, reopen the guide and edit the ID. **Remove settings** clears the credentials for the scripts currently enabled on that page.

For existing users, approve the new site permission if requested and reconnect once with your personal client. Preferences and saved positions are retained. The manager checks for updates on its own schedule. Leave automatic updates enabled. Safari Userscripts supports the same guide. Each Safari device needs its own authorization.

## Contribute

Use Node 22.13+ on the 22.x line and Chrome. From the repository root run

```sh
npm ci
npx --no-install playwright-core install webkit
npm run check
```

Start with [Contributing](CONTRIBUTING.md) and [your first script](docs/DEVELOPMENT.md).
For the movie and TV project see [tracking research](https://github.com/pallax03/my-userscripts/issues/43),
[provider research](https://github.com/pallax03/my-userscripts/issues/44) and the [MVP](https://github.com/pallax03/my-userscripts/issues/45).

| Need | Reference |
| --- | --- |
| Understand behavior and boundaries | [Contracts](docs/SPEC.md) and [architecture](docs/ARCHITECTURE.md) |
| Work with an AI agent | [Agent instructions](AGENTS.md) |
| Publish or recover a release | [Operations](docs/OPERATIONS.md) and [changelog](CHANGELOG.md) |
| Report sensitive issues | [Security](SECURITY.md) |
