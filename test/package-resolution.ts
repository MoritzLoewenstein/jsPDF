import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pkg from "jspdf/package.json" with { type: "json" };

// Importing the package and writing bytes must not require Base64 globals.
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
assert.match(
  new PDF().addImage(png, "PNG", 0, 0, 20, 20).output(),
  /\/Subtype \/Image/,
);
for (const format of ["es", "iife"]) {
  for (const suffix of ["", ".min"]) {
    const path = new URL(
      import.meta.resolve(`jspdf/dist/jspdf.${format}${suffix}.js`),
    );
    assert.match(
      readFileSync(path, "utf8"),
      /Copyright 2011-2017 Dominik Homberger/,
    );
  }
}
