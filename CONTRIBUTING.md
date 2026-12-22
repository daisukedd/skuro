# Contributing to Skuro

Thanks for helping! For anything larger than a small fix, please open an issue first so we can agree on
the approach.

## Setup

You need Node.js 24.15+ (LTS) or 26+.

```bash
npm install
npx playwright install chromium
npm run dev
```

`npm run dev` rebuilds `dist/` on every change. Load that folder in `chrome://extensions`, and reload the
extension and the page to see your changes. Restart the command after editing `src/manifest.ts`.

## Commands

| Command               | Description                                            |
| --------------------- | ------------------------------------------------------ |
| `npm run check`       | Formatting, lint, types, unit tests and build          |
| `npm run test:e2e`    | Browser tests, running the real extension in Chromium  |
| `npm run format`      | Format the code                                        |
| `npm run icons`       | Regenerate the PNG icons from `assets/`                |
| `npm run screenshots` | Regenerate the README images (needs internet access)   |
| `npm run package`     | Create the zip for the Chrome Web Store in `releases/` |

## Pull requests

1. Create a branch from `main`.
2. Add or update tests. Anything that depends on a real page belongs in `tests/e2e/`.
3. Run `npm run check` and `npm run test:e2e`.
4. Open the pull request, with before and after screenshots for visual changes.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), checked by a Git
hook: `feat: ...`, `fix: ...`, `docs: ...`, with `!` for breaking changes. Code, comments and commits are
in English.

## Common tasks

- **Add a tone:** add its colors to `src/shared/themes.ts` and its name (`tone_<id>`) to every locale.
  Tests require AAA contrast.
- **Add a language:** copy `public/_locales/en` to a folder named after the
  [locale code](https://developer.chrome.com/docs/extensions/reference/api/i18n#locales) and translate the
  messages.
- **Add a component:** `npx shadcn@latest add <component>`.
- **Fix the colors of a specific site:** those rules come from Dark Reader. Please
  [contribute them there](https://github.com/darkreader/darkreader/blob/main/CONTRIBUTING.md), so both
  projects benefit.
- **Update the engine:** the `darkreader` version is pinned because `build/engine.ts` patches it. After
  updating, the build fails if a patch no longer applies. Also refresh `vendor/darkreader/`.

## Releases

The version follows [SemVer](https://semver.org/) and lives only in `package.json`; the manifest is
generated from it.

```bash
npm run release                        # next version, computed from the commits
npm run release -- --release-as minor  # choose it yourself
npm run release -- --prerelease beta   # 1.1.0-beta.0
git push --follow-tags
```

Pushing the tag creates a GitHub release with the packaged extension.

Before 1.0.0, `feat` bumps the patch number and breaking changes bump the minor one. Chrome only accepts
numbers in `version`, so `1.1.0-beta.0` becomes `1.1.0`, with the full name shown for display. Do not
publish a pre-release to the same Chrome Web Store item as the final version.
