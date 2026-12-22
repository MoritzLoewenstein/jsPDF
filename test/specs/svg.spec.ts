import { imageFromElement } from "jspdf/browser";

import { addSvgAsImage } from "jspdf/svg";

describe("Module: svg", function() {
  beforeAll(loadGlobals);
  it("reads canvas pixels without JPEG conversion and rejects empty canvases", () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#123456";
    ctx.fillRect(0, 0, 1, 1);
    expect([...imageFromElement(canvas).data]).toEqual([18, 52, 86, 255, 0, 0, 0, 0]);
    canvas.width = 0;
    expect(() => imageFromElement(canvas)).toThrow(/empty canvas/);
    expect(() => imageFromElement(new Image())).toThrow(/Decode/);
  });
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
