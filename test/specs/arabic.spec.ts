/* global describe, it, loadBytes, jsPDF, comparePdf */

describe("Module: Unicode: Arabic", function() {
  //https://fonts.google.com/specimen/Amiri?selection.family=Amiri
  let AmiriRegular;
  beforeAll(async () => {
    await loadGlobals();
    AmiriRegular = loadBytes("reference/Amiri-Regular.ttf");
  });

  it("simple pdf with arabic text", function() {
    const doc = new jsPDF({
      filters: ["ASCIIHexEncode"],
      putOnlyUsedFonts: true
    });

    doc.addFont(AmiriRegular, "Amiri", "normal");

    doc.setFont("Amiri"); // set font
    doc.setFontSize(50);

    var arabicText = "إذا لم تستح فاصنع ما شئت";

    doc.text(arabicText, 10, 60);

    comparePdf(doc.toUint8Array(), "arabic.pdf", "unicode");
  });

  it("simple pdf with arabic text, right aligned", function() {
    const doc = new jsPDF({
      filters: ["ASCIIHexEncode"],
      putOnlyUsedFonts: true
    });

    doc.addFont(AmiriRegular, "Amiri", "normal");

    doc.setFont("Amiri"); // set font
    doc.setFontSize(10);

    doc.text(
      ["إذا لم تستح فاصنع ما شئت", "إذا لم تستح", "فاصنع ما شئت"],
      200,
      10,
      { align: "right" }
    );

    comparePdf(doc.toUint8Array(), "arabic-3lines-right.pdf", "unicode");
  });
});
