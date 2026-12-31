# Architecture

Each userscript is an independent bundle with its own manager storage. Shared source is compiled into each consumer. Pages hosts static files. It has no user database.

```mermaid
flowchart LR
  Page[Provider page] --> Adapter[Provider adapter]
  Adapter --> Sync[Streaming Sync]
  Player[Playback events] --> Sync
  Sync --> Rules[DOM-free tracking decisions]
  Rules --> Sync
  Sync --> UI[Dock and shelf]
  Sync --> API[AniList API]
  Friend[Friend List] --> API
  API --> AniList
```

- `src/sync-anilist/` coordinates navigation and writes. Keep decisions in `domain/`, site details in `providers/`, presentation in `components/` and playback integration in `player.js`.
- `src/import-friend-anilist/` owns friend list actions and preferences. Neither script should import the other entry point.
- `src/shared/` contains common UI, provider helpers, storage and AniList integration. Share only behavior with matching contracts. Provider trust and URL matching are distinct checks.
- `src/pages/` holds the bilingual installer and callback. Its setup list currently covers the two AniList scripts. See [catalog work](https://github.com/pallax03/my-userscripts/issues/35).

```mermaid
sequenceDiagram
  participant P as Pages
  participant S as Installed scripts
  participant A as AniList
  P->>S: Discover and store pending state
  S-->>P: Acknowledge
  P->>A: Authorize personal client
  A-->>P: Return to exact callback with fragment
  P->>A: Verify Viewer
  P->>S: Complete matching attempt
  S->>S: Save in isolated GM stores
```

See [contracts](SPEC.md) for expiry, progress, resume and rewatch invariants. Files under audit and script-local changelogs are historical. The root changelog tracks current releases.
