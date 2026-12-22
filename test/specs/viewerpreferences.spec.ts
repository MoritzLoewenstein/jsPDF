/* global describe, it, expect, jsPDF, comparePdf */
/**
 * Standard spec tests
 *
 * We compare the exact output.
 */
describe("Module: ViewerPreferences", () => {
  beforeAll(loadGlobals);
  it("HideToolbar", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ HideToolbar: true });

    comparePdf(doc.toUint8Array(), "HideToolbar.pdf", "viewerpreferences");
  });
  it("HideMenubar", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ HideMenubar: true });

    comparePdf(doc.toUint8Array(), "HideMenubar.pdf", "viewerpreferences");
  });
  it("HideWindowUI", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ HideWindowUI: true });

    comparePdf(doc.toUint8Array(), "HideWindowUI.pdf", "viewerpreferences");
  });
  it("FitWindow", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ FitWindow: true });

    comparePdf(doc.toUint8Array(), "FitWindow.pdf", "viewerpreferences");
  });
  it("check if reset works var. 1", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ HideWindowUI: true });
    doc.viewerPreferences("reset");
    doc.viewerPreferences({ FitWindow: true });

    comparePdf(doc.toUint8Array(), "FitWindow.pdf", "viewerpreferences");
  });
  it("check if reset works var. 2", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ HideWindowUI: true });
    doc.viewerPreferences({ FitWindow: true }, true);

    comparePdf(doc.toUint8Array(), "FitWindow.pdf", "viewerpreferences");
  });
  it("ViewArea MediaBox", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "This is a test");
    doc.viewerPreferences({ ViewArea: "MediaBox" });

    comparePdf(doc.toUint8Array(), "ViewAreaMediaBox.pdf", "viewerpreferences");
  });
  it("PrintPageRange", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print Not This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.addPage();
    doc.text(10, 10, "Print This Page");
    doc.viewerPreferences({
      PrintPageRange: [
        [1, 3],
        [5, 9]
      ]
    });

    comparePdf(doc.toUint8Array(), "PrintPageRange.pdf", "viewerpreferences");
  });
  it("ViewArea NumCopies", () => {
    const doc = jsPDF({ floatPrecision: 2 });
    doc.viewerPreferences({ NumCopies: 10 });

    comparePdf(doc.toUint8Array(), "NumCopies.pdf", "viewerpreferences");
  });
});
