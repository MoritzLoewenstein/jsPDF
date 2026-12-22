/* global describe, it, jsPDF, comparePdf, loadBytes */
/**
 * Standard spec tests
 */

describe("Module: putTotalPages", () => {
  beforeAll(loadGlobals);
  it("standardfont", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    const totalPagesExp = "{totalPages}";

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }
    comparePdf(doc.toUint8Array(), "standardfont.pdf", "putTotalPages");
  });

  it("customfont", () => {
    var PTSans = loadBytes("reference/PTSans.ttf");
    var doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });
    var totalPagesExp = "{totalPages}";

    doc.addFont(PTSans, "PTSans", "normal");

    doc.setFont("PTSans");

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }

    comparePdf(doc.toUint8Array(), "customfont.pdf", "putTotalPages");
  });

  it("customfont with encoding without passing fontWeight", () => {
    var PTSans = loadBytes("reference/PTSans.ttf");
    var doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });
    var totalPagesExp = "{totalPages}";

    doc.addFont(PTSans, "PTSans", "normal", "Identity-H");

    doc.setFont("PTSans");

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }

    comparePdf(doc.toUint8Array(), "customfont.pdf", "putTotalPages");
  });

  it("customfont check without passing fontweight in setfont", () => {
    var PTSans = loadBytes("reference/PTSans.ttf");
    var doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });
    var totalPagesExp = "{totalPages}";

    doc.addFont(PTSans, "PTSans", "normal");

    doc.setFont("PTSans", "normal");

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }
    comparePdf(doc.toUint8Array(), "customfont.pdf", "putTotalPages");
  });

  it("customfont with fontweight", () => {
    var PTSans = loadBytes("reference/PTSans.ttf");
    var doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });
    var totalPagesExp = "{totalPages}";

    doc.addFont(PTSans, "PTSans", "normal", 200, "Identity-H");

    doc.setFont("PTSans", "normal", 200);

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }
    comparePdf(doc.toUint8Array(), "customfont.pdf", "putTotalPages");
  });

  it("customfont with samevalue in fontweight and fontstyle ", () => {
    var PTSans = loadBytes("reference/PTSans.ttf");
    var doc = new jsPDF({ filters: ["ASCIIHexEncode"], floatPrecision: 2 });
    var totalPagesExp = "{totalPages}";

    doc.addFont(PTSans, "PTSans", "normal", "normal", "Identity-H");

    doc.setFont("PTSans", "normal", "normal");

    doc.text(10, 10, "Page 1 of {totalPages}");
    doc.addPage();

    doc.text(10, 10, "Page 2 of {totalPages}");

    if (typeof doc.putTotalPages === "function") {
      doc.putTotalPages(totalPagesExp);
    }
    comparePdf(doc.toUint8Array(), "customfont.pdf", "putTotalPages");
  });
});
