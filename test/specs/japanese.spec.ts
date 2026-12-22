/* global describe, it, jsPDF,loadBytes, comparePdf */

describe("Module: Unicode: Japanese", function() {
  beforeAll(loadGlobals);
  it("Unicode: Japanese - Kana", function() {
    //https://www.freejapanesefont.com/mouhitsu-bold-font-download/

    var MouhitsuBold = loadBytes("reference/MouhitsuBold.ttf");

    const doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });

    doc.addFont(MouhitsuBold, "Mouhitsu", "bold");

    doc.setFont("Mouhitsu", "bold"); // set font
    doc.setFontSize(20);

    doc.text("なに", 20, 20);

    comparePdf(doc.toUint8Array(), "japanese-kana-nani.pdf", "unicode");
  });
});
