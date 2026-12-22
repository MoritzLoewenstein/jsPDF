import { addSvg } from "@moritzloewenstein/jspdf/svg";

describe("Module: svg", function () {
  beforeAll(loadGlobals);
  const box = { x: 3, y: 5, width: 100, height: 50 };
  it("uses the supplied document's resources and isolates repeated SVG ids", async () => {
    const doc = new window.jspdf.jsPDF();
    const svg = `<svg viewBox="0 0 100 50"><defs>
      <radialGradient id="paint"><stop stop-color="red"/><stop offset="100%" stop-color="blue"/></radialGradient>
      </defs><circle cx="25" cy="25" r="20" fill="url(#paint)"/></svg>`;
    doc.setFontSize(23);
    await addSvg(doc, svg, box);
    expect(doc.isAdvancedAPI()).toBe(false);
    expect(doc.getFontSize()).toBe(23);
    doc.advancedAPI();
    await addSvg(doc, svg.replace("red", "green"), { ...box, y: 70 });
    expect(doc.isAdvancedAPI()).toBe(true);
    doc.compatAPI();
    expect(doc).not.toHaveProperty("addSvg");
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).not.toContain("/Subtype /Image");
    expect(pdf.match(/\/ShadingType 3/g)).toHaveLength(2);
    expect(pdf.match(/\/Sh\d+ sh/g)).toHaveLength(2);
  });
  it("rejects invalid input before changing the document", async () => {
    const doc = new window.jspdf.jsPDF();
    await expect(addSvg(doc, "<svg><g></svg>", box)).rejects.toThrow(
      SyntaxError,
    );
    await expect(addSvg(doc, "<svg/>", { ...box, width: 0 })).rejects.toThrow(
      RangeError,
    );
    expect(doc.isAdvancedAPI()).toBe(false);
  });
  it("unwinds nested graphics state when an embedded image fails", async () => {
    const doc = new window.jspdf.jsPDF();
    doc.setLineWidth(3).setFillColor("#00ff00");
    await expect(
      addSvg(
        doc,
        `<svg><g><image width="2" height="2" href="data:image/png;base64,!"/></g></svg>`,
        box,
      ),
    ).rejects.toThrow();
    expect(doc.getLineWidth()).toBe(3);
    expect(doc.getFillColor()).toBe("#00ff00");
    expect(doc.isAdvancedAPI()).toBe(false);
  });
});
