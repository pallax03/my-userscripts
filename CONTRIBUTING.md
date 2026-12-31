# Contributing

1. Fork the repository if needed, clone your copy and create a topic branch from current master with `git switch -c fix/resume`.
2. Run `nvm use` or select Node 22.13 or newer in the 22.x line. Run `npm ci`. The prepare script enables the tracked pre-commit and pre-push hooks when no hooks path is configured. Existing hooks take precedence.
3. Install Chrome and run `npx --no-install playwright-core install webkit`. On Linux use `install --with-deps webkit` if system libraries are missing. Export `PW_CHROME_PATH` for a nonstandard executable.
4. Run `npm run check`. No account, personal configuration or live provider is required for these tests.
5. Pick an [open issue](https://github.com/pallax03/my-userscripts/issues). Read the [contracts](docs/SPEC.md). For a first change, add an edge case in a matching test and run it with `node --test tests/tracking.test.js`. For a new script follow [development](docs/DEVELOPMENT.md).

## Before a PR

- Run `npm run check:fast` for lint and unit tests. Use `npm run test:coverage` to find missing cases. Coverage is diagnostic.
- The pre-push hook runs `npm run check` on the current working tree, including uncommitted changes. A failure blocks the push. It builds public files without syncing iCloud and always tests both browsers. For browser debugging after building, use `PW_ENGINE=webkit npm run test:e2e` or select `chrome`.
- Inspect `git diff --check` and `git status --short`. Keep unrelated edits separate. Include sanitized evidence for visible changes.
- Use scoped Conventional Commits for every commit and PR title, for example `fix(player): ignore stale seek events`, `feat(setup): show enabled scripts` or `docs(operations): clarify retry steps`. Use `!` after the scope for breaking changes.
- Target master. Resolve discussions and update the branch if behind. GitHub requires the verify check and squash merge. The PR title becomes the release input.

See [operations](docs/OPERATIONS.md) for release responsibilities and [security](SECURITY.md) for sensitive reports.
