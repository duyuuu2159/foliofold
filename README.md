> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/foliofold). This repository preserves the original versions and history.

# Foliofold

**Build a folded booklet from page images. See what lands on the back before printing.**

[中文指南](README.zh-CN.md) · [Imposition & PDF notes](docs/architecture.md) · [MIT](LICENSE)

![Eight-page Shape Notes edition on the press desk](docs/desk.png)

**Language links.** Open `foliofold.html?lang=zh-CN` or append `?lang=en` to the editor URL to choose the initial UI language. Without a recognised value the usual default applies. The language switch stays available.

## Try the sample first

Open `index.html` from the extracted source, or double-click the standalone
`foliofold.html`. The eight-page *Shape Notes* zine is original geometric
artwork drawn on your device. Tap the right arrow to check all four sides of
the two-sheet booklet. Export the PDF, or switch to **Reading proof** for eight
individual pages in their natural order. No server or cloud connection.

## Print your own

1. **New** clears the sample. Drop JPG, PNG or WebP images in reading order, or use **Add**.
   Drag thumbnails to reorder. On a phone use the move buttons below the pages.
   Select a thumbnail to see its side, rotate it or remove it. You can undo page edits.
2. Set A4, Letter or A3, binding edge, margins, fit or crop, fold marks and
   optional folios. Booklet printing uses both sides, two images on each side.
   Blanks go **before the back cover** by default. Choose **At the end** if the last
   image is ordinary content. The thin gray seam is for preview only.
3. Choose **Export PDF**. Print landscape, actual size, double-sided,
   **short-edge flip**. Leave your printer's own booklet mode off. Test on a
   single sheet first. Nest the first sheet around the other sheets and fold
   down the middle. Check duplex orientation for your printer before a long run.

Keys: ← / → switch sides, R rotates the selected page, Ctrl or Cmd + Z undoes
page edits. The editor uses memory only. Export before closing.

## Limits

- Maximum 32 pages. Input limit 16 MiB and 32 million pixels per image;
  neither edge may exceed 16,384 px. Invalid batches are not partially inserted.
  Decoding large photos can still require significant browser memory.
- PDF pages use RGB JPEG, flattened onto white and resampled to at most 2,400 px
  on the long edge. Photo quality depends on the input and chosen paper size.
  The editor does not import PDFs, preserve selectable text, or handle bleed,
  color profiles, creep compensation or CMYK prepress. Output is capped at 128 MiB.
- Reader mode uses half the width of the chosen landscape sheet. It doesn't
  add blanks, fold marks, or reverse the source order.

## Planning library

Use Node 20+ for the library and tests. No runtime dependencies.

~~~js
const { impose } = require("./src/press");
console.log(impose(7).faces.map(f => f.slots));
// zero based: [ [ 6, 0 ], [ 1, null ], [ 5, 2 ], [ 3, 4 ] ]
~~~

~~~sh
npm test
node tools/inline.cjs foliofold.html
~~~

The optional `tests/browser.cjs` uses separately installed `playwright-core`.
Set `BROWSER_EXE` to a Chromium-family executable, and optionally `QA_OUT`
to a fresh directory for downloads, `STUDIO_PATH` to a local HTML build.
The test loads real files, checks rotations and movement, visits 14 viewport
widths, and verifies three downloaded PDFs with no HTTP requests.
