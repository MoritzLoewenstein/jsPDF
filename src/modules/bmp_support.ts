import { decode } from "@stacksjs/ts-bmp";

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

function processBMP(imageData, index, alias, compression) {
  return this.processRGBA(decode(imageData), index, alias, compression);
}

export const bmp = { formats: ["BMP"], process: processBMP };
