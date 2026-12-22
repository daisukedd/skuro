<div align="center">
  <img src="assets/icon.svg" alt="" width="88" />
  <h1>Skuro</h1>
  <p>A Chrome extension that gives every website a dark theme in its own brand color.</p>

[![CI](https://github.com/daisukedd/skuro/actions/workflows/ci.yml/badge.svg)](https://github.com/daisukedd/skuro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

![The Skuro popup in Aura, Paper and Tone modes](docs/images/popup.png)

## Features

Skuro recomputes each color on the page instead of inverting everything, so images, layout and accent
colors survive. Pick one of three modes:

### Aura

Most dark mode extensions turn every site into the same gray. Aura builds the dark theme from the
site's own brand color, with a fixed lightness that keeps the theme's text at AAA contrast.

![Three websites with Aura, each with its own dark background](docs/images/aura.png)

### Paper

The whole page in shades of gray, including photos, videos and iframes, for focused reading. It comes
in dark and light versions, and neither uses pure black or white.

![A website before and after Paper, in dark and light versions](docs/images/paper.png)

### Tone

Eight fixed palettes: Neutral, Black, Soft, Warm, Midnight, Forest, Nord and Dracula.

### And also

- **Site presets:** save a mode and its adjustments for a single site.
- **Respects dark sites:** pages that are already dark are left alone, and Skuro follows the site's own
  theme button.
- **Adjustments:** brightness, contrast, sepia and grayscale.
- **Shortcut:** `Alt+Shift+K` turns it on or off. Change it in `chrome://extensions/shortcuts`.
- **Languages:** English, Brazilian Portuguese and Spanish, following the browser.
- **Private:** no accounts, analytics or tracking. See the [privacy policy](PRIVACY.md).

## Installation

Skuro is not on the Chrome Web Store yet, so you load it by hand. It needs Chrome 119 or later.

1. Download `skuro-<version>.zip` from the
   [latest release](https://github.com/daisukedd/skuro/releases/latest) and unzip it into a folder you
   will keep. Chrome loads the extension from there every time it starts.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.
4. Pin Skuro from the puzzle icon in the toolbar.

To update, replace the contents of that folder with the new version and click the reload icon on the
Skuro card in `chrome://extensions`.

### Build from source

You need [Node.js](https://nodejs.org/) 24.15+ (LTS) or 26+.

```bash
git clone https://github.com/daisukedd/skuro.git
cd skuro
npm install
npm run build
```

Then follow the steps above from step 2, selecting the `dist/` folder.

## Known limitations

- Chrome does not allow extensions on `chrome://` pages or the Chrome Web Store. PDFs are not themed.
- Text over light images may lose contrast. Turn Skuro off for that site if it bothers you.
- Switching themes can freeze heavy pages for a moment, usually under a second.

## Permissions

| Permission                        | Why it is needed                                              |
| --------------------------------- | ------------------------------------------------------------- |
| Read and change data on all sites | Apply the theme and read style sheets hosted on other domains |
| `storage`                         | Keep your preferences in this browser                         |
| `favicon`                         | Read the site's icon, one of the sources of its Aura color    |
| `scripting`                       | Theme the tabs that are already open when Skuro is installed  |

## How it works

[Dark Reader](https://github.com/darkreader/darkreader) is used as a library to analyze the page and
compute its colors. Skuro adds the modes, the detection of dark pages and the browser integration.

```text
src/content/      Applies the theme, detects dark pages and the site's color
src/page/         Reports styles created by JavaScript (runs in the page's context)
src/background/   Fetches cross-origin CSS and images, installs the site fixes
src/popup/        The interface: React, Tailwind CSS and shadcn/ui
src/shared/       Settings, themes, color math, URL patterns
src/manifest.ts   Source of manifest.json
public/_locales/  Translations
build/            Vite plugins that bundle content scripts and adapt the engine
vendor/           Site fixes maintained by the Dark Reader project
tests/            Unit tests, and browser tests in tests/e2e/
```

**Where the Aura color comes from:** the page's `theme-color` or, failing that, the dominant color of
its icon. Only the hue and part of the saturation are used, over fixed lightness values in OKLCH. Sites
without a distinctive color get the neutral tone.

## Contributing

Bug reports, translations and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

- [Dark Reader](https://github.com/darkreader/darkreader): color engine and site fixes (MIT).
- [Geist](https://github.com/vercel/geist-font): interface font (OFL-1.1).
- [shadcn/ui](https://ui.shadcn.com/) and [Lucide](https://lucide.dev/): components and icons.

Skuro is an independent project, not affiliated with Dark Reader.

## License

[MIT](LICENSE)
