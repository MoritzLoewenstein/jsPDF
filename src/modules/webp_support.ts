/**
 * @license
 * Copyright (c) 2019 Aras Abbasi
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import type { ModuleMethods } from "../modules.js";
import { decode as decodeLossless } from "@nktkas/webp";
import { decode as decodeLossy, parseRiff } from "@stacksjs/ts-webp";

/**
 * jsPDF webp Support PlugIn
 *
 * @name webp_support
 * @module
 */
export default function install(jsPDFAPI: ModuleMethods) {
  "use strict";

  jsPDFAPI.processWEBP = function(imageData, index, alias, compression) {
    // The VP8 decoder does not reproduce every channel of VP8L images.
    const lossless = parseRiff(imageData).some(chunk => chunk.fourCC === "VP8L");
    const pixels = lossless ? decodeLossless(imageData) : decodeLossy(imageData);
    return this.processRGBA(pixels, index, alias, compression);
  };
}
