import { imageFromElement } from "jspdf/browser";

describe("In-memory I/O", () => {
  beforeAll(loadGlobals);

  it("propagates serialization errors and restores the page for retry", () => {
    const doc = new jsPDF();
    const failure = new Error("catalog failed");
    const token = doc.internal.events.subscribe("putCatalog", () => { throw failure; });
    expect(() => doc.toUint8Array()).toThrow(failure);
    doc.internal.events.unsubscribe(token);
    doc.text("after failure", 10, 10);
    expect(pdfString(doc.toUint8Array())).toContain("(after failure) Tj");
  });

  it("returns independent PDF bytes, including high bytes in compressed streams", () => {
    const doc = new jsPDF({ compress: true });
    doc.text("Résumé", 10, 10);
    const bytes = doc.toUint8Array();
    expect(bytes).toBeInstanceOf(Uint8Array);
    const original = bytes.slice();
    expect(original.slice(9, 14)).toEqual(Uint8Array.of(37, 186, 223, 172, 224));
    bytes.fill(0);
    expect(doc.toUint8Array()).toEqual(original);
  });

  it("does not treat paths or URLs as image data", () => {
    const doc = new jsPDF();
    expect(() => doc.addImage("./logo.png", "PNG", 0, 0, 1, 1)).toThrow(/Uint8Array/);
    expect(() => doc.getImageProperties("https://example.org/logo.png")).toThrow(/Uint8Array/);
  });

  it("rejects a filename before registering a font", () => {
    const doc = new jsPDF();
    expect(() => doc.addFont("./font.ttf", "Missing", "normal")).toThrow(/Uint8Array/);
    expect(doc.getFontList()).not.toHaveProperty("Missing");
  });

  it("does not register an unparseable font", () => {
    const doc = new jsPDF();
    expect(() => doc.addFont(new Uint8Array(), "Empty", "normal")).toThrow();
    expect(doc.getFontList()).not.toHaveProperty("Empty");
  });

  if (typeof Image !== "undefined") {
    it("takes pixels from a decoded image without reopening the URL", async () => {
      const image = new Image();
      const blob = await fetch("/base/test/reference/images/4channels-8bit.png").then(r => r.blob());
      image.src = URL.createObjectURL(blob);
      await image.decode();
      URL.revokeObjectURL(image.src);
      const doc = new jsPDF();
      expect(doc.getImageProperties(imageFromElement(image)).width).toBe(image.naturalWidth);
      doc.addImage(imageFromElement(image), 0, 0, 5, 5);
      expect(pdfString(doc.toUint8Array())).toContain("/SMask");
    });
  }
});
