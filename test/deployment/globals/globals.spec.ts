describe("globals are defined", () => {
  beforeAll(loadGlobals);
  it("jsPDF", () => {
    expect(jsPDF).toBeDefined();
  });
  it("TextField", () => {
    expect(TextField).toBeDefined();
  });
  it("does not install browser dependency globals", () => {
    for (const name of ["canvg", "html2canvas", "DOMPurify"]) {
      expect(window).not.toHaveProperty(name);
    }
  });
});
