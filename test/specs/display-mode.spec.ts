/* global describe, it, jsPDF, comparePdf, expect */
/**
 * Standard spec tests
 *
 * We compare the exact output.
 */

describe("Core: Display modes", () => {
  beforeAll(loadGlobals);
  it("should set zoom mode to full height", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.setDisplayMode("fullheight");
    doc.text(10, 10, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-full-height.pdf", "pages");
  });

  it("should set zoom mode to full width", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.setDisplayMode("fullwidth");
    doc.text(10, 10, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-full-width.pdf", "pages");
  });

  it("should set zoom mode to full page", () => {
    const doc = new jsPDF({ orientation: "landscape", floatPrecision: 2 });
    doc.setDisplayMode("fullpage");
    doc.text(10, 10, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-full-page.pdf", "pages");
  });

  it("should set zoom mode to original", () => {
    const doc = new jsPDF({ orientation: "landscape", floatPrecision: 2 });
    doc.setDisplayMode("original");
    doc.text(10, 10, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-original.pdf", "pages");
  });

  it("should set zoom mode to 2x", () => {
    const doc = new jsPDF({ orientation: "landscape", floatPrecision: 2 });
    doc.setDisplayMode(2);
    doc.text(20, 20, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-2x.pdf", "pages");
  });

  it("should set zoom mode to 3x", () => {
    const doc = new jsPDF({ orientation: "landscape", floatPrecision: 2 });
    doc.setDisplayMode(3);
    doc.text(20, 20, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-3x.pdf", "pages");
  });

  it("should set zoom mode to 300%", () => {
    const doc = new jsPDF({ orientation: "landscape", floatPrecision: 2 });
    doc.setDisplayMode("300%");
    doc.text(20, 20, "This is a test");
    comparePdf(doc.toUint8Array(), "zoom-3x.pdf", "pages");
  });

  it("should display in continuous mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, "continuous");
    comparePdf(doc.toUint8Array(), "continuous.pdf", "pages");
  });

  it("should display in single page mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, "single");
    comparePdf(doc.toUint8Array(), "single.pdf", "pages");
  });

  it("should display in two column left mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, "twoleft");
    comparePdf(doc.toUint8Array(), "twoleft.pdf", "pages");
  });

  it("should display in two column left mode with shorter syntax", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, "two");
    comparePdf(doc.toUint8Array(), "twoleft.pdf", "pages");
  });

  it("should display in two column right mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, "tworight");
    comparePdf(doc.toUint8Array(), "tworight.pdf", "pages");
  });

  it("should use outline display mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, null, "UseOutlines");
    comparePdf(doc.toUint8Array(), "outlines.pdf", "pages");
  });

  it("should use thumbnail display mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, null, "UseThumbs");
    comparePdf(doc.toUint8Array(), "thumbs.pdf", "pages");
  });

  it("should use fullscreen display mode", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Page 1");
    doc.addPage();
    doc.text(10, 10, "Page 2");
    doc.addPage();
    doc.text(10, 10, "Page 3");
    doc.addPage();
    doc.text(10, 10, "Page 4");
    doc.setDisplayMode(null, null, "FullScreen");
    comparePdf(doc.toUint8Array(), "fullscreen.pdf", "pages");
  });

  it("should throw an error for invalid page modes", () => {
    const doc = new jsPDF({ floatPrecision: 2 });
    expect(() => {
      doc.setDisplayMode(null, null, "MadeUp");
    }).toThrow(
      new Error(
        `Page mode must be one of UseNone, UseOutlines, UseThumbs, or FullScreen. "MadeUp" is not recognized.`
      )
    );
  });
});
