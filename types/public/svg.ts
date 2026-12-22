import type { jsPDF } from "./index.js";

export interface SVGOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Draw SVG paths and text into the document using a browser DOM. */
export declare function addSvg(
  doc: jsPDF,
  svg: string,
  options: SVGOptions,
): Promise<void>;
