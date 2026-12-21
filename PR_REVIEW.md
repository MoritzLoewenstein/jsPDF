# jsPDF integration review, 2026-12-21

The fork had no open pull requests. Of 30 open [parallax/jsPDF PRs](https://github.com/parallax/jsPDF/pulls), 20 contributed changes, nine dependency proposals were superseded and one demo was deferred. These are local dispositions. No GitHub PR was merged or closed.

## Changes included

The commits retain the original authors. Where two patches fix the same issue, the second contributes its independent regression case.

| PR | Author | Benefit and disposition |
| --- | --- | --- |
| [4060](https://github.com/parallax/jsPDF/pull/4060) | maan129 | Applied Arabic joining and tests. Marks remain transparent to joining; punctuation and digits break it. |
| [4058](https://github.com/parallax/jsPDF/pull/4058) | ahmed-i-badawi | Applied text auto-paging fix. Lines at page boundaries no longer disappear. |
| [4057](https://github.com/parallax/jsPDF/pull/4057) | starkbbk | Applied requested-size wrapping in `getTextDimensions` so measurement need not change the active font size. |
| [4056](https://github.com/parallax/jsPDF/pull/4056) | PriyanujBora | Applied rotated and multiline alignment after the spacing correction so offsets follow the text direction. |
| [4055](https://github.com/parallax/jsPDF/pull/4055) | Malmeu | Adapted with co-author credit. fast-png 8 drops pako. Bundle the decoder in the browser script and leave it external for ESM. |
| [4052](https://github.com/parallax/jsPDF/pull/4052) | JayPokale | Applied comment corrections. No runtime change. |
| [4047](https://github.com/parallax/jsPDF/pull/4047) | zenidith | Applied full-view hashing so images differing in their second half no longer reuse the wrong resource. |
| [4045](https://github.com/parallax/jsPDF/pull/4045) | yucheng-du | Applied GIF transparency preservation instead of painting transparent pixels as opaque. |
| [4044](https://github.com/parallax/jsPDF/pull/4044) | yucheng-du | Applied spacing in document units between glyphs, excluding the trailing gap from alignment. |
| [4042](https://github.com/parallax/jsPDF/pull/4042) | goranai | Applied `rect()` subpath closure for canvas-compatible joins and subsequent paths. Refreshed affected Chromium references. |
| [4041](https://github.com/parallax/jsPDF/pull/4041) | Anshmittal86 | Applied gray and RGB PNG tRNS color keys. These images retain their masks instead of taking the opaque fast path. |
| [4036](https://github.com/parallax/jsPDF/pull/4036) | mohammadjavdani-dev | Kept the real RGB JPEG regression. The parser change duplicates 4035. |
| [4035](https://github.com/parallax/jsPDF/pull/4035) | junkerderprovinz | Applied DHT skipping. A Huffman table before the frame no longer supplies bogus dimensions. |
| [4034](https://github.com/parallax/jsPDF/pull/4034) | rootsbymenda | Applied visual RTL ordering in Context2D, including Hebrew drawn through HTML. |
| [4029](https://github.com/parallax/jsPDF/pull/4029) | artursapek | Applied embedded TrueType dictionary corrections, including distinct PostScript subset names and scaled font metrics. This changes names visible to PDF readers. |
| [4026](https://github.com/parallax/jsPDF/pull/4026) | fstandhartinger | Applied removal of broken README artwork and badges. |
| [4025](https://github.com/parallax/jsPDF/pull/4025) | MaciejZet | Applied JPEG EXIF placement, sizing and advanced-mode follow-up. Consumers must avoid applying the orientation twice. |
| [4023](https://github.com/parallax/jsPDF/pull/4023) | cipherprofessor | Retained the WebP decoder license. Package tests check the notice in all six library bundles. |
| [4021](https://github.com/parallax/jsPDF/pull/4021) | belomaxorka | Applied document isolation fixes so shared APIs no longer retain prior document instances. |
| [4011](https://github.com/parallax/jsPDF/pull/4011) | cycsmail | Applied Context2D clip rule support so even-odd paths preserve holes. |

## Proposals superseded or deferred

| PR | Benefit and disposition |
| --- | --- |
| [4059](https://github.com/parallax/jsPDF/pull/4059) | Update the example dev server. Vite 8 supersedes the Vite 6 patch. |
| [4054](https://github.com/parallax/jsPDF/pull/4054) | Update minification. The Rollup plugin and Vite resolve Terser 5.51.4. |
| [4051](https://github.com/parallax/jsPDF/pull/4051) | Remove vulnerable process tooling. Neither yarpm nor cross-spawn remains in the root dependency tree. |
| [4050](https://github.com/parallax/jsPDF/pull/4050) | Update HTML sanitization. DOMPurify 3.5.2 supersedes 3.5.0. |
| [4049](https://github.com/parallax/jsPDF/pull/4049) | Update the example sanitizer. The example links the local package, using the same 3.5.2 dependency. |
| [4048](https://github.com/parallax/jsPDF/pull/4048) | NginxL's pattern example improves discoverability. Deferred because it adds a demo menu entry rather than fixing library behavior. Pattern regressions run independently. |
| [4032](https://github.com/parallax/jsPDF/pull/4032) | Update documentation parsing. JSDoc 4.0.5 resolves markdown-it 14.3.4. |
| [4031](https://github.com/parallax/jsPDF/pull/4031) | Remove affected brace expansion. The new root toolchain has no brace-expansion dependency. |
| [4030](https://github.com/parallax/jsPDF/pull/4030) | KunalBurangi's security refresh targeted vulnerable dependencies. Replaced obsolete tools and refreshed direct dependencies instead of forcing transitive overrides. Both npm audits report zero vulnerabilities. |
| [4027](https://github.com/parallax/jsPDF/pull/4027) | Update server logging. The test tooling no longer installs Morgan. |

## Adopting the build in pdf-lib

The audit used pdf-lib `c4352ddde8a94a295fb87aaaf0e970a24ec89bdf` plus the source thread's working changes. The unmodified integration passed 114 of 115 selected tests. Its four-face test expected family aliases instead of the PostScript names required by 4029. A scratch migration passed all 115, including the dense background test, after updating that expectation and using the native paths below.

- In `Renderer`, call `addImage` directly with the target box, alias and `FAST`. Remove the PNG override, EXIF and tile reflections, and filter restoration. Keep intrinsic dimension handling and the phase cache. Tiles use bottom-left coordinates.
- In `Navigation`, pass the target's top offset directly. The destination media box now determines the PDF coordinate.
- In `Text` and `Delta`, request `{ exact: true }` for painted WinAnsi advances. Keep font selection, typographic edges and line-breaking policy in pdf-lib. The default widths preserve existing layouts.
- The language plugin accepts subtags on recognized base languages. The declarations cover array and numeric text measurement, construction of `doc.GState`, and PNG plugin calls.

Grid and section placement, pagination, hyphenation, clipping policy and repeated-background phase selection belong to the layout engine. These changes do not add variable-font instancing, supplementary-plane shaping or a DOM-free vector SVG renderer.
