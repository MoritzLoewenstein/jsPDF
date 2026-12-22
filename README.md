# @moritzloewenstein/jspdf

This ESM fork of [jsPDF](https://github.com/parallax/jsPDF) generates PDF bytes in Node 26+, modern browsers and workers. Version 5 changes the API. The unscoped `jspdf` package still refers to upstream.

```sh
npm install @moritzloewenstein/jspdf
```

## Build and try the fork

Run `npm ci` and `npm run build` in the repository. `npm start` opens the Vite example gallery. Choose a TypeScript example to see the source and download the rendered PDF. Edit its module in `examples/js` to experiment. `npm run generate-docs` generates the API reference in `docs/`.

Run `npm pack` and install the resulting `.tgz` in a consumer. For a custom build, import the features you need in your application's entry module and let Vite bundle them. No concatenation or global plugin registry is needed. PDF JavaScript and automatic printing have been removed.

For a classic browser script, load the IIFE build from your installed package:

```html
<script src="dist/jspdf.iife.min.js"></script>
```

The `dist` folder of this package contains different kinds of files:

- **jspdf.es.js** and **jspdf.es.min.js**: The same ES module for Node, browsers and workers.
- **jspdf.iife.js** and **jspdf.iife.min.js**: Classic scripts that expose `window.jspdf`.

Usually it is not necessary to specify the exact file in the import statement. Build tools or Node automatically figure
out the right file, so importing "@moritzloewenstein/jspdf" is enough.

## Usage

Then you're ready to start making your document:

```javascript
import { jsPDF } from "@moritzloewenstein/jspdf";

// Default export is a4 paper, portrait, using millimeters for units
const doc = new jsPDF();

doc.text("Hello world!", 10, 10);
const bytes = doc.toUint8Array();
```

If you want to change the paper size, orientation, or units, you can do:

```javascript
// Landscape export, 2×4 inches
const doc = new jsPDF({
  orientation: "landscape",
  unit: "in",
  format: [4, 2]
});

doc.text("Hello world!", 1, 1);
const bytes = doc.toUint8Array();
```

### Running in Node.js

The package is ESM-only. Replace `require("@moritzloewenstein/jspdf")` with an ES import, or use `await import("@moritzloewenstein/jspdf")` inside an async function.

```javascript
import { jsPDF } from "@moritzloewenstein/jspdf";
import { png } from "@moritzloewenstein/jspdf/png";
import { readFile, writeFile } from "node:fs/promises";

const doc = new jsPDF({ imageCodecs: [png] }); // npm install fast-png fflate
doc.text("Hello world!", 10, 10);
doc.addImage(await readFile("logo.png"), { x: 10, y: 20, width: 30, height: 30 });
await writeFile("a4.pdf", doc.toUint8Array());
```

### Browser script tags

The script adds one global, `window.jspdf`. It contains the `jsPDF` constructor, its `default` alias,
`GState`, `ShadingPattern`, `TilingPattern`, and the `AcroForm` namespace and form helpers.

```js
const { jsPDF } = window.jspdf;

const doc = new jsPDF();
doc.text("Hello world!", 10, 10);
const link = document.createElement("a");
link.download = "a4.pdf";
link.href = URL.createObjectURL(new Blob([doc.toUint8Array()], { type: "application/pdf" }));
link.click();
setTimeout(() => URL.revokeObjectURL(link.href), 60000);
```

## Security

We strongly advise you to sanitize user input before passing it to jsPDF!

For reporting security vulnerabilities, please see [SECURITY.md](https://github.com/MoritzLoewenstein/jsPDF/blob/master/SECURITY.md).

### Migrating file access

Legacy PDF encryption has been removed. Passing an `encryption` option throws rather than silently creating an unprotected document.

`doc.toUint8Array()` is the only PDF serialization API. It returns fresh bytes synchronously and throws on failure.
Replace `save()` and `output()` with application code. Use `bytes.buffer` for an ArrayBuffer,
`new Blob([bytes], { type: "application/pdf" })` for a Blob, or `bytes.toBase64()` for Base64.

Replace `loadFile()`, `loadImageFile()` and `allowFsRead` with application code that validates paths or URLs
before reading them. Use `readFile` in Node or `new Uint8Array(await response.arrayBuffer())` after a successful
`fetch`. Pass image bytes directly to `addImage` or `getImageProperties`. These methods no longer fetch URLs.
BMP, WebP and GIF inputs are embedded without JPEG re-encoding. GIF uses the first frame.
JPEG streams are preserved; WebP and BMP use RGB pixels and a separate mask when needed.
`getImageProperties()` and `processPNG()` return `Uint8Array` values for `data` and any `sMask`.
Use these bytes directly, without a binary-string conversion.
For original image fidelity, prefer the encoded bytes over a decoded DOM image, which is redrawn on a canvas
and requires same-origin or CORS permission.

Pass TrueType bytes directly to `doc.addFont(bytes, { family, style })`. The virtual file system has been removed.
For legacy Base64 data use `Uint8Array.fromBase64(data)` before calling `addFont`.

### Optional codecs and compression

The core of `@moritzloewenstein/jspdf` has no runtime dependencies. It supports text, fonts, drawing, JPEG and raw RGBA in Node, browsers and workers. Install only the peers you use:

| Import | Install |
| --- | --- |
| `png` from `@moritzloewenstein/jspdf/png` | `fast-png fflate` |
| `gif` from `@moritzloewenstein/jspdf/gif` | `modern-gif` |
| `bmp` from `@moritzloewenstein/jspdf/bmp` | `@stacksjs/ts-bmp` |
| `webp` from `@moritzloewenstein/jspdf/webp` | `@nktkas/webp @stacksjs/ts-webp` |
| `flate` from `@moritzloewenstein/jspdf/compression` | `fflate` |

```js
import { jsPDF } from "@moritzloewenstein/jspdf";
import { png } from "@moritzloewenstein/jspdf/png";
import { flate } from "@moritzloewenstein/jspdf/compression";

const doc = new jsPDF({ imageCodecs: [png], compression: flate, compress: true });
```

`compression` supplies the encoder for PDF streams and non-PNG pixels. `compress: true` enables it for the document. PNG has its own encoder. To enable all codecs, install every peer in the table and import `jsPDF` from `@moritzloewenstein/jspdf/full`. Browser script tags already include them.

Forms, tables and canvas emulation are opt-in, with no extra peers. Use `withForms(doc)` from `@moritzloewenstein/jspdf/forms`, `withTables(doc)` from `@moritzloewenstein/jspdf/tables`, or `withCanvas(doc)` from `@moritzloewenstein/jspdf/canvas`. Each returns the same document with the additional methods. `@moritzloewenstein/jspdf/full` and the classic script include all three. `getTextDimensions` stays in core.

### Optional browser features

For a 2D canvas, pass `context.getImageData(0, 0, canvas.width, canvas.height)` directly to `doc.addImage`.
Decode DOM images in the application or supply the original encoded bytes.

HTML layout belongs in the calling application.
The browser SVG module draws paths, text, clips, gradients and tiling patterns directly into the PDF. It needs no additional package. Placement and dimensions use document units.

**Upgrading from 5.0.x:** Version 5.1.0 replaces `addSvgAsImage` with `addSvg`. Update the named import and call, and remove the bitmap options `alias`, `compression` and `rotation`. For rotation, use an SVG `transform` on a group. You can remove `canvg` if you only used it for this adapter.

```js
import { jsPDF } from "@moritzloewenstein/jspdf";
import { addSvg } from "@moritzloewenstein/jspdf/svg";

const doc = new jsPDF();
await addSvg(doc, '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg>', {
  x: 10, y: 50, width: 20, height: 20
});
const bytes = doc.toUint8Array();
```

Await each draw before writing to the same document. Use self-contained SVG with inline styles. External images and stylesheets are ignored. Embedded bitmap data needs the corresponding document codec. Filters and masks are unsupported, and varying gradient stop opacity is approximated by its mean.

The SVG entry point bundles `@moritzloewenstein/svg2pdf`, an MIT fork of [svg2pdf.js 2.10.0](https://github.com/yWorks/svg2pdf.js/tree/v2.10.0). It uses the supplied document's graphics resources and never loads a second jsPDF runtime. See `dist/jspdf.svg.LICENSE.txt` for notices.

### Runtime requirements

Use Node.js 26+ or a browser with native `Uint8Array.fromBase64()` and `Uint8Array.prototype.toBase64()`
(Chrome or Edge 140+, Firefox 133+, Safari or iOS 18.2+). jsPDF targets ES2022 and ships no polyfills.
Pass image bytes directly and use `doc.toUint8Array()` to avoid Base64 conversion.
In a worker, send the bytes to the main thread for download. SVG rendering requires a browser DOM.

### Measuring text

Use `doc.getTextWidth(text, { exact: true })` when placing adjacent runs of standard WinAnsi text.
This uses the unrounded advances painted by PDF text operators, without kerning. The default measurement
keeps historical line breaks. `getStringUnitWidth` accepts the same option for widths in em units.

## Use of Unicode Characters / UTF-8:

The 14 standard fonts in PDF are limited to the ASCII-codepage. If you want to use UTF-8 you have to integrate a
custom font, which provides the needed glyphs. jsPDF supports .ttf-files. So if you want to have for example
Chinese text in your pdf, your font has to have the necessary Chinese glyphs. So, check if your font supports
the wanted glyphs or else it will show garbled characters instead of the right text.

Register a TrueType font directly from a `Uint8Array` (including a Node `Buffer`):

```js
const doc = new jsPDF();

const response = await fetch("MyFont.ttf");
if (!response.ok) throw new Error(`Font request failed: ${response.status}`);
const myFont = new Uint8Array(await response.arrayBuffer());

doc.addFont(myFont, { family: "MyFont" });
doc.setFont("MyFont");
```

## Advanced Functionality

Since the merge with the [yWorks fork](https://github.com/yWorks/jsPDF) there are a lot of new features. However, some
of them are API breaking, which is why there is an API-switch between two API modes:

- In "compat" API mode, jsPDF uses the original top-left coordinate system.
  However, some advanced features like transformation matrices and patterns won't work. This is the default mode.
- In "advanced" API mode, jsPDF has the API you're used from the yWorks-fork version. This means the availability of
  all advanced features like patterns, FormObjects, and transformation matrices.

You can switch between the two modes by calling

```javascript
doc.advancedAPI(doc => {
  // your code
});
// or
doc.compatAPI(doc => {
  // your code
});
```

JsPDF will automatically switch back to the original API mode after the callback has run.

## Support

Please check if your question is already handled at Stackoverflow <https://stackoverflow.com/questions/tagged/jspdf>.
Feel free to ask a question there with the tag `jspdf`.

Feature requests, bug reports, etc. are very welcome as issues. Note that bug reports should follow these guidelines:

- A bug should be reported as an [mcve](https://stackoverflow.com/help/mcve)
- Make sure code is properly indented and [formatted](https://help.github.com/articles/basic-writing-and-formatting-syntax/#quoting-code) (Use ``` around code blocks)
- Provide a runnable example.
- Try to make sure and show in your issue that the issue is actually related to jspdf and not your framework of choice.

## Contributing

jsPDF cannot live without help from the community! If you think a feature is missing or you found a bug, please consider
if you can spare one or two hours and prepare a pull request. If you're simply interested in this project and want to
help, have a look at the open issues, especially those labeled with "bug".

You can find information about building and testing jsPDF in the
[contribution guide](https://github.com/MoritzLoewenstein/jsPDF/blob/master/CONTRIBUTING.md#pull-requests)

## Credits

- Big thanks to Daniel Dotsenko from [Willow Systems Corporation](https://github.com/willowsystems) for making huge contributions to the codebase.
- Thanks to Ajaxian.com for [featuring us back in 2009](http://web.archive.org/web/20111011192314/http://ajaxian.com/archives/dynamically-generic-pdfs-with-javascript). (Internet Archive Wayback Machine reference)
- Our special thanks to GH Lee ([sphilee](https://github.com/sphilee)) for programming the ttf-file-support and providing a large and long sought after feature
- Everyone else that's contributed patches or bug reports. You rock.

## License (MIT)

Copyright
(c) 2010-2025 James Hall, https://github.com/MrRio/jsPDF
(c) 2015-2025 yWorks GmbH, https://www.yworks.com/

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
