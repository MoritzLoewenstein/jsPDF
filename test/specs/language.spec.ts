/* global describe, it, jsPDF, comparePdf */
/**
 * Standard spec tests
 */

describe("Module: SetLanguage", () => {
  beforeAll(loadGlobals);
  it("accepts script and region tags without admitting PDF syntax", () => {
    const doc = new jsPDF();
    doc.setLanguage("zh-Hant-TW").setLanguage("en-) /Other (x");
    expect(pdfString(doc.toUint8Array())).toContain("/Lang (zh-Hant-TW)");
  });

  it("set english (US)", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.setLanguage("en-US");

    comparePdf(doc.toUint8Array(), "enUS.pdf", "setlanguage");
  });

  it("refuse non-existing-language", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.setLanguage("zz");

    comparePdf(doc.toUint8Array(), "blank.pdf", "text");
  });
});
