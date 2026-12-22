import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { jsPDF } from "@moritzloewenstein/jspdf";

GlobalWorkerOptions.workerSrc = worker;

it("renders the same pixels horizontally and vertically, and extracts text", async () => {
  const doc = new jsPDF({ unit: "pt", format: [100, 100] });
  const data = Uint8ClampedArray.of(255, 0, 0, 255, 0, 0, 255, 255);
  doc.addImage({ data, width: 2, height: 1 }, 0, 0, 40, 20);
  doc.addImage({ data, width: 1, height: 2 }, 50, 0, 20, 40);
  doc.text("Example", 5, 80);
  const task = getDocument({ data: doc.toUint8Array() });
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 100;
    await page.render({ canvas, viewport: page.getViewport({ scale: 1 }) })
      .promise;
    const pixel = (x: number, y: number) =>
      Array.from(canvas.getContext("2d")!.getImageData(x, y, 1, 1).data);
    expect(pixel(10, 10)).toEqual([255, 0, 0, 255]);
    expect(pixel(30, 10)).toEqual([0, 0, 255, 255]);
    expect(pixel(60, 10)).toEqual(pixel(10, 10));
    expect(pixel(60, 30)).toEqual(pixel(30, 10));
    expect((await page.getTextContent()).items).toContainEqual(
      expect.objectContaining({ str: "Example" }),
    );
  } finally {
    await task.destroy();
  }
});
