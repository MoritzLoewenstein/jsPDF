import { unzlibSync } from "fflate";

/* global jsPDF */
/**
 * Standard spec tests
 */

describe("Module: RGBASupport", () => {
  beforeAll(loadGlobals);
  it("compresses the RGB stream and alpha mask independently", () => {
    const data = Uint8ClampedArray.of(1, 2, 255, 32, 128, 0, 4, 255);
    const doc = new jsPDF({ compress: true });
    doc.addImage({ data, width: 2, height: 1 }, 0, 0, 2, 1);
    const pdf = pdfString(doc.toUint8Array());
    const images = pdf.split("/Subtype /Image").slice(1);
    expect(images).toHaveLength(2);
    const streams = images.map(image => {
      expect(image).toContain("/FlateDecode");
      const raw = image.split("stream\n")[1].split("\nendstream")[0];
      return [...unzlibSync(Uint8Array.from(raw, c => c.charCodeAt(0)))];
    });
    expect(streams).toEqual([[1, 2, 255, 128, 0, 4], [32, 255]]);
  });
  it("writes transparent and partial alpha as a grayscale soft mask", () => {
    const data = new Uint8ClampedArray([255, 0, 0, 0, 0, 0, 255, 128]);
    const doc = new jsPDF();
    doc.addImage({ data, width: 2, height: 1 }, 0, 0, 10, 5);
    const pdf = pdfString(doc.toUint8Array());
    const mask = pdf.match(/\/SMask (\d+) 0 R/);
    expect(mask).not.toBeNull();
    const object = pdf.split(`\n${mask[1]} 0 obj\n`)[1].split("endobj")[0];
    expect(object).toContain("/ColorSpace /DeviceGray");
    expect(object).toContain("stream\n\x00\x80\nendstream");
  });

  it("black pixel", () => {
    var blackpixel = new Uint8ClampedArray([0, 0, 0, 255]);
    var blackpixelData = {
      data: blackpixel,
      width: 1,
      height: 1
    };

    const doc = new jsPDF({
      orientation: "p",
      unit: "pt",
      format: "a4",
      floatPrecision: 2
    });
    doc.addImage(blackpixelData, "RGBA", 15, 40, 1, 1);

    comparePdf(doc.toUint8Array(), "blackpixel_rgba.pdf", "addimage");
  });

  it("without format", () => {
    var blackpixel = new Uint8ClampedArray([0, 0, 0, 255]);
    var blackpixelData = {
      data: blackpixel,
      width: 1,
      height: 1
    };

    const doc = new jsPDF({
      orientation: "p",
      unit: "pt",
      format: "a4",
      floatPrecision: 2
    });
    doc.addImage(blackpixelData, "RGBA", 15, 40, 1, 1);

    comparePdf(doc.toUint8Array(), "blackpixel_rgba.pdf", "addimage");
  });

  if (
    (typeof isNode === "undefined" || !isNode) &&
    navigator.userAgent.indexOf("Chrome") >= 0
  ) {
    it("from canvas", () => {
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FF6600";
      ctx.fillRect(0, 0, 150, 75);
      const dataFromCanvas = ctx.getImageData(0, 0, 150, 75);
      const doc = new jsPDF({
        orientation: "p",
        unit: "pt",
        format: "a4",
        floatPrecision: 2
      });
      doc.addImage(
        dataFromCanvas,
        "RGBA",
        100,
        200,
        280,
        210,
        undefined,
        undefined
      );

      comparePdf(doc.toUint8Array(), "rgba.pdf", "addimage");
    });

    it("with alpha", () => {
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 150, 60);
      ctx.fillStyle = "#AA00FF77";
      ctx.fillRect(10, 10, 130, 40);
      const dataFromCanvas = ctx.getImageData(0, 0, 150, 60);

      const doc = new jsPDF({
        orientation: "p",
        unit: "px",
        format: "a4",
        floatPrecision: 2
      });
      doc.addImage(dataFromCanvas, 10, 10, 150, 60);

      comparePdf(doc.toUint8Array(), "rgba_alpha.pdf", "addimage");
    });
  }
});
