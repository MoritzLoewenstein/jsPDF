import type { jsPDF, ImageCompression } from "./index.js";

export interface SVGOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  alias?: string;
  compression?: ImageCompression;
  rotation?: number;
}

export declare function addSvgAsImage(
  doc: jsPDF,
  svg: string,
  options: SVGOptions,
): Promise<void>;
