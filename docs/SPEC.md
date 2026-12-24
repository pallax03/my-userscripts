# Streaming Sync

AniList owns list status and progress. Site login is optional.

- At 85% playback or video end, save the active episode if ahead of progress or explicitly rewatching. A completed entry needs a manual rewatch. Keep manual progress controls.
- Restore only the next unwatched episode. Use the local media cache and the AniList note `[resume:ep=X,t=Y,d=Z]`. Respect native playback past five seconds, preserve other notes, and discard events from the previous player.
- On Home, open the next episode for watching and rewatching entries. Offer title search when a provider cannot resolve a direct link.
- Store the Buddy as `[sync:username]`. Sync an eligible friend's progress or resume on request.
- Prefer AniSkip segments, then native timestamps. Auto-skip only identified segments. The manual S shortcut falls back to 85 seconds. Keep contributions available.
