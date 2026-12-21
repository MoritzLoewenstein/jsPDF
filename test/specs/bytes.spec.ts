describe("In-memory I/O", () => {
  beforeAll(loadGlobals);

  it("returns independent PDF bytes, including high bytes in compressed streams", () => {
    const doc = new jsPDF({ compress: true });
    doc.text("Résumé", 10, 10);
    const bytes = doc.toUint8Array();
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(...bytes)).toBe(doc.output());
    bytes.fill(0);
    expect(String.fromCharCode(...doc.toUint8Array())).toBe(doc.output());
  });

  it("does not treat paths or URLs as image data", () => {
    const doc = new jsPDF();
    expect(() => doc.addImage("./logo.png", "PNG", 0, 0, 1, 1)).toThrow(/Uint8Array/);
    expect(() => doc.getImageProperties("https://example.org/logo.png")).toThrow(/Uint8Array/);
  });

  it("rejects missing font bytes before registering a font", () => {
    const doc = new jsPDF();
    expect(() => doc.addFont("./font.ttf", "Missing", "normal")).toThrow(/addFileToVFS/);
    expect(doc.getFontList()).not.toHaveProperty("Missing");
  });

  if (typeof Image !== "undefined") {
    it("takes pixels from a decoded image without reopening the URL", async () => {
      const image = new Image();
      const blob = await fetch("/base/test/reference/images/4channels-8bit.png").then(r => r.blob());
      image.src = URL.createObjectURL(blob);
      await image.decode();
      URL.revokeObjectURL(image.src);
      const doc = new jsPDF();
      expect(doc.getImageProperties(image).width).toBe(image.naturalWidth);
      doc.addImage(image, 0, 0, 5, 5);
      expect(doc.output()).toContain("/SMask");
    });
  }
});
