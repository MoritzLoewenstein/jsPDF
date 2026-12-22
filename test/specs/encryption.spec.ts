describe("Removed encryption option", () => {
  beforeAll(loadGlobals);
  it("refuses to silently generate an unprotected PDF", () => {
    expect(() => new jsPDF({ encryption: { userPassword: "private" } }))
      .toThrow(/encryption is no longer supported/);
  });
});
