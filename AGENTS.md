# Userscript maintenance

Read [the product contracts](docs/SPEC.md) before changing behavior. Edit sources in `src/` and regenerate both installable bundles in `_site/dist/`. Keep the initial migration copies in `dist/` pinned.

- Keep AniList authoritative, OAuth one-click and settings minimal.
- Prefer structured page data, same-origin APIs and URL patterns. Match provider families across domains. Keep player controls outside JWPlayer internals.
- Mount persistent controls in the safe-area-aware bottom-right dock via `slot()`. The profile menu contains Profile and Logout. Secondary anime actions belong in the anime menu.
- Keep UI copy short and English. Use semantic icons and colors.
- Keep domain rules DOM-free and test regressions. Run `npm run lint`, `npm test`, `npm run build` and `npm run validate`. For provider, player or UI changes also run `npm run test:e2e`. Check player visibility, viewport bounds and browser errors.

## Working agreement

- Start with git status and preserve unrelated work. Read [architecture](docs/ARCHITECTURE.md) and the nearest tests. AniList rules above apply to the existing integrations. Keep independent scripts isolated.
- Follow [development](docs/DEVELOPMENT.md) for new scripts. Keep changes small, prefer existing helpers and avoid speculative shared abstractions.
- Reproduce bugs with offline tests. Use npm run check:fast while editing and npm run check before handoff. The latter runs all required checks with a public-only build. Standalone build and dev can update personal iCloud copies.
- Follow [security](SECURITY.md). Keep secrets and personal data out of fixtures and diagnostics. Review the diff and report checks, limitations and assumptions.
- Use type(scope): description for every commit and PR title. Obtain explicit approval before remote or destructive operations. Follow [operations](docs/OPERATIONS.md) for releases.
