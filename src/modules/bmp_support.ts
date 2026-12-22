import { decode } from "@stacksjs/ts-bmp";
import { jsPDF } from "../jspdf.js";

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
(function(jsPDFAPI) {
  "use strict";

  jsPDFAPI.processBMP = function(imageData, index, alias, compression) {
    return this.processRGBA(decode(imageData), index, alias, compression);
  };
})(jsPDF.API);
