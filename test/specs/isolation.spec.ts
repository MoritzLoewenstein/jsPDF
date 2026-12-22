describe("Document isolation", () => {
  beforeAll(loadGlobals);
  it("does not expose document actions", () => {
    const doc = new jsPDF();
    expect(doc).not.toHaveProperty("addJS");
    expect(doc).not.toHaveProperty("autoPrint");
  });
  it("restores both nested coordinate modes after an exception", () => {
    const doc = new jsPDF();
    doc.advancedAPI(() => {
      expect(() =>
        doc.compatAPI(() => {
          throw Error("stop");
        }),
      ).toThrow("stop");
      expect(doc.isAdvancedAPI()).toBe(true);
    });
    expect(() =>
      doc.advancedAPI(() => {
        throw Error("stop");
      }),
    ).toThrow("stop");
    expect(doc.isAdvancedAPI()).toBe(false);
    doc.text("next", 10, 10, Object.freeze({ align: "right" }));
    expect(pdfString(doc.toUint8Array())).toContain("(next) Tj");
  });
  it("keeps bidi defaults local and shared font tables immutable", () => {
    const doc = new jsPDF();
    const options = {};
    doc.text("A", 1, 2, options);
    expect(options).toEqual({});
    const metrics = doc.getFont().metadata.Unicode;
    expect(Reflect.set(metrics.widths, 65, 200)).toBe(false);
    expect(Object.isFrozen(metrics.encoding.codePages)).toBe(true);
    expect(Object.isFrozen(metrics.kerning)).toBe(true);
  });
  it("retains fields across export, edit and re-export", () => {
    const doc = new jsPDF();
    for (const name of ["first", "second"]) {
      const field = new doc.AcroFormTextField();
      field.fieldName = name;
      field.Rect = [10, 10, 40, 10];
      doc.addField(field);
      const pdf = pdfString(doc.toUint8Array());
      expect(pdf).toContain("/T (first)");
      expect(pdf).toContain(`/T (${name})`);
    }
  });
});
