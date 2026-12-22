/* global describe, it, jsPDF, comparePdf, expect */
/**
 * Standard spec tests
 */

describe("Module: Autoprint", () => {
  beforeAll(loadGlobals);
  it("should generate an autoprinting document with non-conform variant ", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.autoPrint();
    comparePdf(doc.toUint8Array(), "autoprint-nc.pdf", "autoprint");
  });
  it("should generate an autoprinting document with javascript variant", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.autoPrint({ variant: "javascript" });
    comparePdf(doc.toUint8Array(), "autoprint-js.pdf", "autoprint");
  });
});
