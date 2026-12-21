import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import PDF, { jsPDF } from "jspdf";
import pkg from "jspdf/package.json" with { type: "json" };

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
for (const format of ["node", "es", "iife"]) {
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
