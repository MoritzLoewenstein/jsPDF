import { decode } from "@stacksjs/ts-bmp";
import type { ModuleMethods } from "../modules.js";

/**
 * @license
 * Copyright (c) 2018 Aras Abbasi
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

/**
 * jsPDF bmp Support PlugIn
 * @name bmp_support
 * @module
 */
export default function install(jsPDFAPI: ModuleMethods) {
  "use strict";

  jsPDFAPI.processBMP = function(imageData, index, alias, compression) {
    return this.processRGBA(decode(imageData), index, alias, compression);
  };
}
