# Userscript maintenance

Read [the product contracts](docs/SPEC.md) before changing behavior. Edit sources in `src/` and regenerate both installable bundles in `_site/dist/`. Keep the initial migration copies in `dist/` pinned.

- Keep AniList authoritative, OAuth one-click and settings minimal.
- Prefer structured page data, same-origin APIs and URL patterns. Match provider families across domains. Keep player controls outside JWPlayer internals.
- Mount persistent controls in the safe-area-aware bottom-right dock via `slot()`. The profile menu contains Profile and Logout. Secondary anime actions belong in the anime menu.
- Keep UI copy short and English. Use semantic icons and colors.
- Keep domain rules DOM-free and test regressions. Run `npm run lint`, `npm test`, `npm run build` and `npm run validate`. For provider, player or UI changes also run `npm run test:e2e`. Check player visibility, viewport bounds and browser errors.
