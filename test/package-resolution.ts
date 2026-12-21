import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import pkg from "jspdf/package.json" with { type: "json" };

// Even Base64 input and output must work without the legacy globals.
Reflect.deleteProperty(globalThis, "atob");
Reflect.deleteProperty(globalThis, "btoa");
const { default: PDF, jsPDF } = await import("jspdf");
const doc = new PDF().text("No Base64 needed", 10, 10);
assert.match(Buffer.from(doc.toUint8Array()).toString("latin1"), /^%PDF-/);
assert.throws(() => doc.output("dataurlnewwindow"), /browser-environment/);

assert.equal(PDF, jsPDF);
assert.throws(() => createRequire(import.meta.url)("jspdf"), {
  code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
});
assert.equal(jsPDF.version, pkg.version);
const png = readFileSync(
  new URL("reference/images/3channels-8bit.png", import.meta.url),
);
const foreign = runInNewContext(
  "new Uint8Array([9, ...png, 8]).subarray(1, -1)",
  { png },
);
assert.equal(new PDF().getImageProperties(foreign).fileType, "PNG");
assert.match(
  new PDF().addImage(foreign, 0, 0, 1, 1).output(),
  /\/Subtype \/Image/,
);
const font = readFileSync(new URL("reference/PTSans.ttf", import.meta.url));
const fontDoc = new PDF();
fontDoc.addFont(
  runInNewContext("new Uint8Array(font)", { font }),
  "PTSans",
  "normal",
);
assert.deepEqual(fontDoc.getFontList().PTSans, ["normal"]);
const base64 = png.toString("base64");
doc.addImage(base64, "PNG", 0, 0, 20, 20);
doc.addImage(
  `data:image/png;base64,${encodeURIComponent(base64)}`,
  "PNG",
  20,
  0,
  20,
  20,
);
assert.equal(doc.output().match(/\/Subtype \/Image/g)?.length, 1);
assert.equal(
  doc.output("dataurlstring").split(",")[1],
  Buffer.from(doc.toUint8Array()).toString("base64"),
);
assert.match(
  new PDF().addImage(png, "PNG", 0, 0, 20, 20).output(),
  /\/Subtype \/Image/,
);
for (const format of ["es", "iife"]) {
  for (const suffix of ["", ".min"]) {
    const path = new URL(
      import.meta.resolve(`jspdf/dist/jspdf.${format}${suffix}.js`),
    );
    const bundle = readFileSync(path, "utf8");
    assert.match(bundle, /Copyright 2011-2017 Dominik Homberger/);
    // Bundlers must be able to resolve core without the optional peers installed.
    assert.doesNotMatch(bundle, /["'](?:canvg|dompurify|html2canvas)["']/);
  }
}
