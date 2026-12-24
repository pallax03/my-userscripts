# Changelog

## [1.7.1](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.7.0...sync-anilist-v1.7.1) (2026-12-24)


### Bug Fixes

* general fix ([c36955e](https://github.com/pallax03/my-userscripts/commit/c36955ecfd78807ef3dc2c8223831db0d3a945ec))
* isolate episode playback and streamline AniList userscripts ([ee1409b](https://github.com/pallax03/my-userscripts/commit/ee1409b9c7b117f9cef12f62d47e378217c99917))
* **sync-anilist:** retain a player ready before metadata arrives ([adefbe2](https://github.com/pallax03/my-userscripts/commit/adefbe2c418dbfde1b76199f67da978633f2ffb0))

## [1.7.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.6.0...sync-anilist-v1.7.0) (2026-11-19)


### Features

* **aniskip:** restore community votes, add in-dock Skip button during intro, and show skip banner ([7b7556a](https://github.com/pallax03/my-userscripts/commit/7b7556af4f03c046698d7b653c5ebb48a0978be6))
* **domain:** add domain-agnostic provider detection and cross-switch base resolution ([9bfa0c2](https://github.com/pallax03/my-userscripts/commit/9bfa0c27660c009c90f8201abca4d9b1fb752b65))
* **resume:** extract pure resolveResumeAction and wire into prepareResumeTarget ([#18](https://github.com/pallax03/my-userscripts/issues/18)) ([d7dc2bf](https://github.com/pallax03/my-userscripts/commit/d7dc2bf7af02c8d2f337594427104bbf17065962))
* **skip:** hybrid AniSkip -&gt; native -&gt; +85s skip resolution (issue [#19](https://github.com/pallax03/my-userscripts/issues/19)) ([63f462f](https://github.com/pallax03/my-userscripts/commit/63f462f6a36ea6d453e08d71a7fd3065333c060f))
* **sync-anilist:** add animeunity.cx domain, Inertia site.js extractor, and e2e smoke runner ([2ba398f](https://github.com/pallax03/my-userscripts/commit/2ba398f00c950574de40e08386a9f653f4621c74))
* **sync-anilist:** allow local-only resume on untracked Ep. 1 before 85% auto-add ([#21](https://github.com/pallax03/my-userscripts/issues/21)) ([7e5c189](https://github.com/pallax03/my-userscripts/commit/7e5c189e31e14b8740d050ae1e45dfad9be16527))
* **sync-anilist:** center dock for iPhone SE, blue title link, standalone favicon switch, and fix resume chip ([b9c25ab](https://github.com/pallax03/my-userscripts/commit/b9c25ab94f89d8069d36438cd6a852b119323670))
* **sync-anilist:** lock tracking to 85% completion and unify auto-resume preferences ([bb399a8](https://github.com/pallax03/my-userscripts/commit/bb399a84c5cc0ae859e901e364a26c1b68410f80))
* **sync-anilist:** polish dock size/layout, single-icon -/+, in-dock resume loader, English copy, and AGENTS.md ([4407376](https://github.com/pallax03/my-userscripts/commit/44073760e75589b6b371ee74477d5b0e7f54277e))
* **sync-anilist:** restore bottom-right dock, native timestamps, and zero-dom provider ([c8c0b40](https://github.com/pallax03/my-userscripts/commit/c8c0b4077c783740aabe5685f5b71b3ccd2ed3c6))
* **sync-anilist:** separate User PFP and Anime menus, restore bar Status/Ep/Skip, and add resume loading & auto-ep selection ([f67f5b9](https://github.com/pallax03/my-userscripts/commit/f67f5b95f49d466193a7d40dcd8fa54efef48b00))


### Bug Fixes

* **sync-anilist:** detect embedded player on anime detail URLs for AniSkip & S-key, remove remaining Italian strings ([c7159b1](https://github.com/pallax03/my-userscripts/commit/c7159b1142a85685173dea02bf31748f0e5a640f))
* **sync-anilist:** keep full desktop feature parity on mobile iPhone SE with clean wrapped layout ([ea0f26f](https://github.com/pallax03/my-userscripts/commit/ea0f26fbe621bc5fcddddfae621b916cea5bb72a))
* **sync-anilist:** move AS button left, single-row iPhone SE dock, and add live status banner above dock ([d5a5d2b](https://github.com/pallax03/my-userscripts/commit/d5a5d2bcc0db6e8760ceb57a9776641dd126bb5b))
* **sync-anilist:** repair resume auto-seek, cross-switch mount, REPEATING state, and streamline dock via dock-model ([8e460fd](https://github.com/pallax03/my-userscripts/commit/8e460fdef05d8e01067bf9c07894939747c3325b))
* **sync-anilist:** separate AniSkip dock above main dock, move AS icon top-left, fix mobile PFP menu clipping ([dcb8d2f](https://github.com/pallax03/my-userscripts/commit/dcb8d2ff8649231b519c1bb9aee931fad9977189))

## [1.6.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.5.0...sync-anilist-v1.6.0) (2026-10-31)


### Features

* **sync-anilist:** add AniSkip community voting, contribution dock, and resume enhancements ([1ea99f4](https://github.com/pallax03/my-userscripts/commit/1ea99f479a486714d1324f02411e725f76c539dd))


### Bug Fixes

* **sync-anilist:** restrict resume and continue watching strictly to next unwatched episode ([d852179](https://github.com/pallax03/my-userscripts/commit/d852179d76013089a25f71978635863ad8f7abc7))

## [1.5.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.4.0...sync-anilist-v1.5.0) (2026-10-30)


### Features

* **sync-anilist:** add illuminated Skip Intro toggle button for AnimeUnity and AnimeSaturn ([4aed488](https://github.com/pallax03/my-userscripts/commit/4aed488179cf11d3263f93fc3ebd0b8ece4df55a))

## [1.4.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.3.2...sync-anilist-v1.4.0) (2026-10-30)


### Features

* **sync-anilist:** add AnimeSaturn provider, smart continue watching resume, and centered cross-switch ([ca12bae](https://github.com/pallax03/my-userscripts/commit/ca12baecd67c26e02202da5153d400564a717730))


### Bug Fixes

* **sync-anilist:** fix episode start resume seek handshake and programmatic seek guard ([499b43a](https://github.com/pallax03/my-userscripts/commit/499b43a8ffd2c5cd755860f879dbd91ef46e15a3))
* **sync-anilist:** prevent seek resume loop and fix Steel Ball Run candidate priority ([2114d10](https://github.com/pallax03/my-userscripts/commit/2114d103ef3c6f552d628896a1960dfe46ae38f0))

## [1.3.2](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.3.1...sync-anilist-v1.3.2) (2026-10-22)


### Bug Fixes

* **sync-anilist:** fix connect anilist modal opening from header and home shelf ([3128f02](https://github.com/pallax03/my-userscripts/commit/3128f024b4d960e3109721bf9c5756a9eca92019))

## [1.3.1](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.3.0...sync-anilist-v1.3.1) (2026-10-22)


### Bug Fixes

* **sync-anilist:** domain ([5a540b4](https://github.com/pallax03/my-userscripts/commit/5a540b417756729ac45950ad4243c62a71e91c53))

## [1.3.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.2.0...sync-anilist-v1.3.0) (2026-10-19)


### Features

* **sync-anilist:** add configurable skip fallback on 'S' key and unified intro preferences section ([560d823](https://github.com/pallax03/my-userscripts/commit/560d82372c500812a99add0999eeb80f9716b428))
* **sync-anilist:** convert preferences modal to responsive slide-over drawer ([c7c3b2a](https://github.com/pallax03/my-userscripts/commit/c7c3b2aa8430d1267d1f18c23dca69f842bf6242))
* **sync-anilist:** merge skip intro with AniSkip integration and standalone auto-skip preference ([2b58094](https://github.com/pallax03/my-userscripts/commit/2b58094974d2fd4868491c763cb005c0361eb9a3))
* **sync-anilist:** rename skip button label to English 'Skip Intro' ([12c1fca](https://github.com/pallax03/my-userscripts/commit/12c1fcac880c8cd07a8f01d5f8f9b9b81db7a624))

## [1.2.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.1.0...sync-anilist-v1.2.0) (2026-10-19)


### Features

* **sync-anilist:** sync together ([ba31e46](https://github.com/pallax03/my-userscripts/commit/ba31e461173fa731e0a59bffb6ab0caa9633e76d))

## [1.1.0](https://github.com/pallax03/my-userscripts/compare/sync-anilist-v1.0.0...sync-anilist-v1.1.0) (2026-10-17)


### Features

* **home-anilist:** implement Continue Watching shelf with smart episode detection ([a6d101a](https://github.com/pallax03/my-userscripts/commit/a6d101a869490855079f4ad5fb3833155204e618))
* **sync-anilist:** implement 3-level anime resolution with agentic search simulation ([75a3b6f](https://github.com/pallax03/my-userscripts/commit/75a3b6fcd9a8e7131ee238c0cf570c6a555b9fa2))
* **sync-anilist:** include Rewatching entries in Continue Watching shelf ([13f8016](https://github.com/pallax03/my-userscripts/commit/13f8016ba9292efe1770fb4366c39720cc8ecef5))
* **sync-anilist:** invalidate URL cache when language preference changes ([3c94e12](https://github.com/pallax03/my-userscripts/commit/3c94e12a3726e757dd086f4a12cc8828abd0daa5))
* **sync-anilist:** skeleton loading, auto-episode selector, and robust search modal reset ([7a6d33f](https://github.com/pallax03/my-userscripts/commit/7a6d33f3c02e2e3bea41ffc04a645e8aff9729da))
* **sync-anilist:** streamline auto-track options into continuous accordion card ([d53a09e](https://github.com/pallax03/my-userscripts/commit/d53a09e52b9711d575c211ab1b872682414a017f))


### Bug Fixes

* **home-anilist:** resolve direct anime URLs via livesearch and add audio preferences ([d67ed07](https://github.com/pallax03/my-userscripts/commit/d67ed070106c35ef617999988981f8d8f628b99d))
* **sync-anilist:** direct search modal opening, safe storage serialization and local log bridge ([f11f1a9](https://github.com/pallax03/my-userscripts/commit/f11f1a972a86622e49b598ac270c55cfc13591f6))
* **sync-anilist:** eliminate label double-toggle, remove carousel arrows, and simplify ready pill ([46b8095](https://github.com/pallax03/my-userscripts/commit/46b8095e3dd54ff9e732f757020c2579fdab2efd))
* **sync-anilist:** eliminate vertical page scroll jump and remove audio priority setting ([9d597d5](https://github.com/pallax03/my-userscripts/commit/9d597d50050dabfee93c6cbf2fab8f9bdc6cb62a))
* **sync-anilist:** fix boolean preferences coercion and ensure desktop search component is targeted ([51fabd3](https://github.com/pallax03/my-userscripts/commit/51fabd3ce89c76ef857693673d5232b7e2661e1e))
* **sync-anilist:** use candidate title resolution for search modal and ensure backdrop visibility ([f8cfc52](https://github.com/pallax03/my-userscripts/commit/f8cfc521966e1218a2b5230a5c5aa78ba24d628f))
