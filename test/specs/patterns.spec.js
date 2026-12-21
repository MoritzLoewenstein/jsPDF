describe("Tiling pattern resources", () => {
  beforeAll(loadGlobals);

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
    const pdf = doc.output();
    // 102 public resources, plus two dependencies in both outer and its clone.
    expect(pdf.match(/\/P\d+ \d+ 0 R/g)).toHaveLength(106);
    expect(pdf.match(/\/P4 \d+ 0 R/g)).toHaveLength(3);
    expect(pdf.match(/\/P8 \d+ 0 R/g)).toHaveLength(3);
  });
});
