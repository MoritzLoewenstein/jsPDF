/** @license
 *
 * jsPDF - PDF Document creation from JavaScript
 *
 * Copyright (c) 2010-2025 James Hall <james@parall.ax>, https://github.com/MrRio/jsPDF
 *               2015-2025 yWorks GmbH, http://www.yworks.com
 *               2015-2025 Lukas Holländer <lukas.hollaender@yworks.com>, https://github.com/HackbrettXXX
 *               2016-2018 Aras Abbasi <aras.abbasi@gmail.com>
 *               2018 Amber Schühmacher <https://github.com/amberjs>
 *               2018 Kevin Gonnord <https://github.com/lleios>
 *               2018 Jackie Weng <https://github.com/jemerald>
 *               2010 Aaron Spike, https://github.com/acspike
 *               2012 Willow Systems Corporation, https://github.com/willowsystems
 *               2012 Pablo Hess, https://github.com/pablohess
 *               2012 Florian Jenett, https://github.com/fjenett
 *               2013 Warren Weckesser, https://github.com/warrenweckesser
 *               2013 Youssef Beddad, https://github.com/lifof
 *               2013 Lee Driscoll, https://github.com/lsdriscoll
 *               2013 Stefan Slonevskiy, https://github.com/stefslon
 *               2013 Jeremy Morel, https://github.com/jmorel
 *               2013 Christoph Hartmann, https://github.com/chris-rock
 *               2014 Juan Pablo Gaviria, https://github.com/juanpgaviria
 *               2014 James Makes, https://github.com/dollaruw
 *               2014 Diego Casorran, https://github.com/diegocr
 *               2014 Steven Spungin, https://github.com/Flamenco
 *               2014 Kenneth Glassey, https://github.com/Gavvers
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
 * LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
 * WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * Contributor(s):
 *    siefkenj, ahwolf, rickygu, Midnith, saintclair, eaparango,
 *    kim3er, mfo, alnorth, Flamenco
 */

export interface Annotation {
  type: "text" | "freetext" | "link";
  title?: string;
  bounds: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  contents: string;
  open?: boolean;
  color?: string;
  name?: string;
  top?: number;
  pageNumber?: number;
}

export interface TextWithLinkOptions {
  pageNumber?: number;
  magFactor?: "Fit" | "FitH" | "FitV" | "XYZ";
  zoom?: number;
}

//jsPDF plugin: viewerPreferences

export interface ViewerPreferencesInput {
  HideToolbar?: boolean;
  HideMenubar?: boolean;
  HideWindowUI?: boolean;
  FitWindow?: boolean;
  CenterWindow?: boolean;
  DisplayDocTitle?: boolean;
  NonFullScreenPageMode?: "UseNone" | "UseOutlines" | "UseThumbs" | "UseOC";
  Direction?: "L2R" | "R2L";
  ViewArea?: "MediaBox" | "CropBox" | "TrimBox" | "BleedBox" | "ArtBox";
  ViewClip?: "MediaBox" | "CropBox" | "TrimBox" | "BleedBox" | "ArtBox";
  PrintArea?: "MediaBox" | "CropBox" | "TrimBox" | "BleedBox" | "ArtBox";
  PrintClip?: "MediaBox" | "CropBox" | "TrimBox" | "BleedBox" | "ArtBox";
  PrintScaling?: "AppDefault" | "None";
  Duplex?: "Simplex" | "DuplexFlipShortEdge" | "DuplexFlipLongEdge" | "none";
  PickTrayByPDFSize?: boolean;
  PrintPageRange?: number[][];
  NumCopies?: number;
}

//jsPDF plugin: Outline

export interface Outline {
  add(parent: any, title: string, options: OutlineOptions): OutlineItem;
}
export interface OutlineItem {
  title: string;
  options: any;
  children: any[];
}
export interface OutlineOptions {
  pageNumber: number;
}
export type ImageCompression = "NONE" | "FAST" | "MEDIUM" | "SLOW";
export type ColorSpace =
  | "DeviceRGB"
  | "DeviceGray"
  | "DeviceCMYK"
  | "CalGray"
  | "CalRGB"
  | "Lab"
  | "ICCBased"
  | "Indexed"
  | "Pattern"
  | "Separation"
  | "DeviceN";

export type ImageFormat =
  | "RGBA"
  | "UNKNOWN"
  | "PNG"
  | "TIFF"
  | "JPG"
  | "JPEG"
  | "JPEG2000"
  | "GIF87a"
  | "GIF89a"
  | "WEBP"
  | "BMP";

export interface ImageOptions extends ImagePlacement {
  imageData: string | Uint8Array | RGBAData;
}

export interface FontOptions {
  family: string;
  style?: string;
  weight?: string | number;
  encoding?:
    | "StandardEncoding"
    | "MacRomanEncoding"
    | "Identity-H"
    | "WinAnsiEncoding";
}

export interface ImagePlacement {
  x: number;
  y: number;
  width: number;
  height: number;
  alias?: string;
  compression?: ImageCompression;
  rotation?: number;
  format?: ImageFormat;
}
export interface ImageProperties {
  alias: number;
  width: number;
  height: number;
  colorSpace: ColorSpace;
  bitsPerComponent: number;
  filter: string;
  decodeParameters?: string;
  transparency?: any;
  palette?: any;
  sMask?: Uint8Array;
  predictor?: number;
  index: number;
  data: Uint8Array;
  fileType: ImageFormat;
}

export interface TextOptionsLight {
  align?: "left" | "center" | "right" | "justify";
  angle?: number | Matrix;
  baseline?:
    | "alphabetic"
    | "ideographic"
    | "bottom"
    | "top"
    | "middle"
    | "hanging";
  flags?: {
    noBOM: boolean;
    autoencode: boolean;
  };
  rotationDirection?: 0 | 1;
  charSpace?: number;
  horizontalScale?: number;
  lineHeightFactor?: number;
  maxWidth?: number;
  renderingMode?:
    | "fill"
    | "stroke"
    | "fillThenStroke"
    | "invisible"
    | "fillAndAddForClipping"
    | "strokeAndAddPathForClipping"
    | "fillThenStrokeAndAddToPathForClipping"
    | "addToPathForClipping";
  isInputVisual?: boolean;
  isOutputVisual?: boolean;
  isInputRtl?: boolean;
  isOutputRtl?: boolean;
  isSymmetricSwapping?: boolean;
}
export interface TextOptions extends TextOptionsLight {
  text: string | string[];
  x: number;
  y: number;
}

export interface ImageCodec {
  readonly formats: readonly string[];
  process(
    this: jsPDF,
    data: Uint8Array,
    index?: number,
    alias?: string | number,
    compression?: ImageCompression,
  ): Omit<ImageProperties, "fileType" | "alias" | "filter"> & {
    filter?: string;
    alias?: string | number;
  };
}

export interface jsPDFOptions {
  lineHeight?: number;
  imageCodecs?: readonly ImageCodec[];
  compression?: (bytes: Uint8Array) => Uint8Array;
  orientation?: "p" | "portrait" | "l" | "landscape";
  unit?: "pt" | "px" | "in" | "mm" | "cm" | "ex" | "em" | "pc";
  format?: string | number[];
  compress?: boolean;
  precision?: number;
  filters?: string[];
  userUnit?: number;
  putOnlyUsedFonts?: boolean;
  hotfixes?: string[];
  floatPrecision?: number | "smart";
}

export interface Point {
  x: number;
  y: number;
}

export interface Rectangle extends Point {
  w: number;
  h: number;
}

export interface PageInfo {
  objId: number;
  pageNumber: number;
  pageContext: any;
}

export interface Font {
  id: string;
  encoding: string;
  fontName: string;
  fontStyle: string;
  isStandardFont: boolean;
  metadata: any;
  objectNumber: number;
  postScriptName: string;
}

export interface DocumentProperties {
  title?: string;
  subject?: string;
  author?: string;
  keywords?: string;
  creator?: string;
}

export interface PatternData {
  key: string;
  matrix?: Matrix;
  boundingBox?: number[];
  xStep?: number;
  yStep?: number;
}

// Single dimensional array of RGBA values. For example from canvas getImageData.
export interface RGBAData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface PubSub {
  subscribe(
    topic: string,
    callback: (...args: any[]) => void,
    once?: boolean,
  ): string;
  unsubscribe(token: string): boolean;
  publish(topic: string, ...args: any[]): void;
  getTopics(): Record<
    string,
    Record<string, [(...args: any[]) => void, boolean]>
  >;
}

export declare class jsPDF {
  constructor(options?: jsPDFOptions);
  constructor(
    orientation?: "p" | "portrait" | "l" | "landscape",
    unit?: "pt" | "px" | "in" | "mm" | "cm" | "ex" | "em" | "pc",
    format?: string | number[],
    compressPdf?: boolean,
  );

  CapJoinStyles: any;

  compatAPI(body?: (pdf: jsPDF) => void): this;
  advancedAPI(body?: (pdf: jsPDF) => void): this;
  isAdvancedAPI(): boolean;

  addFont(fontData: Uint8Array, options: FontOptions): string;
  addFont(
    fontData: Uint8Array,
    fontName: string,
    fontStyle: string,
    fontWeight?: string | number,
    encoding?: FontOptions["encoding"],
  ): string;
  addGState(key: string, gState: GState): this;
  addPage(
    format?: string | number[],
    orientation?: "p" | "portrait" | "l" | "landscape",
  ): this;
  beginFormObject(
    x: number,
    y: number,
    width: number,
    height: number,
    matrix: any,
  ): this;
  circle(x: number, y: number, r: number, style?: string | null): this;
  clip(rule?: "evenodd"): this;
  discardPath(): this;
  deletePage(targetPage: number): this;
  doFormObject(key: any, matrix: any): this;
  ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    style?: string | null,
  ): this;
  endFormObject(key: any): this;
  f2(number: number): string;
  f3(number: number): string;
  getCharSpace(): number;
  getCreationDate(type: "jsDate"): Date;
  getCreationDate(): string;
  getCreationDate(type: string): string | Date;
  getCurrentPageInfo(): PageInfo;
  getDrawColor(): string;
  getFileId(): string;
  getFillColor(): string;
  getFont(fontName?: string, fontStyle?: string): Font;
  getFontList(): { [key: string]: string[] };
  getFontSize(): number;
  getFormObject(key: any): any;
  getLineHeight(): number;
  getLineHeightFactor(): number;
  getLineWidth(): number;
  getNumberOfPages(): number;
  getPageInfo(pageNumberOneBased: number): PageInfo;
  getR2L(): boolean;
  getStyle(style: string): string;
  getTextColor(): string;
  insertPage(beforePage: number): this;
  line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    style?: string | null,
  ): this;
  lines(
    lines: any[],
    x: any,
    y: any,
    scale?: any,
    style?: string | null,
    closed?: boolean,
  ): this;
  clipEvenOdd(): this;
  close(): this;
  stroke(): this;
  fill(pattern?: PatternData): this;
  fillEvenOdd(pattern?: PatternData): this;
  fillStroke(pattern?: PatternData): this;
  fillStrokeEvenOdd(pattern?: PatternData): this;
  moveTo(x: number, y: number): this;
  lineTo(x: number, y: number): this;
  curveTo(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
  ): this;
  movePage(targetPage: number, beforePage: number): this;
  pdfEscape(text: string, flags: any): string;
  path(lines?: any[], style?: string): this;
  rect(x: number, y: number, w: number, h: number, style?: string | null): this;
  restoreGraphicsState(): this;
  roundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    rx: number,
    ry: number,
    style?: string | null,
  ): this;
  toUint8Array(): Uint8Array<ArrayBuffer>;
  saveGraphicsState(): this;
  setCharSpace(charSpace: number): this;
  setCreationDate(date?: Date | string): this;
  setCurrentTransformationMatrix(matrix: Matrix): this;
  setDisplayMode(
    zoom:
      | undefined
      | null
      | number
      | "fullheight"
      | "fullwidth"
      | "fullpage"
      | "original"
      | string,
    layout?:
      | undefined
      | null
      | "continuous"
      | "single"
      | "twoleft"
      | "tworight"
      | "two",
    pmode?: undefined | null | "UseOutlines" | "UseThumbs" | "FullScreen",
  ): this;
  setDocumentProperties(properties: DocumentProperties): this;
  setProperties(properties: DocumentProperties): this;
  setDrawColor(ch1: string): this;
  setDrawColor(ch1: number): this;
  setDrawColor(ch1: number, ch2: number, ch3: number, ch4?: number): this;
  setFileId(value: string): this;
  setFillColor(ch1: string): this;
  setFillColor(ch1: number, ch2: number, ch3: number, ch4?: number): this;
  setFont(
    fontName: string,
    fontStyle?: string,
    fontWeight?: string | number,
  ): this;
  setFontSize(size: number): this;
  setGState(gState: any): this;
  setLineCap(style: string | number): this;
  setLineDashPattern(dashArray: number[], dashPhase: number): this;
  setLineHeightFactor(value: number): this;
  setLineJoin(style: string | number): this;
  setLineMiterLimit(length: number): this;
  setLineWidth(width: number): this;
  setPage(pageNumber: number): this;
  setR2L(value: boolean): this;
  setTextColor(ch1: string): this;
  setTextColor(ch1: number): this;
  setTextColor(ch1: number, ch2: number, ch3: number, ch4?: number): this;
  text(
    text: string | string[],
    x: number,
    y: number,
    options?: TextOptionsLight,
    transform?: number | any,
  ): this;
  triangle(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    style?: string | null,
  ): this;
  getHorizontalCoordinateString(value: number): string;
  getVerticalCoordinateString(value: number): string;

  internal: {
    events: PubSub;
    scaleFactor: number;
    pageSize: {
      width: number;
      getWidth: () => number;
      height: number;
      getHeight: () => number;
    };
    pages: number[];
  };

  /**
   * jsPDF plugins below:
   *
   *  - AddImage
   *  - Annotations
   *  - split_text_to_size
   *  - total_pages
   *  - utf8
   *  - xmp_metadata
   */

  // jsPDF plugin: addImage
  addImage(imageData: ImageOptions["imageData"], options: ImagePlacement): this;
  addImage(
    imageData: string | Uint8Array | RGBAData,
    format: string,
    x: number,
    y: number,
    w: number,
    h: number,
    alias?: string,
    compression?: ImageCompression,
    rotation?: number,
  ): this;
  addImage(
    imageData: string | Uint8Array | RGBAData,
    x: number,
    y: number,
    w: number,
    h: number,
    alias?: string,
    compression?: ImageCompression,
    rotation?: number,
  ): this;
  addImage(options: ImageOptions): this;
  getImageProperties(
    imageData: string | Uint8Array | RGBAData,
  ): ImageProperties;
  processPNG?(
    imageData: Uint8Array | ArrayBuffer,
    index: number,
    alias: string | number,
    compression: ImageCompression,
  ): Omit<ImageProperties, "fileType" | "alias" | "filter"> & {
    alias: string | number;
    filter?: string;
    sMaskBitsPerComponent?: number;
  };
  __addimage__: {
    arrayBufferToBinaryString(bytes: Uint8Array): string;
  };

  // jsPDF plugin: arabic
  processArabic(text: string): string;

  // jsPDF plugin: Annotations
  createAnnotation(options: Annotation): void;
  link(x: number, y: number, w: number, h: number, options: any): void;
  textWithLink(text: string, x: number, y: number, options: any): number;
  getTextWidth(text: string, options?: { exact?: boolean }): number;

  getTextDimensions(
    text: string | string[] | number,
    options?: {
      font?: string;
      fontSize?: number;
      maxWidth?: number;
      scaleFactor?: number;
    },
  ): { w: number; h: number };

  //jsPDF plugin: Outline
  outline: Outline;

  // jsPDF plugin: split_text_to_size
  getCharWidthsArray(text: string, options?: any): any[];
  getStringUnitWidth(text: string, options?: any): number;
  splitTextToSize(text: string, maxlen: number, options?: any): any;

  // jsPDF plugin: setlanguage
  setLanguage(
    langCode:
      | "af"
      | "sq"
      | "ar"
      | "ar-DZ"
      | "ar-BH"
      | "ar-EG"
      | "ar-IQ"
      | "ar-JO"
      | "ar-KW"
      | "ar-LB"
      | "ar-LY"
      | "ar-MA"
      | "ar-OM"
      | "ar-QA"
      | "ar-SA"
      | "ar-SY"
      | "ar-TN"
      | "ar-AE"
      | "ar-YE"
      | "an"
      | "hy"
      | "as"
      | "ast"
      | "az"
      | "eu"
      | "be"
      | "bn"
      | "bs"
      | "br"
      | "bg"
      | "my"
      | "ca"
      | "ch"
      | "ce"
      | "zh"
      | "zh-HK"
      | "zh-CN"
      | "zh-SG"
      | "zh-TW"
      | "cv"
      | "co"
      | "cr"
      | "hr"
      | "cs"
      | "da"
      | "nl"
      | "nl-BE"
      | "en"
      | "en-AU"
      | "en-BZ"
      | "en-CA"
      | "en-IE"
      | "en-JM"
      | "en-NZ"
      | "en-PH"
      | "en-ZA"
      | "en-TT"
      | "en-GB"
      | "en-US"
      | "en-ZW"
      | "eo"
      | "et"
      | "fo"
      | "fj"
      | "fi"
      | "fr"
      | "fr-BE"
      | "fr-CA"
      | "fr-FR"
      | "fr-LU"
      | "fr-MC"
      | "fr-CH"
      | "fy"
      | "fur"
      | "gd"
      | "gd-IE"
      | "gl"
      | "ka"
      | "de"
      | "de-AT"
      | "de-DE"
      | "de-LI"
      | "de-LU"
      | "de-CH"
      | "el"
      | "gu"
      | "ht"
      | "he"
      | "hi"
      | "hu"
      | "is"
      | "id"
      | "iu"
      | "ga"
      | "it"
      | "it-CH"
      | "ja"
      | "kn"
      | "ks"
      | "kk"
      | "km"
      | "ky"
      | "tlh"
      | "ko"
      | "ko-KP"
      | "ko-KR"
      | "la"
      | "lv"
      | "lt"
      | "lb"
      | "mk"
      | "ms"
      | "ml"
      | "mt"
      | "mi"
      | "mr"
      | "mo"
      | "nv"
      | "ng"
      | "ne"
      | "no"
      | "nb"
      | "nn"
      | "oc"
      | "or"
      | "om"
      | "fa"
      | "fa-IR"
      | "pl"
      | "pt"
      | "pt-BR"
      | "pa"
      | "pa-IN"
      | "pa-PK"
      | "qu"
      | "rm"
      | "ro"
      | "ro-MO"
      | "ru"
      | "ru-MO"
      | "sz"
      | "sg"
      | "sa"
      | "sc"
      | "sd"
      | "si"
      | "sr"
      | "sk"
      | "sl"
      | "so"
      | "sb"
      | "es"
      | "es-AR"
      | "es-BO"
      | "es-CL"
      | "es-CO"
      | "es-CR"
      | "es-DO"
      | "es-EC"
      | "es-SV"
      | "es-GT"
      | "es-HN"
      | "es-MX"
      | "es-NI"
      | "es-PA"
      | "es-PY"
      | "es-PE"
      | "es-PR"
      | "es-ES"
      | "es-UY"
      | "es-VE"
      | "sx"
      | "sw"
      | "sv"
      | "sv-FI"
      | "sv-SV"
      | "ta"
      | "tt"
      | "te"
      | "th"
      | "tig"
      | "ts"
      | "tn"
      | "tr"
      | "tk"
      | "uk"
      | "hsb"
      | "ur"
      | "ve"
      | "vi"
      | "vo"
      | "wa"
      | "cy"
      | "xh"
      | "ji"
      | "zu"
      | (string & {}),
  ): this;

  // jsPDF plugin: total_pages
  putTotalPages(pageExpression: string): this;

  // jsPDF plugin: viewerpreferences
  viewerPreferences(options: ViewerPreferencesInput, doReset?: boolean): this;
  viewerPreferences(arg: "reset"): this;

  // jsPDF plugin: xmp_metadata
  addMetadata(metadata: string, namespaceUri?: string): this;
  /**
   * WARNING: Passing raw XML is potentially insecure! Always sanitize user input before passing it to this function!
   */
  addMetadata(metadata: string, rawXml?: boolean): this;

  Matrix(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ): Matrix;
  matrixMult(m1: Matrix, m2: Matrix): Matrix;
  unitMatrix: Matrix;

  GState: {
    (parameters: GState): GState;
    new (parameters: GState): GState;
  };

  ShadingPattern(
    type: ShadingPatternType,
    coords: number[],
    colors: ShadingPatterStop[],
    gState?: GState,
    matrix?: Matrix,
  ): ShadingPattern;
  TilingPattern(
    boundingBox: number[],
    xStep: number,
    yStep: number,
    gState?: GState,
    matrix?: Matrix,
  ): TilingPattern;

  addShadingPattern(key: string, pattern: ShadingPattern): this;
  beginTilingPattern(pattern: TilingPattern): void;
  endTilingPattern(key: string, pattern: TilingPattern): void;

  static version: string;
}

export declare class GState {
  constructor(parameters: GState);
}

export interface GState {
  opacity?: number;
  "stroke-opacity"?: number;
}

export interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;

  sx: number;
  shy: number;
  shx: number;
  sy: number;
  tx: number;
  ty: number;

  join(separator?: string): string;
  multiply(matrix: Matrix): Matrix;
  decompose(): {
    scale: Matrix;
    translate: Matrix;
    rotate: Matrix;
    skew: Matrix;
  };
  toString(): string;
  inversed(): Matrix;
  applyToPoint(point: Point): Point;
  applyToRectangle(rect: Rectangle): Rectangle;
  clone(): Matrix;
}

export interface Pattern {
  gState?: GState;
  matrix?: Matrix;
}

export interface ShadingPatterStop {
  offset: number;
  color: number[];
}

export type ShadingPatternType = "axial" | "radial";

export declare class ShadingPattern {
  constructor(
    type: ShadingPatternType,
    coords: number[],
    colors: ShadingPatterStop[],
    gState?: GState,
    matrix?: Matrix,
  );
}
export interface ShadingPattern extends Pattern {
  coords: number[];
  colors: ShadingPatterStop[];
}

export declare class TilingPattern {
  constructor(
    boundingBox: number[],
    xStep: number,
    yStep: number,
    gState?: GState,
    matrix?: Matrix,
  );
}

export interface TilingPattern extends Pattern {
  boundingBox: number[];
  xStep: number;
  yStep: number;
}

export default jsPDF;
