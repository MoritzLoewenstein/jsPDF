describe("Webworker", () => {
  it("basic functionality", async () => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const output = await new Promise<Uint8Array>((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = reject;
    }).finally(() => worker.terminate());
    expect(output).toBeInstanceOf(Uint8Array);
    comparePdf(output, "webworker-basic.pdf", "webworker");
  });
});
