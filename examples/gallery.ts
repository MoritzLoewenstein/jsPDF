import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { jsPDF } from "@moritzloewenstein/jspdf";

GlobalWorkerOptions.workerSrc = worker;
const examples = import.meta.glob<() => jsPDF | Promise<jsPDF>>("./js/*.ts", {
  import: "default",
});
const sources = import.meta.glob<string>("./js/*.ts", {
  query: "?raw",
  import: "default",
});
const select = document.querySelector("select")!;
const download = document.querySelector<HTMLAnchorElement>("#download")!;
const output = document.querySelector("output")!;
const preview = document.querySelector("article")!;

for (const path of Object.keys(examples)) {
  const name = path.slice(5, -3).replaceAll("-", " ");
  select.add(new Option(name[0].toUpperCase() + name.slice(1), path));
}
select.value = "./js/poster.ts";

async function render() {
  select.disabled = true;
  download.hidden = true;
  if (download.href) URL.revokeObjectURL(download.href);
  preview.replaceChildren();
  preview.scrollTop = 0;
  output.value = "Rendering…";
  const path = select.value;
  try {
    document.querySelector("code")!.textContent = await sources[path]();
    const example = await examples[path]();
    const bytes = (await example()).toUint8Array();
    const file = new Blob([bytes], { type: "application/pdf" });
    download.download = path.slice(5, -3) + ".pdf";
    download.href = URL.createObjectURL(file);
    download.hidden = false;
    const task = getDocument({ data: bytes });
    try {
      const pdf = await task.promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({
          scale: 1200 / page.getViewport({ scale: 1 }).width,
        });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.setAttribute("aria-label", `Page ${i}`);
        await page.render({ canvas, viewport }).promise;
        preview.append(canvas);
      }
      output.value = `${pdf.numPages} page${pdf.numPages === 1 ? "" : "s"} · ${(file.size / 1024).toFixed(1)} KB`;
    } finally {
      await task.destroy();
    }
  } catch (error) {
    output.value = `Preview failed: ${error.message}`;
  } finally {
    select.disabled = false;
  }
}

select.onchange = render;
render();
