# What runs the original games

This folder is not part of SpicyFalcon OS. It is [gex](https://github.com/HeyPuter/gex) by Puter Technologies Inc., a
processor and a small Linux written in WebAssembly, with [Wine](https://www.winehq.org) on top of it. Together they
start a Windows program in a browser. It is only loaded when a visitor opens a game from their own copy of Windows 7.
No Microsoft file is in here.

| Part | Licence | Source |
| --- | --- | --- |
| gex: `rt/`, `site/`, `vendor/` | AGPL-3.0 ([LICENSE](rt/LICENSE), [NOTICE](rt/NOTICE), [THIRD-PARTY](rt/THIRD-PARTY)) | https://github.com/HeyPuter/gex |
| Wine, in `project/` | LGPL-2.1-or-later | https://gitlab.winehq.org/wine/wine, with the build and its changes in [gex's wine folder](https://github.com/HeyPuter/gex/tree/master/wine) |
| Liberation Sans, Serif and Mono 2.1.5, in `project/` | SIL Open Font License 1.1 | https://github.com/liberationfonts/liberation-fonts |
| DejaVu Sans, a subset, in `project/` | Bitstream Vera licence | https://dejavu-fonts.github.io |

The fonts' licences are inside the package, in `C:\Program Files\Licenses`.

## What was changed, December 2026

It was taken from the published demo, https://developer.puter.com/labs/wine-web/, and changed in two ways:

- **Smaller.** The demo's own programs and the 32-bit half of Wine are left out.
  [`tools/win7-engine.mjs`](../../../tools/win7-engine.mjs) does that and can be run again.
- **`site/windemo.mjs`** has three more options, each marked in the file: `files` (the visitor's game), `before`
  (the last word on the files before the first program starts) and `saveRegistry` (so scores can be kept).

The page that uses it, [`../play.js`](../play.js), is AGPL-3.0 as well.
