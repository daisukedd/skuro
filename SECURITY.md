# Security policy

Only the latest version receives security fixes.

Please do not report vulnerabilities in public issues. Use
[private vulnerability reporting](https://github.com/daisukedd/skuro/security/advisories/new) and include the
steps to reproduce the problem and its impact.

Skuro runs on every page, so these areas deserve special attention:

- `src/background/fetch-resource.ts`, which fetches URLs chosen by the page. Public sites must not be able to
  reach local networks through it.
- `src/page/`, which runs in the page's own context and must not expose extension APIs.
