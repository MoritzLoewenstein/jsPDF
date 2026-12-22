describe("Modules should be loaded", () => {
  beforeAll(loadGlobals);
  it("jsPDF", () => {
    expect(window.jsPDF).toBeDefined();
  });
  it("does not register browser adapters on the core", () => {
    expect(new jsPDF()).not.toHaveProperty("html");
    expect(new jsPDF()).not.toHaveProperty("addSvgAsImage");
  });
});
