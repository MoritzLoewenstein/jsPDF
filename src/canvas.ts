import type { jsPDF } from "@moritzloewenstein/jspdf";
import { Canvas } from "./modules/canvas.js";
import { Context2D } from "./modules/context2d.js";

export function withCanvas<T extends jsPDF>(doc: T) {
  if ("context2d" in doc) return doc;
  return Object.assign(doc, {
    context2d: new Context2D(doc),
    canvas: new Canvas(doc),
  });
}
