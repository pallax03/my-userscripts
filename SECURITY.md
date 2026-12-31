# Reporting security issues

Use [private vulnerability reporting](https://github.com/pallax03/my-userscripts/security/advisories/new) if available. Otherwise request a private contact channel from the maintainer without disclosing details publicly. Include affected versions and a minimal sanitized reproduction.

- Never share tokens, client secrets, callback fragments, cookies, personal builds or raw browser logs. Revoke exposed access at the issuer and reauthorize.
- Keep OAuth credentials in manager storage. Verify the exact callback, one-time state and Viewer. Treat provider pages and external directories as untrusted input.
- Review new domains, grants, redirects, dependencies and workflow permissions. Use mock data for tests. Keep personal configuration out of public artifacts.
- For a suspected bad release, follow [operations](docs/OPERATIONS.md) and coordinate remediation privately.
