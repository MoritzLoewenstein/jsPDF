import type { jsPDF, ImageCompression } from "jspdf";

export interface SVGOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  alias?: string;
  compression?: ImageCompression;
  rotation?: number;
}

export function addSvgAsImage(doc: jsPDF, svg: string, options: SVGOptions): Promise<void>;
