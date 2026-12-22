/**
 * @license
 * Copyright (c) 2014 Steven Spungin (TwelveTone LLC)  steven@twelvetone.tv
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import type { ModuleMethods } from "../moduleMethods.js";

/**
 * jsPDF Canvas PlugIn
 * This plugin mimics the HTML5 Canvas
 *
 * The goal is to provide a way for current canvas users to print directly to a PDF.
 * @name canvas
 * @module
 */
export default function install(jsPDFAPI: ModuleMethods) {
  "use strict";

  /**
   * @class Canvas
   * @classdesc A Canvas Wrapper for jsPDF
   */
  class Canvas {
    #width = 150;
    #height = 300;
    style = {};
    childNodes: unknown[] = [];
    readonly parentNode = undefined;

    pdf: Record<string, any>;
    constructor(pdf: Record<string, any>) {
      this.pdf = pdf;
    }

    get width() {
      return this.#width;
    }
    set width(value: number) {
      this.#width = Number.isInteger(value) && value >= 0 ? value : 150;
      const ctx = this.getContext();
      if (ctx.pageWrapXEnabled) ctx.pageWrapX = this.width + 1;
    }

    get height() {
      return this.#height;
    }
    set height(value: number) {
      this.#height = Number.isInteger(value) && value >= 0 ? value : 300;
      const ctx = this.getContext();
      if (ctx.pageWrapYEnabled) ctx.pageWrapY = this.height + 1;
    }

    getContext(type = "2d", attributes: Record<string, unknown> = {}) {
      if (type !== "2d") return null;
      const ctx = this.pdf.context2d;
      for (const [key, value] of Object.entries(attributes)) {
        if (Object.hasOwn(ctx, key)) ctx[key] = value;
      }
      ctx._canvas = this;
      return ctx;
    }

    toDataURL(): never {
      throw new Error("toDataURL is not implemented.");
    }
  }

  jsPDFAPI.events.push([
    "initialized",
    function () {
      this.canvas = new Canvas(this);
    },
  ]);
}
