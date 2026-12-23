describe("Webworker", () => {
  it("basic functionality", async () => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    const { output, svg, warnings } = await new Promise<{
      output: Uint8Array;
      svg: Uint8Array;
      warnings: string[];
    }>((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = reject;
    }).finally(() => worker.terminate());
    expect(output).toBeInstanceOf(Uint8Array);
    comparePdf(output, "webworker-basic.pdf", "webworker");
    expect(warnings).toEqual([]);
    expect(new TextDecoder().decode(svg)).toContain("(Worker) Tj");
  });
});
