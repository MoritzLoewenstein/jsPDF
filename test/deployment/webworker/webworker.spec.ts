describe("Webworker", () => {
  it("basic functionality", async () => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    const output = await new Promise<string>(resolve => {
      worker.onmessage = ({ data }) => resolve(data);
    });
    comparePdf(output, "webworker-basic.pdf", "webworker");
  });
});
