import { jsPDF } from "@moritzloewenstein/jspdf";
import { renderSvg } from "@moritzloewenstein/jspdf/svg";

describe("Module: svg", function () {
  const box = { x: 3, y: 5, width: 100, height: 50 };
  it("limits each tile to its own gradient when drawing at different offsets", () => {
    const doc = new jsPDF();
    const svg = `<svg viewBox="0 0 100 50"><defs>
      <linearGradient id="g"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient>
      <pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="url(#g)"/></pattern>
      </defs><rect width="100" height="50" fill="url(#p)"/></svg>`;
    for (let x = 0; x < 40; x++)
      expect(renderSvg(doc, svg, { ...box, x })).toEqual([]);
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf.match(/\/Sh\d+ \d+ 0 R/g)).toHaveLength(80);
    expect(pdf.match(/\/P\d+ \d+ 0 R/g)).toHaveLength(40);
  });
  it("uses the supplied document's resources and isolates repeated SVG ids", () => {
    const doc = new jsPDF();
    const svg = `<svg viewBox="0 0 100 50"><defs>
      <radialGradient id="paint"><stop stop-color="red"/><stop offset="100%" stop-color="blue"/></radialGradient>
      </defs><circle cx="25" cy="25" r="20" fill="url(#paint)"/></svg>`;
    doc.setFontSize(23);
    renderSvg(doc, svg, box);
    expect(doc.isAdvancedAPI()).toBe(false);
    expect(doc.getFontSize()).toBe(23);
    doc.advancedAPI();
    renderSvg(doc, svg.replace("red", "green"), { ...box, y: 70 });
    expect(doc.isAdvancedAPI()).toBe(true);
    doc.compatAPI();
    expect(doc).not.toHaveProperty("renderSvg");
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).not.toContain("/Subtype /Image");
    expect(pdf.match(/\/ShadingType 3/g)).toHaveLength(2);
    expect(pdf.match(/\/Sh\d+ sh/g)).toHaveLength(2);
  });
  it("rejects invalid input and restores the document mode", () => {
    const doc = new jsPDF();
    expect(() => renderSvg(doc, "<svg><g></svg>", box)).toThrow(/Invalid SVG/);
    expect(() => renderSvg(doc, "<svg/>", { ...box, width: 0 })).toThrow(
      RangeError,
    );
    expect(doc.isAdvancedAPI()).toBe(false);
  });
  it("unwinds nested graphics state when an embedded image fails", () => {
    const doc = new jsPDF();
    doc.setLineWidth(3).setFillColor("#00ff00");
    expect(() =>
      renderSvg(
        doc,
        `<svg><g><image width="2" height="2" href="data:image/png;base64,!"/></g></svg>`,
        box,
      ),
    ).toThrow();
    expect(doc.getLineWidth()).toBe(3);
    expect(doc.getFillColor()).toBe("#00ff00");
    expect(doc.isAdvancedAPI()).toBe(false);
  });
});
