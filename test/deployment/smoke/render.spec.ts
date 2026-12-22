import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { jsPDF } from "@moritzloewenstein/jspdf";
import { addSvg } from "@moritzloewenstein/jspdf/svg";

GlobalWorkerOptions.workerSrc = worker;

it("paints clipped gradients and offset tiles while keeping SVG text selectable", async () => {
  const doc = new jsPDF({ unit: "pt", format: [120, 120] });
  await addSvg(
    doc,
    `<svg viewBox="0 0 100 100">
    <defs>
      <linearGradient id="g" x2="100%"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient>
      <clipPath id="c"><rect width="100" height="20"/></clipPath>
      <pattern id="p" patternUnits="userSpaceOnUse" width="20" height="10"><path d="M0 0H10V10H0Z" fill="#00ff00"/></pattern>
    </defs>
    <rect width="100" height="40" clip-path="url(#c)" fill="url(#g)"/>
    <rect y="40" width="100" height="30" fill="url(#p)"/>
    <text x="4" y="90" font-size="12">Vector</text>
  </svg>`,
    { x: 10, y: 10, width: 100, height: 100 },
  );
  const bytes = doc.toUint8Array();
  const content = new TextDecoder().decode(bytes);
  expect(content).not.toContain("/Subtype /Image");
  expect(content).toContain("/PatternType 1");
  expect(content).toContain("/ShadingType 2");
  const task = getDocument({ data: bytes });
  try {
    const page = await (await task.promise).getPage(1);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 120;
    await page.render({ canvas, viewport: page.getViewport({ scale: 1 }) })
      .promise;
    const pixel = (x: number, y: number) =>
      Array.from(canvas.getContext("2d")!.getImageData(x, y, 1, 1).data);
    expect(pixel(15, 20)[0]).toBeGreaterThan(220);
    expect(pixel(15, 20)[2]).toBeLessThan(35);
    expect(pixel(105, 20)[0]).toBeLessThan(35);
    expect(pixel(105, 20)[2]).toBeGreaterThan(220);
    expect(pixel(15, 40)).toEqual([255, 255, 255, 255]);
    expect(pixel(15, 55)).toEqual([0, 255, 0, 255]);
    expect(pixel(25, 55)).toEqual([255, 255, 255, 255]);
    expect(pixel(35, 55)).toEqual(pixel(15, 55));
    expect((await page.getTextContent()).items).toContainEqual(
      expect.objectContaining({ str: "Vector" }),
    );
  } finally {
    await task.destroy();
  }
});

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
