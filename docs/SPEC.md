# Streaming Sync

AniList owns list status and progress. Provider login is optional.

- At video end or 85% of the actual duration, save only the immediate next episode. Earlier episodes and the current AniList episode are informational, including during a rewatch. Ask once per media and skipped episode per tab session before advancing across a gap. Playback continues during confirmation.
- Only an explicit correction can lower existing progress. The anime panel offers −1, +1 and a numeric field. Suppress automatic tracking of the open episode after a correction. Serialize writes and reject obsolete player or navigation events.
- Add to list creates a PLANNING entry at zero. Watch opens the indicated episode. Finishing episode one can still add the series automatically.
- A completed entry stays completed until the user confirms Start rewatch. Reset progress to zero and enter REPEATING together. Preserve existing dates and increment repeat once on completion.
- Resume only the next unwatched episode, after ten seconds and below 85%. Compare actual time and duration before formatting. Use the furthest eligible local or AniList position. Respect native playback past five seconds and manual seeking.
- Store remote positions as `[resume:ep=X,t=Y,d=Z]` and buddies as `[sync:username]`. Preserve personal notes. Apply a Buddy advance or a valid later resume only after AniList accepts the write.
- Continue Watching uses one episode decision for its label and destination. Caught-up cards show availability. View all opens the grid with unwatched and Buddy filters.
- The player dock shows the active episode, AniList progress and the primary action. The anime panel holds corrections, status, Buddy, provider and AniSkip controls. The account menu contains Profile and Logout.
- Prefer AniSkip segments, then native timestamps. Auto-skip only identified segments. The manual S shortcut falls back to 85 seconds. Keep calibration, voting and contribution available.
- Both scripts follow the system color scheme. Keep script styles scoped and respect safe areas, keyboard access and reduced motion.
- AnimeUnity starts at animeunity.cv. AnimeSaturn uses the HTTPS origins in the official ordered directory at www.animesaturn.me, cached for 24 hours. Guessing suffixes, legacy domain caches and visiting an unfamiliar host do not authorize a provider.
- The anime menu and both Continue Watching views offer an explicit alternate provider for the selected episode. A missing match opens a title search. A failed Saturn lookup offers its directory.
- Desktop shows the service name and mark. Mobile uses accessible service marks and episode numbers. The dock can be minimized. Outside detail and episode pages only the account control remains.

## Installation and releases

- The Pages guide configures both installed scripts in a single authorization. The personal client ID and token stay in each script’s GM storage. Each browser needs its own setup. Logout keeps the client ID. Remove settings clears credentials for installed scripts.
- OAuth returns only to the project’s exact HTTPS callback path. Match a single-use random state within ten minutes, verify Viewer and remove the fragment before rendering account details. Never send tokens in queries or store them in provider local storage.
- Keep script names and namespaces stable. Release vX.Y.Z distributes version 2.X.Y.Z. Publish the tested site and both user and metadata files from the tagged commit. The old raw URLs serve the fixed v1.0.0 transition builds.
