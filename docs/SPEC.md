# Streaming Sync

AniList owns list status and progress. Provider login is optional.

- At video end or 85% of the actual duration, save only the immediate next episode. Earlier episodes and the current AniList episode are informational, including during a rewatch. Ask once per media and skipped episode per tab session before advancing across a gap. Playback continues during confirmation.
- Only an explicit correction can lower existing progress. Continue Watching offers −1, +1 and a numeric field that saves on Enter or blur. Suppress automatic tracking of the open episode after a correction. Serialize writes and reject obsolete player or navigation events.
- Add to list creates a PLANNING entry at zero. Watch opens the indicated episode. Finishing episode one can still add the series automatically.
- A completed entry stays completed until the user confirms Start rewatch. Reset progress to zero and enter REPEATING together. Preserve existing dates and increment repeat once on completion.
- Resume only the next unwatched episode, after ten seconds and below 85%. Compare actual time and duration before formatting. Use the furthest eligible local or AniList position. Respect native playback past five seconds and manual seeking.
- Store remote positions as `[resume:ep=X,t=Y,d=Z]` and buddies as `[sync:username]`. Preserve personal notes. Apply a Buddy advance or a valid later resume only after AniList accepts the write.
- Continue Watching uses one episode decision for its label and destination. Caught-up cards show availability. The home shows all matching cards in two scrollable rows with Unwatched and Sync filters. Each card offers progress correction, status, Buddy, resume and removal actions.
- The player dock shows the active episode, AniList progress and the primary action. The dock exposes the anime title, status, progress stepper and Buddy alongside the main action. Remove is a direct dock action that requires confirmation. Provider and AniSkip controls sit next to the dock. The avatar opens Profile and Logout.
- Prefer AniSkip segments, then native timestamps. Auto-skip only identified segments. The manual S shortcut falls back to 85 seconds. Keep calibration, voting and contribution available.
- Both scripts follow the system color scheme. Keep script styles scoped and respect safe areas, keyboard access and reduced motion.
- AnimeUnity starts at animeunity.cv. AnimeSaturn reads HTTPS origins in order from its official directory at www.animesaturn.me. If the directory is unreachable, use a previously verified list up to 24 hours old. Guessing suffixes, legacy domain caches and visiting an unfamiliar host do not authorize a provider.
- Play, Resume, cover and alternate provider on a shelf card use its selected episode. AnimeSaturn follows the published play link to the player with that episode selected. A caught-up card or a switch from the detail view opens the verified anime page. From the player it opens the same episode, with the anime page as a fallback. Try the next official Saturn mirror when a lookup fails. If there is no verified match, report the failure and stay on the current page.
- Desktop shows the service name and mark. Mobile uses accessible service marks and episode numbers. The dock can be minimized. Outside detail and episode pages only the account control remains.

## Installation and releases

- The Pages guide configures both installed scripts in a single authorization. The personal client ID and token stay in each script’s GM storage. Each browser needs its own setup. Logout keeps the client ID. Remove settings clears credentials for installed scripts.
- OAuth returns only to the project’s exact HTTPS callback path. Match a single-use random state within ten minutes, verify Viewer and remove the fragment before rendering account details. Never send tokens in queries or store them in provider local storage.
- Keep script names and namespaces stable. Release vX.Y.Z distributes version 2.X.Y.Z. Publish the tested site and both user and metadata files from the tagged commit. The old raw URLs serve the fixed v1.0.0 transition builds.
