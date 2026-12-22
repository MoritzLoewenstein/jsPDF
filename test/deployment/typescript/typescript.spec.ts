import { jsPDF } from "@moritzloewenstein/jspdf";

declare global {
  function comparePdf(
    actual: Uint8Array,
    referencePath: string,
    module?: string
  ): void;
}

describe("Typescript", () => {
  it("jsPDF should be loaded", () => {
    expect(jsPDF).toBeDefined();
  });
  it("basic test", () => {
    const doc = new jsPDF();
    doc.text("TypeScript test", 30, 30);
    comparePdf(doc.toUint8Array(), "typescript-basic.pdf", "typescript");
  });
});
