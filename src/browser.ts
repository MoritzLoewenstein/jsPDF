/** Read decoded pixels without a JPEG or Base64 round trip. */
export function imageFromElement(element: HTMLImageElement | HTMLCanvasElement): ImageData {
  let canvas: HTMLCanvasElement;
  if ("naturalWidth" in element) {
    if (!element.complete || !element.naturalWidth) {
      throw new Error("Decode the image before reading pixels.");
    }
    canvas = element.ownerDocument.createElement("canvas");
    canvas.width = element.naturalWidth;
    canvas.height = element.naturalHeight;
  } else {
    canvas = element;
  }
  if (!canvas.width || !canvas.height) throw new Error("Cannot read an empty canvas.");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("A 2D canvas context is required.");
  if ("naturalWidth" in element) context.drawImage(element, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
