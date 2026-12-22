/* eslint-disable no-console */

import { PDFWriter, pdfBytes, streamBytes } from "./libs/pdfWriter.js";
import { parseRGB } from "./libs/rgbcolor.js";
import { graphemes } from "./libs/graphemes.js";
import { toPDFName } from "./libs/pdfname.js";
import { methods, hooks } from "./modules.js";
import { TTFFont } from "./libs/ttffont.js";
import { BidiEngine } from "./libs/bidiEngine.js";
import type * as PDF from "@moritzloewenstein/jspdf";

// Drawing factories support both doc.Matrix(...) and new doc.Matrix(...).
function callable<A extends unknown[], T>(Class: new (...args: A) => T) {
  function create(...args: A) {
    return new Class(...args);
  }
  create.prototype = Class.prototype;
  return create as typeof create & typeof Class;
}

class PubSub {
  private topics: Record<
    string,
    Record<string, [(...args: any[]) => void, boolean]>
  > = Object.create(null);
  private context: object;
  private isSerializing: () => boolean;
  private nextToken = 0;

  constructor(context: object, isSerializing = () => false) {
    if (typeof context !== "object" || context === null) {
      throw new Error(
        "Invalid Context passed to initialize PubSub (jsPDF-module)",
      );
    }
    this.context = context;
    this.isSerializing = isSerializing;
  }

  subscribe(topic: string, callback: (...args: any[]) => void, once = false) {
    if (
      typeof topic !== "string" ||
      typeof callback !== "function" ||
      typeof once !== "boolean"
    ) {
      throw new Error(
        "Invalid arguments passed to PubSub.subscribe (jsPDF-module)",
      );
    }
    const token = String(++this.nextToken);
    const handlers = (this.topics[topic] ??= Object.create(null));
    handlers[token] = [callback, once];
    return token;
  }

  unsubscribe(token: string) {
    for (const topic in this.topics) {
      const handlers = this.topics[topic];
      if (!handlers[token]) continue;
      delete handlers[token];
      if (!Object.keys(handlers).length) delete this.topics[topic];
      return true;
    }
    return false;
  }

  publish(topic: string, ...args: unknown[]) {
    const handlers = this.topics[topic];
    for (const token in handlers) {
      const [callback, once] = handlers[token];
      if (once) this.unsubscribe(token);
      try {
        callback.apply(this.context, args);
      } catch (error) {
        if (
          this.isSerializing() ||
          topic === "preProcessText" ||
          topic === "postProcessText"
        )
          throw error;
        console.error("jsPDF PubSub Error", error.message, error);
      }
    }
  }

  getTopics() {
    return this.topics;
  }
}

class GState {
  id = "";
  objectNumber = -1;
  declare opacity?: number;
  declare "stroke-opacity"?: number;

  constructor(parameters: PDF.GState) {
    for (const key of ["opacity", "stroke-opacity"] as const) {
      if (Object.hasOwn(parameters, key)) this[key] = parameters[key];
    }
  }

  equals(other: PDF.GState) {
    return (
      !!other &&
      this.opacity === other.opacity &&
      this["stroke-opacity"] === other["stroke-opacity"]
    );
  }
}

class Pattern {
  id = "";
  objectNumber = -1;
  gState?: PDF.GState;
  matrix?: PDF.Matrix;

  constructor(gState?: PDF.GState, matrix?: PDF.Matrix) {
    this.gState = gState;
    this.matrix = matrix;
  }
}

class ShadingPattern extends Pattern {
  type: 2 | 3;
  coords: number[];
  colors: PDF.ShadingPatterStop[];

  constructor(
    ...[type, coords, colors, gState, matrix]: ConstructorParameters<
      typeof PDF.ShadingPattern
    >
  ) {
    super(gState, matrix);
    this.type = type === "axial" ? 2 : 3;
    this.coords = coords;
    this.colors = colors;
  }
}

class TilingPattern extends Pattern {
  boundingBox: number[];
  xStep: number;
  yStep: number;
  stream: Uint8Array = new Uint8Array();
  uses = new Set<string>();
  cloneIndex = 0;

  constructor(
    ...[boundingBox, xStep, yStep, gState, matrix]: ConstructorParameters<
      typeof PDF.TilingPattern
    >
  ) {
    super(gState, matrix);
    this.boundingBox = boundingBox;
    this.xStep = xStep;
    this.yStep = yStep;
  }
}

/**
 * Creates new jsPDF document object instance.
 * @name jsPDF
 * @class
 * @param {Object} [options] - Collection of settings initializing the jsPDF-instance
 * @param {string} [options.orientation=portrait] - Orientation of the first page. Possible values are "portrait" or "landscape" (or shortcuts "p" or "l").<br />
 * @param {string} [options.unit=mm] Measurement unit (base unit) to be used when coordinates are specified.<br />
 * Possible values are "pt" (points), "mm", "cm", "in", "px", "pc", "em" or "ex". Note that in order to get the correct scaling for "px"
 * units, you need to enable the hotfix "px_scaling" by setting options.hotfixes = ["px_scaling"].
 * @param {string/Array} [options.format=a4] The format of the first page. Can be:<ul><li>a0 - a10</li><li>b0 - b10</li><li>c0 - c10</li><li>dl</li><li>letter</li><li>government-letter</li><li>legal</li><li>junior-legal</li><li>ledger</li><li>tabloid</li><li>credit-card</li></ul><br />
 * Default is "a4". If you want to use your own format just pass instead of one of the above predefined formats the size as an number-array, e.g. [595.28, 841.89]
 * @param {boolean} [options.putOnlyUsedFonts=false] Only put fonts into the PDF, which were used.
 * @param {boolean} [options.compress=false] Compress the generated PDF.
 * @param {number} [options.precision=16] Precision of the element-positions.
 * @param {number} [options.userUnit=1.0] Not to be confused with the base unit. Please inform yourself before you use it.
 * @param {string[]} [options.hotfixes] An array of strings to enable hotfixes such as correct pixel scaling.
 * @param {number|"smart"} [options.floatPrecision=16]
 * @returns {jsPDF} jsPDF-instance
 * @description
 * ```
 * {
 *  orientation: 'p',
 *  unit: 'mm',
 *  format: 'a4',
 *  putOnlyUsedFonts:true,
 *  floatPrecision: 16 // or "smart", default is 16
 * }
 * ```
 *
 * @constructor
 */
interface jsPDF extends PDF.jsPDF {}
class jsPDF {
  static version = import.meta.env.JSPDF_VERSION || "0.0.0";
  static __bidiEngine__ = BidiEngine;
  internal = {} as PDF.jsPDF["internal"];
  #privateMethods?: Record<string, Function>;
  get __private__() {
    return (this.#privateMethods ??= {
      hpf: this.hpf,
      PubSub: PubSub,
      getPdfVersion: this.#getPdfVersion.bind(this),
      setPdfVersion: this.#setPdfVersion.bind(this),
      getPageFormats: this.#getPageFormats.bind(this),
      getPageFormat: this.#getPageFormat.bind(this),
      combineFontStyleAndFontWeight:
        this.#combineFontStyleAndFontWeight.bind(this),
      roundToPrecision: this.roundToPrecision.bind(this),
      f2: this.f2.bind(this),
      f3: this.#f3.bind(this),
      scale: this.scale.bind(this),
      setPrecision: this.setPrecision.bind(this),
      getFileId: this.#getFileId.bind(this),
      setFileId: this.#setFileId.bind(this),
      convertDateToPDFDate: this.#convertDateToPDFDate.bind(this),
      convertPDFDateToDate: this.#convertPDFDateToDate.bind(this),
      setCreationDate: this.#setCreationDate.bind(this),
      getCreationDate: this.#getCreationDate.bind(this),
      padd2: this.#padd2.bind(this),
      padd2Hex: this.#padd2Hex.bind(this),
      setCustomOutputDestination: this.#setCustomOutputDestination.bind(this),
      resetCustomOutputDestination:
        this.#resetCustomOutputDestination.bind(this),
      out: this.#out.bind(this),
      write: this.#write.bind(this),
      getStandardFonts: this.#getStandardFonts.bind(this),
      setFontSize: this.setFontSize.bind(this),
      getFontSize: this.getFontSize.bind(this),
      setR2L: this.setR2L.bind(this),
      getR2L: this.getR2L.bind(this),
      setZoomMode: this.#setZoomMode.bind(this),
      getZoomMode: this.#getZoomMode.bind(this),
      setPageMode: this.#setPageMode.bind(this),
      getPageMode: this.#getPageMode.bind(this),
      setLayoutMode: this.#setLayoutMode.bind(this),
      getLayoutMode: this.#getLayoutMode.bind(this),
      setDisplayMode: this.setDisplayMode.bind(this),
      getDocumentProperty: this.#getDocumentProperty.bind(this),
      getDocumentProperties: this.#getDocumentProperties.bind(this),
      setDocumentProperties: this.setDocumentProperties.bind(this),
      setDocumentProperty: this.#setDocumentProperty.bind(this),
      newObject: this.#newObject.bind(this),
      newObjectDeferred: this.#newObjectDeferred.bind(this),
      newAdditionalObject: this.#newAdditionalObject.bind(this),
      decodeColorString: this.#decodeColorString.bind(this),
      encodeColorString: this.#encodeColorString.bind(this),
      getFilters: this.#getFilters.bind(this),
      putStream: this.#putStream.bind(this),
      putPage: this.#putPage.bind(this),
      putPages: this.#putPages.bind(this),
      pdfEscape: this.pdfEscape.bind(this),
      beginPage: this.#beginPage.bind(this),
      getNumberOfPages: this.getNumberOfPages.bind(this),
      putInfo: this.#putInfo.bind(this),
      putCatalog: this.#putCatalog.bind(this),
      putTrailer: this.#putTrailer.bind(this),
      putHeader: this.#putHeader.bind(this),
      putXRef: this.#putXRef.bind(this),
      buildDocument: this.#buildDocument.bind(this),
      getPageInfo: this.getPageInfo.bind(this),
      getPageInfoByObjId: this.#getPageInfoByObjId.bind(this),
      getCurrentPageInfo: this.getCurrentPageInfo.bind(this),
      text: this.text.bind(this),
      clip: this.clip.bind(this),
      discardPath: this.discardPath.bind(this),
      isValidStyle: this.#isValidStyle.bind(this),
      setDefaultPathOperation: this.setDefaultPathOperation.bind(this),
      getStyle: this.getStyle.bind(this),
      line: this.line.bind(this),
      lines: this.lines.bind(this),
      rect: this.rect.bind(this),
      triangle: this.triangle.bind(this),
      roundedRect: this.roundedRect.bind(this),
      ellipse: this.ellipse.bind(this),
      circle: this.circle.bind(this),
      getFont: this.getFont.bind(this),
      getFontList: this.getFontList.bind(this),
      getLineWidth: this.getLineWidth.bind(this),
      setLineWidth: this.setLineWidth.bind(this),
      setLineDash: this.setLineDashPattern.bind(this),
      getLineHeight: this.getLineHeight.bind(this),
      setLineHeightFactor: this.setLineHeightFactor.bind(this),
      getLineHeightFactor: this.getLineHeightFactor.bind(this),
      getHorizontalCoordinate: this.#getHorizontalCoordinate.bind(this),
      getVerticalCoordinate: this.#getVerticalCoordinate.bind(this),
      getHorizontalCoordinateString:
        this.getHorizontalCoordinateString.bind(this),
      getVerticalCoordinateString: this.getVerticalCoordinateString.bind(this),
      getStrokeColor: this.getDrawColor.bind(this),
      setStrokeColor: this.setDrawColor.bind(this),
      getFillColor: this.getFillColor.bind(this),
      setFillColor: this.setFillColor.bind(this),
      getTextColor: this.getTextColor.bind(this),
      setTextColor: this.setTextColor.bind(this),
      getCharSpace: this.getCharSpace.bind(this),
      setCharSpace: this.setCharSpace.bind(this),
      setLineCap: this.setLineCap.bind(this),
      setLineJoin: this.setLineJoin.bind(this),
      setLineMiterLimit: this.setMiterLimit.bind(this),
      setMiterLimit: this.setMiterLimit.bind(this),
    });
  }

  constructor(
    options: PDF.jsPDFOptions | PDF.jsPDFOptions["orientation"] = {},
    unit?: PDF.jsPDFOptions["unit"],
    format?: PDF.jsPDFOptions["format"],
    compress?: boolean,
  ) {
    const settings =
      typeof options === "string" ? { orientation: options } : options;
    this.#initialize({ unit, format, compress, ...settings });
  }
  #unit: string | number;
  #orientation: string;
  #format: string | number[];
  #compress: boolean;
  #filters: string[];
  #userUnit: number;
  #precision: number;
  #floatPrecision: number | "smart";
  #defaultPathOperation: string;
  #putOnlyUsedFonts: boolean;
  #usedFonts = {};
  #pdfVersion = "1.3";
  #pageFormats = {
    a0: [2383.94, 3370.39],
    a1: [1683.78, 2383.94],
    a2: [1190.55, 1683.78],
    a3: [841.89, 1190.55],
    a4: [595.28, 841.89],
    a5: [419.53, 595.28],
    a6: [297.64, 419.53],
    a7: [209.76, 297.64],
    a8: [147.4, 209.76],
    a9: [104.88, 147.4],
    a10: [73.7, 104.88],
    b0: [2834.65, 4008.19],
    b1: [2004.09, 2834.65],
    b2: [1417.32, 2004.09],
    b3: [1000.63, 1417.32],
    b4: [708.66, 1000.63],
    b5: [498.9, 708.66],
    b6: [354.33, 498.9],
    b7: [249.45, 354.33],
    b8: [175.75, 249.45],
    b9: [124.72, 175.75],
    b10: [87.87, 124.72],
    c0: [2599.37, 3676.54],
    c1: [1836.85, 2599.37],
    c2: [1298.27, 1836.85],
    c3: [918.43, 1298.27],
    c4: [649.13, 918.43],
    c5: [459.21, 649.13],
    c6: [323.15, 459.21],
    c7: [229.61, 323.15],
    c8: [161.57, 229.61],
    c9: [113.39, 161.57],
    c10: [79.37, 113.39],
    dl: [311.81, 623.62],
    letter: [612, 792],
    "government-letter": [576, 756],
    legal: [612, 1008],
    "junior-legal": [576, 360],
    ledger: [1224, 792],
    tabloid: [792, 1224],
    "credit-card": [153, 243],
  };
  #ApiMode = {
    COMPAT: "compat",
    ADVANCED: "advanced",
  };
  #apiMode: string;
  #hpf: (value: number) => string;
  declare hpf: (value: number) => string;
  declare identityMatrix: PDF.Matrix;
  declare setLineDash: PDF.jsPDF["setLineDashPattern"];
  declare deflate: (bytes: Uint8Array) => Uint8Array;
  declare processDataByFilters: (
    data: Uint8Array,
    filters: string[],
  ) => { data: Uint8Array; reverseChain: string };
  #fileId = "00000000000000000000000000000000";
  #creationDate: string;
  #objectNumber = 0;
  #offsets = [];
  #content = new PDFWriter();
  #additionalObjects = [];
  #pages = [];
  #currentPage: number;
  #hasCustomDestination = false;
  #outputDestination: PDFWriter | (string | Uint8Array)[];
  #standardFonts = [
    ["Helvetica", "helvetica", "normal", "WinAnsiEncoding"],
    ["Helvetica-Bold", "helvetica", "bold", "WinAnsiEncoding"],
    ["Helvetica-Oblique", "helvetica", "italic", "WinAnsiEncoding"],
    ["Helvetica-BoldOblique", "helvetica", "bolditalic", "WinAnsiEncoding"],
    ["Courier", "courier", "normal", "WinAnsiEncoding"],
    ["Courier-Bold", "courier", "bold", "WinAnsiEncoding"],
    ["Courier-Oblique", "courier", "italic", "WinAnsiEncoding"],
    ["Courier-BoldOblique", "courier", "bolditalic", "WinAnsiEncoding"],
    ["Times-Roman", "times", "normal", "WinAnsiEncoding"],
    ["Times-Bold", "times", "bold", "WinAnsiEncoding"],
    ["Times-Italic", "times", "italic", "WinAnsiEncoding"],
    ["Times-BoldItalic", "times", "bolditalic", "WinAnsiEncoding"],
    ["ZapfDingbats", "zapfdingbats", "normal", null],
    ["Symbol", "symbol", "normal", null],
  ];
  #activeFontSize: number;
  #R2L: boolean;
  #zoomMode: string | number;
  #pageMode: string;
  #layoutMode: string;
  #documentProperties = {
    title: "",
    subject: "",
    author: "",
    keywords: "",
    creator: "",
  };
  #fonts = {};
  #fontmap = {};
  #activeFontKey: string;
  #graphicsStateStack = [];
  #patterns = {};
  #patternMap = {};
  #patternCount = 0;
  #patternUses?: Set<string>;
  #gStates = {};
  #gStatesMap = {};
  #activeGState = null;
  #scaleFactor: number;
  #page = 0;
  #pagesContext = [];
  #serializing = false;
  #events: PubSub;
  #hotfixes: string[];
  #renderTargets = {};
  #renderTargetMap = {};
  #renderTargetStack = [];
  #pageX: number;
  #pageY: number;
  #pageMatrix;
  #Matrix;
  #identityMatrix;
  #rootDictionaryObjId: number;
  #resourceDictionaryObjId: number;
  #lineWidth: number;
  #lineHeightFactor: number;
  #strokeColor: string;
  #fillColor: string;
  #textColor: string;
  #activeCharSpace: number;
  #lineCapID = 0;
  #lineJoinID = 0;
  #miterLimit: number;
  #Point;
  #Rectangle;
  #RenderTarget;
  #initialize(options: DocumentOptions) {
    const pdfDoc = this;
    if (options.encryption != null) {
      throw new Error(
        "PDF encryption is no longer supported. Refusing to create an unencrypted document.",
      );
    }
    this.#unit = options.unit || "mm";
    this.#orientation = (options.orientation || "p").toLowerCase();
    this.#format = options.format || "a4";
    this.#compress = options.compress ?? options.compressPdf;
    this.#filters = options.filters ?? (this.#compress ? ["FlateEncode"] : []);
    this.#userUnit =
      typeof options.userUnit === "number" ? Math.abs(options.userUnit) : 1;
    this.#precision = options.precision;
    this.#floatPrecision = options.floatPrecision ?? 16;
    this.#defaultPathOperation = options.defaultPathOperation || "S";
    this.#putOnlyUsedFonts = options.putOnlyUsedFonts ?? false;
    this.#apiMode = this.#ApiMode.COMPAT;
    if (typeof this.#floatPrecision === "number") {
      this.#hpf = this.hpf = function (number) {
        if (isNaN(number)) {
          throw new Error("Invalid argument passed to jsPDF.hpf");
        }
        return pdfDoc.roundToPrecision(number, pdfDoc.#floatPrecision);
      };
    } else if (this.#floatPrecision === "smart") {
      this.#hpf = this.hpf = function (number) {
        if (isNaN(number)) {
          throw new Error("Invalid argument passed to jsPDF.hpf");
        }
        if (number > -1 && number < 1) {
          return pdfDoc.roundToPrecision(number, 16);
        } else {
          return pdfDoc.roundToPrecision(number, 5);
        }
      };
    } else {
      this.#hpf = this.hpf = function (number) {
        if (isNaN(number)) {
          throw new Error("Invalid argument passed to jsPDF.hpf");
        }
        return pdfDoc.roundToPrecision(number, 16);
      };
    }
    this.#outputDestination = this.#content;
    this.#activeFontSize = options.fontSize || 16;
    this.#R2L = options.R2L || false;
    this.setProperties = this.setDocumentProperties.bind(this);
    this.#events = new PubSub(this, () => this.#serializing);
    this.#hotfixes = options.hotfixes || [];
    this.#Matrix = class Matrix implements PDF.Matrix {
      private _matrix: number[];
      constructor(
        sx?: number,
        shy?: number,
        shx?: number,
        sy?: number,
        tx?: number,
        ty?: number,
      ) {
        if (isNaN(sx)) sx = 1;
        if (isNaN(shy)) shy = 0;
        if (isNaN(shx)) shx = 0;
        if (isNaN(sy)) sy = 1;
        if (isNaN(tx)) tx = 0;
        if (isNaN(ty)) ty = 0;

        this._matrix = [sx, shy, shx, sy, tx, ty];
      }

      /**
       * @name sx
       * @memberof Matrix#
       */
      get sx() {
        return this._matrix[0];
      }
      set sx(value: number) {
        this._matrix[0] = value;
      }

      /**
       * @name shy
       * @memberof Matrix#
       */
      get shy() {
        return this._matrix[1];
      }
      set shy(value: number) {
        this._matrix[1] = value;
      }

      /**
       * @name shx
       * @memberof Matrix#
       */
      get shx() {
        return this._matrix[2];
      }
      set shx(value: number) {
        this._matrix[2] = value;
      }

      /**
       * @name sy
       * @memberof Matrix#
       */
      get sy() {
        return this._matrix[3];
      }
      set sy(value: number) {
        this._matrix[3] = value;
      }

      /**
       * @name tx
       * @memberof Matrix#
       */
      get tx() {
        return this._matrix[4];
      }
      set tx(value: number) {
        this._matrix[4] = value;
      }

      /**
       * @name ty
       * @memberof Matrix#
       */
      get ty() {
        return this._matrix[5];
      }
      set ty(value: number) {
        this._matrix[5] = value;
      }

      get a() {
        return this._matrix[0];
      }
      set a(value: number) {
        this._matrix[0] = value;
      }

      get b() {
        return this._matrix[1];
      }
      set b(value: number) {
        this._matrix[1] = value;
      }

      get c() {
        return this._matrix[2];
      }
      set c(value: number) {
        this._matrix[2] = value;
      }

      get d() {
        return this._matrix[3];
      }
      set d(value: number) {
        this._matrix[3] = value;
      }

      get e() {
        return this._matrix[4];
      }
      set e(value: number) {
        this._matrix[4] = value;
      }

      get f() {
        return this._matrix[5];
      }
      set f(value: number) {
        this._matrix[5] = value;
      }

      /**
       * @name rotation
       * @memberof Matrix#
       */
      get rotation() {
        return Math.atan2(this.shx, this.sx);
      }

      /**
       * @name scaleX
       * @memberof Matrix#
       */
      get scaleX() {
        return this.decompose().scale.sx;
      }

      /**
       * @name scaleY
       * @memberof Matrix#
       */
      get scaleY() {
        return this.decompose().scale.sy;
      }

      /**
       * @name isIdentity
       * @memberof Matrix#
       */
      get isIdentity() {
        if (this.sx !== 1) {
          return false;
        }
        if (this.shy !== 0) {
          return false;
        }
        if (this.shx !== 0) {
          return false;
        }
        if (this.sy !== 1) {
          return false;
        }
        if (this.tx !== 0) {
          return false;
        }
        if (this.ty !== 0) {
          return false;
        }
        return true;
      }

      /**
       * Join the Matrix Values to a String
       *
       * @function join
       * @param {string} separator Specifies a string to separate each pair of adjacent elements of the array. The separator is converted to a string if necessary. If omitted, the array elements are separated with a comma (","). If separator is an empty string, all elements are joined without any characters in between them.
       * @returns {string} A string with all array elements joined.
       * @memberof Matrix#
       */
      join(separator?: string) {
        return [this.sx, this.shy, this.shx, this.sy, this.tx, this.ty]
          .map(pdfDoc.#hpf)
          .join(separator);
      }

      /**
       * Multiply the matrix with given Matrix
       *
       * @function multiply
       * @param matrix
       * @returns {Matrix}
       * @memberof Matrix#
       */
      multiply(matrix) {
        var sx = matrix.sx * this.sx + matrix.shy * this.shx;
        var shy = matrix.sx * this.shy + matrix.shy * this.sy;
        var shx = matrix.shx * this.sx + matrix.sy * this.shx;
        var sy = matrix.shx * this.shy + matrix.sy * this.sy;
        var tx = matrix.tx * this.sx + matrix.ty * this.shx + this.tx;
        var ty = matrix.tx * this.shy + matrix.ty * this.sy + this.ty;

        return new pdfDoc.#Matrix(sx, shy, shx, sy, tx, ty);
      }

      /**
       * @function decompose
       * @memberof Matrix#
       */
      decompose() {
        var a = this.sx;
        var b = this.shy;
        var c = this.shx;
        var d = this.sy;
        var e = this.tx;
        var f = this.ty;

        var scaleX = Math.sqrt(a * a + b * b);
        a /= scaleX;
        b /= scaleX;

        var shear = a * c + b * d;
        c -= a * shear;
        d -= b * shear;

        var scaleY = Math.sqrt(c * c + d * d);
        c /= scaleY;
        d /= scaleY;
        shear /= scaleY;

        if (a * d < b * c) {
          a = -a;
          b = -b;
          shear = -shear;
          scaleX = -scaleX;
        }

        return {
          scale: new pdfDoc.#Matrix(scaleX, 0, 0, scaleY, 0, 0),
          translate: new pdfDoc.#Matrix(1, 0, 0, 1, e, f),
          rotate: new pdfDoc.#Matrix(a, b, -b, a, 0, 0),
          skew: new pdfDoc.#Matrix(1, 0, shear, 1, 0, 0),
        };
      }

      /**
       * @function toString
       * @memberof Matrix#
       */
      toString() {
        return this.join(" ");
      }

      /**
       * @function inversed
       * @memberof Matrix#
       */
      inversed() {
        var a = this.sx,
          b = this.shy,
          c = this.shx,
          d = this.sy,
          e = this.tx,
          f = this.ty;

        var quot = 1 / (a * d - b * c);

        var aInv = d * quot;
        var bInv = -b * quot;
        var cInv = -c * quot;
        var dInv = a * quot;
        var eInv = -aInv * e - cInv * f;
        var fInv = -bInv * e - dInv * f;

        return new pdfDoc.#Matrix(aInv, bInv, cInv, dInv, eInv, fInv);
      }

      /**
       * @function applyToPoint
       * @memberof Matrix#
       */
      applyToPoint(pt) {
        var x = pt.x * this.sx + pt.y * this.shx + this.tx;
        var y = pt.x * this.shy + pt.y * this.sy + this.ty;
        return new pdfDoc.#Point(x, y);
      }

      /**
       * @function applyToRectangle
       * @memberof Matrix#
       */
      applyToRectangle(rect) {
        var pt1 = this.applyToPoint(rect);
        var pt2 = this.applyToPoint(
          new pdfDoc.#Point(rect.x + rect.w, rect.y + rect.h),
        );
        return new pdfDoc.#Rectangle(
          pt1.x,
          pt1.y,
          pt2.x - pt1.x,
          pt2.y - pt1.y,
        );
      }

      /**
       * Clone the Matrix
       *
       * @function clone
       * @memberof Matrix#
       * @name clone
       * @instance
       */
      clone() {
        var sx = this.sx;
        var shy = this.shy;
        var shx = this.shx;
        var sy = this.sy;
        var tx = this.tx;
        var ty = this.ty;

        return new pdfDoc.#Matrix(sx, shy, shx, sy, tx, ty);
      }
    };
    this.Matrix = callable(this.#Matrix);
    this.#identityMatrix = new this.#Matrix(1, 0, 0, 1, 0, 0);
    this.unitMatrix = this.identityMatrix = this.#identityMatrix;
    this.ShadingPattern = callable(ShadingPattern);
    this.TilingPattern = callable(TilingPattern);
    this.#rootDictionaryObjId = this.#newObjectDeferred();
    this.#resourceDictionaryObjId = this.#newObjectDeferred();
    switch (this.#unit) {
      case "pt":
        this.#scaleFactor = 1;
        break;
      case "mm":
        this.#scaleFactor = 72 / 25.4;
        break;
      case "cm":
        this.#scaleFactor = 72 / 2.54;
        break;
      case "in":
        this.#scaleFactor = 72;
        break;
      case "px":
        if (this.#hasHotfix("px_scaling") == true) {
          this.#scaleFactor = 72 / 96;
        } else {
          this.#scaleFactor = 96 / 72;
        }
        break;
      case "pc":
        this.#scaleFactor = 12;
        break;
      case "em":
        this.#scaleFactor = 12;
        break;
      case "ex":
        this.#scaleFactor = 6;
        break;
      default:
        if (typeof this.#unit === "number") {
          this.#scaleFactor = this.#unit;
        } else {
          throw new Error("Invalid unit: " + this.#unit);
        }
    }
    this.#setCreationDate();
    this.#setFileId();
    this.#lineWidth = options.lineWidth || 0.200025;
    this.setLineDash = this.setLineDashPattern.bind(this);
    this.setLineHeightFactor(options.lineHeight);
    this.#strokeColor = options.strokeColor || "0 G";
    this.#fillColor = options.fillColor || "0 g";
    this.#textColor = options.textColor || "0 g";
    this.#activeCharSpace = options.charSpace;
    this.CapJoinStyles = {
      0: 0,
      butt: 0,
      but: 0,
      miter: 0,
      1: 1,
      round: 1,
      rounded: 1,
      circle: 1,
      2: 2,
      projecting: 2,
      project: 2,
      square: 2,
      bevel: 2,
    };
    this.setLineMiterLimit = this.setMiterLimit.bind(this);
    this.GState = callable(GState);
    this.#Point = class Point {
      declare x: number;
      declare y: number;
      declare type: string;
      constructor(x = 0, y = 0) {
        var _x = x || 0;
        Object.defineProperty(this, "x", {
          enumerable: true,
          get: function () {
            return _x;
          },
          set: function (value) {
            if (!isNaN(value)) {
              _x = parseFloat(value);
            }
          },
        });

        var _y = y || 0;
        Object.defineProperty(this, "y", {
          enumerable: true,
          get: function () {
            return _y;
          },
          set: function (value) {
            if (!isNaN(value)) {
              _y = parseFloat(value);
            }
          },
        });

        var _type = "pt";
        Object.defineProperty(this, "type", {
          enumerable: true,
          get: function () {
            return _type;
          },
          set: function (value) {
            _type = value.toString();
          },
        });
      }
    };
    this.#Rectangle = class Rectangle extends pdfDoc.#Point {
      declare w: number;
      declare h: number;
      constructor(x = 0, y = 0, w = 0, h = 0) {
        super(x, y);
        this.type = "rect";

        var _w = w || 0;
        Object.defineProperty(this, "w", {
          enumerable: true,
          get: function () {
            return _w;
          },
          set: function (value) {
            if (!isNaN(value)) {
              _w = parseFloat(value);
            }
          },
        });

        var _h = h || 0;
        Object.defineProperty(this, "h", {
          enumerable: true,
          get: function () {
            return _h;
          },
          set: function (value) {
            if (!isNaN(value)) {
              _h = parseFloat(value);
            }
          },
        });
      }
    };
    this.#RenderTarget = class RenderTarget {
      page = pdfDoc.#page;
      currentPage = pdfDoc.#currentPage;
      pages = pdfDoc.#pages.slice(0);
      pagesContext = pdfDoc.#pagesContext.slice(0);
      x = pdfDoc.#pageX;
      y = pdfDoc.#pageY;
      matrix = pdfDoc.#pageMatrix;
      width = pdfDoc.#getUnscaledPageWidth(pdfDoc.#currentPage);
      height = pdfDoc.#getUnscaledPageHeight(pdfDoc.#currentPage);
      outputDestination = pdfDoc.#outputDestination;
      patternUses = pdfDoc.#patternUses;

      id = ""; // set by endFormObject()
      objectNumber = -1; // will be set by putXObject()

      restore() {
        pdfDoc.#page = this.page;
        pdfDoc.#currentPage = this.currentPage;
        pdfDoc.#pagesContext = this.pagesContext;
        pdfDoc.#pages = this.pages;
        pdfDoc.#pageX = this.x;
        pdfDoc.#pageY = this.y;
        pdfDoc.#pageMatrix = this.matrix;
        pdfDoc.#setPageWidthWithoutScaling(pdfDoc.#currentPage, this.width);
        pdfDoc.#setPageHeightWithoutScaling(pdfDoc.#currentPage, this.height);
        pdfDoc.#outputDestination = this.outputDestination;
        pdfDoc.#patternUses = this.patternUses;
      }
    };
    Object.assign(this, methods);
    for (const codec of options.imageCodecs ?? []) {
      for (const format of codec.formats)
        this["process" + format] = codec.process;
    }
    this.deflate = options.compression ?? missingCompression;
    for (const [topic, handler] of hooks)
      this.#events.subscribe(topic, handler);
    const internal = {
      pdfEscape: this.pdfEscape.bind(this),
      getStyle: this.getStyle.bind(this),
      getFont: this.getFont.bind(this),
      getFontSize: this.getFontSize.bind(this),
      getCharSpace: this.getCharSpace.bind(this),
      getTextColor: this.getTextColor.bind(this),
      getLineHeight: this.getLineHeight.bind(this),
      getLineHeightFactor: this.getLineHeightFactor.bind(this),
      getLineWidth: this.getLineWidth.bind(this),
      write: this.#write.bind(this),
      getHorizontalCoordinate: this.#getHorizontalCoordinate.bind(this),
      getVerticalCoordinate: this.#getVerticalCoordinate.bind(this),
      getCoordinateString: this.getHorizontalCoordinateString.bind(this),
      getVerticalCoordinateString: this.getVerticalCoordinateString.bind(this),
      collections: {},
      newObject: this.#newObject.bind(this),
      newAdditionalObject: this.#newAdditionalObject.bind(this),
      newObjectDeferred: this.#newObjectDeferred.bind(this),
      newObjectDeferredBegin: this.#newObjectDeferredBegin.bind(this),
      getFilters: this.#getFilters.bind(this),
      putStream: this.#putStream.bind(this),
      events: this.#events,
      scaleFactor: this.#scaleFactor,
      pageSize: {
        get width() {
          return this.getWidth();
        },
        set width(value: number) {
          this.setWidth(value);
        },
        get height() {
          return this.getHeight();
        },
        set height(value: number) {
          this.setHeight(value);
        },
        getWidth: function () {
          return pdfDoc.getPageWidth(pdfDoc.#currentPage);
        },
        setWidth: function (value) {
          pdfDoc.setPageWidth(pdfDoc.#currentPage, value);
        },
        getHeight: function () {
          return pdfDoc.getPageHeight(pdfDoc.#currentPage);
        },
        setHeight: function (value) {
          pdfDoc.setPageHeight(pdfDoc.#currentPage, value);
        },
      },
      getNumberOfPages: this.getNumberOfPages.bind(this),
      get pages() {
        return pdfDoc.#pages;
      },
      out: this.#out.bind(this),
      f2: this.f2.bind(this),
      f3: this.#f3.bind(this),
      getPageInfo: this.getPageInfo.bind(this),
      getPageInfoByObjId: this.#getPageInfoByObjId.bind(this),
      getCurrentPageInfo: this.getCurrentPageInfo.bind(this),
      getPDFVersion: this.#getPdfVersion.bind(this),
      Point: this.#Point,
      Rectangle: this.#Rectangle,
      Matrix: this.Matrix,
      hasHotfix: this.#hasHotfix.bind(this), //Expose the hasHotfix check so plugins can also check them.
    };
    this.internal = internal;
    this.#addFonts(this.#standardFonts);
    this.#activeFontKey = "F1";
    this.#_addPage(this.#format, this.#orientation);
    this.#events.publish("initialized");
  }
  #getPdfVersion() {
    return this.#pdfVersion;
  }

  #setPdfVersion(value) {
    this.#pdfVersion = value;
  }

  #getPageFormats() {
    return this.#pageFormats;
  }

  #getPageFormat(value) {
    return this.#pageFormats[value];
  }

  #advancedAPI() {
    // prepend global change of basis matrix
    // (Now, instead of converting every coordinate to the pdf coordinate system, we apply a matrix
    // that does this job for us (however, texts, images and similar objects must be drawn bottom up))
    this.saveGraphicsState();
    this.#out(
      new this.#Matrix(
        this.#scaleFactor,
        0,
        0,
        -this.#scaleFactor,
        0,
        this.getPageHeight() * this.#scaleFactor,
      ).toString() + " cm",
    );
    this.setFontSize(this.getFontSize() / this.#scaleFactor);

    // The default in MrRio's implementation is "S" (stroke), whereas the default in the yWorks implementation
    // was "n" (none). Although this has nothing to do with transforms, we should use the API switch here.
    this.#defaultPathOperation = "n";

    this.#apiMode = this.#ApiMode.ADVANCED;
  }

  #compatAPI() {
    this.restoreGraphicsState();
    this.#defaultPathOperation = "S";
    this.#apiMode = this.#ApiMode.COMPAT;
  }

  /**
   * @function combineFontStyleAndFontWeight
   * @param {string} fontStyle Fontstyle or variant. Example: "italic".
   * @param {number | string} fontWeight Weight of the Font. Example: "normal" | 400
   * @returns {string}
   * @private
   */
  #combineFontStyleAndFontWeight(fontStyle, fontWeight) {
    if (
      (fontStyle == "bold" && fontWeight == "normal") ||
      (fontStyle == "bold" && fontWeight == 400) ||
      (fontStyle == "normal" && fontWeight == "italic") ||
      (fontStyle == "bold" && fontWeight == "italic")
    ) {
      throw new Error("Invalid Combination of fontweight and fontstyle");
    }
    if (fontWeight) {
      fontStyle =
        fontWeight == 400 || fontWeight === "normal"
          ? fontStyle === "italic"
            ? "italic"
            : "normal"
          : (fontWeight == 700 || fontWeight === "bold") &&
              fontStyle === "normal"
            ? "bold"
            : (fontWeight == 700 ? "bold" : fontWeight) + "" + fontStyle;
    }
    return fontStyle;
  }

  /**
   * @callback ApiSwitchBody
   * @param {jsPDF} pdf
   */

  /**
   * For compatibility reasons jsPDF offers two API modes which differ in the way they convert between the the usual
   * screen coordinates and the PDF coordinate system.
   *   - "compat": Offers full compatibility across all plugins but does not allow arbitrary transforms
   *   - "advanced": Allows arbitrary transforms and more advanced features like pattern fills. Some plugins might
   *     not support this mode, though.
   * Initial mode is "compat".
   *
   * You can either provide a callback to the body argument, which means that jsPDF will automatically switch back to
   * the original API mode afterwards; or you can omit the callback and switch back manually using {@link compatAPI}.
   *
   * Note, that the calls to {@link saveGraphicsState} and {@link restoreGraphicsState} need to be balanced within the
   * callback or between calls of this method and its counterpart {@link compatAPI}. Calls to {@link beginFormObject}
   * or {@link beginTilingPattern} need to be closed by their counterparts before switching back to "compat" API mode.
   *
   * @param {ApiSwitchBody=} body When provided, this callback will be called after the API mode has been switched.
   * The API mode will be switched back automatically afterwards.
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name advancedAPI
   */
  advancedAPI(body?: (doc: this) => void) {
    var doSwitch = this.#apiMode === this.#ApiMode.COMPAT;

    if (doSwitch) {
      this.#advancedAPI();
    }

    if (typeof body !== "function") {
      return this;
    }

    try {
      body(this);
    } finally {
      if (doSwitch) this.#compatAPI();
    }

    return this;
  }

  /**
   * Switches to "compat" API mode. See {@link advancedAPI} for more details.
   *
   * @param {ApiSwitchBody=} body When provided, this callback will be called after the API mode has been switched.
   * The API mode will be switched back automatically afterwards.
   * @return {jsPDF}
   * @memberof jsPDF#
   * @name compatApi
   */
  compatAPI(body?: (doc: this) => void) {
    var doSwitch = this.#apiMode === this.#ApiMode.ADVANCED;

    if (doSwitch) {
      this.#compatAPI();
    }

    if (typeof body !== "function") {
      return this;
    }

    try {
      body(this);
    } finally {
      if (doSwitch) this.#advancedAPI();
    }

    return this;
  }

  /**
   * @return {boolean} True iff the current API mode is "advanced". See {@link advancedAPI}.
   * @memberof jsPDF#
   * @name isAdvancedAPI
   */
  isAdvancedAPI() {
    return this.#apiMode === this.#ApiMode.ADVANCED;
  }

  #advancedApiModeTrap(methodName) {
    if (this.#apiMode !== this.#ApiMode.ADVANCED) {
      throw new Error(
        methodName +
          " is only available in 'advanced' API mode. " +
          "You need to call advancedAPI() first.",
      );
    }
  }

  roundToPrecision(number, parmPrecision) {
    var tmpPrecision = this.#precision || parmPrecision;
    if (isNaN(number) || isNaN(tmpPrecision)) {
      throw new Error("Invalid argument passed to jsPDF.roundToPrecision");
    }
    return number.toFixed(tmpPrecision).replace(/0+$/, "");
  }

  f2(number) {
    if (isNaN(number)) {
      throw new Error("Invalid argument passed to jsPDF.f2");
    }
    return this.roundToPrecision(number, 2);
  }

  #f3(number) {
    if (isNaN(number)) {
      throw new Error("Invalid argument passed to jsPDF.f3");
    }
    return this.roundToPrecision(number, 3);
  }

  scale(number) {
    if (isNaN(number)) {
      throw new Error("Invalid argument passed to jsPDF.scale");
    }
    if (this.#apiMode === this.#ApiMode.COMPAT) {
      return number * this.#scaleFactor;
    } else if (this.#apiMode === this.#ApiMode.ADVANCED) {
      return number;
    }
  }

  #transformY(y) {
    if (this.#apiMode === this.#ApiMode.COMPAT) {
      return this.getPageHeight() - y;
    } else if (this.#apiMode === this.#ApiMode.ADVANCED) {
      return y;
    }
  }

  #transformScaleY(y) {
    return this.scale(this.#transformY(y));
  }

  /**
   * @name setPrecision
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {string} precision
   * @returns {jsPDF}
   */
  setPrecision(value) {
    if (typeof parseInt(value, 10) === "number") {
      this.#precision = parseInt(value, 10);
    }
  }

  #getFileId() {
    return this.#fileId;
  }

  #setFileId(value?: string) {
    if (typeof value !== "undefined" && /^[a-fA-F0-9]{32}$/.test(value)) {
      this.#fileId = value.toUpperCase();
    } else {
      this.#fileId = this.#fileId
        .split("")
        .map(function () {
          return "ABCDEF0123456789".charAt(Math.floor(Math.random() * 16));
        })
        .join("");
    }

    return this.#fileId;
  }

  /**
   * @name setFileId
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {string} value GUID.
   * @returns {jsPDF}
   */
  setFileId(value) {
    this.#setFileId(value);
    return this;
  }

  /**
   * @name getFileId
   * @memberof jsPDF#
   * @function
   * @instance
   *
   * @returns {string} GUID.
   */
  getFileId() {
    return this.#getFileId();
  }

  #convertDateToPDFDate(parmDate) {
    var result = "";
    var tzoffset = parmDate.getTimezoneOffset(),
      tzsign = tzoffset < 0 ? "+" : "-",
      tzhour = Math.floor(Math.abs(tzoffset / 60)),
      tzmin = Math.abs(tzoffset % 60),
      timeZoneString = [
        tzsign,
        this.#padd2(tzhour),
        "'",
        this.#padd2(tzmin),
        "'",
      ].join("");

    result = [
      "D:",
      parmDate.getFullYear(),
      this.#padd2(parmDate.getMonth() + 1),
      this.#padd2(parmDate.getDate()),
      this.#padd2(parmDate.getHours()),
      this.#padd2(parmDate.getMinutes()),
      this.#padd2(parmDate.getSeconds()),
      timeZoneString,
    ].join("");
    return result;
  }

  #convertPDFDateToDate(parmPDFDate) {
    var year = parseInt(parmPDFDate.slice(2, 6), 10);
    var month = parseInt(parmPDFDate.slice(6, 8), 10) - 1;
    var date = parseInt(parmPDFDate.slice(8, 10), 10);
    var hour = parseInt(parmPDFDate.slice(10, 12), 10);
    var minutes = parseInt(parmPDFDate.slice(12, 14), 10);
    var seconds = parseInt(parmPDFDate.slice(14, 16), 10);
    // var timeZoneHour = parseInt(parmPDFDate.slice(16, 18), 10);
    // var timeZoneMinutes = parseInt(parmPDFDate.slice(20, 22), 10);

    var resultingDate = new Date(year, month, date, hour, minutes, seconds, 0);
    return resultingDate;
  }

  #setCreationDate(date?: Date | string) {
    var tmpCreationDateString;
    var regexPDFCreationDate =
      /^D:(20[0-2][0-9]|203[0-7]|19[7-9][0-9])(0[0-9]|1[0-2])([0-2][0-9]|3[0-1])(0[0-9]|1[0-9]|2[0-3])(0[0-9]|[1-5][0-9])(0[0-9]|[1-5][0-9])(\+0[0-9]|\+1[0-4]|-0[0-9]|-1[0-1])'(0[0-9]|[1-5][0-9])'?$/;
    if (typeof date === "undefined") {
      date = new Date();
    }

    if (date instanceof Date) {
      tmpCreationDateString = this.#convertDateToPDFDate(date);
    } else if (regexPDFCreationDate.test(date)) {
      tmpCreationDateString = date;
    } else {
      throw new Error("Invalid argument passed to jsPDF.setCreationDate");
    }
    this.#creationDate = tmpCreationDateString;
    return this.#creationDate;
  }

  #getCreationDate(type) {
    let result: string | Date = this.#creationDate;
    if (type === "jsDate") {
      result = this.#convertPDFDateToDate(this.#creationDate);
    }
    return result;
  }

  /**
   * @name setCreationDate
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {Object} date
   * @returns {jsPDF}
   */
  setCreationDate(date) {
    this.#setCreationDate(date);
    return this;
  }

  /**
   * @name getCreationDate
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {Object} type
   * @returns {Object}
   */
  getCreationDate(type: "jsDate"): Date;
  getCreationDate(): string;
  getCreationDate(type?: string): string | Date;
  getCreationDate(type?: string) {
    return this.#getCreationDate(type);
  }

  #padd2(number) {
    return ("0" + parseInt(number)).slice(-2);
  }

  #padd2Hex(hexString) {
    hexString = hexString.toString();
    return ("00" + hexString).slice(hexString.length);
  }

  #resetDocument() {
    //reset fields relevant for objectNumber generation and xref.
    this.#objectNumber = 0;
    this.#content = new PDFWriter();
    this.#offsets = [];
    this.#additionalObjects = [];

    this.#rootDictionaryObjId = this.#newObjectDeferred();
    this.#resourceDictionaryObjId = this.#newObjectDeferred();
  }

  #setCustomOutputDestination(destination) {
    this.#hasCustomDestination = true;
    this.#outputDestination = destination;
  }

  #setOutputDestination(destination) {
    if (!this.#hasCustomDestination) {
      this.#outputDestination = destination;
    }
  }

  #resetCustomOutputDestination() {
    this.#hasCustomDestination = false;
    this.#outputDestination = this.#content;
  }

  #out(string) {
    if (!(string instanceof Uint8Array)) string = string.toString();
    if (this.#hasCustomDestination && this.#serializing)
      this.#content.push(string);
    this.#outputDestination.push(string);

    return this.#outputDestination;
  }

  #write(...values: unknown[]) {
    return this.#out(values.length === 1 ? values[0] : values.join(" "));
  }

  #getStandardFonts() {
    return this.#standardFonts;
  }

  /**
   * Sets font size for upcoming text elements.
   *
   * @param {number} size Font size in points.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setFontSize
   */
  setFontSize(size) {
    if (this.#apiMode === this.#ApiMode.ADVANCED) {
      this.#activeFontSize = size / this.#scaleFactor;
    } else {
      this.#activeFontSize = size;
    }
    return this;
  }

  /**
   * Gets the fontsize for upcoming text elements.
   *
   * @function
   * @instance
   * @returns {number}
   * @memberof jsPDF#
   * @name getFontSize
   */
  getFontSize() {
    if (this.#apiMode === this.#ApiMode.COMPAT) {
      return this.#activeFontSize;
    } else {
      return this.#activeFontSize * this.#scaleFactor;
    }
  }

  /**
   * Set value of R2L functionality.
   *
   * @param {boolean} value
   * @function
   * @instance
   * @returns {jsPDF} jsPDF-instance
   * @memberof jsPDF#
   * @name setR2L
   */
  setR2L(value) {
    this.#R2L = value;
    return this;
  }

  /**
   * Get value of R2L functionality.
   *
   * @function
   * @instance
   * @returns {boolean} jsPDF-instance
   * @memberof jsPDF#
   * @name getR2L
   */
  getR2L() {
    return this.#R2L;
  }

  // default: 1;
  #setZoomMode(zoom) {
    var validZoomModes = [
      undefined,
      null,
      "fullwidth",
      "fullheight",
      "fullpage",
      "original",
    ];

    if (/^(?:\d+\.\d*|\d*\.\d+|\d+)%$/.test(zoom)) {
      this.#zoomMode = zoom;
    } else if (!isNaN(zoom)) {
      this.#zoomMode = parseInt(zoom, 10);
    } else if (validZoomModes.indexOf(zoom) !== -1) {
      this.#zoomMode = zoom;
    } else {
      throw new Error(
        'zoom must be Integer (e.g. 2), a percentage Value (e.g. 300%) or fullwidth, fullheight, fullpage, original. "' +
          zoom +
          '" is not recognized.',
      );
    }
  }

  #getZoomMode() {
    return this.#zoomMode;
  }

  // default: 'UseOutlines';
  #setPageMode(pmode) {
    var validPageModes = [
      undefined,
      null,
      "UseNone",
      "UseOutlines",
      "UseThumbs",
      "FullScreen",
    ];

    if (validPageModes.indexOf(pmode) == -1) {
      throw new Error(
        'Page mode must be one of UseNone, UseOutlines, UseThumbs, or FullScreen. "' +
          pmode +
          '" is not recognized.',
      );
    }
    this.#pageMode = pmode;
  }

  #getPageMode() {
    return this.#pageMode;
  }

  // default: 'continuous';
  #setLayoutMode(layout) {
    var validLayoutModes = [
      undefined,
      null,
      "continuous",
      "single",
      "twoleft",
      "tworight",
      "two",
    ];

    if (validLayoutModes.indexOf(layout) == -1) {
      throw new Error(
        'Layout mode must be one of continuous, single, twoleft, tworight. "' +
          layout +
          '" is not recognized.',
      );
    }
    this.#layoutMode = layout;
  }

  #getLayoutMode() {
    return this.#layoutMode;
  }

  /**
   * Set the display mode options of the page like zoom and layout.
   *
   * @name setDisplayMode
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {integer|String} zoom   You can pass an integer or percentage as
   * a string. 2 will scale the document up 2x, '200%' will scale up by the
   * same amount. You can also set it to 'fullwidth', 'fullheight',
   * 'fullpage', or 'original'.
   *
   * Only certain PDF readers support this, such as Adobe Acrobat.
   *
   * @param {string} layout Layout mode can be: 'continuous' - this is the
   * default continuous scroll. 'single' - the single page mode only shows one
   * page at a time. 'twoleft' - two column left mode, first page starts on
   * the left, and 'tworight' - pages are laid out in two columns, with the
   * first page on the right. This would be used for books.
   * @param {string} pmode 'UseOutlines' - it shows the
   * outline of the document on the left. 'UseThumbs' - shows thumbnails along
   * the left. 'FullScreen' - prompts the user to enter fullscreen mode.
   *
   * @returns {jsPDF}
   */
  setDisplayMode(zoom, layout?, pmode?) {
    this.#setZoomMode(zoom);
    this.#setLayoutMode(layout);
    this.#setPageMode(pmode);
    return this;
  }

  #getDocumentProperty(key) {
    if (Object.keys(this.#documentProperties).indexOf(key) === -1) {
      throw new Error("Invalid argument passed to jsPDF.getDocumentProperty");
    }
    return this.#documentProperties[key];
  }

  #getDocumentProperties() {
    return this.#documentProperties;
  }

  /**
   * Adds a properties to the PDF document.
   *
   * @param {Object} A property_name-to-property_value object structure.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setDocumentProperties
   */
  setDocumentProperties(properties) {
    // copying only those properties we can render.
    for (var property in this.#documentProperties) {
      if (
        this.#documentProperties.hasOwnProperty(property) &&
        properties[property]
      ) {
        this.#documentProperties[property] = properties[property];
      }
    }
    return this;
  }

  #setDocumentProperty(key, value) {
    if (Object.keys(this.#documentProperties).indexOf(key) === -1) {
      throw new Error("Invalid arguments passed to jsPDF.setDocumentProperty");
    }
    return (this.#documentProperties[key] = value);
  }

  /**
   * Multiplies two matrices. (see {@link Matrix})
   * @param {Matrix} m1
   * @param {Matrix} m2
   * @memberof jsPDF#
   * @name matrixMult
   */
  matrixMult(m1, m2) {
    return m2.multiply(m1);
  }

  /**
   * Adds a new pattern for later use.
   * @param {String} key The key by it can be referenced later. The keys must be unique!
   * @param {API.Pattern} pattern The pattern
   */
  #addPattern(key, pattern) {
    // only add it if it is not already present (the keys provided by the user must be unique!)
    if (this.#patternMap[key]) return;

    var prefix = pattern instanceof ShadingPattern ? "Sh" : "P";
    var patternKey = prefix + ++this.#patternCount;
    pattern.id = patternKey;

    this.#patternMap[key] = patternKey;
    this.#patterns[patternKey] = pattern;

    this.#events.publish("addPattern", pattern);
  }

  /**
   * Adds a new {@link API.ShadingPattern} for later use. Only available in "advanced" API mode.
   * @param {String} key
   * @param {Pattern} pattern
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name addPattern
   */
  addShadingPattern(key, pattern) {
    this.#advancedApiModeTrap("addShadingPattern()");

    this.#addPattern(key, pattern);
    return this;
  }

  /**
   * Begins a new tiling pattern. All subsequent render calls are drawn to this pattern until {@link API.endTilingPattern}
   * gets called. Only available in "advanced" API mode.
   * @param {API.Pattern} pattern
   * @memberof jsPDF#
   * @name beginTilingPattern
   */
  beginTilingPattern(pattern) {
    this.#advancedApiModeTrap("beginTilingPattern()");

    this.#beginNewRenderTarget(
      pattern.boundingBox[0],
      pattern.boundingBox[1],
      pattern.boundingBox[2] - pattern.boundingBox[0],
      pattern.boundingBox[3] - pattern.boundingBox[1],
      pattern.matrix,
    );
    this.#pagesContext[this.#currentPage].isTilingPattern = true;
  }

  /**
   * Ends a tiling pattern and sets the render target to the one active before {@link API.beginTilingPattern} has been called.
   *
   * Only available in "advanced" API mode.
   *
   * @param {string} key A unique key that is used to reference this pattern at later use.
   * @param {API.Pattern} pattern The pattern to end.
   * @memberof jsPDF#
   * @name endTilingPattern
   */
  endTilingPattern(key, pattern) {
    this.#advancedApiModeTrap("endTilingPattern()");

    // retrieve the stream
    pattern.stream = streamBytes(this.#pages[this.#currentPage]);
    pattern.uses = this.#patternUses;

    this.#addPattern(key, pattern);

    this.#events.publish("endTilingPattern", pattern);

    // restore state from stack
    this.#renderTargetStack.pop().restore();
  }

  #newObject() {
    var oid = this.#newObjectDeferred();
    this.#newObjectDeferredBegin(oid, true);
    return oid;
  }

  // Does not output the object.  The caller must call newObjectDeferredBegin(oid) before outputting any data
  #newObjectDeferred() {
    const pdfDoc = this;
    this.#objectNumber++;
    this.#offsets[this.#objectNumber] = function () {
      return pdfDoc.#content.position;
    };
    return this.#objectNumber;
  }

  #newObjectDeferredBegin(oid, doOutput) {
    doOutput = typeof doOutput === "boolean" ? doOutput : false;
    this.#offsets[oid] = this.#content.position;
    if (doOutput) {
      this.#out(oid + " 0 obj");
    }
    return oid;
  }

  // Does not output the object until after the pages have been output.
  // Returns an object containing the objectId and content.
  // All pages have been added so the object ID can be estimated to start right after.
  // This does not modify the current objectNumber;  It must be updated after the newObjects are output.
  #newAdditionalObject() {
    var objId = this.#newObjectDeferred();
    var obj = {
      objId: objId,
      content: "",
    };
    this.#additionalObjects.push(obj);
    return obj;
  }

  /////////////////////
  // Private functions
  /////////////////////
  #decodeColorString(color) {
    var colorEncoded = color.split(" ");
    if (
      colorEncoded.length === 2 &&
      (colorEncoded[1] === "g" || colorEncoded[1] === "G")
    ) {
      // convert grayscale value to rgb so that it can be converted to hex for consistency
      var floatVal = parseFloat(colorEncoded[0]);
      colorEncoded = [floatVal, floatVal, floatVal, "r"];
    } else if (
      colorEncoded.length === 5 &&
      (colorEncoded[4] === "k" || colorEncoded[4] === "K")
    ) {
      // convert CMYK values to rbg so that it can be converted to hex for consistency
      var red = (1.0 - colorEncoded[0]) * (1.0 - colorEncoded[3]);
      var green = (1.0 - colorEncoded[1]) * (1.0 - colorEncoded[3]);
      var blue = (1.0 - colorEncoded[2]) * (1.0 - colorEncoded[3]);

      colorEncoded = [red, green, blue, "r"];
    }
    var colorAsRGB = "#";
    for (var i = 0; i < 3; i++) {
      colorAsRGB += (
        "0" + Math.floor(parseFloat(colorEncoded[i]) * 255).toString(16)
      ).slice(-2);
    }
    return colorAsRGB;
  }

  #encodeColorString(options) {
    var color;

    if (typeof options === "string") {
      options = {
        ch1: options,
      };
    }
    var ch1 = options.ch1;
    var ch2 = options.ch2;
    var ch3 = options.ch3;
    var ch4 = options.ch4;
    var letterArray =
      options.pdfColorType === "draw" ? ["G", "RG", "K"] : ["g", "rg", "k"];

    if (typeof ch1 === "string" && ch1.charAt(0) !== "#") {
      const rgbColor = parseRGB(ch1);
      if (rgbColor) {
        ch1 = rgbColor;
      } else if (!/^\d*\.?\d*$/.test(ch1)) {
        throw new Error(
          'Invalid color "' + ch1 + '" passed to jsPDF.encodeColorString.',
        );
      }
    }
    //convert short rgb to long form
    if (typeof ch1 === "string" && /^#[0-9A-Fa-f]{3}$/.test(ch1)) {
      ch1 = "#" + ch1[1] + ch1[1] + ch1[2] + ch1[2] + ch1[3] + ch1[3];
    }

    if (typeof ch1 === "string" && /^#[0-9A-Fa-f]{6}$/.test(ch1)) {
      var hex = parseInt(ch1.slice(1), 16);
      ch1 = (hex >> 16) & 255;
      ch2 = (hex >> 8) & 255;
      ch3 = hex & 255;
    }

    if (
      typeof ch2 === "undefined" ||
      (typeof ch4 === "undefined" && ch1 === ch2 && ch2 === ch3)
    ) {
      // Gray color space.
      if (typeof ch1 === "string") {
        color = ch1 + " " + letterArray[0];
      } else {
        switch (options.precision) {
          case 2:
            color = this.f2(ch1 / 255) + " " + letterArray[0];
            break;
          case 3:
          default:
            color = this.#f3(ch1 / 255) + " " + letterArray[0];
        }
      }
    } else if (typeof ch4 === "undefined" || typeof ch4 === "object") {
      // assume RGBA
      if (ch4 && !isNaN(ch4.a)) {
        //TODO Implement transparency.
        //WORKAROUND use white for now, if transparent, otherwise handle as rgb
        if (ch4.a === 0) {
          color = ["1.", "1.", "1.", letterArray[1]].join(" ");
          return color;
        }
      }
      // assume RGB
      if (typeof ch1 === "string") {
        color = [ch1, ch2, ch3, letterArray[1]].join(" ");
      } else {
        switch (options.precision) {
          case 2:
            color = [
              this.f2(ch1 / 255),
              this.f2(ch2 / 255),
              this.f2(ch3 / 255),
              letterArray[1],
            ].join(" ");
            break;
          default:
          case 3:
            color = [
              this.#f3(ch1 / 255),
              this.#f3(ch2 / 255),
              this.#f3(ch3 / 255),
              letterArray[1],
            ].join(" ");
        }
      }
    } else {
      // assume CMYK
      if (typeof ch1 === "string") {
        color = [ch1, ch2, ch3, ch4, letterArray[2]].join(" ");
      } else {
        switch (options.precision) {
          case 2:
            color = [
              this.f2(ch1),
              this.f2(ch2),
              this.f2(ch3),
              this.f2(ch4),
              letterArray[2],
            ].join(" ");
            break;
          case 3:
          default:
            color = [
              this.#f3(ch1),
              this.#f3(ch2),
              this.#f3(ch3),
              this.#f3(ch4),
              letterArray[2],
            ].join(" ");
        }
      }
    }
    return color;
  }

  #getFilters() {
    return this.#filters;
  }

  #putStream(options) {
    options = options || {};
    const data =
      typeof options.data === "string"
        ? pdfBytes(options.data)
        : (options.data ?? new Uint8Array());
    var filters = options.filters || this.#getFilters();
    var alreadyAppliedFilters = options.alreadyAppliedFilters || [];
    var addLength1 = options.addLength1 || false;
    var valueOfLength1 = data.length;
    let processedData: { data: Uint8Array; reverseChain: string };
    if (filters === true) {
      filters = ["FlateEncode"];
    }
    var keyValues = options.additionalKeyValues || [];
    processedData = this.processDataByFilters(data, filters);
    var filterAsString =
      processedData.reverseChain +
      (Array.isArray(alreadyAppliedFilters)
        ? alreadyAppliedFilters.join(" ")
        : alreadyAppliedFilters.toString());

    if (processedData.data.length !== 0) {
      keyValues.push({
        key: "Length",
        value: processedData.data.length,
      });
      if (addLength1 === true) {
        keyValues.push({
          key: "Length1",
          value: valueOfLength1,
        });
      }
    }

    if (filterAsString.length != 0) {
      if (filterAsString.split("/").length - 1 === 1) {
        keyValues.push({
          key: "Filter",
          value: filterAsString,
        });
      } else {
        keyValues.push({
          key: "Filter",
          value: "[" + filterAsString + "]",
        });

        for (var j = 0; j < keyValues.length; j += 1) {
          if (keyValues[j].key === "DecodeParms") {
            var decodeParmsArray = [];

            for (
              var i = 0;
              i < processedData.reverseChain.split("/").length - 1;
              i += 1
            ) {
              decodeParmsArray.push("null");
            }

            decodeParmsArray.push(keyValues[j].value);
            keyValues[j].value = "[" + decodeParmsArray.join(" ") + "]";
          }
        }
      }
    }

    this.#out("<<");
    for (var k = 0; k < keyValues.length; k++) {
      this.#out("/" + keyValues[k].key + " " + keyValues[k].value);
    }
    this.#out(">>");
    if (processedData.data.length !== 0) {
      this.#out("stream");
      this.#out(processedData.data);
      this.#out("endstream");
    }
  }

  #putPage(page) {
    var pageNumber = page.number;
    var data = page.data;
    var pageObjectNumber = page.objId;
    var pageContentsObjId = page.contentsObjId;

    this.#newObjectDeferredBegin(pageObjectNumber, true);
    this.#out("<</Type /Page");
    this.#out("/Parent " + page.rootDictionaryObjId + " 0 R");
    this.#out("/Resources " + page.resourceDictionaryObjId + " 0 R");
    this.#out(
      "/MediaBox [" +
        parseFloat(this.#hpf(page.mediaBox.bottomLeftX)) +
        " " +
        parseFloat(this.#hpf(page.mediaBox.bottomLeftY)) +
        " " +
        this.#hpf(page.mediaBox.topRightX) +
        " " +
        this.#hpf(page.mediaBox.topRightY) +
        "]",
    );
    if (page.cropBox !== null) {
      this.#out(
        "/CropBox [" +
          this.#hpf(page.cropBox.bottomLeftX) +
          " " +
          this.#hpf(page.cropBox.bottomLeftY) +
          " " +
          this.#hpf(page.cropBox.topRightX) +
          " " +
          this.#hpf(page.cropBox.topRightY) +
          "]",
      );
    }

    if (page.bleedBox !== null) {
      this.#out(
        "/BleedBox [" +
          this.#hpf(page.bleedBox.bottomLeftX) +
          " " +
          this.#hpf(page.bleedBox.bottomLeftY) +
          " " +
          this.#hpf(page.bleedBox.topRightX) +
          " " +
          this.#hpf(page.bleedBox.topRightY) +
          "]",
      );
    }

    if (page.trimBox !== null) {
      this.#out(
        "/TrimBox [" +
          this.#hpf(page.trimBox.bottomLeftX) +
          " " +
          this.#hpf(page.trimBox.bottomLeftY) +
          " " +
          this.#hpf(page.trimBox.topRightX) +
          " " +
          this.#hpf(page.trimBox.topRightY) +
          "]",
      );
    }

    if (page.artBox !== null) {
      this.#out(
        "/ArtBox [" +
          this.#hpf(page.artBox.bottomLeftX) +
          " " +
          this.#hpf(page.artBox.bottomLeftY) +
          " " +
          this.#hpf(page.artBox.topRightX) +
          " " +
          this.#hpf(page.artBox.topRightY) +
          "]",
      );
    }

    if (typeof page.userUnit === "number" && page.userUnit !== 1.0) {
      this.#out("/UserUnit " + page.userUnit);
    }

    this.#events.publish("putPage", {
      objId: pageObjectNumber,
      pageContext: this.#pagesContext[pageNumber],
      pageNumber: pageNumber,
      page: data,
    });
    this.#out("/Contents " + pageContentsObjId + " 0 R");
    this.#out(">>");
    this.#out("endobj");
    // Page content
    // Balance the graphics stack without modifying the stored page.
    const pageContent = streamBytes(
      data,
      this.#apiMode === this.#ApiMode.ADVANCED ? "Q" : undefined,
    );

    this.#newObjectDeferredBegin(pageContentsObjId, true);
    this.#putStream({
      data: pageContent,
      filters: this.#getFilters(),
    });
    this.#out("endobj");
    return pageObjectNumber;
  }

  #putPages() {
    var n,
      i,
      pageObjectNumbers = [];

    for (n = 1; n <= this.#page; n++) {
      this.#pagesContext[n].objId = this.#newObjectDeferred();
      this.#pagesContext[n].contentsObjId = this.#newObjectDeferred();
    }

    for (n = 1; n <= this.#page; n++) {
      pageObjectNumbers.push(
        this.#putPage({
          number: n,
          data: this.#pages[n],
          objId: this.#pagesContext[n].objId,
          contentsObjId: this.#pagesContext[n].contentsObjId,
          mediaBox: this.#pagesContext[n].mediaBox,
          cropBox: this.#pagesContext[n].cropBox,
          bleedBox: this.#pagesContext[n].bleedBox,
          trimBox: this.#pagesContext[n].trimBox,
          artBox: this.#pagesContext[n].artBox,
          userUnit: this.#pagesContext[n].userUnit,
          rootDictionaryObjId: this.#rootDictionaryObjId,
          resourceDictionaryObjId: this.#resourceDictionaryObjId,
        }),
      );
    }
    this.#newObjectDeferredBegin(this.#rootDictionaryObjId, true);
    this.#out("<</Type /Pages");
    var kids = "/Kids [";
    for (i = 0; i < this.#page; i++) {
      kids += pageObjectNumbers[i] + " 0 R ";
    }
    this.#out(kids + "]");
    this.#out("/Count " + this.#page);
    this.#out(">>");
    this.#out("endobj");
    this.#events.publish("postPutPages");
  }

  #putFont(font) {
    this.#events.publish("putFont", {
      font: font,
      out: this.#out.bind(this),
      newObject: this.#newObject.bind(this),
      putStream: this.#putStream.bind(this),
    });

    if (font.isAlreadyPutted !== true) {
      font.objectNumber = this.#newObject();
      this.#out("<<");
      this.#out("/Type /Font");
      this.#out("/BaseFont /" + toPDFName(font.postScriptName));
      this.#out("/Subtype /Type1");
      if (typeof font.encoding === "string") {
        this.#out("/Encoding /" + font.encoding);
      }
      this.#out("/FirstChar 32");
      this.#out("/LastChar 255");
      this.#out(">>");
      this.#out("endobj");
    }
  }

  #putFonts() {
    for (var fontKey in this.#fonts) {
      if (this.#fonts.hasOwnProperty(fontKey)) {
        if (
          this.#putOnlyUsedFonts === false ||
          (this.#putOnlyUsedFonts === true &&
            this.#usedFonts.hasOwnProperty(fontKey))
        ) {
          this.#putFont(this.#fonts[fontKey]);
        }
      }
    }
  }

  #putXObject(xObject) {
    xObject.objectNumber = this.#newObject();

    var options = [];
    options.push({ key: "Type", value: "/XObject" });
    options.push({ key: "Subtype", value: "/Form" });
    options.push({
      key: "BBox",
      value:
        "[" +
        [
          this.#hpf(xObject.x),
          this.#hpf(xObject.y),
          this.#hpf(xObject.x + xObject.width),
          this.#hpf(xObject.y + xObject.height),
        ].join(" ") +
        "]",
    });
    options.push({
      key: "Matrix",
      value: "[" + xObject.matrix.toString() + "]",
    });
    // TODO: /Resources

    var stream = streamBytes(xObject.pages[1]);
    this.#putStream({
      data: stream,
      additionalKeyValues: options,
    });
    this.#out("endobj");
  }

  #putXObjects() {
    for (var xObjectKey in this.#renderTargets) {
      if (this.#renderTargets.hasOwnProperty(xObjectKey)) {
        this.#putXObject(this.#renderTargets[xObjectKey]);
      }
    }
  }

  #interpolateAndEncodeRGBStream(colors, numberSamples) {
    var tValues = [];
    var t;
    var dT = 1.0 / (numberSamples - 1);
    for (t = 0.0; t < 1.0; t += dT) {
      tValues.push(t);
    }
    tValues.push(1.0);
    // add first and last control point if not present
    if (colors[0].offset != 0.0) {
      var c0 = {
        offset: 0.0,
        color: colors[0].color,
      };
      colors.unshift(c0);
    }
    if (colors[colors.length - 1].offset != 1.0) {
      var c1 = {
        offset: 1.0,
        color: colors[colors.length - 1].color,
      };
      colors.push(c1);
    }
    var out = "";
    var index = 0;

    for (var i = 0; i < tValues.length; i++) {
      t = tValues[i];
      while (t > colors[index + 1].offset) index++;
      var a = colors[index].offset;
      var b = colors[index + 1].offset;
      var d = (t - a) / (b - a);

      var aColor = colors[index].color;
      var bColor = colors[index + 1].color;

      out +=
        this.#padd2Hex(
          Math.round((1 - d) * aColor[0] + d * bColor[0]).toString(16),
        ) +
        this.#padd2Hex(
          Math.round((1 - d) * aColor[1] + d * bColor[1]).toString(16),
        ) +
        this.#padd2Hex(
          Math.round((1 - d) * aColor[2] + d * bColor[2]).toString(16),
        );
    }
    return out.trim();
  }

  #putShadingPattern(pattern, numberSamples?: number) {
    /*
       Axial patterns shade between the two points specified in coords, radial patterns between the inner
       and outer circle.
       The user can specify an array (colors) that maps t-Values in [0, 1] to RGB colors. These are now
       interpolated to equidistant samples and written to pdf as a sample (type 0) function.
       */
    // The number of color samples that should be used to describe the shading.
    // The higher, the more accurate the gradient will be.
    numberSamples || (numberSamples = 21);
    var funcObjectNumber = this.#newObject();
    var stream = this.#interpolateAndEncodeRGBStream(
      pattern.colors,
      numberSamples,
    );

    var options = [];
    options.push({ key: "FunctionType", value: "0" });
    options.push({ key: "Domain", value: "[0.0 1.0]" });
    options.push({ key: "Size", value: "[" + numberSamples + "]" });
    options.push({ key: "BitsPerSample", value: "8" });
    options.push({ key: "Range", value: "[0.0 1.0 0.0 1.0 0.0 1.0]" });
    options.push({ key: "Decode", value: "[0.0 1.0 0.0 1.0 0.0 1.0]" });

    this.#putStream({
      data: stream,
      additionalKeyValues: options,
      alreadyAppliedFilters: ["/ASCIIHexDecode"],
    });
    this.#out("endobj");

    pattern.objectNumber = this.#newObject();
    this.#out("<< /ShadingType " + pattern.type);
    this.#out("/ColorSpace /DeviceRGB");
    var coords =
      "/Coords [" +
      this.#hpf(parseFloat(pattern.coords[0])) +
      " " + // x1
      this.#hpf(parseFloat(pattern.coords[1])) +
      " "; // y1
    if (pattern.type === 2) {
      // axial
      coords +=
        this.#hpf(parseFloat(pattern.coords[2])) +
        " " + // x2
        this.#hpf(parseFloat(pattern.coords[3])); // y2
    } else {
      // radial
      coords +=
        this.#hpf(parseFloat(pattern.coords[2])) +
        " " + // r1
        this.#hpf(parseFloat(pattern.coords[3])) +
        " " + // x2
        this.#hpf(parseFloat(pattern.coords[4])) +
        " " + // y2
        this.#hpf(parseFloat(pattern.coords[5])); // r2
    }
    coords += "]";
    this.#out(coords);

    if (pattern.matrix) {
      this.#out("/Matrix [" + pattern.matrix.toString() + "]");
    }
    this.#out("/Function " + funcObjectNumber + " 0 R");
    this.#out("/Extend [true true]");
    this.#out(">>");
    this.#out("endobj");
  }

  #putTilingPattern(pattern, deferredResourceDictionaryIds) {
    var resourcesObjectId = this.#newObjectDeferred();
    var patternObjectId = this.#newObject();

    deferredResourceDictionaryIds.push({
      resourcesOid: resourcesObjectId,
      objectOid: patternObjectId,
      uses: pattern.uses,
    });

    pattern.objectNumber = patternObjectId;
    var options = [];
    options.push({ key: "Type", value: "/Pattern" });
    options.push({ key: "PatternType", value: "1" }); // tiling pattern
    options.push({ key: "PaintType", value: "1" }); // colored tiling pattern
    options.push({ key: "TilingType", value: "1" }); // constant spacing
    options.push({
      key: "BBox",
      value: "[" + pattern.boundingBox.map(this.#hpf).join(" ") + "]",
    });
    options.push({ key: "XStep", value: this.#hpf(pattern.xStep) });
    options.push({ key: "YStep", value: this.#hpf(pattern.yStep) });
    options.push({ key: "Resources", value: resourcesObjectId + " 0 R" });
    if (pattern.matrix) {
      options.push({
        key: "Matrix",
        value: "[" + pattern.matrix.toString() + "]",
      });
    }

    this.#putStream({
      data: pattern.stream,
      additionalKeyValues: options,
    });
    this.#out("endobj");
  }

  #putPatterns(deferredResourceDictionaryIds) {
    var patternKey;
    for (patternKey in this.#patterns) {
      if (this.#patterns.hasOwnProperty(patternKey)) {
        if (this.#patterns[patternKey] instanceof ShadingPattern) {
          this.#putShadingPattern(this.#patterns[patternKey]);
        } else if (this.#patterns[patternKey] instanceof TilingPattern) {
          this.#putTilingPattern(
            this.#patterns[patternKey],
            deferredResourceDictionaryIds,
          );
        }
      }
    }
  }

  #putGState(gState) {
    gState.objectNumber = this.#newObject();
    this.#out("<<");
    for (var p in gState) {
      switch (p) {
        case "opacity":
          this.#out("/ca " + this.f2(gState[p]));
          break;
        case "stroke-opacity":
          this.#out("/CA " + this.f2(gState[p]));
          break;
      }
    }
    this.#out(">>");
    this.#out("endobj");
  }

  #putGStates() {
    var gStateKey;
    for (gStateKey in this.#gStates) {
      if (this.#gStates.hasOwnProperty(gStateKey)) {
        this.#putGState(this.#gStates[gStateKey]);
      }
    }
  }

  #putXobjectDict() {
    this.#out("/XObject <<");
    for (var xObjectKey in this.#renderTargets) {
      if (
        this.#renderTargets.hasOwnProperty(xObjectKey) &&
        this.#renderTargets[xObjectKey].objectNumber >= 0
      ) {
        this.#out(
          "/" +
            xObjectKey +
            " " +
            this.#renderTargets[xObjectKey].objectNumber +
            " 0 R",
        );
      }
    }

    // Loop through images, or other data objects
    this.#events.publish("putXobjectDict");
    this.#out(">>");
  }

  #putFontDict() {
    this.#out("/Font <<");

    for (var fontKey in this.#fonts) {
      if (this.#fonts.hasOwnProperty(fontKey)) {
        if (
          this.#putOnlyUsedFonts === false ||
          (this.#putOnlyUsedFonts === true &&
            this.#usedFonts.hasOwnProperty(fontKey))
        ) {
          this.#out(
            "/" + fontKey + " " + this.#fonts[fontKey].objectNumber + " 0 R",
          );
        }
      }
    }
    this.#out(">>");
  }

  #putShadingPatternDict(keys) {
    if (this.#patternCount) {
      this.#out("/Shading <<");
      for (const patternKey of keys) {
        if (
          this.#patterns[patternKey] instanceof ShadingPattern &&
          this.#patterns[patternKey].objectNumber >= 0
        ) {
          this.#out(
            "/" +
              patternKey +
              " " +
              this.#patterns[patternKey].objectNumber +
              " 0 R",
          );
        }
      }

      this.#events.publish("putShadingPatternDict");
      this.#out(">>");
    }
  }

  #putTilingPatternDict(objectOid, keys) {
    if (this.#patternCount) {
      this.#out("/Pattern <<");
      for (const patternKey of keys) {
        if (
          this.#patterns[patternKey] instanceof TilingPattern &&
          this.#patterns[patternKey].objectNumber >= 0 &&
          this.#patterns[patternKey].objectNumber < objectOid // prevent cyclic dependencies
        ) {
          this.#out(
            "/" +
              patternKey +
              " " +
              this.#patterns[patternKey].objectNumber +
              " 0 R",
          );
        }
      }
      this.#events.publish("putTilingPatternDict");
      this.#out(">>");
    }
  }

  #putGStatesDict() {
    if (Object.keys(this.#gStates).length > 0) {
      var gStateKey;
      this.#out("/ExtGState <<");
      for (gStateKey in this.#gStates) {
        if (
          this.#gStates.hasOwnProperty(gStateKey) &&
          this.#gStates[gStateKey].objectNumber >= 0
        ) {
          this.#out(
            "/" +
              gStateKey +
              " " +
              this.#gStates[gStateKey].objectNumber +
              " 0 R",
          );
        }
      }

      this.#events.publish("putGStateDict");
      this.#out(">>");
    }
  }

  #putResourceDictionary(objectIds) {
    this.#newObjectDeferredBegin(objectIds.resourcesOid, true);
    this.#out("<<");
    this.#out("/ProcSet [/PDF /Text /ImageB /ImageC /ImageI]");
    this.#putFontDict();
    const keys = objectIds.uses || Object.keys(this.#patterns);
    this.#putShadingPatternDict(keys);
    this.#putTilingPatternDict(objectIds.objectOid, keys);
    this.#putGStatesDict();
    this.#putXobjectDict();
    this.#out(">>");
    this.#out("endobj");
  }

  #putResources() {
    // FormObjects, Patterns etc. might use other FormObjects/Patterns/Images
    // which means their resource dictionaries must contain the already resolved
    // object ids. For this reason we defer the serialization of the resource
    // dicts until all objects have been serialized and have object ids.
    //
    // In order to prevent cyclic dependencies (which Adobe Reader doesn't like),
    // we only put all oids that are smaller than the oid of the object the
    // resource dict belongs to. This is correct behavior, since the streams
    // may only use other objects that have already been defined and thus appear
    // earlier in their respective collection.
    // Currently, this only affects tiling patterns, but a (more) correct
    // implementation of FormObjects would also define their own resource dicts.
    var deferredResourceDictionaryIds = [];

    this.#putFonts();
    this.#putGStates();
    this.#putXObjects();
    this.#putPatterns(deferredResourceDictionaryIds);

    this.#events.publish("putResources");
    deferredResourceDictionaryIds.forEach(
      this.#putResourceDictionary.bind(this),
    );
    this.#putResourceDictionary({
      resourcesOid: this.#resourceDictionaryObjId,
      objectOid: Number.MAX_SAFE_INTEGER, // output all objects
    });
    this.#events.publish("postPutResources");
  }

  #putAdditionalObjects() {
    this.#events.publish("putAdditionalObjects");
    for (var i = 0; i < this.#additionalObjects.length; i++) {
      var obj = this.#additionalObjects[i];
      this.#newObjectDeferredBegin(obj.objId, true);
      this.#out(obj.content);
      this.#out("endobj");
    }
    this.#events.publish("postPutAdditionalObjects");
  }

  #addFontToFontDictionary(font) {
    this.#fontmap[font.fontName] = this.#fontmap[font.fontName] || {};
    this.#fontmap[font.fontName][font.fontStyle] = font.id;
  }

  #addFont(postScriptName, fontName, fontStyle, encoding, metadata = null) {
    var font = {
      id: "F" + (Object.keys(this.#fonts).length + 1).toString(10),
      postScriptName: postScriptName,
      fontName: fontName,
      fontStyle: fontStyle,
      encoding: encoding,
      isStandardFont: metadata === null,
      metadata: metadata ?? {},
    };

    this.#events.publish("addFont", {
      font: font,
      instance: this,
    });

    this.#fonts[font.id] = font;
    this.#addFontToFontDictionary(font);
    return font.id;
  }

  #addFonts(arrayOfFonts) {
    for (var i = 0, l = this.#standardFonts.length; i < l; i++) {
      var fontKey = this.#addFont.call(
        this,
        arrayOfFonts[i][0],
        arrayOfFonts[i][1],
        arrayOfFonts[i][2],
        this.#standardFonts[i][3],
      );

      if (this.#putOnlyUsedFonts === false) {
        this.#usedFonts[fontKey] = true;
      }
      // adding aliases for standard fonts, this time matching the capitalization
      var parts = arrayOfFonts[i][0].split("-");
      this.#addFontToFontDictionary({
        id: fontKey,
        fontName: parts[0],
        fontStyle: parts[1] || "",
      });
    }
    this.#events.publish("addFonts", {
      fonts: this.#fonts,
      dictionary: this.#fontmap,
    });
  }

  #to8bitStream(text, flags) {
    /**
     * PDF 1.3 spec:
     * "For text strings encoded in Unicode, the first two bytes must be 254 followed by
     * 255, representing the Unicode byte order marker, U+FEFF. (This sequence conflicts
     * with the PDFDocEncoding character sequence thorn ydieresis, which is unlikely
     * to be a meaningful beginning of a word or phrase.) The remainder of the
     * string consists of Unicode character codes, according to the UTF-16 encoding
     * specified in the Unicode standard, version 2.0. Commonly used Unicode values
     * are represented as 2 bytes per character, with the high-order byte appearing first
     * in the string."
     *
     * In other words, if there are chars in a string with char code above 255, we
     * recode the string to UCS2 BE - string doubles in length and BOM is prepended.
     *
     * HOWEVER!
     * Actual *content* (body) text (as opposed to strings used in document properties etc)
     * does NOT expect BOM. There, it is treated as a literal GID (Glyph ID)
     *
     * Because of Adobe's focus on "you subset your fonts!" you are not supposed to have
     * a font that maps directly Unicode (UCS2 / UTF16BE) code to font GID, but you could
     * fudge it with "Identity-H" encoding and custom CIDtoGID map that mimics Unicode
     * code page. There, however, all characters in the stream are treated as GIDs,
     * including BOM, which is the reason we need to skip BOM in content text (i.e. that
     * that is tied to a font).
     *
     * To signal this "special" PDFEscape / to8bitStream handling mode,
     * API.text() function sets (unless you overwrite it with manual values
     * given to API.text(.., flags) )
     * flags.autoencode = true
     * flags.noBOM = true
     *
     * ===================================================================================
     * `flags` properties relied upon:
     *   .sourceEncoding = string with encoding label.
     *                     "Unicode" by default. = encoding of the incoming text.
     *                     pass some non-existing encoding name
     *                     (ex: 'Do not touch my strings! I know what I am doing.')
     *                     to make encoding code skip the encoding step.
     *   .outputEncoding = Either valid PDF encoding name
     *                     (must be supported by jsPDF font metrics, otherwise no encoding)
     *                     or a JS object, where key = sourceCharCode, value = outputCharCode
     *                     missing keys will be treated as: sourceCharCode === outputCharCode
     *   .noBOM
     *       See comment higher above for explanation for why this is important
     *   .autoencode
     *       See comment higher above for explanation for why this is important
     */

    var i,
      l,
      sourceEncoding,
      encodingBlock,
      outputEncoding,
      newtext,
      isUnicode,
      ch;

    flags = flags || {};
    sourceEncoding = flags.sourceEncoding || "Unicode";
    outputEncoding = flags.outputEncoding;

    // This 'encoding' section relies on font metrics format
    // attached to font objects by, among others,
    // "Willow Systems' standard_font_metrics plugin"
    // see jspdf.plugin.standard_font_metrics.js for format
    // of the font.metadata.encoding Object.
    // It should be something like
    //   .encoding = {'codePages':['WinANSI....'], 'WinANSI...':{code:code, ...}}
    //   .widths = {0:width, code:width, ..., 'fof':divisor}
    //   .kerning = {code:{previous_char_code:shift, ..., 'fof':-divisor},...}
    if (
      (flags.autoencode || outputEncoding) &&
      this.#fonts[this.#activeFontKey].metadata &&
      this.#fonts[this.#activeFontKey].metadata[sourceEncoding] &&
      this.#fonts[this.#activeFontKey].metadata[sourceEncoding].encoding
    ) {
      encodingBlock =
        this.#fonts[this.#activeFontKey].metadata[sourceEncoding].encoding;

      // each font has default encoding. Some have it clearly defined.
      if (!outputEncoding && this.#fonts[this.#activeFontKey].encoding) {
        outputEncoding = this.#fonts[this.#activeFontKey].encoding;
      }

      // Hmmm, the above did not work? Let's try again, in different place.
      if (!outputEncoding && encodingBlock.codePages) {
        outputEncoding = encodingBlock.codePages[0]; // let's say, first one is the default
      }

      if (typeof outputEncoding === "string") {
        outputEncoding = encodingBlock[outputEncoding];
      }
      // we want output encoding to be a JS Object, where
      // key = sourceEncoding's character code and
      // value = outputEncoding's character code.
      if (outputEncoding) {
        isUnicode = false;
        newtext = [];
        for (i = 0, l = text.length; i < l; i++) {
          ch = outputEncoding[text.charCodeAt(i)];
          if (ch) {
            newtext.push(String.fromCharCode(ch));
          } else {
            newtext.push(text[i]);
          }

          // since we are looping over chars anyway, might as well
          // check for residual unicodeness
          if (newtext[i].charCodeAt(0) >> 8) {
            /* more than 255 */
            isUnicode = true;
          }
        }
        text = newtext.join("");
      }
    }

    i = text.length;
    // isUnicode may be set to false above. Hence the triple-equal to undefined
    while (isUnicode === undefined && i !== 0) {
      if (text.charCodeAt(i - 1) >> 8) {
        /* more than 255 */
        isUnicode = true;
      }
      i--;
    }
    if (!isUnicode) {
      return text;
    }

    // Emit UTF-16BE pairs without passing the whole run as function arguments.
    newtext = flags.noBOM ? [] : ["\xfe\xff"];
    for (i = 0, l = text.length; i < l; i++) {
      ch = text.charCodeAt(i);
      newtext.push(String.fromCharCode(ch >> 8, ch & 255));
    }
    return newtext.join("");
  }

  pdfEscape(text, flags?: Record<string, unknown>) {
    /**
     * Replace '/', '(', and ')' with pdf-safe versions
     *
     * Doing to8bitStream does NOT make this PDF display unicode text. For that
     * we also need to reference a unicode font and embed it - royal pain in the rear.
     *
     * There is still a benefit to to8bitStream - PDF simply cannot handle 16bit chars,
     * which JavaScript Strings are happy to provide. So, while we still cannot display
     * 2-byte characters property, at least CONDITIONALLY converting (entire string containing)
     * 16bit chars to (USC-2-BE) 2-bytes per char + BOM streams we ensure that entire PDF
     * is still parseable.
     * This will allow immediate support for unicode in document properties strings.
     */
    return this.#to8bitStream(text, flags)
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  #beginPage(format) {
    this.#pages[++this.#page] = [];
    this.#pagesContext[this.#page] = {
      objId: 0,
      contentsObjId: 0,
      userUnit: Number(this.#userUnit),
      artBox: null,
      bleedBox: null,
      cropBox: null,
      trimBox: null,
      mediaBox: {
        bottomLeftX: 0,
        bottomLeftY: 0,
        topRightX: Number(format[0]),
        topRightY: Number(format[1]),
      },
    };
    this.#_setPage(this.#page);
    this.#setOutputDestination(this.#pages[this.#currentPage]);
  }

  #_addPage(parmFormat, parmOrientation) {
    var dimensions, width, height;

    this.#orientation = parmOrientation || this.#orientation;

    if (typeof parmFormat === "string") {
      dimensions = this.#getPageFormat(parmFormat.toLowerCase());
      if (Array.isArray(dimensions)) {
        width = dimensions[0];
        height = dimensions[1];
      }
    }

    if (Array.isArray(parmFormat)) {
      width = parmFormat[0] * this.#scaleFactor;
      height = parmFormat[1] * this.#scaleFactor;
    }

    if (isNaN(width)) {
      width = this.#format[0];
      height = this.#format[1];
    }

    if (width > 14400 || height > 14400) {
      console.warn(
        "A page in a PDF can not be wider or taller than 14400 userUnit. jsPDF limits the width/height to 14400",
      );
      width = Math.min(14400, width);
      height = Math.min(14400, height);
    }

    this.#format = [width, height];

    switch (this.#orientation.slice(0, 1)) {
      case "l":
        if (height > width) {
          this.#format = [height, width];
        }
        break;
      case "p":
        if (width > height) {
          this.#format = [height, width];
        }
        break;
    }

    this.#beginPage(this.#format);

    // Set line width
    this.setLineWidth(this.#lineWidth);
    // Set draw color
    this.#out(this.#strokeColor);
    // resurrecting non-default line caps, joins
    if (this.#lineCapID !== 0) {
      this.#out(this.#lineCapID + " J");
    }
    if (this.#lineJoinID !== 0) {
      this.#out(this.#lineJoinID + " j");
    }
    this.#events.publish("addPage", {
      pageNumber: this.#page,
    });
  }

  #_deletePage(n) {
    if (n > 0 && n <= this.#page) {
      this.#pages.splice(n, 1);
      this.#pagesContext.splice(n, 1);
      this.#page--;
      if (this.#currentPage > this.#page) {
        this.#currentPage = this.#page;
      }
      this.setPage(this.#currentPage);
    }
  }

  #_setPage(n) {
    if (n > 0 && n <= this.#page) {
      this.#currentPage = n;
    }
  }

  getNumberOfPages() {
    return this.#pages.length - 1;
  }

  /**
   * Returns a document-specific font key - a label assigned to a
   * font name + font type combination at the time the font was added
   * to the font inventory.
   *
   * Font key is used as label for the desired font for a block of text
   * to be added to the PDF document stream.
   * @private
   * @function
   * @param fontName {string} can be undefined on "falthy" to indicate "use current"
   * @param fontStyle {string} can be undefined on "falthy" to indicate "use current"
   * @returns {string} Font key.
   * @ignore
   */
  #getFont(fontName, fontStyle, options) {
    var key = undefined,
      fontNameLowerCase;
    options = options || {};

    fontName =
      fontName !== undefined
        ? fontName
        : this.#fonts[this.#activeFontKey].fontName;
    fontStyle =
      fontStyle !== undefined
        ? fontStyle
        : this.#fonts[this.#activeFontKey].fontStyle;
    fontNameLowerCase = fontName.toLowerCase();

    if (
      this.#fontmap[fontNameLowerCase] !== undefined &&
      this.#fontmap[fontNameLowerCase][fontStyle] !== undefined
    ) {
      key = this.#fontmap[fontNameLowerCase][fontStyle];
    } else if (
      this.#fontmap[fontName] !== undefined &&
      this.#fontmap[fontName][fontStyle] !== undefined
    ) {
      key = this.#fontmap[fontName][fontStyle];
    } else {
      if (options.disableWarning === false) {
        console.warn(
          "Unable to look up font label for font '" +
            fontName +
            "', '" +
            fontStyle +
            "'. Refer to getFontList() for available fonts.",
        );
      }
    }

    if (!key && !options.noFallback) {
      key = this.#fontmap["times"][fontStyle];
      if (key == null) {
        key = this.#fontmap["times"]["normal"];
      }
    }
    return key;
  }

  #putInfo() {
    this.#newObject();
    this.#out("<<");
    this.#out("/Producer (" + this.pdfEscape("jsPDF " + jsPDF.version) + ")");
    for (var key in this.#documentProperties) {
      if (
        this.#documentProperties.hasOwnProperty(key) &&
        this.#documentProperties[key]
      ) {
        this.#out(
          "/" +
            key.slice(0, 1).toUpperCase() +
            key.slice(1) +
            " (" +
            this.pdfEscape(this.#documentProperties[key]) +
            ")",
        );
      }
    }
    this.#out("/CreationDate (" + this.pdfEscape(this.#creationDate) + ")");
    this.#out(">>");
    this.#out("endobj");
  }

  #putCatalog(options?: Record<string, any>) {
    options = options || {};
    var tmpRootDictionaryObjId =
      options.rootDictionaryObjId || this.#rootDictionaryObjId;
    this.#newObject();
    this.#out("<<");
    this.#out("/Type /Catalog");
    this.#out("/Pages " + tmpRootDictionaryObjId + " 0 R");
    // PDF13ref Section 7.2.1
    if (!this.#zoomMode) this.#zoomMode = "fullwidth";
    switch (this.#zoomMode) {
      case "fullwidth":
        this.#out("/OpenAction [3 0 R /FitH null]");
        break;
      case "fullheight":
        this.#out("/OpenAction [3 0 R /FitV null]");
        break;
      case "fullpage":
        this.#out("/OpenAction [3 0 R /Fit]");
        break;
      case "original":
        this.#out("/OpenAction [3 0 R /XYZ null null 1]");
        break;
      default:
        var pcn = "" + this.#zoomMode;
        if (pcn.slice(pcn.length - 1) === "%")
          this.#zoomMode = parseInt(pcn, 10) / 100;
        if (typeof this.#zoomMode === "number") {
          this.#out(
            "/OpenAction [3 0 R /XYZ null null " +
              this.f2(this.#zoomMode) +
              "]",
          );
        }
    }
    if (!this.#layoutMode) this.#layoutMode = "continuous";
    switch (this.#layoutMode) {
      case "continuous":
        this.#out("/PageLayout /OneColumn");
        break;
      case "single":
        this.#out("/PageLayout /SinglePage");
        break;
      case "two":
      case "twoleft":
        this.#out("/PageLayout /TwoColumnLeft");
        break;
      case "tworight":
        this.#out("/PageLayout /TwoColumnRight");
        break;
    }
    if (this.#pageMode) {
      /**
       * A name object specifying how the document should be displayed when opened:
       * UseNone      : Neither document outline nor thumbnail images visible -- DEFAULT
       * UseOutlines  : Document outline visible
       * UseThumbs    : Thumbnail images visible
       * FullScreen   : Full-screen mode, with no menu bar, window controls, or any other window visible
       */
      this.#out("/PageMode /" + this.#pageMode);
    }
    this.#events.publish("putCatalog");
    this.#out(">>");
    this.#out("endobj");
  }

  #putTrailer() {
    this.#out("trailer");
    this.#out("<<");
    this.#out("/Size " + (this.#objectNumber + 1));
    // Root and Info must be the last and second last objects written respectively
    this.#out("/Root " + this.#objectNumber + " 0 R");
    this.#out("/Info " + (this.#objectNumber - 1) + " 0 R");
    this.#out("/ID [ <" + this.#fileId + "> <" + this.#fileId + "> ]");
    this.#out(">>");
  }

  #putHeader() {
    this.#out("%PDF-" + this.#pdfVersion);
    this.#out("%\xBA\xDF\xAC\xE0");
  }

  #putXRef() {
    var p = "0000000000";

    this.#out("xref");
    this.#out("0 " + (this.#objectNumber + 1));
    this.#out("0000000000 65535 f ");
    for (var i = 1; i <= this.#objectNumber; i++) {
      var offset = this.#offsets[i];
      if (typeof offset === "function") {
        this.#out((p + this.#offsets[i]()).slice(-10) + " 00000 n ");
      } else {
        if (typeof this.#offsets[i] !== "undefined") {
          this.#out((p + this.#offsets[i]).slice(-10) + " 00000 n ");
        } else {
          this.#out("0000000000 00000 n ");
        }
      }
    }
  }

  #buildDocument() {
    this.#resetDocument();
    this.#setOutputDestination(this.#content);
    this.#serializing = true;
    try {
      this.#events.publish("buildDocument");

      this.#putHeader();
      this.#putPages();
      this.#putAdditionalObjects();
      this.#putResources();
      this.#putInfo();
      this.#putCatalog();

      var offsetOfXRef = this.#content.position;
      this.#putXRef();
      this.#putTrailer();
      this.#out("startxref");
      this.#out("" + offsetOfXRef);
      this.#out("%%EOF");
      return this.#content.toUint8Array();
    } finally {
      this.#serializing = false;
      this.#setOutputDestination(this.#pages[this.#currentPage]);
    }
  }

  /**
   * Used to see if a supplied hotfix was requested when the pdf instance was created.
   * @param {string} hotfixName - The name of the hotfix to check.
   * @returns {boolean}
   */
  #hasHotfix(hotfixName) {
    return (
      Array.isArray(this.#hotfixes) === true &&
      this.#hotfixes.indexOf(hotfixName) > -1
    );
  }

  //---------------------------------------
  // Public API
  getPageInfo(pageNumberOneBased) {
    if (isNaN(pageNumberOneBased) || pageNumberOneBased % 1 !== 0) {
      throw new Error("Invalid argument passed to jsPDF.getPageInfo");
    }
    var objId = this.#pagesContext[pageNumberOneBased].objId;
    return {
      objId: objId,
      pageNumber: pageNumberOneBased,
      pageContext: this.#pagesContext[pageNumberOneBased],
    };
  }

  #getPageInfoByObjId(objId) {
    if (isNaN(objId) || objId % 1 !== 0) {
      throw new Error("Invalid argument passed to jsPDF.getPageInfoByObjId");
    }
    for (var pageNumber in this.#pagesContext) {
      if (this.#pagesContext[pageNumber].objId === objId) {
        break;
      }
    }
    return this.getPageInfo(pageNumber);
  }

  getCurrentPageInfo() {
    return {
      objId: this.#pagesContext[this.#currentPage].objId,
      pageNumber: this.#currentPage,
      pageContext: this.#pagesContext[this.#currentPage],
    };
  }

  /**
   * Adds (and transfers the focus to) new page to the PDF document.
   * @param format {String/Array} The format of the new page. Can be: <ul><li>a0 - a10</li><li>b0 - b10</li><li>c0 - c10</li><li>dl</li><li>letter</li><li>government-letter</li><li>legal</li><li>junior-legal</li><li>ledger</li><li>tabloid</li><li>credit-card</li></ul><br />
   * Default is "a4". If you want to use your own format just pass instead of one of the above predefined formats the size as an number-array, e.g. [595.28, 841.89]
   * @param orientation {string} Orientation of the new page. Possible values are "portrait" or "landscape" (or shortcuts "p" (Default), "l").
   * @function
   * @instance
   * @returns {jsPDF}
   *
   * @memberof jsPDF#
   * @name addPage
   */
  addPage(format?, orientation?) {
    this.#_addPage(format, orientation);
    return this;
  }

  /**
   * Adds (and transfers the focus to) new page to the PDF document.
   * @function
   * @instance
   * @returns {jsPDF}
   *
   * @memberof jsPDF#
   * @name setPage
   * @param {number} page Switch the active page to the page number specified (indexed starting at 1).
   * @example
   * doc = jsPDF()
   * doc.addPage()
   * doc.addPage()
   * doc.text('I am on page 3', 10, 10)
   * doc.setPage(1)
   * doc.text('I am on page 1', 10, 10)
   */
  setPage(pageNumber: number) {
    this.#_setPage(pageNumber);
    this.#setOutputDestination(this.#pages[this.#currentPage]);
    return this;
  }

  /**
   * @name insertPage
   * @memberof jsPDF#
   *
   * @function
   * @instance
   * @param {Object} beforePage
   * @returns {jsPDF}
   */
  insertPage(beforePage) {
    this.addPage();
    this.movePage(this.#currentPage, beforePage);
    return this;
  }

  /**
   * @name movePage
   * @memberof jsPDF#
   * @function
   * @instance
   * @param {number} targetPage
   * @param {number} beforePage
   * @returns {jsPDF}
   */
  movePage(targetPage, beforePage) {
    var tmpPages, tmpPagesContext;
    if (targetPage > beforePage) {
      tmpPages = this.#pages[targetPage];
      tmpPagesContext = this.#pagesContext[targetPage];
      for (var i = targetPage; i > beforePage; i--) {
        this.#pages[i] = this.#pages[i - 1];
        this.#pagesContext[i] = this.#pagesContext[i - 1];
      }
      this.#pages[beforePage] = tmpPages;
      this.#pagesContext[beforePage] = tmpPagesContext;
      this.setPage(beforePage);
    } else if (targetPage < beforePage) {
      tmpPages = this.#pages[targetPage];
      tmpPagesContext = this.#pagesContext[targetPage];
      for (var j = targetPage; j < beforePage; j++) {
        this.#pages[j] = this.#pages[j + 1];
        this.#pagesContext[j] = this.#pagesContext[j + 1];
      }
      this.#pages[beforePage] = tmpPages;
      this.#pagesContext[beforePage] = tmpPagesContext;
      this.setPage(beforePage);
    }
    return this;
  }

  /**
   * Deletes a page from the PDF.
   * @name deletePage
   * @memberof jsPDF#
   * @function
   * @param {number} targetPage
   * @instance
   * @returns {jsPDF}
   */
  deletePage(pageNumber: number) {
    this.#_deletePage(pageNumber);
    return this;
  }

  /**
   * Adds text to page. Supports adding multiline text when 'text' argument is an Array of Strings.
   *
   * @function
   * @instance
   * @param {String|Array} text String or array of strings to be added to the page. Each line is shifted one line down per font, spacing settings declared before this call.
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page.
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page.
   * @param {Object} [options] - Collection of settings signaling how the text must be encoded.
   * @param {string} [options.align=left] - The alignment of the text, possible values: left, center, right, justify.
   * @param {string} [options.baseline=alphabetic] - Sets text baseline used when drawing the text, possible values: alphabetic, ideographic, bottom, top, middle, hanging
   * @param {number|Matrix} [options.angle=0] - Rotate the text clockwise or counterclockwise. Expects the angle in degree.
   * @param {number} [options.rotationDirection=1] - Direction of the rotation. 0 = clockwise, 1 = counterclockwise.
   * @param {number} [options.charSpace=0] - The space between each letter.
   * @param {number} [options.horizontalScale=1] - Horizontal scale of the text as a factor of the regular size.
   * @param {number} [options.lineHeightFactor=1.15] - The lineheight of each line.
   * @param {Object} [options.flags] - Flags for to8bitStream.
   * @param {boolean} [options.flags.noBOM=true] - Don't add BOM to Unicode-text.
   * @param {boolean} [options.flags.autoencode=true] - Autoencode the Text.
   * @param {number} [options.maxWidth=0] - Split the text by given width, 0 = no split.
   * @param {string} [options.renderingMode=fill] - Set how the text should be rendered, possible values: fill, stroke, fillThenStroke, invisible, fillAndAddForClipping, strokeAndAddPathForClipping, fillThenStrokeAndAddToPathForClipping, addToPathForClipping.
   * @param {boolean} [options.isInputVisual] - Option for the BidiEngine
   * @param {boolean} [options.isOutputVisual] - Option for the BidiEngine
   * @param {boolean} [options.isInputRtl] - Option for the BidiEngine
   * @param {boolean} [options.isOutputRtl] - Option for the BidiEngine
   * @param {boolean} [options.isSymmetricSwapping] - Option for the BidiEngine
   * @param {number|Matrix} transform If transform is a number the text will be rotated by this value around the anchor set by x and y.
   *
   * If it is a Matrix, this matrix gets directly applied to the text, which allows shearing
   * effects etc.; the x and y offsets are then applied AFTER the coordinate system has been established by this
   * matrix. This means passing a rotation matrix that is equivalent to some rotation angle will in general yield a
   * DIFFERENT result. A matrix is only allowed in "advanced" API mode.
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name text
   */
  text(text, x, y, input?, transform?, legacyAlign?) {
    const pdfDoc = this;
    /*
     * Inserts something like this into PDF
     *   BT
     *    /F1 16 Tf  % Font name + size
     *    16 TL % How many units down for next line in multiline text
     *    0 g % color
     *    28.35 813.54 Td % position
     *    (line one) Tj
     *    T* (line two) Tj
     *    T* (line three) Tj
     *   ET
     */
    let options = input || {};
    var scope = options.scope || this;
    var payload, da, angle, align, charSpace, maxWidth, flags, horizontalScale;

    // Pre-August-2012 the order of arguments was function(x, y, text, flags)
    // in effort to make all calls have similar signature like
    //   function(data, coordinates... , miscellaneous)
    // this method had its args flipped.
    // code below allows backward compatibility with old arg order.
    if (
      typeof text === "number" &&
      typeof x === "number" &&
      (typeof y === "string" || Array.isArray(y))
    ) {
      var tmp = y;
      y = x;
      x = text;
      text = tmp;
    }

    var transformationMatrix;

    if (!(input instanceof this.#Matrix)) {
      flags = input;
      angle = transform;
      align = legacyAlign;

      if (typeof flags !== "object" || flags === null) {
        if (typeof angle === "string") {
          align = angle;
          angle = null;
        }
        if (typeof flags === "string") {
          align = flags;
          flags = null;
        }
        if (typeof flags === "number") {
          angle = flags;
          flags = null;
        }
        options = {
          flags: flags,
          angle: angle,
          align: align,
        };
      }
    } else {
      this.#advancedApiModeTrap(
        "The transform parameter of text() with a Matrix value",
      );
      transformationMatrix = transform;
    }

    if (isNaN(x) || isNaN(y) || typeof text === "undefined" || text === null) {
      throw new Error("Invalid arguments passed to jsPDF.text");
    }

    if (text.length === 0) {
      return scope;
    }

    var xtra = "";
    var isHex = false;
    var lineHeight =
      typeof options.lineHeightFactor === "number"
        ? options.lineHeightFactor
        : this.#lineHeightFactor;
    var scaleFactor = scope.internal.scaleFactor;

    function ESC(s) {
      s = s.split("\t").join(Array(options.TabLen || 9).join(" "));
      return pdfDoc.pdfEscape(s, flags);
    }

    function transformTextToSpecialArray(text) {
      //we don't want to destroy original text array, so cloning it
      var sa = text.concat();
      var da = [];
      var len = sa.length;
      var curDa;
      //we do array.join('text that must not be PDFescaped")
      //thus, pdfEscape each component separately
      while (len--) {
        curDa = sa.shift();
        if (typeof curDa === "string") {
          da.push(curDa);
        } else {
          if (
            Array.isArray(text) &&
            (curDa.length === 1 ||
              (curDa[1] === undefined && curDa[2] === undefined))
          ) {
            da.push(curDa[0]);
          } else {
            da.push([curDa[0], curDa[1], curDa[2]]);
          }
        }
      }
      return da;
    }

    function processTextByFunction(text, processingFunction) {
      var result;
      if (typeof text === "string") {
        result = processingFunction(text)[0];
      } else if (Array.isArray(text)) {
        //we don't want to destroy original text array, so cloning it
        var sa = text.concat();
        var da = [];
        var len = sa.length;
        var curDa;
        var tmpResult;
        //we do array.join('text that must not be PDFescaped")
        //thus, pdfEscape each component separately
        while (len--) {
          curDa = sa.shift();
          if (typeof curDa === "string") {
            da.push(processingFunction(curDa)[0]);
          } else if (Array.isArray(curDa) && typeof curDa[0] === "string") {
            tmpResult = processingFunction(curDa[0], curDa[1], curDa[2]);
            da.push([tmpResult[0], tmpResult[1], tmpResult[2]]);
          }
        }
        result = da;
      }
      return result;
    }

    //Check if text is of type String
    var textIsOfTypeString = false;
    var tmpTextIsOfTypeString = true;

    if (typeof text === "string") {
      textIsOfTypeString = true;
    } else if (Array.isArray(text)) {
      //we don't want to destroy original text array, so cloning it
      var sa = text.concat();
      da = [];
      var len = sa.length;
      var curDa;
      //we do array.join('text that must not be PDFescaped")
      //thus, pdfEscape each component separately
      while (len--) {
        curDa = sa.shift();
        if (
          typeof curDa !== "string" ||
          (Array.isArray(curDa) && typeof curDa[0] !== "string")
        ) {
          tmpTextIsOfTypeString = false;
        }
      }
      textIsOfTypeString = tmpTextIsOfTypeString;
    }
    if (textIsOfTypeString === false) {
      throw new Error(
        'Type of text must be string or Array. "' +
          text +
          '" is not recognized.',
      );
    }

    //If there are any newlines in text, we assume
    //the user wanted to print multiple lines, so break the
    //text up into an array. If the text is already an array,
    //we assume the user knows what they are doing.
    //Convert text into an array anyway to simplify
    //later code.

    if (typeof text === "string") {
      if (text.match(/[\r?\n]/)) {
        text = text.split(/\r\n|\r|\n/g);
      } else {
        text = [text];
      }
    }

    //baseline
    var height = this.#activeFontSize / scope.internal.scaleFactor;
    var descent = height * (lineHeight - 1);

    switch (options.baseline) {
      case "bottom":
        y -= descent;
        break;
      case "top":
        y += height - descent;
        break;
      case "hanging":
        y += height - 2 * descent;
        break;
      case "middle":
        y += height / 2 - descent;
        break;
      case "ideographic":
      case "alphabetic":
      default:
        // do nothing, everything is fine
        break;
    }

    //multiline
    maxWidth = options.maxWidth || 0;

    if (maxWidth > 0) {
      if (typeof text === "string") {
        text = scope.splitTextToSize(text, maxWidth);
      } else if (Object.prototype.toString.call(text) === "[object Array]") {
        text = text.reduce(function (acc, textLine) {
          return acc.concat(scope.splitTextToSize(textLine, maxWidth));
        }, []);
      }
    }

    //creating Payload-Object to make text byRef
    payload = {
      text: text,
      x: x,
      y: y,
      options: options,
      mutex: {
        pdfEscape: this.pdfEscape.bind(this),
        activeFontKey: this.#activeFontKey,
        fonts: this.#fonts,
        activeFontSize: this.#activeFontSize,
      },
    };
    this.#events.publish("preProcessText", payload);

    text = payload.text;
    options = payload.options;

    //angle
    angle = options.angle;

    if (
      transformationMatrix instanceof this.#Matrix === false &&
      angle &&
      typeof angle === "number"
    ) {
      angle *= Math.PI / 180;

      if (options.rotationDirection === 0) {
        angle = -angle;
      }

      if (this.#apiMode === this.#ApiMode.ADVANCED) {
        angle = -angle;
      }

      var c = Math.cos(angle);
      var s = Math.sin(angle);
      transformationMatrix = new this.#Matrix(c, s, -s, c, 0, 0);
    } else if (angle && angle instanceof this.#Matrix) {
      transformationMatrix = angle;
    }

    if (this.#apiMode === this.#ApiMode.ADVANCED && !transformationMatrix) {
      transformationMatrix = this.#identityMatrix;
    }

    //charSpace

    charSpace =
      options.charSpace === undefined
        ? this.#activeCharSpace
        : options.charSpace;

    if (charSpace || typeof this.#activeCharSpace !== "undefined") {
      xtra += this.#hpf(this.scale(charSpace)) + " Tc\n";
      this.setCharSpace(this.getCharSpace() || 0);
    }

    horizontalScale = options.horizontalScale;
    if (typeof horizontalScale !== "undefined") {
      xtra += this.#hpf(horizontalScale * 100) + " Tz\n";
    }

    //lang

    var lang = options.lang;

    if (lang) {
      //    xtra += "/Lang (" + lang +")\n";
    }

    //renderingMode
    var renderingMode = -1;
    var parmRenderingMode =
      typeof options.renderingMode !== "undefined"
        ? options.renderingMode
        : options.stroke;
    var pageContext = scope.internal.getCurrentPageInfo().pageContext;

    switch (parmRenderingMode) {
      case 0:
      case false:
      case "fill":
        renderingMode = 0;
        break;
      case 1:
      case true:
      case "stroke":
        renderingMode = 1;
        break;
      case 2:
      case "fillThenStroke":
        renderingMode = 2;
        break;
      case 3:
      case "invisible":
        renderingMode = 3;
        break;
      case 4:
      case "fillAndAddForClipping":
        renderingMode = 4;
        break;
      case 5:
      case "strokeAndAddPathForClipping":
        renderingMode = 5;
        break;
      case 6:
      case "fillThenStrokeAndAddToPathForClipping":
        renderingMode = 6;
        break;
      case 7:
      case "addToPathForClipping":
        renderingMode = 7;
        break;
    }

    var usedRenderingMode =
      typeof pageContext.usedRenderingMode !== "undefined"
        ? pageContext.usedRenderingMode
        : -1;

    //if the coder wrote it explicitly to use a specific
    //renderingMode, then use it
    if (renderingMode !== -1) {
      xtra += renderingMode + " Tr\n";
      //otherwise check if we used the rendering Mode already
      //if so then set the rendering Mode...
    } else if (usedRenderingMode !== -1) {
      xtra += "0 Tr\n";
    }

    if (renderingMode !== -1) {
      pageContext.usedRenderingMode = renderingMode;
    }

    //align
    align = options.align || "left";
    var leading = this.#activeFontSize * lineHeight;
    var pageWidth = scope.internal.pageSize.getWidth();
    var activeFont = this.#fonts[this.#activeFontKey];
    maxWidth = options.maxWidth || 0;

    var lineWidths;
    flags = Object.assign({ autoencode: true, noBOM: true }, options.flags);

    var wordSpacingPerLine = [];
    // distance by which the alignment moves the start of the first line
    let alignOffset = 0;
    var findWidth = function (v) {
      var fontSize = scope.getFontSize();
      return (
        (scope.getStringUnitWidth(v, {
          font: activeFont,
          charSpace: charSpace,
          fontSize: fontSize,
          doKerning: false,
        }) *
          fontSize) /
        scaleFactor
      );
    };
    if (Object.prototype.toString.call(text) === "[object Array]") {
      da = transformTextToSpecialArray(text);
      var newY;
      if (align !== "left") {
        lineWidths = da.map(findWidth);
      }
      //The first line uses the "main" Td setting,
      //and the subsequent lines are offset by the
      //previous line's x coordinate.
      var prevWidth = 0;
      var newX;
      if (align === "right") {
        //The passed in x coordinate defines the
        //rightmost point of the text.
        alignOffset = lineWidths[0];
        x -= alignOffset;
        text = [];
        len = da.length;
        for (var i = 0; i < len; i++) {
          if (i === 0) {
            newX = this.#getHorizontalCoordinate(x);
            newY = this.#getVerticalCoordinate(y);
          } else {
            newX = this.scale(prevWidth - lineWidths[i]);
            newY = -leading;
          }
          text.push([da[i], newX, newY]);
          prevWidth = lineWidths[i];
        }
      } else if (align === "center") {
        //The passed in x coordinate defines
        //the center point.
        alignOffset = lineWidths[0] / 2;
        x -= alignOffset;
        text = [];
        len = da.length;
        for (var j = 0; j < len; j++) {
          if (j === 0) {
            newX = this.#getHorizontalCoordinate(x);
            newY = this.#getVerticalCoordinate(y);
          } else {
            newX = this.scale((prevWidth - lineWidths[j]) / 2);
            newY = -leading;
          }
          text.push([da[j], newX, newY]);
          prevWidth = lineWidths[j];
        }
      } else if (align === "left") {
        text = [];
        len = da.length;
        for (var h = 0; h < len; h++) {
          text.push(da[h]);
        }
      } else if (align === "justify" && activeFont.encoding === "Identity-H") {
        // when using unicode fonts, wordSpacePerLine does not apply
        text = [];
        len = da.length;
        maxWidth = maxWidth !== 0 ? maxWidth : pageWidth;
        let backToStartX = 0;
        for (var l = 0; l < len; l++) {
          newY = l === 0 ? this.#getVerticalCoordinate(y) : -leading;
          newX = l === 0 ? this.#getHorizontalCoordinate(x) : backToStartX;
          if (l < len - 1) {
            let spacing = this.scale(
              (maxWidth - lineWidths[l]) / (da[l].split(" ").length - 1),
            );
            let words = da[l].split(" ");
            text.push([words[0] + " ", newX, newY]);
            backToStartX = 0; // distance to reset back to the left
            for (let i = 1; i < words.length; i++) {
              let shiftAmount =
                (findWidth(words[i - 1] + " " + words[i]) -
                  findWidth(words[i])) *
                  scaleFactor +
                spacing;
              if (i == words.length - 1) text.push([words[i], shiftAmount, 0]);
              else text.push([words[i] + " ", shiftAmount, 0]);
              backToStartX -= shiftAmount;
            }
          } else {
            text.push([da[l], newX, newY]);
          }
        }
        text.push(["", backToStartX, 0]);
      } else if (align === "justify") {
        text = [];
        len = da.length;
        maxWidth = maxWidth !== 0 ? maxWidth : pageWidth;
        for (var l = 0; l < len; l++) {
          newY = l === 0 ? this.#getVerticalCoordinate(y) : -leading;
          newX = l === 0 ? this.#getHorizontalCoordinate(x) : 0;

          const numSpaces = da[l].split(" ").length - 1;
          const spacing =
            numSpaces > 0 ? (maxWidth - lineWidths[l]) / numSpaces : 0;

          if (l < len - 1) {
            wordSpacingPerLine.push(this.#hpf(this.scale(spacing)));
          } else {
            wordSpacingPerLine.push(0);
          }
          text.push([da[l], newX, newY]);
        }
      } else {
        throw new Error(
          'Unrecognized alignment option, use "left", "center", "right" or "justify".',
        );
      }
    }

    //R2L
    var doReversing =
      typeof options.R2L === "boolean" ? options.R2L : this.#R2L;
    if (doReversing === true) {
      text = processTextByFunction(text, function (text, posX, posY) {
        return [graphemes(text).reverse().join(""), posX, posY];
      });
    }

    //creating Payload-Object to make text byRef
    payload = {
      text: text,
      x: x,
      y: y,
      options: options,
      mutex: {
        pdfEscape: this.pdfEscape.bind(this),
        activeFontKey: this.#activeFontKey,
        fonts: this.#fonts,
        activeFontSize: this.#activeFontSize,
      },
    };
    this.#events.publish("postProcessText", payload);

    text = payload.text;
    isHex = payload.mutex.isHex || false;

    //Escaping
    var activeFontEncoding = this.#fonts[this.#activeFontKey].encoding;

    if (
      activeFontEncoding === "WinAnsiEncoding" ||
      activeFontEncoding === "StandardEncoding"
    ) {
      text = processTextByFunction(text, function (text, posX, posY) {
        return [ESC(text), posX, posY];
      });
    }

    da = transformTextToSpecialArray(text);

    text = [];
    var STRING = 0;
    var ARRAY = 1;
    var variant = Array.isArray(da[0]) ? ARRAY : STRING;
    var posX;
    var posY;
    var content;
    var wordSpacing = "";

    var generatePosition = function (
      parmPosX,
      parmPosY,
      parmTransformationMatrix?: PDF.Matrix,
    ) {
      var position = "";
      if (parmTransformationMatrix instanceof pdfDoc.#Matrix) {
        // It is kind of more intuitive to apply a plain rotation around the text anchor set by x and y
        // but when the user supplies an arbitrary transformation matrix, the x and y offsets should be applied
        // in the coordinate system established by this matrix
        if (typeof options.angle === "number") {
          // Rotate around the anchor and not around the start of the aligned text
          const offset = pdfDoc.scale(alignOffset);
          parmTransformationMatrix = pdfDoc.matrixMult(
            pdfDoc.matrixMult(
              new pdfDoc.#Matrix(1, 0, 0, 1, -offset, 0),
              parmTransformationMatrix,
            ),
            new pdfDoc.#Matrix(1, 0, 0, 1, parmPosX + offset, parmPosY),
          );
        } else {
          parmTransformationMatrix = pdfDoc.matrixMult(
            new pdfDoc.#Matrix(1, 0, 0, 1, parmPosX, parmPosY),
            parmTransformationMatrix,
          );
        }

        if (pdfDoc.#apiMode === pdfDoc.#ApiMode.ADVANCED) {
          parmTransformationMatrix = pdfDoc.matrixMult(
            new pdfDoc.#Matrix(1, 0, 0, -1, 0, 0),
            parmTransformationMatrix,
          );
        }

        position = parmTransformationMatrix.join(" ") + " Tm\n";
      } else {
        position =
          pdfDoc.#hpf(parmPosX) + " " + pdfDoc.#hpf(parmPosY) + " Td\n";
      }
      return position;
    };

    for (var lineIndex = 0; lineIndex < da.length; lineIndex++) {
      wordSpacing = "";

      switch (variant) {
        case ARRAY:
          content =
            (isHex ? "<" : "(") + da[lineIndex][0] + (isHex ? ">" : ")");
          posX = parseFloat(da[lineIndex][1]);
          posY = parseFloat(da[lineIndex][2]);
          break;
        case STRING:
          content = (isHex ? "<" : "(") + da[lineIndex] + (isHex ? ">" : ")");
          posX = this.#getHorizontalCoordinate(x);
          posY = this.#getVerticalCoordinate(y);
          break;
      }

      if (
        typeof wordSpacingPerLine !== "undefined" &&
        typeof wordSpacingPerLine[lineIndex] !== "undefined"
      ) {
        wordSpacing = wordSpacingPerLine[lineIndex] + " Tw\n";
      }

      if (lineIndex === 0) {
        text.push(
          wordSpacing +
            generatePosition(posX, posY, transformationMatrix) +
            content,
        );
      } else if (variant === STRING) {
        text.push(wordSpacing + content);
      } else if (variant === ARRAY) {
        // The position is relative to the previous line, so the transformation
        // matrix set by the first line still applies.
        text.push(wordSpacing + generatePosition(posX, posY) + content);
      }
    }

    text = variant === STRING ? text.join(" Tj\nT* ") : text.join(" Tj\n");
    text += " Tj\n";

    var result = "BT\n/";
    result += this.#activeFontKey + " " + this.#activeFontSize + " Tf\n"; // font face, style, size
    result += this.#hpf(this.#activeFontSize * lineHeight) + " TL\n"; // line spacing
    result += this.#textColor + "\n";
    result += xtra;
    result += text;
    result += "ET";

    this.#out(result);
    this.#usedFonts[this.#activeFontKey] = true;
    return scope;
  }

  // PDF supports these path painting and clip path operators:
  //
  // S - stroke
  // s - close/stroke
  // f (F) - fill non-zero
  // f* - fill evenodd
  // B - fill stroke nonzero
  // B* - fill stroke evenodd
  // b - close fill stroke nonzero
  // b* - close fill stroke evenodd
  // n - nothing (consume path)
  // W - clip nonzero
  // W* - clip evenodd
  //
  // In order to keep the API small, we omit the close-and-fill/stroke operators and provide a separate close()
  // method.
  /**
   *
   * @name clip
   * @function
   * @instance
   * @param {string} rule Only possible value is 'evenodd'
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @description All .clip() after calling drawing ops with a style argument of null.
   */
  clip(rule) {
    // Call .clip() after calling drawing ops with a style argument of null
    // W is the PDF clipping op
    if ("evenodd" === rule) {
      this.#out("W*");
    } else {
      this.#out("W");
    }
    return this;
  }

  /**
   * @name clipEvenOdd
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @description Modify the current clip path by intersecting it with the current path using the even-odd rule. Note
   * that this will NOT consume the current path. In order to only use this path for clipping call
   * {@link API.discardPath} afterwards.
   */
  clipEvenOdd() {
    return this.clip("evenodd");
  }

  /**
   * Consumes the current path without any effect. Mainly used in combination with {@link clip} or
   * {@link clipEvenOdd}. The PDF "n" operator.
   * @name discardPath
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  discardPath() {
    this.#out("n");
    return this;
  }

  #isValidStyle(style) {
    var validStyleVariants = [
      undefined,
      null,
      "S",
      "D",
      "F",
      "DF",
      "FD",
      "f",
      "f*",
      "B",
      "B*",
      "n",
    ];
    var result = false;
    if (validStyleVariants.indexOf(style) !== -1) {
      result = true;
    }
    return result;
  }

  setDefaultPathOperation(operator) {
    if (this.#isValidStyle(operator)) {
      this.#defaultPathOperation = operator;
    }
    return this;
  }

  getStyle(style) {
    // see path-painting operators in PDF spec
    var op = this.#defaultPathOperation; // stroke

    switch (style) {
      case "D":
      case "S":
        op = "S"; // stroke
        break;
      case "F":
        op = "f"; // fill
        break;
      case "FD":
      case "DF":
        op = "B";
        break;
      case "f":
      case "f*":
      case "B":
      case "B*":
        /*
               Allow direct use of these PDF path-painting operators:
               - f    fill using nonzero winding number rule
               - f*    fill using even-odd rule
               - B    fill then stroke with fill using non-zero winding number rule
               - B*    fill then stroke with fill using even-odd rule
               */
        op = style;
        break;
    }
    return op;
  }

  /**
   * Close the current path. The PDF "h" operator.
   * @name close
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  close() {
    this.#out("h");
    return this;
  }

  /**
   * Stroke the path. The PDF "S" operator.
   * @name stroke
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  stroke() {
    this.#out("S");
    return this;
  }

  /**
   * Fill the current path using the nonzero winding number rule. If a pattern is provided, the path will be filled
   * with this pattern, otherwise with the current fill color. Equivalent to the PDF "f" operator.
   * @name fill
   * @function
   * @instance
   * @param {PatternData=} pattern If provided the path will be filled with this pattern
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  fill(pattern) {
    this.#fillWithOptionalPattern("f", pattern);
    return this;
  }

  /**
   * Fill the current path using the even-odd rule. The PDF f* operator.
   * @see API.fill
   * @name fillEvenOdd
   * @function
   * @instance
   * @param {PatternData=} pattern If provided the path will be filled with this pattern
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  fillEvenOdd(pattern) {
    this.#fillWithOptionalPattern("f*", pattern);
    return this;
  }

  /**
   * Fill using the nonzero winding number rule and then stroke the current Path. The PDF "B" operator.
   * @see API.fill
   * @name fillStroke
   * @function
   * @instance
   * @param {PatternData=} pattern If provided the path will be stroked with this pattern
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  fillStroke(pattern) {
    this.#fillWithOptionalPattern("B", pattern);
    return this;
  }

  /**
   * Fill using the even-odd rule and then stroke the current Path. The PDF "B" operator.
   * @see API.fill
   * @name fillStrokeEvenOdd
   * @function
   * @instance
   * @param {PatternData=} pattern If provided the path will be fill-stroked with this pattern
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  fillStrokeEvenOdd(pattern) {
    this.#fillWithOptionalPattern("B*", pattern);
    return this;
  }

  #fillWithOptionalPattern(style, pattern) {
    if (typeof pattern === "object") {
      this.#fillWithPattern(pattern, style);
    } else {
      this.#out(style);
    }
  }

  #putStyle(style) {
    if (
      style === null ||
      (this.#apiMode === this.#ApiMode.ADVANCED && style === undefined)
    ) {
      return;
    }

    style = this.getStyle(style);

    // stroking / filling / both the path
    this.#out(style);
  }

  #cloneTilingPattern(
    pattern: TilingPattern,
    patternKey,
    boundingBox,
    xStep,
    yStep,
    matrix,
  ) {
    var clone = new TilingPattern(
      boundingBox || pattern.boundingBox,
      xStep || pattern.xStep,
      yStep || pattern.yStep,
      pattern.gState,
      matrix || pattern.matrix,
    );
    clone.stream = pattern.stream;
    clone.uses = pattern.uses;
    var key = patternKey + "$" + pattern.cloneIndex++ + "$";
    this.#addPattern(key, clone);
    return clone;
  }

  #fillWithPattern(patternData, style) {
    var patternId = this.#patternMap[patternData.key];
    var pattern = this.#patterns[patternId];

    if (pattern instanceof ShadingPattern) {
      this.#out("q");

      this.#out(this.#clipRuleFromStyle(style));

      if (pattern.gState) {
        this.setGState(pattern.gState);
      }
      this.#out(patternData.matrix.toString() + " cm");
      this.#out("/" + patternId + " sh");
      this.#out("Q");
    } else if (pattern instanceof TilingPattern) {
      // pdf draws patterns starting at the bottom left corner and they are not affected by the global transformation,
      // so we must flip them
      var matrix = new this.#Matrix(1, 0, 0, -1, 0, this.getPageHeight());

      if (patternData.matrix) {
        matrix = matrix.multiply(patternData.matrix || this.#identityMatrix);
        // we cannot apply a matrix to the pattern on use so we must abuse the pattern matrix and create new instances
        // for each use
        patternId = this.#cloneTilingPattern(
          pattern,
          patternData.key,
          patternData.boundingBox,
          patternData.xStep,
          patternData.yStep,
          matrix,
        ).id;
      }

      this.#out("q");
      this.#out("/Pattern cs");
      this.#out("/" + patternId + " scn");

      if (pattern.gState) {
        this.setGState(pattern.gState);
      }

      this.#out(style);
      this.#out("Q");
    }
    if (this.#patternUses && pattern) this.#patternUses.add(patternId);
  }

  #clipRuleFromStyle(style) {
    switch (style) {
      case "f":
      case "F":
        return "W n";
      case "f*":
        return "W* n";
      case "B":
        return "W S";
      case "B*":
        return "W* S";

      // these two are for compatibility reasons (in the past, calling any primitive method with a shading pattern
      // and "n"/"S" as style would still fill/fill and stroke the path)
      case "S":
        return "W S";
      case "n":
        return "W n";
    }
  }

  /**
   * Begin a new subpath by moving the current point to coordinates (x, y). The PDF "m" operator.
   * @param {number} x
   * @param {number} y
   * @name moveTo
   * @function
   * @instance
   * @memberof jsPDF#
   * @returns {jsPDF}
   */
  moveTo(x, y) {
    this.#out(
      this.#hpf(this.scale(x)) +
        " " +
        this.#hpf(this.#transformScaleY(y)) +
        " m",
    );
    return this;
  }

  /**
   * Append a straight line segment from the current point to the point (x, y). The PDF "l" operator.
   * @param {number} x
   * @param {number} y
   * @memberof jsPDF#
   * @name lineTo
   * @function
   * @instance
   * @memberof jsPDF#
   * @returns {jsPDF}
   */
  lineTo(x, y) {
    this.#out(
      this.#hpf(this.scale(x)) +
        " " +
        this.#hpf(this.#transformScaleY(y)) +
        " l",
    );
    return this;
  }

  /**
   * Append a cubic Bézier curve to the current path. The curve shall extend from the current point to the point
   * (x3, y3), using (x1, y1) and (x2, y2) as Bézier control points. The new current point shall be (x3, x3).
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @param {number} x3
   * @param {number} y3
   * @memberof jsPDF#
   * @name curveTo
   * @function
   * @instance
   * @memberof jsPDF#
   * @returns {jsPDF}
   */
  curveTo(x1, y1, x2, y2, x3, y3) {
    this.#out(
      [
        this.#hpf(this.scale(x1)),
        this.#hpf(this.#transformScaleY(y1)),
        this.#hpf(this.scale(x2)),
        this.#hpf(this.#transformScaleY(y2)),
        this.#hpf(this.scale(x3)),
        this.#hpf(this.#transformScaleY(y3)),
        "c",
      ].join(" "),
    );
    return this;
  }

  /**
   * Draw a line on the current page.
   *
   * @name line
   * @function
   * @instance
   * @param {number} x1
   * @param {number} y1
   * @param {number} x2
   * @param {number} y2
   * @param {string} style A string specifying the painting style or null.  Valid styles include: 'S' [default] - stroke, 'F' - fill,  and 'DF' (or 'FD') -  fill then stroke. A null value postpones setting the style so that a shape may be composed using multiple method calls. The last drawing method call used to define the shape should not have a null style argument. default: 'S'
   * @returns {jsPDF}
   * @memberof jsPDF#
   */
  line(x1, y1, x2, y2, style?) {
    if (
      isNaN(x1) ||
      isNaN(y1) ||
      isNaN(x2) ||
      isNaN(y2) ||
      !this.#isValidStyle(style)
    ) {
      throw new Error("Invalid arguments passed to jsPDF.line");
    }
    if (this.#apiMode === this.#ApiMode.COMPAT) {
      return this.lines([[x2 - x1, y2 - y1]], x1, y1, [1, 1], style || "S");
    } else {
      return this.lines([[x2 - x1, y2 - y1]], x1, y1, [1, 1]).stroke();
    }
  }

  /**
   * @typedef {Object} PatternData
   * {Matrix|undefined} matrix
   * {Number|undefined} xStep
   * {Number|undefined} yStep
   * {Array.<Number>|undefined} boundingBox
   */

  /**
   * Adds series of curves (straight lines or cubic bezier curves) to canvas, starting at `x`, `y` coordinates.
   * All data points in `lines` are relative to last line origin.
   * `x`, `y` become x1,y1 for first line / curve in the set.
   * For lines you only need to specify [x2, y2] - (ending point) vector against x1, y1 starting point.
   * For bezier curves you need to specify [x2,y2,x3,y3,x4,y4] - vectors to control points 1, 2, ending point. All vectors are against the start of the curve - x1,y1.
   *
   * @example .lines([[2,2],[-2,2],[1,1,2,2,3,3],[2,1]], 212,110, [1,1], 'F', false) // line, line, bezier curve, line
   * @param {Array} lines Array of *vector* shifts as pairs (lines) or sextets (cubic bezier curves).
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} scale (Defaults to [1.0,1.0]) x,y Scaling factor for all vectors. Elements can be any floating number Sub-one makes drawing smaller. Over-one grows the drawing. Negative flips the direction.
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @param {Boolean=} closed If true, the path is closed with a straight line from the end of the last curve to the starting point.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name lines
   */
  lines(lines, x, y, scale?, style?, closed?) {
    var scalex, scaley, i, l, leg, x2, y2, x3, y3, x4, y4, tmp;

    // Pre-August-2012 the order of arguments was function(x, y, lines, scale, style)
    // in effort to make all calls have similar signature like
    //   function(content, coordinateX, coordinateY , miscellaneous)
    // this method had its args flipped.
    // code below allows backward compatibility with old arg order.
    if (typeof lines === "number") {
      tmp = y;
      y = x;
      x = lines;
      lines = tmp;
    }

    scale = scale || [1, 1];
    closed = closed || false;

    if (
      isNaN(x) ||
      isNaN(y) ||
      !Array.isArray(lines) ||
      !Array.isArray(scale) ||
      !this.#isValidStyle(style) ||
      typeof closed !== "boolean"
    ) {
      throw new Error("Invalid arguments passed to jsPDF.lines");
    }

    // starting point
    this.moveTo(x, y);

    scalex = scale[0];
    scaley = scale[1];
    l = lines.length;
    //, x2, y2 // bezier only. In page default measurement "units", *after* scaling
    //, x3, y3 // bezier only. In page default measurement "units", *after* scaling
    // ending point for all, lines and bezier. . In page default measurement "units", *after* scaling
    x4 = x; // last / ending point = starting point for first item.
    y4 = y; // last / ending point = starting point for first item.

    for (i = 0; i < l; i++) {
      leg = lines[i];
      if (leg.length === 2) {
        // simple line
        x4 = leg[0] * scalex + x4; // here last x4 was prior ending point
        y4 = leg[1] * scaley + y4; // here last y4 was prior ending point
        this.lineTo(x4, y4);
      } else {
        // bezier curve
        x2 = leg[0] * scalex + x4; // here last x4 is prior ending point
        y2 = leg[1] * scaley + y4; // here last y4 is prior ending point
        x3 = leg[2] * scalex + x4; // here last x4 is prior ending point
        y3 = leg[3] * scaley + y4; // here last y4 is prior ending point
        x4 = leg[4] * scalex + x4; // here last x4 was prior ending point
        y4 = leg[5] * scaley + y4; // here last y4 was prior ending point
        this.curveTo(x2, y2, x3, y3, x4, y4);
      }
    }

    if (closed) {
      this.close();
    }

    this.#putStyle(style);
    return this;
  }

  /**
   * Similar to {@link API.lines} but all coordinates are interpreted as absolute coordinates instead of relative.
   * @param {Array<Object>} lines An array of {op: operator, c: coordinates} object, where op is one of "m" (move to), "l" (line to)
   * "c" (cubic bezier curve) and "h" (close (sub)path)). c is an array of coordinates. "m" and "l" expect two, "c"
   * six and "h" an empty array (or undefined).
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name path
   */
  path(lines) {
    for (var i = 0; i < lines.length; i++) {
      var leg = lines[i];
      var coords = leg.c;
      switch (leg.op) {
        case "m":
          this.moveTo(coords[0], coords[1]);
          break;
        case "l":
          this.lineTo(coords[0], coords[1]);
          break;
        case "c":
          this.curveTo.apply(this, coords);
          break;
        case "h":
          this.close();
          break;
      }
    }

    return this;
  }

  /**
   * Adds a rectangle to PDF.
   *
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} w Width (in units declared at inception of PDF document)
   * @param {number} h Height (in units declared at inception of PDF document)
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name rect
   */
  rect(x, y, w, h, style?) {
    if (
      isNaN(x) ||
      isNaN(y) ||
      isNaN(w) ||
      isNaN(h) ||
      !this.#isValidStyle(style)
    ) {
      throw new Error("Invalid arguments passed to jsPDF.rect");
    }
    if (this.#apiMode === this.#ApiMode.COMPAT) {
      h = -h;
    }

    this.#out(
      [
        this.#hpf(this.scale(x)),
        this.#hpf(this.#transformScaleY(y)),
        this.#hpf(this.scale(w)),
        this.#hpf(this.scale(h)),
        "re",
      ].join(" "),
    );

    this.#putStyle(style);
    return this;
  }

  /**
   * Adds a triangle to PDF.
   *
   * @param {number} x1 Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y1 Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} x2 Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y2 Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} x3 Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y3 Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name triangle
   */
  triangle(x1, y1, x2, y2, x3, y3, style?) {
    if (
      isNaN(x1) ||
      isNaN(y1) ||
      isNaN(x2) ||
      isNaN(y2) ||
      isNaN(x3) ||
      isNaN(y3) ||
      !this.#isValidStyle(style)
    ) {
      throw new Error("Invalid arguments passed to jsPDF.triangle");
    }
    this.lines(
      [
        [x2 - x1, y2 - y1], // vector to point 2
        [x3 - x2, y3 - y2], // vector to point 3
        [x1 - x3, y1 - y3], // closing vector back to point 1
      ],
      x1,
      y1, // start of path
      [1, 1],
      style,
      true,
    );
    return this;
  }

  /**
   * Adds a rectangle with rounded corners to PDF.
   *
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} w Width (in units declared at inception of PDF document)
   * @param {number} h Height (in units declared at inception of PDF document)
   * @param {number} rx Radius along x axis (in units declared at inception of PDF document)
   * @param {number} ry Radius along y axis (in units declared at inception of PDF document)
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name roundedRect
   */
  roundedRect(x, y, w, h, rx, ry, style?) {
    if (
      isNaN(x) ||
      isNaN(y) ||
      isNaN(w) ||
      isNaN(h) ||
      isNaN(rx) ||
      isNaN(ry) ||
      !this.#isValidStyle(style)
    ) {
      throw new Error("Invalid arguments passed to jsPDF.roundedRect");
    }
    var MyArc = (4 / 3) * (Math.SQRT2 - 1);

    rx = Math.min(rx, w * 0.5);
    ry = Math.min(ry, h * 0.5);

    this.lines(
      [
        [w - 2 * rx, 0],
        [rx * MyArc, 0, rx, ry - ry * MyArc, rx, ry],
        [0, h - 2 * ry],
        [0, ry * MyArc, -(rx * MyArc), ry, -rx, ry],
        [-w + 2 * rx, 0],
        [-(rx * MyArc), 0, -rx, -(ry * MyArc), -rx, -ry],
        [0, -h + 2 * ry],
        [0, -(ry * MyArc), rx * MyArc, -ry, rx, -ry],
      ],
      x + rx,
      y, // start of path
      [1, 1],
      style,
      true,
    );
    return this;
  }

  /**
   * Adds an ellipse to PDF.
   *
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} rx Radius along x axis (in units declared at inception of PDF document)
   * @param {number} ry Radius along y axis (in units declared at inception of PDF document)
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name ellipse
   */
  ellipse(x, y, rx, ry, style?) {
    if (
      isNaN(x) ||
      isNaN(y) ||
      isNaN(rx) ||
      isNaN(ry) ||
      !this.#isValidStyle(style)
    ) {
      throw new Error("Invalid arguments passed to jsPDF.ellipse");
    }
    var lx = (4 / 3) * (Math.SQRT2 - 1) * rx,
      ly = (4 / 3) * (Math.SQRT2 - 1) * ry;

    this.moveTo(x + rx, y);
    this.curveTo(x + rx, y - ly, x + lx, y - ry, x, y - ry);
    this.curveTo(x - lx, y - ry, x - rx, y - ly, x - rx, y);
    this.curveTo(x - rx, y + ly, x - lx, y + ry, x, y + ry);
    this.curveTo(x + lx, y + ry, x + rx, y + ly, x + rx, y);

    this.#putStyle(style);
    return this;
  }

  /**
   * Adds an circle to PDF.
   *
   * @param {number} x Coordinate (in units declared at inception of PDF document) against left edge of the page
   * @param {number} y Coordinate (in units declared at inception of PDF document) against upper edge of the page
   * @param {number} r Radius (in units declared at inception of PDF document)
   * @param {string=} style A string specifying the painting style or null. Valid styles include:
   * 'S' [default] - stroke,
   * 'F' - fill,
   * and 'DF' (or 'FD') -  fill then stroke.
   * In "compat" API mode, a null value postpones setting the style so that a shape may be composed using multiple
   * method calls. The last drawing method call used to define the shape should not have a null style argument.
   *
   * In "advanced" API mode this parameter is deprecated.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name circle
   */
  circle(x, y, r, style?) {
    if (isNaN(x) || isNaN(y) || isNaN(r) || !this.#isValidStyle(style)) {
      throw new Error("Invalid arguments passed to jsPDF.circle");
    }
    return this.ellipse(x, y, r, r, style);
  }

  /**
   * Sets text font face, variant for upcoming text elements.
   * See output of jsPDF.getFontList() for possible font names, styles.
   *
   * @param {string} fontName Font name or family. Example: "times".
   * @param {string} fontStyle Font style or variant. Example: "italic".
   * @param {number | string} fontWeight Weight of the Font. Example: "normal" | 400
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setFont
   */
  setFont(fontName, fontStyle?, fontWeight?) {
    if (fontWeight) {
      fontStyle = this.#combineFontStyleAndFontWeight(fontStyle, fontWeight);
    }
    this.#activeFontKey = this.#getFont(fontName, fontStyle, {
      disableWarning: false,
    });
    return this;
  }

  /**
   * Gets text font face, variant for upcoming text elements.
   *
   * @function
   * @instance
   * @returns {Object}
   * @memberof jsPDF#
   * @name getFont
   */
  getFont(name?, style?, options?) {
    return this.#fonts[this.#getFont(name, style, options)];
  }

  /**
   * Returns an object - a tree of fontName to fontStyle relationships available to
   * active PDF document.
   *
   * @public
   * @function
   * @instance
   * @returns {Object} Like {'times':['normal', 'italic', ... ], 'arial':['normal', 'bold', ... ], ... }
   * @memberof jsPDF#
   * @name getFontList
   */
  getFontList() {
    var list = {},
      fontName,
      fontStyle;

    for (fontName in this.#fontmap) {
      if (this.#fontmap.hasOwnProperty(fontName)) {
        list[fontName] = [];
        for (fontStyle in this.#fontmap[fontName]) {
          if (this.#fontmap[fontName].hasOwnProperty(fontStyle)) {
            list[fontName].push(fontStyle);
          }
        }
      }
    }
    return list;
  }

  /**
   * Add a custom font to the current instance.
   *
   * @param {Uint8Array} fontData TrueType font bytes.
   * @param {string} fontName Family name to use with setFont.
   * @param {string} fontStyle Style of the Font.
   * @param {number | string} fontWeight Weight of the Font.
   * @param {Object} encoding Encoding_name-to-Font_metrics_object mapping.
   * @function
   * @instance
   * @memberof jsPDF#
   * @name addFont
   * @returns {string} fontId
   */
  addFont(
    fontData: Uint8Array,
    family: string | PDF.FontOptions,
    style = "normal",
    weight?: string | number,
    charset?: PDF.FontOptions["encoding"],
  ) {
    const settings =
      typeof family === "string"
        ? { family, style, weight, encoding: charset }
        : family;
    const { family: fontName, weight: fontWeight } = settings;
    let { style: fontStyle = "normal", encoding } = settings;
    if (
      !ArrayBuffer.isView(fontData) ||
      Object.prototype.toString.call(fontData) !== "[object Uint8Array]"
    ) {
      throw new TypeError(
        "addFont expects TrueType font bytes as a Uint8Array.",
      );
    }
    var encodingOptions = [
      "StandardEncoding",
      "MacRomanEncoding",
      "Identity-H",
      "WinAnsiEncoding",
    ];
    if (
      typeof fontWeight === "string" &&
      encodingOptions.includes(fontWeight)
    ) {
      encoding = fontWeight as PDF.FontOptions["encoding"];
    } else if (fontWeight) {
      fontStyle = this.#combineFontStyleAndFontWeight(fontStyle, fontWeight);
    }
    encoding = encoding || "Identity-H";
    const metadata = TTFFont.open(fontData);
    return this.#addFont.call(
      this,
      metadata.name.postscriptName || fontName,
      fontName,
      fontStyle,
      encoding,
      metadata,
    );
  }

  // 2mm
  /**
   * Gets the line width, default: 0.200025.
   *
   * @function
   * @instance
   * @returns {number} lineWidth
   * @memberof jsPDF#
   * @name getLineWidth
   */
  getLineWidth() {
    return this.#lineWidth;
  }

  /**
   * Sets line width for upcoming lines.
   *
   * @param {number} width Line width (in units declared at inception of PDF document).
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineWidth
   */
  setLineWidth(width) {
    this.#lineWidth = width;
    this.#out(this.#hpf(this.scale(width)) + " w");
    return this;
  }

  /**
   * Sets the dash pattern for upcoming lines.
   *
   * To reset the settings simply call the method without any parameters.
   * @param {Array<number>} dashArray An array containing 0-2 numbers. The first number sets the length of the
   * dashes, the second number the length of the gaps. If the second number is missing, the gaps are considered
   * to be as long as the dashes. An empty array means solid, unbroken lines.
   * @param {number} dashPhase The phase lines start with.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineDashPattern
   */
  setLineDashPattern(dashArray, dashPhase) {
    const pdfDoc = this;
    dashArray = dashArray || [];
    dashPhase = dashPhase || 0;

    if (isNaN(dashPhase) || !Array.isArray(dashArray)) {
      throw new Error("Invalid arguments passed to jsPDF.setLineDash");
    }

    dashArray = dashArray
      .map(function (x) {
        return pdfDoc.#hpf(pdfDoc.scale(x));
      })
      .join(" ");
    dashPhase = this.#hpf(this.scale(dashPhase));

    this.#out("[" + dashArray + "] " + dashPhase + " d");
    return this;
  }

  getLineHeight() {
    return this.#activeFontSize * this.#lineHeightFactor;
  }

  /**
   * Sets the LineHeightFactor of proportion.
   *
   * @param {number} value LineHeightFactor value. Default: 1.15.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineHeightFactor
   */
  setLineHeightFactor(value) {
    value = value || 1.15;
    if (typeof value === "number") {
      this.#lineHeightFactor = value;
    }
    return this;
  }

  /**
   * Gets the LineHeightFactor, default: 1.15.
   *
   * @function
   * @instance
   * @returns {number} lineHeightFactor
   * @memberof jsPDF#
   * @name getLineHeightFactor
   */
  getLineHeightFactor() {
    return this.#lineHeightFactor;
  }

  #getHorizontalCoordinate(value) {
    return this.scale(value);
  }

  #getVerticalCoordinate(value, pageNumber = this.#currentPage) {
    if (this.#apiMode === this.#ApiMode.ADVANCED) {
      return value;
    } else {
      return this.#getUnscaledPageHeight(pageNumber) - this.scale(value);
    }
  }

  getHorizontalCoordinateString(value) {
    return this.#hpf(this.#getHorizontalCoordinate(value));
  }

  getVerticalCoordinateString(value, pageNumber?) {
    return this.#hpf(this.#getVerticalCoordinate(value, pageNumber));
  }

  /**
   *  Gets the stroke color for upcoming elements.
   *
   * @function
   * @instance
   * @returns {string} colorAsHex
   * @memberof jsPDF#
   * @name getDrawColor
   */
  getDrawColor() {
    return this.#decodeColorString(this.#strokeColor);
  }

  /**
   * Sets the stroke color for upcoming elements.
   *
   * Depending on the number of arguments given, Gray, RGB, or CMYK
   * color space is implied.
   *
   * When only ch1 is given, "Gray" color space is implied and it
   * must be a value in the range from 0.00 (solid black) to to 1.00 (white)
   * if values are communicated as String types, or in range from 0 (black)
   * to 255 (white) if communicated as Number type.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When only ch1,ch2,ch3 are given, "RGB" color space is implied and each
   * value must be in the range from 0.00 (minimum intensity) to to 1.00
   * (max intensity) if values are communicated as String types, or
   * from 0 (min intensity) to to 255 (max intensity) if values are communicated
   * as Number types.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When ch1,ch2,ch3,ch4 are given, "CMYK" color space is implied and each
   * value must be a in the range from 0.00 (0% concentration) to to
   * 1.00 (100% concentration)
   *
   * Because JavaScript treats fixed point numbers badly (rounds to
   * floating point nearest to binary representation) it is highly advised to
   * communicate the fractional numbers as String types, not JavaScript Number type.
   *
   * @param {Number|String} ch1 Color channel value or {string} ch1 color value in hexadecimal, example: '#FFFFFF'.
   * @param {Number} ch2 Color channel value.
   * @param {Number} ch3 Color channel value.
   * @param {Number} ch4 Color channel value.
   *
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setDrawColor
   */
  setDrawColor(ch1, ch2?, ch3?, ch4?) {
    var options = {
      ch1: ch1,
      ch2: ch2,
      ch3: ch3,
      ch4: ch4,
      pdfColorType: "draw",
      precision: 2,
    };

    this.#strokeColor = this.#encodeColorString(options);
    this.#out(this.#strokeColor);
    return this;
  }

  /**
   * Gets the fill color for upcoming elements.
   *
   * @function
   * @instance
   * @returns {string} colorAsHex
   * @memberof jsPDF#
   * @name getFillColor
   */
  getFillColor() {
    return this.#decodeColorString(this.#fillColor);
  }

  /**
   * Sets the fill color for upcoming elements.
   *
   * Depending on the number of arguments given, Gray, RGB, or CMYK
   * color space is implied.
   *
   * When only ch1 is given, "Gray" color space is implied and it
   * must be a value in the range from 0.00 (solid black) to to 1.00 (white)
   * if values are communicated as String types, or in range from 0 (black)
   * to 255 (white) if communicated as Number type.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When only ch1,ch2,ch3 are given, "RGB" color space is implied and each
   * value must be in the range from 0.00 (minimum intensity) to to 1.00
   * (max intensity) if values are communicated as String types, or
   * from 0 (min intensity) to to 255 (max intensity) if values are communicated
   * as Number types.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When ch1,ch2,ch3,ch4 are given, "CMYK" color space is implied and each
   * value must be a in the range from 0.00 (0% concentration) to to
   * 1.00 (100% concentration)
   *
   * Because JavaScript treats fixed point numbers badly (rounds to
   * floating point nearest to binary representation) it is highly advised to
   * communicate the fractional numbers as String types, not JavaScript Number type.
   *
   * @param {Number|String} ch1 Color channel value or {string} ch1 color value in hexadecimal, example: '#FFFFFF'.
   * @param {Number} ch2 Color channel value.
   * @param {Number} ch3 Color channel value.
   * @param {Number} ch4 Color channel value.
   *
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setFillColor
   */
  setFillColor(ch1, ch2?, ch3?, ch4?) {
    var options = {
      ch1: ch1,
      ch2: ch2,
      ch3: ch3,
      ch4: ch4,
      pdfColorType: "fill",
      precision: 2,
    };

    this.#fillColor = this.#encodeColorString(options);
    this.#out(this.#fillColor);
    return this;
  }

  /**
   * Gets the text color for upcoming elements.
   *
   * @function
   * @instance
   * @returns {string} colorAsHex
   * @memberof jsPDF#
   * @name getTextColor
   */
  getTextColor() {
    return this.#decodeColorString(this.#textColor);
  }

  /**
   * Sets the text color for upcoming elements.
   *
   * Depending on the number of arguments given, Gray, RGB, or CMYK
   * color space is implied.
   *
   * When only ch1 is given, "Gray" color space is implied and it
   * must be a value in the range from 0.00 (solid black) to to 1.00 (white)
   * if values are communicated as String types, or in range from 0 (black)
   * to 255 (white) if communicated as Number type.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When only ch1,ch2,ch3 are given, "RGB" color space is implied and each
   * value must be in the range from 0.00 (minimum intensity) to to 1.00
   * (max intensity) if values are communicated as String types, or
   * from 0 (min intensity) to to 255 (max intensity) if values are communicated
   * as Number types.
   * The RGB-like 0-255 range is provided for backward compatibility.
   *
   * When ch1,ch2,ch3,ch4 are given, "CMYK" color space is implied and each
   * value must be a in the range from 0.00 (0% concentration) to to
   * 1.00 (100% concentration)
   *
   * Because JavaScript treats fixed point numbers badly (rounds to
   * floating point nearest to binary representation) it is highly advised to
   * communicate the fractional numbers as String types, not JavaScript Number type.
   *
   * @param {Number|String} ch1 Color channel value or {string} ch1 color value in hexadecimal, example: '#FFFFFF'.
   * @param {Number} ch2 Color channel value.
   * @param {Number} ch3 Color channel value.
   * @param {Number} ch4 Color channel value.
   *
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setTextColor
   */
  setTextColor(ch1, ch2?, ch3?, ch4?) {
    var options = {
      ch1: ch1,
      ch2: ch2,
      ch3: ch3,
      ch4: ch4,
      pdfColorType: "text",
      precision: 3,
    };
    this.#textColor = this.#encodeColorString(options);

    return this;
  }

  /**
   * Get global value of CharSpace.
   *
   * @function
   * @instance
   * @returns {number} charSpace
   * @memberof jsPDF#
   * @name getCharSpace
   */
  getCharSpace() {
    return Number(this.#activeCharSpace || 0);
  }

  /**
   * Set global value of CharSpace.
   *
   * @param {number} charSpace
   * @function
   * @instance
   * @returns {jsPDF} jsPDF-instance
   * @memberof jsPDF#
   * @name setCharSpace
   */
  setCharSpace(charSpace) {
    if (isNaN(charSpace)) {
      throw new Error("Invalid argument passed to jsPDF.setCharSpace");
    }
    this.#activeCharSpace = charSpace;
    return this;
  }

  /**
   * Sets the line cap styles.
   * See {jsPDF.CapJoinStyles} for variants.
   *
   * @param {String|Number} style A string or number identifying the type of line cap.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineCap
   */
  setLineCap(style) {
    var id = this.CapJoinStyles[style];
    if (id === undefined) {
      throw new Error(
        "Line cap style of '" +
          style +
          "' is not recognized. See or extend .CapJoinStyles property for valid styles",
      );
    }
    this.#lineCapID = id;
    this.#out(id + " J");

    return this;
  }

  /**
   * Sets the line join styles.
   * See {jsPDF.CapJoinStyles} for variants.
   *
   * @param {String|Number} style A string or number identifying the type of line join.
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineJoin
   */
  setLineJoin(style) {
    var id = this.CapJoinStyles[style];
    if (id === undefined) {
      throw new Error(
        "Line join style of '" +
          style +
          "' is not recognized. See or extend .CapJoinStyles property for valid styles",
      );
    }
    this.#lineJoinID = id;
    this.#out(id + " j");

    return this;
  }

  /**
   * Sets the miterLimit property, which effects the maximum miter length.
   *
   * @param {number} length The length of the miter
   * @function
   * @instance
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setLineMiterLimit
   */
  setMiterLimit(length) {
    length = length || 0;
    if (isNaN(length)) {
      throw new Error("Invalid argument passed to jsPDF.setLineMiterLimit");
    }
    this.#out(this.#hpf(this.scale(length)) + " M");

    return this;
  }

  /**
   * Sets a either previously added {@link GState} (via {@link addGState}) or a new {@link GState}.
   * @param {String|GState} gState If type is string, a previously added GState is used, if type is GState
   * it will be added before use.
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setGState
   */
  setGState(gState) {
    if (typeof gState === "string") {
      gState = this.#gStates[this.#gStatesMap[gState]];
    } else {
      gState = this.#addGState(null, gState);
    }

    if (!gState.equals(this.#activeGState)) {
      this.#out("/" + gState.id + " gs");
      this.#activeGState = gState;
    }
    return this;
  }

  /**
   * Adds a new Graphics State. Duplicates are automatically eliminated.
   * @param {String} key Might also be null, if no later reference to this gState is needed
   * @param {Object} gState The gState object
   */
  #addGState(key, gState) {
    // only add it if it is not already present (the keys provided by the user must be unique!)
    if (key && this.#gStatesMap[key]) return;
    var duplicate = false;
    for (var s in this.#gStates) {
      if (this.#gStates.hasOwnProperty(s)) {
        if (this.#gStates[s].equals(gState)) {
          duplicate = true;
          break;
        }
      }
    }

    if (duplicate) {
      gState = this.#gStates[s];
    } else {
      var gStateKey =
        "GS" + (Object.keys(this.#gStates).length + 1).toString(10);
      this.#gStates[gStateKey] = gState;
      gState.id = gStateKey;
    }

    // several user keys may point to the same GState object
    key && (this.#gStatesMap[key] = gState.id);

    this.#events.publish("addGState", gState);

    return gState;
  }

  /**
   * Adds a new {@link GState} for later use. See {@link setGState}.
   * @param {String} key
   * @param {GState} gState
   * @function
   * @instance
   * @returns {jsPDF}
   *
   * @memberof jsPDF#
   * @name addGState
   */
  addGState(key, gState) {
    this.#addGState(key, gState);
    return this;
  }

  /**
   * Saves the current graphics state ("pushes it on the stack"). It can be restored by {@link restoreGraphicsState}
   * later. Here, the general pdf graphics state is meant, also including the current transformation matrix,
   * fill and stroke colors etc.
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name saveGraphicsState
   */
  saveGraphicsState() {
    this.#out("q");
    this.#graphicsStateStack.push({
      key: this.#activeFontKey,
      size: this.#activeFontSize,
      color: this.#textColor,
      fill: this.#fillColor,
      stroke: this.#strokeColor,
      width: this.#lineWidth,
      cap: this.#lineCapID,
      join: this.#lineJoinID,
    });
    return this;
  }

  /**
   * Restores a previously saved graphics state saved by {@link saveGraphicsState} ("pops the stack").
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name restoreGraphicsState
   */
  restoreGraphicsState() {
    this.#out("Q");

    const state = this.#graphicsStateStack.pop();
    this.#activeFontKey = state.key;
    this.#activeFontSize = state.size;
    this.#textColor = state.color;
    this.#fillColor = state.fill;
    this.#strokeColor = state.stroke;
    this.#lineWidth = state.width;
    this.#lineCapID = state.cap;
    this.#lineJoinID = state.join;

    this.#activeGState = null;

    return this;
  }

  /**
   * Appends this matrix to the left of all previously applied matrices.
   *
   * @param {Matrix} matrix
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name setCurrentTransformationMatrix
   */
  setCurrentTransformationMatrix(matrix) {
    this.#out(matrix.toString() + " cm");
    return this;
  }

  /**
   * Inserts a debug comment into the generated pdf.
   * @function
   * @instance
   * @param {String} text
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name comment
   */
  comment(text) {
    this.#out("#" + text);
    return this;
  }

  #beginNewRenderTarget(x, y, width, height, matrix) {
    // save current state
    this.#renderTargetStack.push(new this.#RenderTarget());
    this.#patternUses = new Set();

    // clear pages
    this.#page = this.#currentPage = 0;
    this.#pages = [];
    this.#pageX = x;
    this.#pageY = y;

    this.#pageMatrix = matrix;

    this.#beginPage([width, height]);
  }

  #endFormObject(key) {
    // only add it if it is not already present (the keys provided by the user must be unique!)
    if (this.#renderTargetMap[key]) {
      this.#renderTargetStack.pop().restore();
      return;
    }

    // save the created xObject
    var newXObject = new this.#RenderTarget();

    var xObjectId =
      "Xo" + (Object.keys(this.#renderTargets).length + 1).toString(10);
    newXObject.id = xObjectId;

    this.#renderTargetMap[key] = xObjectId;
    this.#renderTargets[xObjectId] = newXObject;

    this.#events.publish("addFormObject", newXObject);

    // restore state from stack
    this.#renderTargetStack.pop().restore();
  }

  /**
   * Starts a new pdf form object, which means that all consequent draw calls target a new independent object
   * until {@link endFormObject} is called. The created object can be referenced and drawn later using
   * {@link doFormObject}. Nested form objects are possible.
   * x, y, width, height set the bounding box that is used to clip the content.
   *
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @param {Matrix} matrix The matrix that will be applied to convert the form objects coordinate system to
   * the parent's.
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name beginFormObject
   */
  beginFormObject(x, y, width, height, matrix) {
    // The user can set the output target to a new form object. Nested form objects are possible.
    // Currently, they use the resource dictionary of the surrounding stream. This should be changed, as
    // the PDF-Spec states:
    // "In PDF 1.2 and later versions, form XObjects may be independent of the content streams in which
    // they appear, and this is strongly recommended although not requiredIn PDF 1.2 and later versions,
    // form XObjects may be independent of the content streams in which they appear, and this is strongly
    // recommended although not required"
    this.#beginNewRenderTarget(x, y, width, height, matrix);
    return this;
  }

  /**
   * Completes and saves the form object.
   * @param {String} key The key by which this form object can be referenced.
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name endFormObject
   */
  endFormObject(key) {
    this.#endFormObject(key);
    return this;
  }

  /**
   * Draws the specified form object by referencing to the respective pdf XObject created with
   * {@link API.beginFormObject} and {@link endFormObject}.
   * The location is determined by matrix.
   *
   * @param {String} key The key to the form object.
   * @param {Matrix} matrix The matrix applied before drawing the form object.
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name doFormObject
   */
  doFormObject(key, matrix) {
    var xObject = this.#renderTargets[this.#renderTargetMap[key]];
    if (this.#patternUses) {
      xObject.patternUses.forEach((id) => this.#patternUses.add(id));
    }
    this.#out("q");
    this.#out(matrix.toString() + " cm");
    this.#out("/" + xObject.id + " Do");
    this.#out("Q");
    return this;
  }

  /**
   * Returns the form object specified by key.
   * @param key {String}
   * @returns {{x: number, y: number, width: number, height: number, matrix: Matrix}}
   * @function
   * @returns {jsPDF}
   * @memberof jsPDF#
   * @name getFormObject
   */
  getFormObject(key) {
    var xObject = this.#renderTargets[this.#renderTargetMap[key]];
    return {
      x: xObject.x,
      y: xObject.y,
      width: xObject.width,
      height: xObject.height,
      matrix: xObject.matrix,
    };
  }

  /**
   * Serialize the document into a fresh byte array without performing I/O.
   * @memberof jsPDF#
   * @name toUint8Array
   * @returns {Uint8Array}
   */
  toUint8Array() {
    return this.#buildDocument();
  }

  #getUnscaledPageWidth(pageNumber) {
    return (
      this.#pagesContext[pageNumber].mediaBox.topRightX -
      this.#pagesContext[pageNumber].mediaBox.bottomLeftX
    );
  }

  #setPageWidthWithoutScaling(pageNumber, value) {
    this.#pagesContext[pageNumber].mediaBox.topRightX =
      value + this.#pagesContext[pageNumber].mediaBox.bottomLeftX;
  }

  #getUnscaledPageHeight(pageNumber) {
    return (
      this.#pagesContext[pageNumber].mediaBox.topRightY -
      this.#pagesContext[pageNumber].mediaBox.bottomLeftY
    );
  }

  #setPageHeightWithoutScaling(pageNumber, value) {
    this.#pagesContext[pageNumber].mediaBox.topRightY =
      value + this.#pagesContext[pageNumber].mediaBox.bottomLeftY;
  }

  getPageWidth(pageNumber) {
    pageNumber = pageNumber || this.#currentPage;
    return this.#getUnscaledPageWidth(pageNumber) / this.#scaleFactor;
  }

  setPageWidth(pageNumber, value) {
    this.#setPageWidthWithoutScaling(pageNumber, value * this.#scaleFactor);
  }

  getPageHeight(pageNumber?: number) {
    pageNumber = pageNumber || this.#currentPage;
    return this.#getUnscaledPageHeight(pageNumber) / this.#scaleFactor;
  }

  setPageHeight(pageNumber, value) {
    this.#setPageHeightWithoutScaling(pageNumber, value * this.#scaleFactor);
  }
}

type DocumentOptions = PDF.jsPDFOptions & {
  encryption?: unknown;
  compressPdf?: boolean;
  defaultPathOperation?: string;
  fontSize?: number;
  R2L?: boolean;
  lineWidth?: number;
  lineHeight?: number;
  strokeColor?: string;
  fillColor?: string;
  textColor?: string;
  charSpace?: number;
};

function missingCompression(): never {
  throw new Error(
    "Flate compression requires { compression: flate } from @moritzloewenstein/jspdf/compression.",
  );
}

const Document = Object.assign(callable(jsPDF), jsPDF) as typeof jsPDF &
  typeof PDF.jsPDF &
  ((options?: PDF.jsPDFOptions) => PDF.jsPDF);
export { Document as jsPDF, ShadingPattern, TilingPattern, GState };
export default Document;
