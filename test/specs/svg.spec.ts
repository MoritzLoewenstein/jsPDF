import { addSvgAsImage } from "@moritzloewenstein/jspdf/svg";

describe("Module: svg", function() {
  beforeAll(loadGlobals);
  it("renders SVG pixels and transparency without registering a document method", async () => {
    const doc = new window.jspdf.jsPDF();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="1"><rect width="1" height="1" fill="red"/></svg>';
    await addSvgAsImage(doc, svg, { x: 1, y: 2, width: 2, height: 1, alias: "red", compression: "NONE" });
    expect(doc).not.toHaveProperty("addSvgAsImage");
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).toContain("stream\n\xff\x00\x00");
    expect(pdf).toContain("stream\n\xff\x00\nendstream");
    expect(pdf).toContain("/SMask");
  });
});
