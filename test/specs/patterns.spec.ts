describe("Tiling pattern resources", () => {
  beforeAll(loadGlobals);

  it("places images upright in tile space without changing advanced page placement", () => {
    const doc = new jsPDF({ unit: "pt" });
    const png = loadBinaryResource("reference/images/3channels-8bit.png", true);
    doc.advancedAPI(() => {
      const tile = doc.TilingPattern([0, 0, 20, 20], 20, 20);
      doc.beginTilingPattern(tile);
      doc.addImage(png, "PNG", 2, 3, 11, 13);
      doc.endTilingPattern("tile", tile);
      doc.addImage(png, "PNG", 2, 3, 11, 13);
    });
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).toContain("11. 0 0 13. 2. 3. cm\n/I0 Do");
    expect(pdf).toContain("11. 0 0 13. 2. 16. cm\n1 0 0 -1 0 0 cm\n/I0 Do");
  });

  it("only includes patterns painted by a tile, including through forms and clones", () => {
    const doc = new jsPDF({ unit: "pt" });
    doc.advancedAPI(() => {
      for (let i = 0; i < 100; i++) {
        const tile = doc.TilingPattern([0, 0, 5, 5], 5, 5, undefined, doc.Matrix(1, 0, 0, 1, i / 100, 0));
        doc.beginTilingPattern(tile);
        doc.rect(0, 0, 2, 2).fill();
        doc.endTilingPattern(`tile${i}`, tile);
      }
      doc.beginFormObject(0, 0, 5, 5, doc.unitMatrix);
      doc.rect(0, 0, 5, 5).fill({ key: "tile3" });
      doc.endFormObject("form");
      const outer = doc.TilingPattern([0, 0, 5, 5], 5, 5);
      doc.beginTilingPattern(outer);
      doc.doFormObject("form", doc.unitMatrix);
      doc.rect(0, 0, 2, 2).fill({ key: "tile7" });
      doc.endTilingPattern("outer", outer);
      doc.rect(0, 0, 50, 50).fill({ key: "outer", matrix: doc.unitMatrix });
    });
    const pdf = pdfString(doc.toUint8Array());
    // 102 public resources, plus two dependencies in both outer and its clone.
    expect(pdf.match(/\/P\d+ \d+ 0 R/g)).toHaveLength(106);
    expect(pdf.match(/\/P4 \d+ 0 R/g)).toHaveLength(3);
    expect(pdf.match(/\/P8 \d+ 0 R/g)).toHaveLength(3);
  });
});
