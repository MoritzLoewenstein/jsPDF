import type { jsPDF } from "./index.js";
// jsPDF plugin: Context2D

export interface Gradient {
  addColorStop(position: number, color: string): void;
  getColor(): string;
}

export interface Context2d {
  autoPaging: boolean;
  margin: number[];
  direction: "ltr" | "rtl" | "inherit";
  fillStyle: string | Gradient;
  filter: string;
  font: string;
  globalAlpha: number;
  globalCompositeOperation: "source-over";
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: "low" | "high";
  ignoreClearRect: boolean;
  lastBreak: number;
  lineCap: "butt" | "round" | "square";
  lineDashOffset: number;
  lineJoin: "bevel" | "round" | "miter";
  lineWidth: number;
  miterLimit: number;
  pageBreaks: number[];
  pageWrapXEnabled: boolean;
  pageWrapYEnabled: boolean;
  posX: number;
  posY: number;
  shadowBlur: number;
  shadowColor: string;
  shadowOffsetX: number;
  shadowOffsetY: number;
  strokeStyle: string | Gradient;
  textAlign: "right" | "end" | "center" | "left" | "start";
  textBaseline:
    | "alphabetic"
    | "bottom"
    | "top"
    | "hanging"
    | "middle"
    | "ideographic";
  arc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
    counterclockwise: boolean,
  ): void;
  arcTo(x1: number, y1: number, x2: number, y2: number, radius: number): void;
  beginPath(): void;
  bezierCurveTo(
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number,
  ): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  clip(fillRule?: "nonzero" | "evenodd"): jsPDF;
  clipEvenOdd(): jsPDF;
  closePath(): void;
  createLinearGradient(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): Gradient;
  createPattern(): Gradient;
  createRadialGradient(): Gradient;
  drawImage(
    img: string,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void;
  drawImage(
    img: string,
    sx: number,
    sy: number,
    swidth: number,
    sheight: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void;
  fill(): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number, maxWidth?: number): void;
  lineTo(x: number, y: number): void;
  measureText(text: string): number;
  moveTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  rect(x: number, y: number, w: number, h: number): void;
  restore(): void;
  rotate(angle: number): void;
  save(): void;
  scale(scalewidth: number, scaleheight: number): void;
  setTransform(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ): void;
  stroke(): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  strokeText(text: string, x: number, y: number, maxWidth?: number): void;
  transform(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ): void;
  translate(x: number, y: number): void;
}
export interface CanvasMethods {
  canvas: {
    pdf: jsPDF;
    width: number;
    height: number;
    getContext(type?: string): Context2d;
    style: any;
  };
  context2d: Context2d;
}
export declare function withCanvas<T extends jsPDF>(doc: T): T & CanvasMethods;
