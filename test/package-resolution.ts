import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import pkg from "@moritzloewenstein/jspdf/package.json" with { type: "json" };

// Even Base64 input must work without the legacy globals.
Reflect.deleteProperty(globalThis, "atob");
Reflect.deleteProperty(globalThis, "btoa");
const { default: PDF, jsPDF } = await import("@moritzloewenstein/jspdf");
const plain = new PDF().text("No Base64 needed", 10, 10);
assert.match(Buffer.from(plain.toUint8Array()).toString("latin1"), /^%PDF-/);
assert.equal("output" in plain, false);
assert.equal(typeof plain.getTextDimensions("Text").w, "number");
const { withForms, AcroFormTextField } = await import("@moritzloewenstein/jspdf/forms");
const { withTables } = await import("@moritzloewenstein/jspdf/tables");
const { withCanvas } = await import("@moritzloewenstein/jspdf/canvas");
const extended = withCanvas(withTables(withForms(new PDF())));
assert.equal(typeof extended.table, "function");
assert.equal(extended.canvas.getContext("2d"), extended.context2d);
assert.equal(withCanvas(extended).context2d, extended.context2d);
const field = new AcroFormTextField();
field.Rect = [10, 10, 40, 10];
extended.addField(field);
assert.match(
  Buffer.from(extended.toUint8Array()).toString("latin1"),
  /\/AcroForm /,
);
for (const feature of ["addField", "canvas", "context2d", "table"]) {
  assert.equal(feature in plain, false);
  assert.equal(feature in new PDF(), false);
}

assert.equal(PDF, jsPDF);
assert.throws(() => createRequire(import.meta.url)("@moritzloewenstein/jspdf"), {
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
const { png: codec } = await import("@moritzloewenstein/jspdf/png");
const { flate } = await import("@moritzloewenstein/jspdf/compression");
const options = { imageCodecs: [codec] };
const doc = new PDF(options);
assert.throws(() => plain.getImageProperties(png), /PNG/);
assert.throws(
  () => new PDF({ compress: true }).toUint8Array(),
  /jspdf\/compression/,
);
assert.match(
  Buffer.from(
    new PDF({ compression: flate, compress: true }).toUint8Array(),
  ).toString("latin1"),
  /FlateDecode/,
);
assert.equal(new PDF().processPNG, undefined);
assert.equal(doc.getImageProperties(foreign).fileType, "PNG");
assert.match(
  Buffer.from(
    new PDF(options)
      .addImage(foreign, { x: 0, y: 0, width: 1, height: 1 })
      .toUint8Array(),
  ).toString("latin1"),
  /\/Subtype \/Image/,
);
const font = readFileSync(new URL("reference/PTSans.ttf", import.meta.url));
const fontDoc = new PDF();
fontDoc.addFont(runInNewContext("new Uint8Array(font)", { font }), {
  family: "PTSans",
  style: "normal",
});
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
assert.equal(
  Buffer.from(doc.toUint8Array())
    .toString("latin1")
    .match(/\/Subtype \/Image/g)?.length,
  1,
);
assert.match(
  Buffer.from(
    new PDF(options).addImage(png, "PNG", 0, 0, 20, 20).toUint8Array(),
  ).toString("latin1"),
  /\/Subtype \/Image/,
);
for (const format of ["es", "iife"]) {
  for (const suffix of ["", ".min"]) {
    const path = new URL(
      import.meta.resolve(`@moritzloewenstein/jspdf/dist/jspdf.${format}${suffix}.js`),
    );
    const bundle = readFileSync(path, "utf8");
    assert.match(bundle, /Copyright .*James Hall/);
    // Bundlers must be able to resolve core without the optional peers installed.
    assert.doesNotMatch(bundle, /["'](?:canvg|dompurify|html2canvas)["']/);
  }
}
