# Your first userscript

Start from [a working checkout](../CONTRIBUTING.md). Use Friend List as a small example of bundle structure. Its AniList integration is specific to that product.

1. Describe the user action, source of truth, failure behavior and permitted origins. Record the contract before changing existing behavior.
2. Create `src/<id>/index.js` and `meta.js`. Export a default metadata factory accepting the supplied script version. Return `name` (stable ID), `entry`, `outFile` (`<id>.user.js`) and `meta`. Give the manager a stable display name and namespace. Limit match, grant and connect to required capabilities.
3. Use the existing SITE base with `dist/<id>.meta.js` for updateURL and `dist/<id>.user.js` for downloadURL. Import the factory in `scripts/release-info.mjs` and append its result to scripts. New scripts need no historical bundle.
4. Keep parsing and decisions in plain functions. Test sanitized examples, bad input and stale events in `tests/<id>.test.js`. Scope any styles to the script root.
5. Run `npm run build -- --public` and inspect the generated header. Run `npm run validate`. Use a separate browser profile for manual installation. Review permissions before enabling the script.
6. Add offline browser coverage using the route interception pattern in `scripts/e2e-setup.mjs`. Mock manager storage, intercept all requests, fail unexpected calls and capture page errors. Register a separate suite in `scripts/test-browsers.mjs` if needed.
7. Update the README catalog and installer. Today setup.js assumes AniList for its entries. Keep unrelated scripts out of the OAuth exchange and use a separate download link until [setup separation](https://github.com/pallax03/my-userscripts/issues/36). Update installer assertions and run the complete check.

## Local development

`npm run dev` watches src. Changes to build scripts require restarting it. Generated public files live in `_site/`.

For optional Safari copies, use the keys in `.env.example` in a private `.env`. Set SAFARI_USERSCRIPTS_ICLOUD_DIR to an existing folder. Quote paths containing spaces. Setting SAFARI_ANILIST_CLIENT_ID preconfigures personal copies only. Build and watch then sync automatically. `npm run sync:icloud` requires the destination. Each device authorizes separately.

For a public-only build use `npm run build -- --public`. The manual live browser helper in scripts/e2e.mjs is outside CI. Use only approved pages and sanitize output before sharing.
