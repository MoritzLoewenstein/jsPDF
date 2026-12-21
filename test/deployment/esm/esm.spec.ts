describe("Modules should be loaded", () => {
  beforeAll(loadGlobals);
  it("jsPDF", () => {
    expect(window.jsPDF).toBeDefined();
  });
  it("does not register browser adapters on the core", () => {
    expect(jsPDF.API).not.toHaveProperty("html");
    expect(jsPDF.API).not.toHaveProperty("addSvgAsImage");
  });
});
