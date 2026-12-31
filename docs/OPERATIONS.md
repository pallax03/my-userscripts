# Release operations

## Prerequisites

Keep master protected with the required verify check, current branch requirement, resolved discussions and squash using the PR title. Enable auto-merge and GitHub Actions as the Pages source. The release app uses APP_ID and APP_PRIVATE_KEY with repository contents and pull request write permissions and issue permissions for labels. When replacing the app, update the bot login guard in CI. Keep secrets in GitHub settings.

```mermaid
flowchart LR
  PR[Pull request] --> Verify[verify]
  Verify --> Master[Squash to master]
  Master --> Build[Verify and upload site]
  Build --> Please[Release Please]
  Please --> Version[Version PR]
  Version --> Verify
  Please --> Tag[Tagged release]
  Tag --> Files[Upload verified downloads]
  Files --> Pages[Deploy and compare]
```

## Publish

- A scoped fix triggers a patch, feat a minor and a breaking change a major. Release Please owns the package version, lockfile version, manifest and root changelog. Expect a version PR only for releasable changes.
- CI requests auto-merge only for verified release branches in this repository from the release bot, matching the PR head SHA. Review failed checks before retrying.
- Version X.Y.Z maps to vX.Y.Z and manager version 2.X.Y.Z. Keep the two legacy raw bundles pinned at 2.1.0.0. Changing their bytes breaks validation. Never regenerate them during a release.
- The master run uploads the tested site after comparing two clean builds. Only the matching release commit publishes the downloads and deploys Pages. The deploy job compares public bytes with the artifact.
- Check the [Actions runs](https://github.com/pallax03/my-userscripts/actions) and [latest assets](https://github.com/pallax03/my-userscripts/releases/latest). Expect one user and metadata file per script and SHA256SUMS. Download all files into a clean directory and run `shasum -a 256 -c SHA256SUMS`.

## Diagnose and recover

| Symptom | Action |
| --- | --- |
| Missing browser | Export PW_CHROME_PATH or reinstall WebKit with the locked Playwright CLI. Reproduce the failing engine and suite from the log. |
| Unexpected build files | Move the ignored _site directory aside, rebuild with --public and compare inventory. Check the registry and manifest. |
| Release PR stalled | Check title, bot identity, branch freshness, rules and App access. Inspect Release Please logs before retrying. |
| Missing assets or Pages mismatch | Compare master, release tag SHA and run SHA. If identical rerun CI on the current release commit. Check Pages source and cache propagation. Never republish an obsolete run. |
| Faulty or superseded release | Revert the affected code in a new scoped fix PR. Publish a higher version, verify both download paths and retain existing tags. |
| OAuth failure | Check the exact callback including trailing slash, site permission, configured ID and same tab. Restart setup after expiry. Never collect the fragment. |
| Changed provider domain | Verify the trusted directory, cache age and metadata permissions. Reproduce offline before a scoped fix. Keep unknown hosts disabled. |
| Weekly health failure | Run Public release and dependencies manually. Distinguish network failure from mismatched bytes. For audit findings review npm audit, coordinate with Dependabot, test compatible updates in a clean install and rerun checks. |

The weekly workflow checks releases and dependencies independently. Audit fails at high severity or above. Review moderate findings during dependency maintenance. No live provider or personal account is used.
