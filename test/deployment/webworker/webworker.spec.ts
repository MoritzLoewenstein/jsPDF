describe("Webworker", () => {
  it("basic functionality", async () => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    const output = await new Promise<Uint8Array>(resolve => {
      worker.onmessage = ({ data }) => resolve(data);
    });
    expect(output).toBeInstanceOf(Uint8Array);
    comparePdf(String.fromCharCode(...output), "webworker-basic.pdf", "webworker");
  });
});
