# jsPDF

[![Continous Integration](https://github.com/MrRio/jsPDF/actions/workflows/continuous-integration.yml/badge.svg)](https://github.com/MrRio/jsPDF/actions/workflows/continuous-integration.yml?query=branch%3Amaster)
[![GitHub license](https://img.shields.io/github/license/MrRio/jsPDF.svg)](https://github.com/MrRio/jsPDF/blob/master/LICENSE)
[![Gitpod ready-to-code](https://img.shields.io/badge/Gitpod-ready--to--code-blue?logo=gitpod)](https://gitpod.io/from-referrer/)

**A library to generate PDFs in JavaScript.**

You can [catch me on twitter](http://twitter.com/MrRio): [@MrRio](http://twitter.com/MrRio) or head over to [my company's website](http://parall.ax) for consultancy.

jsPDF is now co-maintained by [yWorks - the diagramming experts](https://www.yworks.com/).

## [Live Demo](https://parallax.github.io/jsPDF/) | [Documentation](https://parallax.github.io/jsPDF/docs/)

## Install

Recommended: get jsPDF from npm:

```sh
npm install jspdf --save
# or
yarn add jspdf
```

For a classic browser script, load the IIFE build from your installed package:

```html
<script src="dist/jspdf.iife.min.js"></script>
```

The `dist` folder of this package contains different kinds of files:

- **jspdf.es.js** and **jspdf.es.min.js**: The same ES module for Node, browsers and workers.
- **jspdf.iife.js** and **jspdf.iife.min.js**: Classic scripts that expose `window.jspdf`.

Usually it is not necessary to specify the exact file in the import statement. Build tools or Node automatically figure
out the right file, so importing "jspdf" is enough.

## Usage

Then you're ready to start making your document:

```javascript
import { jsPDF } from "jspdf";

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

The package is ESM-only. Replace `require("jspdf")` with an ES import, or use `await import("jspdf")` inside an async function.

```javascript
import { jsPDF } from "jspdf";
import { readFile, writeFile } from "node:fs/promises";

const doc = new jsPDF();
doc.text("Hello world!", 10, 10);
doc.addImage(await readFile("logo.png"), "PNG", 10, 20, 30, 30);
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

For reporting security vulnerabilities, please see [SECURITY.md](https://github.com/parallax/jsPDF/blob/master/SECURITY.md).

### Migrating file access

`doc.toUint8Array()` synchronously returns a fresh copy of the PDF bytes. It replaces `save()` and
`output("save")`. The application decides whether to write, download, upload or transfer the bytes.
After `html()` finishes, call `toUint8Array()` on the document in its callback instead of using `worker.save()`.

Replace `loadFile()`, `loadImageFile()` and `allowFsRead` with application code that validates paths or URLs
before reading them. Use `readFile` in Node or `new Uint8Array(await response.arrayBuffer())` after a successful
`fetch`. Pass image bytes directly to `addImage` or `getImageProperties`. These methods no longer fetch URLs.
For original image fidelity, prefer the encoded bytes over a decoded DOM image, which is redrawn on a canvas
and requires same-origin or CORS permission. HTML and SVG rendering can still load external resources.

Register font bytes in the document’s virtual file system (VFS) before `addFont`. For `html(markup, { fontFaces })`
use each TrueType source’s `url` as its VFS key before rendering. Binary strings and base64 still work.

### Optional dependencies

`html()` uses `html2canvas` and also `dompurify` for HTML strings. `addSvgAsImage()` uses `canvg`.
jsPDF checks for `window.html2canvas`, `window.DOMPurify` and `window.canvg` before importing the
corresponding package dynamically. The browser script does not install those globals. If you use these
features without a bundler, supply the globals or an import map for the packages.

jsPDF ships TypeScript declarations. Bundlers such as Vite and Webpack can split dynamic imports into
separate chunks. Webpack is not required to build or use jsPDF.

You can add jsPDF to your meteor-project as follows:

```
meteor add jspdf:core
```

### Runtime requirements

jsPDF targets ES2022 and uses native APIs including `atob`, `btoa` and typed arrays. Blob output
requires `Blob`, and object URLs require `URL.createObjectURL`. In a worker, use `doc.output("arraybuffer")`
and send the result to the main thread for download. HTML rendering, SVG rasterization and opening
viewer windows require a browser DOM.

### Measuring text

Use `doc.getTextWidth(text, { exact: true })` when placing adjacent runs of standard WinAnsi text.
This uses the unrounded advances painted by PDF text operators, without kerning. The default measurement
keeps historical line breaks. `getStringUnitWidth` accepts the same option for widths in em units.

## Use of Unicode Characters / UTF-8:

The 14 standard fonts in PDF are limited to the ASCII-codepage. If you want to use UTF-8 you have to integrate a
custom font, which provides the needed glyphs. jsPDF supports .ttf-files. So if you want to have for example
Chinese text in your pdf, your font has to have the necessary Chinese glyphs. So, check if your font supports
the wanted glyphs or else it will show garbled characters instead of the right text.

To add the font to jsPDF use our fontconverter in
[/fontconverter/fontconverter.html](https://parallax.github.io/jsPDF/fontconverter/fontconverter.html).
The fontconverter will create a js-file with the content of the provided ttf-file as base64 encoded string
and additional code for jsPDF. You just have to add this generated js-File to your project.
You are then ready to go to use setFont-method in your code and write your UTF-8 encoded text.

Alternatively, register TrueType bytes directly:

```js
const doc = new jsPDF();

const response = await fetch("MyFont.ttf");
if (!response.ok) throw new Error(`Font request failed: ${response.status}`);
const myFont = new Uint8Array(await response.arrayBuffer());

// add the font to jsPDF
doc.addFileToVFS("MyFont.ttf", myFont);
doc.addFont("MyFont.ttf", "MyFont", "normal");
doc.setFont("MyFont");
```

## Advanced Functionality

Since the merge with the [yWorks fork](https://github.com/yWorks/jsPDF) there are a lot of new features. However, some
of them are API breaking, which is why there is an API-switch between two API modes:

- In "compat" API mode, jsPDF has the same API as MrRio's original version, which means full compatibility with plugins.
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
[contribution guide](https://github.com/MrRio/jsPDF/blob/master/CONTRIBUTING.md#pull-requests)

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
