import type { jsPDF } from "jspdf";

export function renderHtml(doc: jsPDF, src: HTMLElement | string, options?: HTMLOptions): HTMLWorker;

export interface Html2CanvasOptions {
  /** Whether to parse and render the element asynchronously */
  async?: boolean;

  /** Whether to allow cross-origin images to taint the canvas */
  allowTaint?: boolean;

  /** Canvas background color, if none is specified in DOM. Set null for transparent */
  backgroundColor?: string | null;

  /** Existing canvas element to use as a base for drawing on */
  canvas?: any;

  /** Whether to use ForeignObject rendering if the browser supports it */
  foreignObjectRendering?: boolean;

  /** Predicate function which removes the matching elements from the render. */
  ignoreElements?: (element: HTMLElement) => boolean;

  /** Timeout for loading images, in milliseconds. Setting it to 0 will result in no timeout. */
  imageTimeout?: number;

  /** Whether to render each letter separately. Necessary if letter-spacing is used. */
  letterRendering?: boolean;

  /** Whether to log events in the console. */
  logging?: boolean;

  /** Callback function which is called when the Document has been cloned for rendering, can be used to modify the contents that will be rendered without affecting the original source document. */
  onclone?: { (doc: HTMLDocument): void };

  /** Url to the proxy which is to be used for loading cross-origin images. If left empty, cross-origin images won't be loaded. */
  proxy?: string;

  /** Whether to cleanup the cloned DOM elements html2canvas creates temporarily */
  removeContainer?: boolean;

  /** The scale to use for rendering. Defaults to the browsers device pixel ratio. */
  scale?: number;

  /** Use svg powered rendering where available (FF11+). */
  svgRendering?: boolean;

  /** Whether to test each image if it taints the canvas before drawing them */
  taintTest?: boolean;

  /** Whether to attempt to load cross-origin images as CORS served, before reverting back to proxy. */
  useCORS?: boolean;

  /** Define the width of the canvas in pixels. If null, renders with full width of the window. */
  width?: number;

  /** Define the height of the canvas in pixels. If null, renders with full height of the window. */
  height?: number;

  /** Crop canvas x-coordinate */
  x?: number;

  /** Crop canvas y-coordinate */
  y?: number;

  /** The x-scroll position to used when rendering element, (for example if the Element uses position: fixed ) */
  scrollX?: number;

  /** The y-scroll position to used when rendering element, (for example if the Element uses position: fixed ) */
  scrollY?: number;

  /** Window width to use when rendering Element, which may affect things like Media queries */
  windowWidth?: number;

  /** Window height to use when rendering Element, which may affect things like Media queries */
  windowHeight?: number;
}

export interface HTMLWorkerProgress extends Promise<any> {
  val: number;
  n: number;
  ratio: number;
  state: any;
  stack: Function[];
}

export interface HTMLWorker extends Promise<any> {
  from(
    src: HTMLElement | string,
    type: "container" | "canvas" | "img" | "pdf" | "context2d"
  ): HTMLWorker;
  progress: HTMLWorkerProgress;
  error(msg: string): void;
  set(opt: HTMLOptions): HTMLWorker;
  get(key: "string"): HTMLWorker;
  get(key: "string", cbk: (value: string) => void): string;
  doCallback(): Promise<void>;
  outputImg(
    type: "img" | "datauristring" | "dataurlstring" | "datauri" | "dataurl"
  ): Promise<string>;
  outputPdf: jsPDF["output"];
}

export interface HTMLOptionImage {
  type: "jpeg" | "png" | "webp";
  quality: number;
}

export interface HTMLFontFace {
  family: string;
  style?: "italic" | "oblique" | "normal";
  stretch?:
    | "ultra-condensed"
    | "extra-condensed"
    | "condensed"
    | "semi-condensed"
    | "normal"
    | "semi-expanded"
    | "expanded"
    | "extra-expanded"
    | "ultra-expanded";
  weight?:
    | "normal"
    | "bold"
    | 100
    | 200
    | 300
    | 400
    | 500
    | 600
    | 700
    | 800
    | 900
    | "100"
    | "200"
    | "300"
    | "400"
    | "500"
    | "600"
    | "700"
    | "800"
    | "900";
  src: Uint8Array;
}

export interface HTMLOptions {
  callback?: (doc: jsPDF) => void;
  margin?: number | number[];
  autoPaging?: boolean | "slice" | "text";
  image?: HTMLOptionImage;
  html2canvas?: Html2CanvasOptions;
  worker?: boolean;
  x?: number;
  y?: number;
  width?: number;
  windowWidth?: number;
  fontFaces?: HTMLFontFace[];
}
