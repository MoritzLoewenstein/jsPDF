import type { jsPDF } from "./index.js";

export interface SVGOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  font?: (family: string, weight: string, style: string) => string | undefined;
}

/** Draw self-contained SVG in document units and return rendering warnings. */
export declare function renderSvg(
  doc: jsPDF,
  svg: string,
  options: SVGOptions,
): string[];
